---
name: create-template
description: Use when a user needs to draft, create, estimate, or submit a WhatsApp template through the Tyxter API.
---

# Create Template

Use public template endpoints. Do not create templates through dashboard-only control-plane routes.

## Docs

- Templates: https://tyxter.com/docs/templates
- Templates API: https://tyxter.com/docs/api-reference/templates
- Messages API: https://tyxter.com/docs/api-reference/messages
- Dry run a write: https://tyxter.com/docs/api-reference#dry-run-a-write-beta

## Required env vars

- `TYXTER_API_BASE_URL`: default to `https://api.tyxter.com`; set `http://localhost:3001` explicitly for a local stack.
- `TYXTER_API_KEY`: production key (`tx_live_`) with `templates:read` and `templates:write`. If it lacks one, step 3 of https://tyxter.com/docs/onboarding shows how the person approves a new key with both by link. A `tx_sandbox_` key never creates a real template, and from January 19, 2027 (12:00 UTC) it only checks requests.
- `TYXTER_TEMPLATE_NAME`: lowercase template name such as `order_update_demo`.
- `TYXTER_TEMPLATE_LANGUAGE`: default to `en_US` unless the user specifies another locale.

## Workflow

1. Draft a template name, category, language, body, and variables. Show the draft to the user.
2. Dry-run `POST /v1/templates` with the `Tyxter-Dry-Run: true` header. `result: "would_succeed"` means Tyxter would accept the draft. An error names what to fix, with the field in `error.param`. Fix it and dry-run again.
3. After the user agrees, create the draft with the same request without the header, with an `Idempotency-Key`. Creating saves it in Tyxter and does not send it to Meta.
4. Capture the returned template id and current approval status.
5. Submit with `POST /v1/templates/{id}/submit` only when the user explicitly asks for it: that sends the template to Meta for review. The dry run of step 2 checks Tyxter's rules and cannot predict Meta's decision.
6. Read `GET /v1/templates/{id}` for the decision. Report `rejected` with its reason.
7. Once the template is approved, `POST /v1/templates/{id}/estimate-cost` gives the cost of a send. A draft or rejected template returns 400.
8. Send a template message only after the template is approved, and dry-run that send first.

## API commands

```bash
export TYXTER_API_BASE_URL="${TYXTER_API_BASE_URL:-https://api.tyxter.com}"
: "${TYXTER_API_KEY:?Load a production API key into your environment}"
export TYXTER_TEMPLATE_NAME="${TYXTER_TEMPLATE_NAME:-order_update_demo}"
export TYXTER_TEMPLATE_LANGUAGE="${TYXTER_TEMPLATE_LANGUAGE:-en_US}"

cat > template.json <<JSON
{
  "name": "$TYXTER_TEMPLATE_NAME",
  "language": "$TYXTER_TEMPLATE_LANGUAGE",
  "category": "utility",
  "components": [
    {
      "type": "BODY",
      "text": "Your order {{1}} is ready for pickup.",
      "example": { "body_text": [["ORD-123"]] }
    }
  ]
}
JSON

# Step 2: check the draft. Nothing is created.
curl -sS -X POST "$TYXTER_API_BASE_URL/v1/templates" \
  -H "Authorization: Bearer $TYXTER_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(node -e "console.log(crypto.randomUUID())")" \
  -H "Tyxter-Dry-Run: true" \
  -d @template.json
```

```bash
# Step 3: create it. Keep this key and reuse it only to retry this same request.
export IDEMPOTENCY_KEY="$(node -e "console.log(crypto.randomUUID())")"
curl -sS -X POST "$TYXTER_API_BASE_URL/v1/templates" \
  -H "Authorization: Bearer $TYXTER_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $IDEMPOTENCY_KEY" \
  -d @template.json
```

## Completion criteria

- The dry run answered `would_succeed` before anything was created.
- Template creation returned a template id. An answer with `object: "dry_run"` created nothing.
- Follow-up actions use that id and keep idempotency keys scoped to one logical mutation.
- Approval submission is not performed without an explicit user request.
