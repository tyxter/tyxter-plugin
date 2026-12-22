---
name: send-sandbox-message
description: "Use to check a Tyxter WhatsApp message without sending it, send one confirmed test to the user's own phone, or check a test message."
---

# Send one test message to the user's own phone

Use Tyxter OAuth for connected tasks. Never ask for keys, tokens or verification codes. A request for instructions needs no send.

1. Check `get_account_context` now. Require the intended project and effective `messages:send` for a check or a send. If missing, explain the exact gap. A person can approve the messaging grant. Do not trigger an upgrade or bypass a denied grant with another credential. If `environment.kind` is `sandbox`, a send is simulated and reaches no phone. For a real message the user reconnects and chooses Production.
2. Call `list_phone_numbers` with `status: "active"`. Use the selected row's ID as the sender, never a phone string. Never display, store or forward verification codes. Resolve ambiguity before proceeding.
3. WhatsApp accepts free-form text only within 24 hours after the person writes to the number. Make up a new code such as `TX-4f9a2c` and ask the user to send it from their own WhatsApp to that number. Then call `list_messages` with `{"direction":"inbound"}` and open with `get_message` only messages created after you gave the code, newest first, until `payload.text.body` is exactly the code and `recipient.id` is the `meta_phone_number_id` of the selected row. Its `sender` is the only recipient. Never use a phone from another message or silently substitute a recipient. If two phones sent the code, make a new one.
4. Call `send_message` with `dry_run: true`, `channel: "whatsapp"`, `sender: {type: "whatsapp_phone_number", id: senderId}`, `recipient: {type: "phone_e164", id: thatPhone}` and `message: {type: "text", text: {body: agreedText}}`. `would_succeed` means the real call would be accepted at that moment. Nothing was sent. A refusal is the one the real call would get: return its safe code and the fix.
5. Show the project, sending number, partly hidden phone and exact text. Say that a production send reaches a real phone and may be charged. After the user confirms, repeat the call once without `dry_run` and with a fresh `idempotency_key`. Reuse that key only for the same payload on an authorized retry. Never turn a check into a send.
6. Retain the returned ID, trace and status. Read `get_message` with `message_id` set to the returned ID and report the actual timeline, leaving delivery pending if only accepted. If a call without `dry_run` answers with `dry_run_reason`, this connection only checks requests and nothing was sent: the user reconnects and chooses Production. Do not retry automatically, infer delivery, or repeat sensitive data from errors.

To reach someone who has not written, use an approved template from `list_templates`, the recipient's opt-in and the same check and confirmation. Respect opt-outs and frequency limits.
