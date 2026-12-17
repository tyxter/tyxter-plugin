---
name: send-sandbox-message
description: "Use for Tyxter sandbox WhatsApp test sends, a send preview, checking a test message, or explaining the steps for a first sandbox reply."
---

# Test one sandbox message

Use Tyxter OAuth for connected tasks. Never ask for keys, tokens or codes. A request for instructions needs no send. Never use production in this workflow.

1. Check `get_account_context` now. Require the intended project, `environment.kind = sandbox` and effective `messages:send` for a write. If missing, explain the exact gap. A person can approve the messaging grant. Do not trigger an upgrade or bypass a denied grant with another credential.
2. Call `list_phone_numbers` with `status: "active"`. Use the selected row's ID as the sender, never a phone string. Never display, store or forward verification codes. Resolve ambiguity before proceeding. Use a synthetic test recipient provided or agreed by the user.
3. A free-form reply requires a recent inbound from that recipient to that sender within 24 hours. The connector cannot simulate inbound traffic. If the window is missing, guide the developer to simulate an inbound in their own sandbox with the SDK or CLI, or offer an approved template via `list_templates`. Never silently substitute a recipient or template. Respect opt-outs and frequency limits.
4. Show the project, sandbox, sender, exact test destination and message for confirmation before a send. Check the current `send_message` input schema. For a preview only, use `dry_run: true` only if supported and authorized. Otherwise show the proposed payload locally. Never turn a preview into a send or repeat it without the preview flag.
5. For a confirmed test, call `send_message` once with `channel: "whatsapp"`, `sender: {type: "whatsapp_phone_number", id: senderId}`, `recipient: {type: "phone_e164", id: testNumber}` and `message: {type: "text", text: {body: confirmedText}}` for text, or the exact approved template and its variables. Use a fresh `idempotency_key` per logical send, reusing it only for the same payload on an authorized retry.
6. A dry-run verdict does not send anything. For a real sandbox result, retain the returned ID, trace and status. Read `get_message` with `message_id` set to the returned ID. Report the actual timeline, leaving delivery pending if only accepted. For a refusal, return its safe code and next step. Do not retry automatically, infer delivery, or repeat sensitive data from errors.
