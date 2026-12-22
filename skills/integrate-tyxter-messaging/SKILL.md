---
name: integrate-tyxter-messaging
description: Integrate Tyxter Messaging into an existing repository by installing the official JavaScript/TypeScript SDK, connecting a WhatsApp number, obtaining a human-approved production API key, dry-running the first send before making it, adding verified webhooks, and handling stable errors and idempotency.
---

# Integrate Tyxter Messaging

Work inside the customer's repository. Leave it with a first send the person
saw arrive and a verified webhook boundary. Do every step your key allows, and
give the person one link for each step only they can do. Do not put credentials
in source code, command history, logs, or committed files.

Check each write with a dry run before you make it. A dry run runs the checks
of the real call on the real account and sends nothing. A real send reaches a
real phone and can be charged: make it only after the person says yes.

## 1. Inspect the repository and install the SDK

1. Find the application package that will own messaging, its runtime, server
   framework, existing environment-file convention, and package manager.
2. Select the package manager from the repository's `packageManager` field or
   lockfile. Do not create a second lockfile.
3. Install `tyxter` in that application package. `withDryRun()` needs 0.16.0 or
   later:

       pnpm add tyxter@latest
       npm install tyxter@latest
       yarn add tyxter@latest
       bun add tyxter@latest

   Run only the command that matches the repository. If the repository has no
   JavaScript/TypeScript runtime, ask before adding a Node 20+ integration
   package instead of silently introducing another ecosystem.

## 2. Connect a WhatsApp number

Only the person can connect the number. Give them
https://tyxter.com/connect-whatsapp: an owner or admin of the Tyxter
organization signs in with Meta, chooses or creates the WhatsApp Business
account, and adds a payment method at Meta. Go on with step 3 while they do it.

## 3. Obtain a production key through device authorization

The calls below write the device code to `.tyxter-device-code` and the key to
the repository's ignored env file, `.env` here. Before the first call, run
`git check-ignore .env .tyxter-device-code`: it prints a name only when git
ignores that file. Add a missing name to `.gitignore` and check again. If it is
still missing, git tracks that file: use another name that the check prints.
Never write either secret to a file the check does not print.

Use the SDK's unauthenticated `TyxterBootstrap` client. It maps to
`POST /v1/agent-api-key-device-authorizations` and
`POST /v1/agent-api-key-device-authorizations/token`. Run the two calls as
separate commands, so the first returns at once with the link:

    import { writeFileSync } from 'node:fs';
    import { TyxterBootstrap } from 'tyxter';

    const authorization = await new TyxterBootstrap().agentApiKeyDeviceAuthorizations.create({
      client_name: 'Messaging integration for <repository-name>',
      environment: 'production',
      scopes: [
        'messages:send',
        'messages:read',
        'phone_numbers:read',
        'provider_connections:read',
        'templates:read',
        'webhooks:write',
        'webhooks:read',
      ],
    });
    // The device code is a secret the second call needs: keep it out of the conversation.
    writeFileSync('.tyxter-device-code', authorization.device_code, { mode: 0o600 });
    // Show this link to the person.
    console.info(authorization.verification_uri_complete);

An owner or admin approves the link within 15 minutes: they read what the key
may do, choose the project, and create the key. When the person says it is
approved, collect it:

    import { appendFileSync, readFileSync, rmSync } from 'node:fs';
    import { TyxterBootstrap } from 'tyxter';

    const token = await new TyxterBootstrap().agentApiKeyDeviceAuthorizations.token({
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      device_code: readFileSync('.tyxter-device-code', 'utf8'),
    });
    if (token.status === 'pending') {
      console.info('Not approved yet.');
    } else {
      // Keep the key out of version control and out of the conversation.
      appendFileSync('.env', `TYXTER_API_KEY=${token.api_key.secret}\n`, { mode: 0o600 });
      rmSync('.tyxter-device-code');
      console.info(`Key stored. It expires at ${token.api_key.expires_at}.`);
    }

While the call answers `pending`, wait at least 30 seconds before the next one.
On `authorization_denied`, ask the person what to change. On
`device_code_expired`, start again. Never ask the person to paste a key into
the conversation. The key starts with `tx_live_` and expires, so tell the
person the date. For a key that does not expire, they create one in the
dashboard and paste its secret into the file you name.

Add only blank `TYXTER_API_KEY=` and `TYXTER_WEBHOOK_SECRET=` placeholders to
the repository's example env file. Use `https://api.tyxter.com` as the API base
unless the repository already has a `TYXTER_API_BASE_URL` override: then pass it
as `baseUrl` to `TyxterBootstrap` and `Tyxter`.

