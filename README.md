# Tyxter for Claude, ChatGPT and Codex

Eight shared skills for the Tyxter Messaging API, Tyxter's WhatsApp Business messaging API.
The OpenAI directory build and Claude connect through OAuth at `https://api.tyxter.com/mcp`.
The GitHub marketplace install for Codex uses a separate native MCP registration with a
project URL and an API key from your environment.

The plugin is beta, version `0.4.1`. Its canonical repository is
[tyxter/tyxter-plugin](https://github.com/tyxter/tyxter-plugin).
Both host manifests describe the same release and skill tree: `.claude-plugin/plugin.json`
and `.codex-plugin/plugin.json`. The catalogs `.claude-plugin/marketplace.json` and
`.agents/plugins/marketplace.json` expose it as `tyxter@tyxter`.

## OpenAI Plugin Directory build

The [OpenAI package](openai/README.md) adds OAuth onboarding and adapts all eight workflows for
ChatGPT and Codex. Choose a project and an environment during sign-in, then ask “Which Tyxter project am I connected to?”
or “Why did my most recent failed WhatsApp message fail?” The initial grant requests read access.
A production send can reach a real person and incur charges. Confirm the target and message before sending.

This is a separate build for directory review. The GitHub marketplace commands below install the
existing host-specific packages. See [support](https://tyxter.com/contact),
[privacy](https://tyxter.com/privacy-policy) and [terms](https://tyxter.com/terms-of-service).

## Claude plugin directory build

Tyxter is listed in Anthropic's plugin directory. The directory follows `main` and publishes a
new version after it passes their checks. The listing is built from
[`claude/tyxter`](claude/tyxter/README.md): the eight shared workflows plus `connect-tyxter`,
which checks the connection, project, effective environment and permissions. That makes nine
skills in the directory bundle. The GitHub installs below keep the eight shared skills.

## Shared skills for GitHub installs

The GitHub packages share eight skills. Each line below quotes the skill's own `description`:

- `/tyxter:create-template`: Use when a user needs to draft, create, estimate, or submit a WhatsApp template through the Tyxter API.
- `/tyxter:debug-failed-delivery`: Use when a Tyxter WhatsApp message fails, stalls, disappears, or needs investigation through status, traces, and webhook attempts.
- `/tyxter:find-developer-tools`: Find and install the official Tyxter Messaging developer tools — the tyxter TypeScript/JavaScript SDK and the tyxter-cli — and how to authenticate them.
- `/tyxter:inspect-billing-usage`: Use when a user needs to reconcile Tyxter usage, investigate charges or billing blocks, or inspect balances, ledger entries, and invoices.
- `/tyxter:integrate-tyxter-messaging`: Integrate Tyxter Messaging into an existing repository by installing the official JavaScript/TypeScript SDK, connecting a WhatsApp number, obtaining a human-approved production API key, dry-running the first send before making it, adding verified webhooks, and handling stable errors and idempotency.
- `/tyxter:send-sandbox-message`: Use when a user needs a first Tyxter WhatsApp send, wants to check a message without sending it, or needs to inspect a test message's delivery.
- `/tyxter:test-sandbox-webhooks`: Use when a user needs to test Tyxter webhooks against a local app, run the CLI listener, or generate a reusable Docker Compose setup.
- `/tyxter:verify-webhook-signature`: Use when a user needs to implement or debug Tyxter webhook HMAC verification, raw-body handling, timestamp checks, or replay protection.

## Install in Codex from GitHub

With a Codex CLI supporting plugin commands:

```bash
codex plugin marketplace add tyxter/tyxter-plugin
codex plugin add tyxter@tyxter
codex plugin list --marketplace tyxter
```

For a local checkout, run `codex plugin marketplace add .` from the repository root, then
`codex plugin add tyxter@tyxter`. Start a new Codex session and request a skill such as
`$integrate-tyxter-messaging`. Both hosts load the same `skills/` directory.

The Codex manifest deliberately declares an empty `mcpServers` object. Installing the plugin
adds skills; it does not register an account MCP connection or consume Claude's configuration.
Copy your exact project/environment MCP URL from the Tyxter dashboard Connections page, MCP tab.
Export `TYXTER_MCP_URL` and a matching `TYXTER_API_KEY` in your shell using your normal secret
management, then register the URL with Codex:

```bash
: "${TYXTER_MCP_URL:?Set your account MCP URL from the dashboard}"
: "${TYXTER_API_KEY:?Load your matching API key into the shell environment}"
codex mcp add tyxter-messaging --url "$TYXTER_MCP_URL" --bearer-token-env-var TYXTER_API_KEY
codex mcp get tyxter-messaging --json
```

The shell expands the URL when you register it. Codex stores that URL and the variable name
`TYXTER_API_KEY`, not the key value. Keep the key exported in the environment that launches
Codex; restart an existing host/session with that environment after changing it. Re-register
the server when you select a different project/environment URL. Inspect any existing
`tyxter-messaging` registration before replacing it.

`codex mcp get` and plugin listings verify configuration and installation. They do not establish
an authenticated connection, a successful Tyxter tool call, or approval in a public plugin
directory. Confirm account access through the host's MCP tools after setup.
For the compatibility packaging layout, see [OpenAI's plugin documentation](https://developers.openai.com/plugins/build/plugins).

## Install in Claude Code

Add the marketplace, then install the plugin:

```bash
claude plugin marketplace add tyxter/tyxter-plugin
claude plugin install tyxter@tyxter
```

The skills appear as `/tyxter:<skill>`, for example `/tyxter:send-sandbox-message`.

To try a local checkout instead, run Claude Code from the checkout with the plugin directory
flag:

```bash
claude --plugin-dir .
```

## Connect Claude to your account

In claude.ai and Cowork, install Tyxter from the plugin directory. The plugin adds the skills.
To get the Tyxter tools, also add your Tyxter MCP URL as a custom connector: name it **Tyxter**
and use `https://api.tyxter.com/mcp`, or a pinned URL from **Connections → MCP**.
In Claude Code, open `/mcp` and select **Tyxter**. An existing connection may keep
the old label `tyxter-messaging`. It still works. Avoid adding a second connection to the same URL.

Sign in to Tyxter, choose a project and review the environment and permissions. Choose
Production to send real messages. Any supported write can be checked first with `dry_run`,
without performing it. When the Sandbox notice says **Checks only**, reads use production data
and supported writes are only checked. Feedback is real. In that mode, `get_account_context`
reports Production. Check the organization, project and scopes before acting. Reconnect to
change targets.

### Upgrading from 0.2

The plugin no longer reads the old URL and API key prompts. Authenticate the new connector
with OAuth. If you already registered a custom Tyxter connector, use just one connection for
the same target to avoid duplicate tools. To keep a connection pinned, use the URL from
**Connections → MCP** as a separate server, for example
`https://api.tyxter.com/mcp/p/<project>/production`. Pinned URLs still accept OAuth or matching
API keys. Existing keys remain valid until revoked. Leave the connector disconnected if you
only need the skills.

## API credentials for GitHub installs

The OAuth connection only covers MCP tools. Skills that call REST directly use the environment
variables listed in each `SKILL.md`. `send-sandbox-message`, `create-template`, `debug-failed-delivery`,
`inspect-billing-usage` and `integrate-tyxter-messaging` call the API at `TYXTER_API_BASE_URL`
with `TYXTER_API_KEY`; set it in the shell that launches Claude Code or Codex. When
`TYXTER_API_BASE_URL` is unset, these skills use `https://api.tyxter.com`.
Load a matching API key into the shell environment; the examples require one explicitly.
For a local Tyxter stack, set `TYXTER_API_BASE_URL=http://localhost:3001` and supply a key
of that stack. `inspect-billing-usage` also requires `TYXTER_USAGE_FROM` and
`TYXTER_USAGE_TO` as ISO 8601 timestamps with offsets.

`test-sandbox-webhooks` does not use
`TYXTER_API_BASE_URL`: its CLI container reads `TYXTER_API_URL` (default
`https://api.tyxter.com`) and `TYXTER_API_KEY` from `.env.tyxter-cli`, the file its bundled
script's template becomes.

Use a production key (`tx_live_`). `send-sandbox-message`, `create-template` and
`integrate-tyxter-messaging` check a call with a dry run first, and make it for real only after
you confirm. `test-sandbox-webhooks` takes either kind of key. A `tx_sandbox_` key never sends a real message, and from January 19, 2027 (12:00 UTC) it
only checks requests. Keep keys in your environment. Do not paste them into the chat.

## What data the plugin sends

The plugin runs no service of its own. For local SDK and CLI workflows, the skills guide
the host to use the Tyxter API you configure (`TYXTER_API_BASE_URL` for the curl and SDK
skills, `TYXTER_API_URL` for the CLI container; the hosted API is `https://api.tyxter.com`) with
your API key, sending what you ask it to send, such as recipient numbers and message and template
content, to the Tyxter account that key belongs to, or to a local Tyxter stack when the base URL
points there. The OpenAI directory build and Claude send tool arguments to Tyxter over OAuth for the project
and environment you approve. The host receives the requested account results, which may include
message metadata, delivery history, template content, sender information or usage. The separate
Codex GitHub setup reads the bearer key from `TYXTER_API_KEY` at runtime.

A few skills also reach other places:

- `find-developer-tools` and `integrate-tyxter-messaging` install `tyxter` from npm, and
  `find-developer-tools` and `test-sandbox-webhooks` use the `ghcr.io/tyxter/tyxter-cli`
  image from GitHub Container Registry. `test-sandbox-webhooks` can instead clone
  `https://github.com/tyxter/tyxter-cli` to build the CLI from source.
- `verify-webhook-signature` computes webhook signatures locally.
- `test-sandbox-webhooks` forwards webhook events from the CLI to the app URL you set. With a
  production key, or a sandbox key that only checks requests, these include the messages of real
  customers. The CLI container reads the URL from `TYXTER_WEBHOOK_FORWARD_URL`.

## Bundled script

`test-sandbox-webhooks` bundles `skills/test-sandbox-webhooks/scripts/write_listener_compose.py`.
By default it writes `compose.tyxter-cli.yaml` and `.env.tyxter-cli.example` into the current
directory.
Claude Code resolves `${CLAUDE_SKILL_DIR}` to the installed skill directory. In Codex,
use the absolute directory containing the loaded `SKILL.md`: the bundled helper lives at
`scripts/write_listener_compose.py` within that directory. Run it with `python3` from the
customer app's directory. Both output files are staged before either is written; an
unwritable destination reports an error without leaving a partial setup during staging.
Existing files require `--force`.

## Upgrade and verify

Refresh your marketplace and reinstall/update the plugin, then start a new host session:

```bash
codex plugin marketplace upgrade tyxter
codex plugin add tyxter@tyxter
claude plugin marketplace update tyxter
claude plugin update tyxter@tyxter
```

Use the commands for your host, including for an existing Claude installation registered
from the repository's previous URL. Keep your selected account MCP URL and secret environment
configuration when upgrading. Plugin installation does not prove account authentication.
For a local checkout, register its
path instead of the remote repository.

Maintainers can validate Claude's manifests locally:

```bash
claude plugin validate --strict .claude-plugin/plugin.json --json
claude plugin validate --strict .claude-plugin/marketplace.json --json
```

Local validation and isolated host installs cover package parsing, discovery, cached skills,
and MCP configuration. Public directory submissions and authenticated customer tool calls are
separate checks.

## Releases

Before merging this OAuth migration, verify that the public API serves the product MCP at
`/mcp` and a fresh Claude connection completes consent and reads account context.

Pushes to `main` and pull requests validate the manifests and run the release and helper tests.
A pushed `v*` tag runs the same validation, then creates a GitHub release with generated notes.
The tag must exactly match `v<version>` in both host manifests. Plain `X.Y.Z` versions become
latest releases; versions with prerelease or build suffixes become prereleases. Reruns
preserve an existing release.

To release, sync the canonical skills, update both host manifests, the OpenAI manifest and
the README version, then run the checks below.

```bash
node .github/release-metadata.mjs
node --test .github/release.test.mjs openai/tests/*.test.mjs
python3 skills/test-sandbox-webhooks/scripts/write_listener_compose.test.py
python3 openai/build.py
```

Commit and push the reviewed changes, then create and push the matching version tag:

```bash
git tag v0.4.1
git push origin v0.4.1
```

GitHub provides source archives for the tagged revision, containing both host manifests and
the shared skill tree. Marketplace installs continue to use the repository's default branch.

## Generated skills

`skills/` is generated from Tyxter's source repository by its `claude-plugin:sync` command, and
that repository's `claude-plugin:check` command compares this folder with the source byte for
byte. Do not edit `skills/` here. To report a problem with a skill, open an issue in this
repository.

## License

MIT. See `LICENSE`.
