---
name: debug-failed-delivery
description: Use when a Tyxter WhatsApp message fails, stalls, disappears, or needs investigation through status, traces, and webhook attempts.
---

# Debug Failed Delivery

Start with public read APIs and trace evidence. Do not inspect dashboard BFF routes unless the user specifically asks to debug dashboard code.

## Docs

- Messages API: https://tyxter.com/docs/api-reference/messages
- Dry run a send: https://tyxter.com/docs/api-reference/messages#dry-run-a-send-beta
- Webhooks: https://tyxter.com/docs/webhooks
- Errors: https://tyxter.com/docs/errors

## Required env vars

- `TYXTER_API_BASE_URL`: default to `https://api.tyxter.com`; set `http://localhost:3001` explicitly for a local stack.
- `TYXTER_API_KEY`: key of the project that sent the message, with `messages:read` and `webhooks:read`.
- `TYXTER_MESSAGE_ID`: message id to inspect.
- `TYXTER_TRACE_ID`: optional trace id from API response or logs.

## Workflow

1. Look at what the send answered, when you have it. `object: "dry_run"` with no `id` means that nothing was sent, so there is no message to trace. With `dry_run_reason: "sandbox_key"`, the key only checks requests: a real send needs a production key (`tx_live_`). With no `dry_run_reason`, the request asked for a dry run: look for the `Tyxter-Dry-Run` header or `dry_run` in the body.
2. Retrieve `GET /v1/messages/{id}` and record `status`, `trace_id`, recipient, message type, provider error, and timeline entries. If it is not found, check that `GET /v1/account` names the project that sent it, and use a key of the same kind as the one that sent it. A sandbox key stops finding its earlier simulated messages when it switches to production, on January 19, 2027 (12:00 UTC) at the latest.
3. Read the message's `environment`. A `sandbox` message was simulated, sometimes with an outcome the sender chose in `metadata.sandbox_scenario`: it says nothing about WhatsApp or the live account.
4. Inspect webhook event delivery with `GET /v1/webhook-events` and correlate by `message_id` or `trace_id`.
5. Classify the failure as dry run, validation, idempotency conflict, opt-out/consent block, provider rejection, billing hard-block, worker retry, webhook delivery, or unknown.
6. Recommend the next action based on class: send with a production key, fix request shape, retry with same idempotency key, opt contact in, top up balance, resend webhook event, or escalate with trace evidence.

## API commands

```bash
export TYXTER_API_BASE_URL="${TYXTER_API_BASE_URL:-https://api.tyxter.com}"
: "${TYXTER_API_KEY:?Load a matching API key into your environment}"

curl -sS "$TYXTER_API_BASE_URL/v1/messages/$TYXTER_MESSAGE_ID" \
  -H "Authorization: Bearer $TYXTER_API_KEY"
```

## Completion criteria

- The investigation names a concrete failure class or states what evidence is missing.
- The answer includes the message id, trace id when available, and the next retry/escalation step.
- Logs and summaries redact phone numbers, API keys, webhook secrets, and customer message bodies unless the user explicitly provided them for debugging.
