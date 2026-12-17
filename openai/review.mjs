// Maintainer-only helper. No requests unless --seed PROJECT_ID is explicit.
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const host = 'https://api.tyxter.com/v1';
const template = 'review_order_ready';
const number = '+12025550123'; // Fictional NANP destination, used only in sandbox.

function requireCondition(value, reason) {
  if (!value) throw new Error(reason);
}

export async function seed(project, key, request = fetch, pause = wait) {
  requireCondition(project && /^[-a-zA-Z0-9_]+$/.test(project), 'Provide the intended test project ID.');
  requireCondition(key?.startsWith('tx_sandbox_'), 'Load TYXTER_SANDBOX_API_KEY locally for the dedicated sandbox.');
  async function api(path, body, operation) {
    const headers = { Authorization: 'Bearer ' + key };
    if (body) {
      headers['Content-Type'] = 'application/json';
      headers['Idempotency-Key'] = 'openai-review-v1-' + operation;
    }
    const result = await request(host + path, {
      method: body ? 'POST' : 'GET', headers, redirect: 'error',
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000),
    });
    const data = await result.json();
    if (!result.ok) {
      const code = data?.error?.code;
      const reason = /^[a-z0-9_]+$/.test(code || '') ? code : 'request_failed';
      throw new Error(path.split('?')[0] + ' returned ' + result.status + ' (' + reason + ').');
    }
    requireCondition(!data.dry_run && data.object !== 'dry_run', 'Dry run only. No fixture confirmed.');
    return data;
  }

  const ready = await api('/sandbox/quickstart');
  requireCondition(ready.environment?.kind === 'sandbox' && ready.environment.project_id === project,
    'Stopped before writing. Check the sandbox project ID.');
  requireCondition(ready.webhooks?.active_endpoint_count === 0,
    'Use an isolated review sandbox without active webhook endpoints.');
  const id = ready.sender?.default_sender_id;
  requireCondition(id && ready.sender.status === 'active' && ready.capabilities?.simulate_inbound
    && ready.capabilities?.send_outbound_messages, 'Need an active sandbox sender, inbound simulation and sending.');
  requireCondition(ready.api_key?.scopes?.includes('messages:read'),
    'The sandbox key needs messages:read to verify the failed delivery.');
  const readTemplates = async () => (await api('/templates?limit=5')).data;
  const matches = row => row.name === template && row.language === 'en_US';
  let draft = (await readTemplates()).find(matches);
  if (!draft) {
    draft = await api('/templates', {
      name: template, language: 'en_US', category: 'utility',
      components: [{ type: 'BODY', text: 'Your test order is ready for pickup.' }],
    }, 'draft');
  }
  requireCondition(draft?.environment === 'sandbox' && matches(draft) && draft.id,
    'Could not verify the sandbox template.');

  async function latestFailedWhatsApp() {
    const query = new URLSearchParams({ direction: 'outbound', status: 'failed' });
    const seen = new Set();
    while (true) {
      const page = await api('/messages?' + query);
      const match = page.data.find(row => row.channel === 'whatsapp');
      if (match || !page.has_more) return match;
      requireCondition(page.next_cursor && !seen.has(page.next_cursor), 'Cannot page through failed messages.');
      seen.add(page.next_cursor);
      query.set('starting_after', page.next_cursor);
    }
  }

  async function readMessage(messageId) {
    const detail = await api('/messages/' + encodeURIComponent(messageId));
    requireCondition(detail.id === messageId && detail.environment === 'sandbox' && detail.channel === 'whatsapp',
      'Unexpected message or target.');
    return detail;
  }

  // The list returns null metadata. Only the matching message's detail identifies a prior fixture.
  const failed = await latestFailedWhatsApp();
  const previous = failed && await readMessage(failed.id);
  let messageId = previous?.metadata?.review_fixture === 'openai-v1' ? previous.id : null;
  if (!messageId) {
    const inbound = await api('/sandbox/inbound-messages', {
      channel: 'whatsapp', from: number, to: id,
      type: 'text', text: { body: 'Is my test order ready?' },
    }, 'inbound');
    requireCondition(inbound?.environment === 'sandbox' && inbound.id, 'Inbound simulation was not confirmed.');
    const sent = await api('/messages', {
      channel: 'whatsapp', sender: { type: 'whatsapp_phone_number', id },
      recipient: { type: 'phone_e164', id: number },
      message: { type: 'text', text: { body: 'Your test order is ready for pickup.' } },
      metadata: { sandbox_scenario: 'business_account_locked', review_fixture: 'openai-v1' },
    }, 'failure');
    requireCondition(sent?.environment === 'sandbox' && sent.id, 'Simulated send was not confirmed.');
    messageId = sent.id;
  }
  for (let attempt = 0; attempt < 16; attempt++) {
    const detail = attempt === 0 && previous?.id === messageId ? previous : await readMessage(messageId);
    if (detail.status === 'failed') {
      requireCondition(detail.trace_id && detail.events?.length &&
        (detail.error_code === 'meta_business_account_locked' || String(detail.provider_error?.code) === '131031'),
        'The failure did not match the review case. Inspect the trace in the test project.');
      requireCondition((await latestFailedWhatsApp())?.id === messageId && (await readTemplates()).some(matches),
        'Review data was displaced. Use a dedicated, quiet sandbox.');
      return { environment: 'sandbox', template: draft.name, status: draft.status,
        message_id: detail.id, trace_id: detail.trace_id, delivery: detail.status };
    }
    await pause(1000);
  }
  throw new Error('The expected failed timeline has not appeared. Inspect the sandbox before retrying.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (!args.length) {
    const manifest = JSON.parse(readFileSync(new URL('./tyxter/plugin.json', import.meta.url), 'utf8'));
    const cases = manifest.extensions['com.openai'].review.test_cases;
    for (const [kind, tests] of Object.entries(cases)) {
      tests.forEach((item, i) => {
        console.log('\n' + kind + ' ' + (i + 1) + ' — ' + item.prompt);
        console.log(item.expected_behavior || item.description);
      });
    }
  } else if (args.length === 2 && args[0] === '--seed') {
    try {
      console.log(await seed(args[1], process.env.TYXTER_SANDBOX_API_KEY));
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  } else {
    console.error('Usage: node openai/review.mjs [--seed PROJECT_ID]');
    process.exitCode = 1;
  }
}
