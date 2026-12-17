---
name: test-sandbox-webhooks
description: Walk through a Tyxter sandbox webhook test for a local listener or a registered HTTPS endpoint and diagnose missing deliveries.
---

# Test a receiver

Ask where the receiver runs. Provide a test plan for the developer to carry out with synthetic events. Claude’s Tyxter connection cannot start a local listener, register an endpoint or deliver the probe. Keep credentials and customer payloads out of chat.

## Local listener

1. Identify the application port, path and raw-body verification step. For example, an app on port 3000 may handle requests at `/webhooks/tyxter`. Follow the [Tyxter CLI guide](https://github.com/tyxter/tyxter-cli) for the listener and its connectivity check. The listener and receiver need the same local signing configuration.
2. Route events to the agreed local receiver. For a container, check whether the host address is reachable from inside the container. Do not expose a public tunnel as a side effect.
3. Have the developer simulate an inbound from a synthetic customer to the selected sandbox sender after the listener starts. A dry run generates no event. Compare the event ID or trace at the source, listener and handler. Require a valid signature, one durable effect and a successful HTTP response. Listener startup alone leaves delivery unverified.

## Registered receiver

For an explicitly approved probe, the application can use the [webhook endpoint API](https://tyxter.com/docs/api-reference/webhook-endpoints) to send one signed test with an empty body and a fresh idempotency key. This makes a real HTTP request to the registered destination. Confirm the sandbox and destination first. Retrieve the event by `webhook_event_id`, inspect the first attempt and record the terminal state. A failed probe has no automatic retry. Never enable a disabled endpoint or trigger another test without separate approval.

If the developer reports a signature mismatch, check endpoint identity, original bytes and timestamp skew before changing configuration.
