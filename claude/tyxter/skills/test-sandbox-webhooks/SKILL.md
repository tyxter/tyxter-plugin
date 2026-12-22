---
name: test-sandbox-webhooks
description: Walk through a Tyxter webhook test for a local listener or a registered HTTPS endpoint and diagnose missing deliveries.
---

# Test a receiver

Ask where the receiver runs. Provide a test plan for the developer to carry out. Claude’s Tyxter connection cannot start a local listener, register an endpoint or deliver the probe. Keep credentials and customer payloads out of chat.

## Local listener

1. Identify the application port, path and raw-body verification step. For example, an app on port 3000 may handle requests at `/webhooks/tyxter`. Follow the [Tyxter CLI guide](https://github.com/tyxter/tyxter-cli) for the listener and its connectivity check. The listener and receiver need the same local signing configuration.
2. Route events to the agreed local receiver. For a container, check whether the host address is reachable from inside the container. Do not expose a public tunnel as a side effect.
3. After the listener starts, have the developer create one event.
   - With a sandbox key, `tyxter simulate inbound` creates a synthetic message. From January 19, 2027 (12:00 UTC) it is refused with `dry_run_unsupported`, because a sandbox key then only checks requests and its listener receives production events. Run the simulation once before starting the listener to learn which case applies, and stop the listener when the test ends.
   - For a real event, run `tyxter listen prod --events message.received` with a production key and have the developer write a new code from their own WhatsApp to the connected number. This listener also forwards the messages of real customers: first turn off anything in the receiver that replies to customers or changes their data.
4. Compare the event ID or trace at the source, listener and handler. Require a valid signature, one durable effect and a successful HTTP response. A dry run generates no event. Listener startup alone leaves delivery unverified.

## Registered receiver

For an explicitly approved probe, the application can use the [webhook endpoint API](https://tyxter.com/docs/api-reference/webhook-endpoints) to send one signed test with an empty body and a fresh idempotency key. This makes a real HTTP request to the registered destination. Confirm the environment and destination first. A key that only checks requests refuses it with `dry_run_unsupported`: use a production key. Retrieve the event by `webhook_event_id`, inspect the first attempt and record the terminal state. A failed probe has no automatic retry. Never enable a disabled endpoint or trigger another test without separate approval.

If the developer reports a signature mismatch, check endpoint identity, original bytes and timestamp skew before changing configuration.
