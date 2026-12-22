---
name: test-sandbox-webhooks
description: Use when a user needs to test Tyxter webhooks against a local app, run the CLI listener, or generate a reusable Docker Compose setup.
---

# Test Webhooks Against a Local App

Use Tyxter CLI as the customer would: an API key, a local app webhook
URL, and signed forwarded events. Do not ask the user to register a normal
dashboard webhook endpoint for this local flow.

Canonical CLI repo: `https://github.com/tyxter/tyxter-cli`.
Published image: `ghcr.io/tyxter/tyxter-cli:latest`.

## Registered HTTPS endpoint versus local listener

For an already registered public HTTPS endpoint, the preferred receiver-readiness
probe is the empty, idempotent `POST /v1/webhook-endpoints/{id}/test` request.
It stores one signed `webhook.test` delivery; retain `webhook_event_id` and read
`GET /v1/webhook-events/{id}` for the terminal result and first-attempt evidence.
The route is endpoint-scoped at five requests per minute, ignores subscriptions,
and never retries a failed test. Repair and PATCH a disabled endpoint to
`status: active` before making a fresh probe. If it answers `dry_run_unsupported`,
the key only checks requests: use a production key for the probe.

This does not replace the CLI workflow below. Use the CLI when the app is local
or container-bound, when it needs localhost forwarding, or when the objective is
to validate the listener itself. That flow needs no normal dashboard webhook
endpoint.

## Safety Rules

- The key decides the command, and needs `webhooks:read` and `phone_numbers:read`:
  - `tx_sandbox_`: the workflow below. The simulation also needs `sandbox:write`.
  - `tx_live_`: use only
    `npx @tyxter/cli listen prod --events message.received --forward-to <url>`. It stops by
    itself after five minutes, forwards real customers' messages, and has no `doctor` and no
    simulation. Follow steps 1 and 3, then the real message in step 6.
- A sandbox key may read production: every one does from January 19, 2027 (12:00 UTC), and
  some do earlier. The listener says so on stderr before it forwards the first production
  event, and step 6 shows it too. What arrives is then customer data: report event ids and
  trace ids, never names, phone numbers or message text.
- Before production events reach the app, turn off anything in it that replies to customers or
  changes their data.
- Never commit API keys, webhook secrets, dashboard cookies, or received payloads.
- Prefer env files named like `.env.tyxter-cli`; add only `.example` files to git.
- Treat `TYXTER_WEBHOOK_SECRET` as a local test secret shared by the CLI and the app verifier.

## Workflow

1. Identify the app under test.
   - Find the dev command, package manager, port, and webhook route.
   - Find the webhook secret env var, raw-body handling, and event-type dispatch.
   - If any of these cannot be inferred safely, ask one concise question.

2. Choose the CLI mode.
   - Prefer npm with Node 22.12+: `npx @tyxter/cli --help`. No Docker, pnpm,
     or source checkout is needed. Load `TYXTER_API_KEY` from the environment;
     never put its value in command history.
   - In npm mode forward to `http://localhost:<port><path>`. In step 4, start
     `npx @tyxter/cli listen --from-now --events message.received --forward-to <url>`, then use
     `npx @tyxter/cli doctor --forward-to <url>` and `npx @tyxter/cli status`
     in another terminal. Reuse the working directory and ignored `.tyxter-cli/`
     state (or set `TYXTER_CLI_STATE_DIR`). For step 6 use
     `npx @tyxter/cli simulate inbound` with the same arguments, and inspect
     listener output in step 7. Steps 4 and 5 below show the Docker alternative.
   - Pull image: use `ghcr.io/tyxter/tyxter-cli:latest`.
   - Build source: clone `https://github.com/tyxter/tyxter-cli` and use its
     `compose.yaml` or `compose.image.yaml`.
   - If the customer app repo has no compose file and the user wants reusable setup, run the
     bundled script from this skill's `scripts/` directory. It writes
     `compose.tyxter-cli.yaml`: add `-f compose.tyxter-cli.yaml` to every `docker compose`
     command below.

     ```bash
     python3 "${CLAUDE_SKILL_DIR}/scripts/write_listener_compose.py" \
       --app-port 3000 \
       --webhook-path /webhooks/tyxter
     ```

     Claude Code expands `${CLAUDE_SKILL_DIR}` to this skill's installed directory.
     In Codex, use the absolute directory containing the loaded `SKILL.md` instead.
     In a Messaging checkout it is `plugin/skills/test-sandbox-webhooks`; in a plugin
     checkout it is `skills/test-sandbox-webhooks`. An API-served `SKILL.md` has no
     bundled script: use a plugin or repository checkout for this setup.

     Then copy `.env.tyxter-cli.example` to `.env.tyxter-cli` and set the sandbox key.

