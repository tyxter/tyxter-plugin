---
name: test-sandbox-webhooks
description: "Use to test a Tyxter sandbox webhook receiver, set up a local listener or generate a reusable Docker Compose configuration."
---

# Test webhook delivery

A local listener and a registered public endpoint use different paths. Confirm which one the developer wants. A chat-only session can prepare code and a checklist. The connected account tools do not forward local traffic. Never request secrets or raw customer events in chat.

## Local development

1. Identify the actual application port, webhook path and raw-body verifier. Use a separate sandbox and synthetic events. The operator configures the sandbox-only `TYXTER_API_KEY` and a unique, local `TYXTER_WEBHOOK_SECRET` shared with the receiver through an ignored secret store. Do not print either value. Keep `.tyxter-cli/` and `.env.tyxter-cli` out of version control.
2. With Node 22.12+ use `npx @tyxter/cli listen --from-now --forward-to http://localhost:3000/webhooks/tyxter`. Substitute the confirmed route. In a second terminal in the same directory run `npx @tyxter/cli doctor --forward-to http://localhost:3000/webhooks/tyxter`. Avoid echoing local signing secrets in output.
3. For requested Compose setup, resolve `scripts/write_listener_compose.py` relative to this installed skill. Run it with Python 3.10+ from the application directory using `--app-port 3000 --webhook-path /webhooks/tyxter` adjusted for the app. Do not overwrite existing files without approval. Use the generated example to configure the ignored env file, replacing all examples with local test values before launch. Run `docker compose -f compose.tyxter-cli.yaml up -d`. The container targets `host.docker.internal`.
4. When authorized, simulate an inbound message with the agreed synthetic customer number, sandbox sender ID and text. For example, run `npx @tyxter/cli simulate inbound --channel whatsapp --from +12025550123 --to "$SANDBOX_SENDER_ID" --body "Test order ready?"` after setting `SANDBOX_SENDER_ID` to the sandbox sender. Stop on any CLI error or dry-run verdict. Correlate the event ID, message ID or trace between listener and receiver. Require a verified signature, one durable handling and a 2xx response. Do not claim success from listener startup alone.

## Registered sandbox receiver

For a user-approved test of an existing HTTPS webhook, the developer's application can call `POST /v1/webhook-endpoints/{id}/test` with an empty body and an idempotency key. This creates a real signed test delivery. Read `GET /v1/webhook-events/{id}` using its returned `webhook_event_id`. Inspect the first attempt and terminal state. A failed probe is not retried. Diagnose a disabled endpoint before requesting a separate change. Never re-enable one automatically. See the [webhook reference](https://tyxter.com/docs/api-reference/webhook-endpoints).
