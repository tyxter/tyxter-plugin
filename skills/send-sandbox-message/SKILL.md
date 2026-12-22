---
name: send-sandbox-message
description: Use when a user needs a first Tyxter WhatsApp send, wants to check a message without sending it, or needs to inspect a test message's delivery.
---

# Send a Test Message

Check the message with a dry run on the real account. Then, when the person says yes, send it to their own phone. A dry run makes the checks of the real send and sends nothing.

Use the public `/v1/*` API only. Do not use dashboard BFF routes or automate the dashboard.

## Docs

- Quickstart: https://tyxter.com/docs/quickstart
- New customer setup, with a key the person approves by link: https://tyxter.com/docs/onboarding
- Dry run a send: https://tyxter.com/docs/api-reference/messages#dry-run-a-send-beta
- Errors: https://tyxter.com/docs/errors
- Product MCP walkthrough for bringing an existing Salvy number: https://tyxter.com/docs/build-with-ai#bring-an-existing-phone-number-through-product-mcp

## Required env vars

- `TYXTER_API_BASE_URL`: default to `https://api.tyxter.com`; set `http://localhost:3001` explicitly for a local stack.
- `TYXTER_API_KEY`: production key (`tx_live_`) with `messages:send`, `messages:read` and `phone_numbers:read`. A `tx_sandbox_` key never sends a real message, and from January 19, 2027 (12:00 UTC) it only checks requests.
- `TYXTER_TEST_CODE`: the code of step 2. Make a new one for each attempt.

## Workflow

1. Check that the key starts with `tx_live_`. With a `tx_sandbox_` key, stop: nothing it does reaches a phone. Step 3 of https://tyxter.com/docs/onboarding shows how the person approves a production key by link. Then find the number to send from: an active row of `GET /v1/phone-numbers` with a `meta_phone_number_id`. If there is none, give the person `https://tyxter.com/connect-whatsapp?organization_id={organization.id}&project_id={project.id}` with the ids from `GET /v1/account`, say that connecting a WhatsApp number is the one step you cannot do for them, and stop.
2. Free-form text needs a message from the recipient in the last 24 hours. Make a code, show it to the person, and ask them to write it to that number from their own WhatsApp phone.
3. Find their message with `GET /v1/messages`: the inbound message whose text is exactly that code. Its `sender.id` is the person's phone, and its `recipient.id` is the `meta_phone_number_id` of the number it arrived on. Reply only to that message, from that number. Stop if no message has the code, if more than one sender wrote it, or if `sender.id` is empty. Other customers write to the same number: never print or read out their messages.
4. Dry-run the reply with the `Tyxter-Dry-Run: true` header. `result: "would_succeed"` means the real send would be accepted. An error is the one the real send would get: fix it, or give the person the step only they can do, then dry-run again.
5. Show the person the number it goes from, their phone with the middle digits hidden, and the exact text. Say that a real send can be charged. Send without the header only after they say yes, with an `Idempotency-Key`. Reuse that key only to retry the same send.
6. Keep `id` and `trace_id`. Read `GET /v1/messages/{id}` until its status is `delivered`, `read` or `failed`, and ask the person whether it arrived.

To write first instead of replying, send an approved template: replace `message` in steps 4 and 5 with the template, and skip steps 2 and 3. Take the recipient's number from the person, confirm that the recipient opted in, and repeat the full number to the person in step 5 before their yes. The script below only replies to a code: write this request yourself.

| `error.code` of the dry run       | Next step                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------ |
| `service_window_required`         | The code is more than 24 hours old: make a new one and ask again.              |
| `sender_phone_number_unavailable` | The number is not active or not linked to Meta: go back to step 1.             |
| `kyc_required`                    | The person submits the business identity at https://tyxter.com/kyc.            |
| `credit_balance_exhausted`        | The person adds credit in the dashboard, under Billing.                        |
| `contact_opted_out`               | The recipient asked for no more messages. Do not send, and do not work around. |

When the Tyxter MCP tools are connected, `send_message` takes `dry_run: true` and returns the same result.

## API commands

Steps 1 and 2: make a code and show it with the numbers the person can write to.