3. Start the app with a known local signing secret.
   - Prefer
     `TYXTER_WEBHOOK_SECRET=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef`
     for repeatable tests (real signing secrets are 64-char hex, no prefix).
   - The CLI and app must use the same value.
   - For a Docker CLI calling a host app, set:
     `TYXTER_WEBHOOK_FORWARD_URL=http://host.docker.internal:<port><path>`.

4. Learn what the key reads, then start the listener. With the listener stopped, run the
   simulation of step 6 once. `dry_run_unsupported` means that the key reads production: before
   you start the listener, tell the person that the app will receive what real customers write,
   and set `TYXTER_WEBHOOK_EVENTS=message.received` (npm: `--events message.received`).

   ```bash
   docker compose up -d
   ```

   For a source build:

   ```bash
   docker compose -f compose.yaml up -d --build
   ```

5. Run preflight checks.

   ```bash
   docker compose run --rm tyxter-cli status
   docker compose run --rm tyxter-cli doctor
   ```

   If `doctor` fails only because the app rejects the diagnostic event type,
   note that clearly and continue with step 6.

6. Fire a webhook. With a key that simulates, send a simulated message.

   ```bash
   docker compose run --rm tyxter-cli simulate inbound \
     --from +15551230000 \
     --to +15557650000 \
     --body "Tyxter sandbox webhook smoke"
   ```

   Use `tour` instead when you need to checkpoint old events before creating
   the test event.

   If the command answers `dry_run_unsupported`, the key reads production and nothing can be
   simulated. Get a real message instead:

   - Find the connected number with the same key. You need one whose `status` is
     `active` and that has a `meta_phone_number_id`:

     ```bash
     curl -sS "${TYXTER_API_URL:-https://api.tyxter.com}/v1/phone-numbers" \
       -H "Authorization: Bearer $TYXTER_API_KEY"
     ```

     If there is none, give the person
     `https://tyxter.com/connect-whatsapp?organization_id={organization.id}&project_id={project.id}`
     with the ids from `GET /v1/account`, say that
     connecting a WhatsApp number is the one step you cannot do for them, and wait.
   - If the listener runs without `--events message.received`, restart it with that filter and
     `--from-now`.
   - Ask the person to send one WhatsApp message from their own phone to that number, with a
     short text you choose, such as `tyxter test 4821`. Search what the app stored for that
     text and print only the ids of the match. Other customers can write to the same number:
     never print or read out the rest.
   - Say in the same request that the app will also store what other customers write while the
     test runs. Stop the listener as soon as the person's message has arrived.
   - Do not send a message to yourself through the API. A `tx_live_` key does not bring the
     simulation back.

7. Verify evidence from both sides.
   - CLI: `docker compose logs --tail=80 tyxter-cli`.
   - App: route logs, test assertion, database row, queue job, or UI state.
   - Correlate by `message_id`, `trace_id`, and webhook id.
   - Confirm the app returned `2xx` only after signature verification and durable handling.
   - Stop the listener when the test ends (`docker compose down`). One left running with a sandbox
     key forwards real customers' messages from January 19, 2027 (12:00 UTC).

8. Make it reusable when asked to "set up tests".
   - Add a script such as `scripts/tyxter-sandbox-webhook-smoke`.
   - Add a package script only if the repo already uses that pattern. Do not schedule the
     listener or run it in CI: from January 19, 2027 (12:00 UTC) the simulation is refused and the
     listener forwards production events.
   - Keep required env vars explicit: `TYXTER_API_KEY`, `TYXTER_WEBHOOK_FORWARD_URL`, `TYXTER_WEBHOOK_SECRET`.
   - Do not bake customer-specific phone numbers, API keys, or secrets into committed files.

## Completion Criteria

- The app is running and reachable by the CLI process.
- `status` prints a persisted local signing secret and cursor.
- `doctor` passes, or any diagnostic-only failure is explained and a real event succeeds.
- A simulated event, or the person's real message when the key reads production, is forwarded to the app.
- The final report includes exact commands run, event identifiers, verification evidence, and any files changed.
