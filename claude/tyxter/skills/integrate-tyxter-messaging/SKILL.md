---
name: integrate-tyxter-messaging
description: Plan or explain an application’s first Tyxter WhatsApp integration, from a synthetic inbound and reply to delivery events and retries.
---

# Build a first sandbox conversation

Identify the application's runtime, framework, message store and webhook route. Use the [quickstart](https://tyxter.com/docs/quickstart) for the current client setup. Provide examples for the user's own application. Do not obtain its credentials or run local programs. A connected account check uses Tyxter OAuth and `get_account_context` only when requested.

1. In the application, check the sandbox quickstart result for the expected project, sandbox environment, active sender ID and ability to simulate inbound and send outbound. The application needs message read access to retrieve status. If the checks show production or preview-only behavior, explain the limitation and stop before writing.
2. Model one conversation with a synthetic customer. For the TypeScript client, `client.sandbox.inboundMessages.create` simulates a message from the test number to the sender ID. A text reply through `client.whatsapp.sendText` reverses those endpoints. A second customer's inbound does not open a service window for the first.
3. Store a different idempotency key for each logical operation before attempting it. Reuse one only for the identical request after resolving uncertainty. A dry-run response ends the example at that step. A preview creates no message to retrieve.
4. Preserve the receipt ID, trace and acceptance status. Use `client.messages.retrieve` for the timeline. If the lookup alone fails, retry the read without resending. For a failed write, preserve the stable error code and safe trace details.
5. Show how the receiver verifies the raw body, rejects stale timestamps and durably deduplicates the event ID before applying effects. Test a genuine event, a modified event and a duplicate. Label all unrun checks explicitly.

Leave production activation to a separate decision covering Meta readiness, opt-in, the service window or approved template, cost, live configuration and webhook verification.