```bash
export TYXTER_API_BASE_URL="${TYXTER_API_BASE_URL:-https://api.tyxter.com}"
: "${TYXTER_API_KEY:?Load a production API key into your environment}"

curl -sS "$TYXTER_API_BASE_URL/v1/phone-numbers?status=active" \
  -H "Authorization: Bearer $TYXTER_API_KEY" |
  node -e 'let s="";process.stdin.on("data",(d)=>(s+=d)).on("end",()=>{
    if(!process.env.TYXTER_API_KEY.startsWith("tx_live_")) throw new Error("Use a production key: a sandbox key reaches no phone.");
    const body=JSON.parse(s);
    if(body.error) throw new Error(body.error.code+": "+body.error.message);
    const ready=body.data.filter((n)=>n.meta_phone_number_id);
    if(!ready.length) throw new Error("No connected number. Give the person the link of step 1.");
    for(const n of ready) console.log(n.phone);
  })'
echo "Code: TX-$(openssl rand -hex 3)"
```

Steps 3 and 4: after the person says they wrote the code, find their message and dry-run the reply.

```bash
export TYXTER_TEST_CODE="TX-..." # the code you showed the person
export TYXTER_TEXT="Hello from Tyxter."

cat > tyxter-test-message.mjs <<'NODE'
// node tyxter-test-message.mjs        dry run
// node tyxter-test-message.mjs send   real send, only after the person says yes
const base = process.env.TYXTER_API_BASE_URL ?? 'https://api.tyxter.com';
const { TYXTER_TEST_CODE: code, TYXTER_TEXT: text } = process.env;
if (!code || !text) throw new Error('Set TYXTER_TEST_CODE and TYXTER_TEXT in this shell.');
const auth = { authorization: `Bearer ${process.env.TYXTER_API_KEY}` };
async function call(path, init = {}) {
  const res = await fetch(base + path, { ...init, headers: { ...auth, ...init.headers } });
  const body = await res.json();
  if (!res.ok) throw new Error(`${res.status} ${body.error?.code}: ${body.error?.message}`);
  return body;
}
const inbox = await call('/v1/messages?direction=inbound&include=payload&limit=100');
const mine = inbox.data.filter((m) => m.payload?.text?.body === code);
const people = new Set(mine.map((m) => m.sender.id));
if (!mine.length) throw new Error('No message with the code yet: ask the person to write it.');
if (people.size > 1 || people.has('')) throw new Error('The code does not name one phone: make a new code.');
const numbers = await call('/v1/phone-numbers?status=active');
const sender = numbers.data.find((n) => n.meta_phone_number_id === mine[0].recipient.id);
if (!sender) throw new Error('The message arrived on a number that is not active.');

const real = process.argv[2] === 'send';
const answer = await call('/v1/messages', {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    'idempotency-key': `test-message-${code}`,
    ...(real ? {} : { 'tyxter-dry-run': 'true' }),
  },
  body: JSON.stringify({
    channel: 'whatsapp',
    sender: { type: 'whatsapp_phone_number', id: sender.id },
    recipient: { type: 'phone_e164', id: mine[0].sender.id },
    message: { type: 'text', text: { body: text } },
  }),
});
const { result, dry_run_reason, id, status, trace_id } = answer;
console.log({ object: answer.object, result, dry_run_reason, id, status, trace_id });
NODE
node tyxter-test-message.mjs
```

Steps 5 and 6: after the person says yes, send it and read its status.

```bash
node tyxter-test-message.mjs send

export TYXTER_MESSAGE_ID="..." # the id the send printed
curl -sS "$TYXTER_API_BASE_URL/v1/messages/$TYXTER_MESSAGE_ID" \
  -H "Authorization: Bearer $TYXTER_API_KEY" |
  node -e 'let s="";process.stdin.on("data",(d)=>(s+=d)).on("end",()=>{
    const m=JSON.parse(s);
    console.log(m.error?.code ?? m.status, (m.events??[]).map((e)=>e.type+" "+e.created_at));
  })'
```

A real send that answers `object: "dry_run"` with a `dry_run_reason` used a key that only checks requests. Nothing was sent: the person needs a production key.

## Completion criteria

- The dry run answered `would_succeed`, or the person has the one step that is missing.
- A real send happened only after the person said yes, and only to the phone that wrote the code or, for a template, to the number the person confirmed.
- The report gives the message id, the trace id and the last status read. `accepted` is not `delivered`.
- No key, full phone number or other customer's message appears in the conversation, logs or committed files.
