---
name: integrate-tyxter-messaging
description: "Use to add Tyxter WhatsApp messaging to an application, check the first send with a dry run, make it for real and handle webhooks and retries."
---

# Integrate the Tyxter SDK

Start from the user's stack. A request for guidance needs no account access or writes. For a connected account check, use OAuth and `get_account_context`. The application uses its own configuration. Never copy a connector token into code or ask anyone to paste a credential.

## First message

1. Inspect the owning package, framework, runtime, configuration and test conventions. Use its package manager to install `tyxter@latest` when implementation is requested: `withDryRun()` needs 0.16.0 or later, and an older version ignores a `dryRun: true` option and sends for real. Put blank variable names in example files.
2. An owner or admin connects the WhatsApp number at https://tyxter.com/connect-whatsapp and approves a production key by link, as [New customer setup](https://tyxter.com/docs/onboarding) shows. The operator loads it as `TYXTER_API_KEY` from an ignored local secret store. Never print it. A `tx_sandbox_` key never sends a real message, and from January 19, 2027 (12:00 UTC) it only checks requests.
3. Give the user a new code to send from their own WhatsApp to the connected number, and reply only to the sender of that message. It opens a 24-hour window for free-form text with that sender alone.
4. Dry run the reply first. `would_succeed` means the real call would be accepted at that moment. Nothing was sent.
5. Make the real call only after the user confirms the text and the recipient, because it reaches a phone and may be charged. Give every logical write its own persisted idempotency key.

```ts
import { Tyxter, TyxterApiError } from 'tyxter';

type Reply = { from: string; to: string; body: string };

// `number` is the active row to send from: its `id` is `from`, and messages arrive on its `meta_phone_number_id`.
async function findCodeSender(client: Tyxter, code: string, number: { meta_phone_number_id: string | null }) {
  const { data } = await client.messages.list({ direction: 'inbound', limit: 50, include: 'payload' });
  const text = (payload: unknown) => (payload as { text?: { body?: string } } | null)?.text?.body?.trim();
  const matches = data.filter((m) => text(m.payload) === code && m.recipient.id === number.meta_phone_number_id);
  const phones = new Set(matches.map((m) => m.sender.id));
  const [phone] = phones;
  if (!phone || phones.size !== 1) throw new Error('The code must come from exactly one visible phone.');
  return phone;
}

// Returns the verdict, or throws the refusal that the real call would get.
const check = (client: Tyxter, reply: Reply) => client.withDryRun().whatsapp.sendText(reply);

// Call only after the user confirmed this recipient and text.
async function send(client: Tyxter, reply: Reply, idempotencyKey: string) {
  const result = await client.whatsapp.sendText(reply, { idempotencyKey });
  if (!result.id) throw new Error('Nothing was sent: this key only checks requests.');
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

Take the active number from `client.phoneNumbers.list({ status: 'active' })`. If only the lookup failed, retain the receipt and retry only the read. For a write failure, report the stable `TyxterApiError.code` and safe trace evidence. Resolve an ambiguous outcome before retrying the same payload with its original key.

## Receive and test events

Use the application's raw-body hook before JSON parsing. Verify signatures and timestamp freshness, then deduplicate the webhook ID durably before applying business effects. Keep one local signing secret shared between CLI and receiver. Use `npx @tyxter/cli listen prod --events message.received --forward-to http://localhost:3000/webhooks/tyxter` with the actual local port and path, then have the user write a new code from their phone. This listener also forwards the messages of real customers: first turn off anything in the receiver that replies to customers or changes their data. Verify a genuine event, a tampered event and a duplicate. Never publish a tunnel as a side effect of setup.

For a registered HTTPS receiver, use only a user-approved destination and the minimum subscriptions. Keep signing secrets in the application's secret store. Run focused tests, type checks and lint. Report changed files, results, verified environment and remaining dependencies. Before messages go to customers, cover opt-in, approved templates where needed, cost and webhook verification with the user.