## 4. Check what is ready

Read `GET /v1/account` for the project, then:

- `GET /v1/provider-connections/status`: ready when `channels.whatsapp.ready` is
  `true`.
- `GET /v1/phone-numbers`: ready when a number has `status` `active` and a
  `meta_phone_number_id`.

Tell the person in one short list what is ready and what is missing. When no
number is ready, give them
`https://tyxter.com/connect-whatsapp?organization_id={organization.id}&project_id={project.id}`
with the ids from `GET /v1/account`, so the number joins the project of this
key, and wait. Never invent sender ids.

## 5. Dry-run the first send

WhatsApp free-form text needs a customer message first, within the last 24
hours. Make a new code for each attempt, such as `TX-` followed by the output of
`openssl rand -hex 3`. Show it to the person and ask them to write it to the
business number from their own WhatsApp phone. Pass it to this script as
`TYXTER_TEST_CODE`:

    import { Tyxter } from 'tyxter';

    const apiKey = process.env.TYXTER_API_KEY;
    if (!apiKey) throw new Error('TYXTER_API_KEY is required');
    const tyxter = new Tyxter({ apiKey });

    const code = process.env.TYXTER_TEST_CODE; // the new code you showed the person
    if (!code) throw new Error('TYXTER_TEST_CODE is required: make a new code first.');
    const inbox = await tyxter.messages.list({ direction: 'inbound', include: 'payload', limit: 100 });
    const [match, ...others] = inbox.data.filter(
      (message) => (message.payload as { text?: { body?: string } } | null)?.text?.body === code,
    );
    if (!match) throw new Error(`No message with ${code}: ask the person to write it first.`);
    if ([match, ...others].some((message) => !message.sender.id)) {
      throw new Error(`WhatsApp hid the phone: ask for ${code} from a phone that shows its number.`);
    }
    if (others.some((message) => message.sender.id !== match.sender.id)) {
      throw new Error(`${code} came from more than one sender: make a new code and ask again.`);
    }
    const numbers = await tyxter.phoneNumbers.list({ status: 'active' });
    const sender = numbers.data.find((number) => number.meta_phone_number_id === match.recipient.id);
    if (!sender) throw new Error(`${code} arrived on a number that is not active.`);
    const reply = { from: sender.id, to: match.sender.id, body: 'Tyxter integration check.' };

    const verdict = await tyxter.withDryRun().whatsapp.sendText(reply);
    console.info(verdict.result); // would_succeed

Reply only to the message with the code. Other customers write to the same
number: never print or read out their messages. To write first instead, send an
approved template from `GET /v1/templates`.

`would_succeed` means the real send would be accepted. A send that would be
refused throws the error the real send would get, and its `code` names the
person's next step:

- `kyc_required`: they submit the business identity at https://tyxter.com/kyc.
- `credit_balance_exhausted`: they add credit in the dashboard, under Billing.
- `sender_phone_number_unavailable`: the number is not active or not linked to
  Meta. Go back to step 2.
- `service_window_required`: the code is more than 24 hours old. Make a new one.

## 6. Make it for real

Tell the person what you will send and to which phone, and that it can be
charged. After they say yes, run the same reply without the dry run:

    const message = await tyxter.whatsapp.sendText(reply, { idempotencyKey: `integration-check-${code}` });
    const detail = await tyxter.messages.retrieve(message.id);
    console.info({ message_id: message.id, trace_id: message.trace_id, status: detail.status });

`POST /v1/messages` answers `accepted`. A later read shows `sent`, `delivered`
or `read`, and the reply arrives on the person's phone. `failed` is a failed
proof: report its error. Running the script again with the same code sends
nothing new, because the idempotency key is the same.

## 7. Add a verified webhook receiver

