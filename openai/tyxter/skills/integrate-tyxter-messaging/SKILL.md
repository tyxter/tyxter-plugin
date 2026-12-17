---
name: integrate-tyxter-messaging
description: "Use to add Tyxter WhatsApp messaging to an application, prove a sandbox integration and handle webhooks, retries and environment separation."
---

# Integrate the Tyxter SDK

Start from the user's stack. A request for guidance needs no account access or writes. For a connected account check, use OAuth and `get_account_context`. The application uses its own configuration. Never copy a connector token into code or ask anyone to paste a credential.

## First sandbox reply

1. Inspect the owning package, framework, runtime, configuration and test conventions. Use its package manager to install `tyxter` when implementation is requested. Put blank variable names in example files. The operator loads `TYXTER_API_KEY` from an ignored local secret store for the intended sandbox. Use the normal Tyxter API host. Never print the secret.
2. Check `client.sandbox.quickstart()` before writing. Require `environment.kind === "sandbox"`, the expected `environment.project_id`, an active `sender.default_sender_id`, and both `capabilities.simulate_inbound` and `capabilities.send_outbound_messages`. Check that `api_key.scopes` includes `messages:read` for the status lookup. Stop if any check fails or the key only permits dry runs. Never switch to production.
3. For an authorized simulation, open the 24-hour window with a synthetic inbound from an agreed test number. Reply to the same number. Give every logical write its own persisted idempotency key. The following SDK example assumes a checked quickstart result and retry-stable keys.

```ts
import { Tyxter, TyxterApiError } from 'tyxter';

async function simulateReply(client: Tyxter<boolean>, sender: string, testNumber: string,
                             inboundKey: string, replyKey: string) {
  const inbound = await client.sandbox.inboundMessages.create({
    channel: 'whatsapp', from: testNumber, to: sender,
    type: 'text', text: { body: 'Is my order ready?' }
  }, { idempotencyKey: inboundKey });
  if ('dry_run' in inbound) return inbound;

  const result = await client.whatsapp.sendText({
    from: sender, to: testNumber, body: 'Your test order is ready.'
  }, { idempotencyKey: replyKey });
  if ('dry_run' in result) return result;

  const receipt = { id: result.id, trace: result.trace_id, initialStatus: result.status };
  try {
    const detail = await client.messages.retrieve(result.id);
    return { ...receipt, status: detail.status };
  } catch (error) {
    const lookupError = error instanceof TyxterApiError ? error.code : 'lookup_failed';
    return { ...receipt, status: null, lookupError };
  }
}
```

Construct the sandbox client with `new Tyxter<boolean>({ apiKey })` so the SDK types both possible write results. A preview identifies which operation was simulated. No reply was sent. If only the lookup failed, retain the receipt and retry only the read. For a write failure, report the stable `TyxterApiError.code` and safe trace evidence. Resolve an ambiguous outcome before retrying the same payload with its original key.

## Receive and test events

Use the application's raw-body hook before JSON parsing. Verify signatures and timestamp freshness, then deduplicate the webhook ID durably before applying business effects. Keep one local signing secret shared between CLI and receiver. Use `npx @tyxter/cli listen --from-now --forward-to http://localhost:3000/webhooks/tyxter` with the actual local port and path. Verify a genuine sandbox event, a tampered event and a duplicate. Never publish a tunnel as a side effect of setup.

For a registered HTTPS receiver, use only a user-approved destination and the minimum subscriptions. Keep signing secrets in the application's secret store. Run focused tests, type checks and lint. Report changed files, results, verified environment and remaining dependencies. Production requires a separate decision, a working Meta connection, an active sender, appropriate consent, approved templates where needed, and separate production credentials and webhook verification. See the [integration guide](https://tyxter.com/docs/quickstart).
