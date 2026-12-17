---
name: integrate-tyxter-messaging
description: "Use to add Tyxter WhatsApp messaging to an application, prove a sandbox integration and handle webhooks, retries and environment separation."
---

# Integrate the Tyxter SDK

Start from the user's stack. A request for guidance needs no account access or writes. For a connected account check, use OAuth and `get_account_context`. The application uses its own configuration. Never copy a connector token into code or ask anyone to paste a credential.

## First sandbox reply

1. Inspect the owning package, framework, runtime, configuration and test conventions. Use its package manager to install `tyxter` when implementation is requested. Put blank variable names in example files. The operator loads `TYXTER_API_KEY` from an ignored local secret store for the intended sandbox. Use the normal Tyxter API host. Never print the secret.
2. Check `tyxter.sandbox.quickstart()`. Require `environment.kind === "sandbox"`, the expected project ID, an active `sender.default_sender_id`, and both `capabilities.simulate_inbound` and `capabilities.send_outbound_messages`. Stop on a missing sender, scope denial or forced dry run. Keep tests separate from production.
3. For an authorized simulation, open the 24-hour window with a synthetic inbound from an agreed test number. Reply to the same number. Give every logical write its own persisted idempotency key. The following SDK example assumes a checked quickstart result and retry-stable keys.

```ts
import { Tyxter } from 'tyxter';

async function simulateReply(client: Tyxter, sender: string, testNumber: string,
                             inboundKey: string, replyKey: string) {
  await client.sandbox.inboundMessages.create({
    channel: 'whatsapp', from: testNumber, to: sender,
    type: 'text', text: { body: 'Is my order ready?' }
  }, { idempotencyKey: inboundKey });
  const result = await client.whatsapp.sendText({
    from: sender, to: testNumber, body: 'Your test order is ready.'
  }, { idempotencyKey: replyKey });
  const detail = await client.messages.retrieve(result.id);
  return { id: result.id, trace: result.trace_id, status: detail.status };
}
```

Record acceptance separately from the latest observable status. If the response is a preview, report that nothing was sent. For failure, use the stable `TyxterApiError.code` and safe trace evidence. Resolve an ambiguous outcome before retrying the same payload with its original key.

## Receive and test events

Use the application's raw-body hook before JSON parsing. Verify signatures and timestamp freshness, then deduplicate the webhook ID durably before applying business effects. Keep one local signing secret shared between CLI and receiver. Use `npx @tyxter/cli listen --from-now --forward-to http://localhost:3000/webhooks/tyxter` with the actual local port and path. Verify a genuine sandbox event, a tampered event and a duplicate. Never publish a tunnel as a side effect of setup.

For a registered HTTPS receiver, use only a user-approved destination and the minimum subscriptions. Keep signing secrets in the application's secret store. Run focused tests, type checks and lint. Report changed files, results, verified environment and remaining dependencies. Production requires a separate decision, a working Meta connection, an active sender, appropriate consent, approved templates where needed, and separate production credentials and webhook verification. See the [integration guide](https://tyxter.com/docs/quickstart).