Locate the repository's existing HTTP server and add a webhook route using its
normal routing conventions. Enable that framework's raw-body option before any
JSON parser, scoped to this route when the framework supports it. The SDK
verifier accepts the exact UTF-8 request body as a string:

    import { verifyWebhookSignature } from 'tyxter/webhook-verifier';

    type HeaderValue = string | string[] | undefined;

    function oneHeader(value: HeaderValue): string | undefined {
      return Array.isArray(value) ? value[0] : value;
    }

    function acceptTyxterWebhook(input: {
      headers: Record<string, HeaderValue>;
      rawBody: Buffer;
      secret: string;
    }) {
      const webhookId = oneHeader(input.headers['tyxter-webhook-id']);
      const timestamp = oneHeader(input.headers['tyxter-webhook-timestamp']);
      const signature = oneHeader(input.headers['tyxter-webhook-signature']);
      if (!webhookId || !timestamp || !signature) {
        return { status: 400 as const };
      }
      const rawBody = input.rawBody.toString('utf8');
      const valid = verifyWebhookSignature({
        secret: input.secret,
        timestamp,
        signature,
        rawBody,
      });
      if (!valid) return { status: 401 as const };
      return {
        status: 200 as const,
        webhookId,
        event: JSON.parse(rawBody) as unknown,
      };
    }

Normalize the framework's header keys to lowercase before this adapter. Reject
missing or invalid signatures before parsing. After verification, insert
`tyxter-webhook-id` into the repository's durable store with a unique
constraint or equivalent atomic insert-if-absent, enqueue or persist the event,
and return a 2xx quickly. If the repository has no durable store, surface that
design decision instead of silently using process memory. Do not hand-roll HMAC
logic and do not verify a parsed or re-serialized JSON body.

For a local receiver, forward real events with the official CLI from npm, with
Node.js 22.12+. Docker, a clone, a dashboard endpoint and a public tunnel are
unnecessary:

    npx @tyxter/cli listen prod --events message.received --forward-to http://localhost:3000/webhooks/tyxter

`listen prod` takes the production key and stops by itself after five minutes.
Load `TYXTER_API_KEY` from the ignored env file and share one local
`TYXTER_WEBHOOK_SECRET` between the CLI and the receiver through the
environment. Keep credentials out of command arguments. Adjust the URL to the
real local route. Then ask the person to write a new code to the number, and
require a verified 2xx at the receiver for it. The receiver also gets what other
customers write in that time: say so before you start it, turn off anything in
the receiver that replies to customers or changes their data, and stop the
listener once the code arrives. Keep `.tyxter-cli/` ignored by git. Source: https://github.com/tyxter/tyxter-cli.

When the receiver has a human-approved public HTTPS URL, register the minimum
subscription through `POST /v1/webhook-endpoints` with the exact SDK shape
below. Add further published event types only when the application handles them:

    import { randomUUID } from 'node:crypto';

    const endpoint = await tyxter.webhookEndpoints.create(
      {
        url: approvedPublicHttpsUrl,
        description: 'Integration receiver',
        subscribed_events: ['message.received'],
      },
      { idempotencyKey: randomUUID() },
    );

Store the one-time `endpoint.signing_secret` as `TYXTER_WEBHOOK_SECRET` in
the ignored secret store. Restart the receiver so it validates that both env
values are present at startup. Ask the person to write once more and confirm the
registered receiver returns 2xx.

For the tamper proof, capture that request's raw body and three headers only in
memory in a test/diagnostic run. Replay them immediately through the handler and
require 2xx; change one byte of the body while keeping the same headers and
require 401. Do not commit the capture, secret, or phone data. If no public
HTTPS URL has been approved, finish the receiver and focused local tests but
report endpoint registration as pending; do not invent or publish a tunnel.

## 8. Handle the public contract explicitly

- Supply an idempotency key on every SDK write that accepts one. Reuse it only
  for retries of the same logical operation.
- Catch `TyxterApiError` from `tyxter` and branch on its
  stable `code`, never on its human `message`. A safe boundary is
  `error instanceof TyxterApiError`; log only `code`, `requestId`, and
  `traceId`, then apply repository-specific recovery for known codes and
  rethrow unknown ones. Never log credentials, signing secrets, or webhook
  bodies.
- In automated tests, use `tyxter.withDryRun()` or stub `fetch`: a test must
  never send a real message. A `tx_sandbox_` key never sends one either, and from
  January 19, 2027 (12:00 UTC) it only checks requests against production.
- Run the repository's focused tests, typecheck, and lint for the files changed
  by the integration.

## Completion checklist

- The repository uses its existing package manager and env convention.
- No real `TYXTER_API_KEY` or `TYXTER_WEBHOOK_SECRET` is committed.
- The first send was dry-run, then made after the person said yes, and it
  arrived on their phone. If a step only they can do is still open, the report
  names it with its link.
- The receiver uses `verifyWebhookSignature` over the raw body and rejects a
  tampered request.
- Writes carry retry-stable idempotency keys and errors branch on
  `TyxterApiError.code`.
