---
name: integrate-tyxter-messaging
description: Plan or explain an application’s first Tyxter WhatsApp integration, from a connected number and a dry run to a real reply, delivery events and retries.
---

# Build a first conversation

Identify the application's runtime, framework, message store and webhook route. Use [New customer setup](https://tyxter.com/docs/onboarding) for the current steps and code. Provide examples for the user's own application. Do not obtain its credentials or run local programs. A connected account check uses Tyxter OAuth and `get_account_context` only when requested.

1. An owner or admin connects the WhatsApp number at https://tyxter.com/connect-whatsapp and approves a production key for the application by link. The application stores the key in its own secret store. A `tx_sandbox_` key never sends a real message, and from January 19, 2027 (12:00 UTC) it only checks requests.
2. The user writes a new code from their own WhatsApp to the connected number. The application finds that inbound message through `client.messages.list` and replies only to its sender, after checking that no other phone sent the code. That message opens a 24-hour window for free-form text with that sender alone.
3. Dry run every new write first by calling the method on `client.withDryRun()`. It needs `tyxter` 0.16.0 or later: check the installed version. An older version ignores a `dryRun: true` option and sends for real. `would_succeed` means the real call would be accepted at that moment. A dry run creates no message to retrieve and no event.
4. Make the real call only after the user confirms the text and the recipient, because it reaches a phone and may be charged. Store a different idempotency key for each logical operation before attempting it. Reuse one only for the identical request after resolving uncertainty.
5. Preserve the receipt ID, trace and acceptance status. Use `client.messages.retrieve` for the timeline. If the lookup alone fails, retry the read without resending. For a failed write, preserve the stable error code and safe trace details.
6. Show how the receiver verifies the raw body, rejects stale timestamps and durably deduplicates the event ID before applying effects. Test a genuine event, a modified event and a duplicate. Label all unrun checks explicitly.

Before messages go to customers, cover opt-in, the service window or an approved template, cost, live configuration and webhook verification with the user.
