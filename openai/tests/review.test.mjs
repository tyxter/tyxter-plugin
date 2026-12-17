import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../review.mjs';

function fixture(overrides = {}) {
  const state = { writes: [], templates: [], failed: [] };
  const ready = {
    environment: { kind: 'sandbox', project_id: 'project_test' },
    api_key: { scopes: ['sandbox:write', 'messages:send', 'messages:read', 'templates:read', 'templates:write'] },
    sender: { default_sender_id: 'sender_test', status: 'active' },
    webhooks: { active_endpoint_count: 0 },
    capabilities: { simulate_inbound: true, send_outbound_messages: true },
    ...overrides,
  };
  const ok = value => Response.json(value);
  state.fetch = async (url, init) => {
    assert.equal(new URL(url).origin, 'https://api.tyxter.com');
    assert.equal(init.redirect, 'error');
    const path = url.slice('https://api.tyxter.com/v1'.length);
    if (init.method === 'POST') {
      const data = JSON.parse(init.body);
      state.writes.push({ path, data, key: init.headers['Idempotency-Key'] });
      if (path === '/templates') {
        state.templates.push({ ...data, id: 'tpl', status: 'draft', environment: 'sandbox' });
        return ok(state.templates[0]);
      }
      if (path === '/sandbox/inbound-messages') return ok({ environment: 'sandbox', id: 'in' });
      if (path === '/messages') {
        state.failed.unshift({ id: 'out', channel: data.channel, environment: 'sandbox', metadata: data.metadata });
        return ok(state.failed[0]);
      }
    } else {
      if (path === '/sandbox/quickstart') return ok(ready);
      if (path === '/templates?limit=5') return ok({ data: state.templates });
      const { pathname, searchParams } = new URL(url);
      if (pathname === '/v1/messages') {
        assert.equal(searchParams.get('direction'), 'outbound');
        assert.equal(searchParams.get('status'), 'failed');
        assert.equal(searchParams.has('channel'), false);
        const cursor = searchParams.get('starting_after');
        if (cursor) assert.equal(cursor, 'page+2');
        const rows = cursor ? state.failed.slice(1) : state.failed.slice(0, 1);
        const more = !cursor && state.failed.length > 1;
        return ok({ data: rows.map(row => ({ ...row, metadata: null })),
          has_more: more, next_cursor: more ? 'page+2' : null });
      }
      if (path === '/messages/out') return ok({ ...state.failed.find(row => row.id === 'out'), status: 'failed',
        trace_id: 'trace', events: [{ status: 'failed' }], provider_error: { code: 131031 } });
    }
    assert.fail('Unexpected request ' + path);
  };
  return state;
}

const run = f => seed('project_test', 'tx_sandbox_fixture', f.fetch);
test('rejects non-sandbox credentials before making any requests', async () => {
  await assert.rejects(seed('project_test', 'invalid', () => assert.fail()), /SANDBOX_API_KEY/);
});

test('never writes to a mismatched, connected or unready environment', async () => {
  for (const override of [
    { environment: { kind: 'production', project_id: 'project_test' } },
    { environment: { kind: 'sandbox', project_id: 'other' } },
    { webhooks: { active_endpoint_count: 1 } }, { sender: null }, { capabilities: {} },
  ]) {
    const f = fixture(override);
    await assert.rejects(run(f), /sandbox/);
    assert.deepEqual(f.writes, []);
  }
});

test('seeds one draft and one failed reply and reuses them on rerun', async () => {
  const f = fixture();
  const result = await run(f);
  assert.equal(result.trace_id, 'trace');
  assert.equal(result.delivery, 'failed');
  assert.deepEqual(await run(f), result);
  assert.deepEqual(f.writes.map(w => w.path), ['/templates', '/sandbox/inbound-messages', '/messages']);
  const [, inbound, reply] = f.writes;
  assert.equal(inbound.data.from, reply.data.recipient.id);
  assert.equal(inbound.data.to, reply.data.sender.id);
  assert.equal(reply.data.metadata.sandbox_scenario, 'business_account_locked');
  assert.equal(new Set(f.writes.map(w => w.key)).size, 3);
});

test('stops before any write if the key cannot read the resulting message', async () => {
  const f = fixture({ api_key: { scopes: ['sandbox:write', 'messages:send', 'templates:read', 'templates:write'] } });
  await assert.rejects(run(f), /messages:read/);
  assert.deepEqual(f.writes, []);
});

test('reuses the WhatsApp fixture on the next page after a newer Instagram failure', async () => {
  const f = fixture();
  const result = await run(f);
  f.failed.unshift({ id: 'newer', channel: 'instagram', environment: 'sandbox' });
  const writes = f.writes.length;
  assert.deepEqual(await run(f), result);
  assert.equal(f.writes.length, writes);
});

test('does not report a dry run as a fixture or print API response details', async () => {
  const f = fixture();
  const original = f.fetch;
  f.fetch = (url, init) => init.method === 'POST' ? Response.json({ dry_run: true }) : original(url, init);
  await assert.rejects(run(f), /Dry run/);
  f.fetch = () => Response.json({ error: { code: 'access_denied', message: 'private' } }, { status: 403 });
  await assert.rejects(run(f), err => err.message.includes('access_denied') && !err.message.includes('private'));
});
