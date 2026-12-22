---
name: test-sandbox-webhooks
description: "Use to test a Tyxter webhook receiver, set up a local listener or generate a reusable Docker Compose configuration."
---

# Test webhook delivery

A local listener and a registered public endpoint use different paths. Confirm which one the developer wants. A chat-only session can prepare code and a checklist. The connected account tools do not forward local traffic. Never request secrets or raw customer events in chat.

## Local development

1. Identify the actual application port, webhook path and raw-body verifier. The operator configures `TYXTER_API_KEY` and a unique, local `TYXTER_WEBHOOK_SECRET` shared with the receiver through an ignored secret store. Do not print either value. Keep `.tyxter-cli/` and `.env.tyxter-cli` out of version control.
2. With a sandbox key, first run the simulation of step 4 once with no listener. If it is refused with `dry_run_unsupported`, the key reads production: read step 5 before you start the listener. Then with Node 22.12+ use `npx @tyxter/cli listen --from-now --events message.received --forward-to http://localhost:3000/webhooks/tyxter`. Substitute the confirmed route. In a second terminal in the same directory run `npx @tyxter/cli doctor --forward-to http://localhost:3000/webhooks/tyxter`. Avoid echoing local signing secrets in output.
3. For requested Compose setup, resolve `scripts/write_listener_compose.py` relative to this installed skill. Run it with Python 3.10+ from the application directory using `--app-port 3000 --webhook-path /webhooks/tyxter` adjusted for the app. Do not overwrite existing files without approval. Use the generated example to configure the ignored env file, replacing all examples with local test values before launch. Run `docker compose -f compose.tyxter-cli.yaml up -d`. The container targets `host.docker.internal`.
4. When authorized, simulate an inbound message with an agreed synthetic customer number, the sandbox sender ID and text. For example, run `npx @tyxter/cli simulate inbound --channel whatsapp --from +12025550123 --to "$SANDBOX_SENDER_ID" --body "Test order ready?"` after setting `SANDBOX_SENDER_ID` to the sandbox sender.
5. If the simulation is refused with `dry_run_unsupported`, the sandbox key only checks requests and its listener receives production events. Every sandbox key works this way from January 19, 2027 (12:00 UTC). The same applies to a production key, whose listener is `npx @tyxter/cli listen prod --events message.received --forward-to http://localhost:3000/webhooks/tyxter`. Both forward the messages of real customers: tell the user, and first turn off anything in the receiver that replies to customers or changes their data. Ask the user to write a new code from their own WhatsApp to the connected number.
6. Correlate the event ID, message ID or trace between listener and receiver. Require a verified signature, one durable handling and a 2xx response. A dry run generates no event. Do not claim success from listener startup alone. Stop the listener when the test ends: one left running with a sandbox key forwards real customers' messages from January 19, 2027 (12:00 UTC).

## Registered receiver

For a user-approved test of an existing HTTPS webhook, the developer's application can call `POST /v1/webhook-endpoints/{id}/test` with an empty body and an idempotency key. This creates a real signed test delivery. A key that only checks requests refuses it with `dry_run_unsupported`: use a production key. Read `GET /v1/webhook-events/{id}` using its returned `webhook_event_id`. Inspect the first attempt and terminal state. A failed probe is not retried. Diagnose a disabled endpoint before requesting a separate change. Never re-enable one automatically. See the [webhook reference](https://tyxter.com/docs/api-reference/webhook-endpoints).
