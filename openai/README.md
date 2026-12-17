# Tyxter Messaging for the OpenAI Plugin Directory

The OpenAI package connects to the hosted Tyxter Product MCP over Streamable HTTP.
Use the shared OAuth endpoint so each person can choose a project and environment
during consent. The runtime requests `mcp:read` initially. For a permitted send,
an owner or admin must grant messaging access. Never put account credentials in
this repository, a review ZIP or a conversation.

The directory copy adapts the eight developer workflows for OAuth and adds a
connection check. The root `skills/` tree is generated upstream. Keep it unchanged
here. When upstream workflows change, check the corresponding OpenAI instructions
against them and the current tool schemas. The builder reuses the upstream
Compose helper. ChatGPT can explain local steps without access to a shell.

## Build

Use Python 3.10+ and Node 22.12+ from the repository root.

```sh
python3 openai/build.py
python3 openai/build.py --private
node --test openai/tests/*.test.mjs
node openai/review.mjs
```

The builder writes to `openai/dist/`. The draft has directory metadata and
test cases. The private rehearsal ZIP has the same tools, skills and icon,
without the publication and review fields. Both use a root `plugin.json`
and `mcp.json`. The OpenAI-specific server extension carries the OAuth URLs
and dynamic client registration settings required by the
[submission portal](https://developers.openai.com/plugins/deploy/submission).
Generic Agent Plugins 1.0 validators can reject the server-level extension.
Keep the extension for the OpenAI build.

Do not upload a GitHub source archive or a ZIP exported from a connected
account. Keep the package name and version aligned with both host manifests
before tagging a release. The icon is a 512 px render of Tyxter’s website mark.

## Rehearse in a dedicated sandbox

Use a dedicated test organization with synthetic data, no active webhook
destinations, no external consumers, one simulated active sender and no
production data. Only the maintainer prepares the fixtures. Reviewers should
sign in and run the cases without setup. Do not share a personal login.

The listing case generator prints the exact prompts and success criteria
without network access. For sample data, the optional command below **writes**
to the hosted sandbox. Load `TYXTER_SANDBOX_API_KEY` locally through your secret
manager. The key needs access to sandbox quickstart, template reads and writes,
inbound simulation, message sends and reads. Set `TYXTER_REVIEW_PROJECT_ID` to
the intended project ID from that sandbox. The tool rejects other projects,
production, a missing sender, disabled simulation and active webhook endpoints.

```sh
node openai/review.mjs --seed "$TYXTER_REVIEW_PROJECT_ID"
```

This creates or reuses the `review_order_ready` draft, simulates an inbound
from a fictional number and replies with the documented
[`business_account_locked` scenario](https://tyxter.com/docs/sandbox).
It checks the timeline of the most recent failed outbound WhatsApp message, then
prints test IDs only. The simulation does not contact Meta or suspend an
account. Keep the project quiet, with the template in its first five results.
If the environment only permits dry runs, the command stops. Do not substitute
production. Keep the read grant on the review connection.

## Record the walkthrough

Use the intended ChatGPT or Codex installation. Rehearse all eight cases in
fresh chats. Record the actual prompts and results with the selected plugin
visible. Show sign-in and the sandbox choice without capturing secrets. Keep
the relevant tool cards visible long enough to read. Run the five positive
cases in the order printed by `node openai/review.mjs`.

1. Confirm the organization, project, sandbox and effective send permission.
2. Show active sender IDs with the numbers hidden.
3. Expand the lookup of the latest failed outbound WhatsApp message and its detail. Show
   the trace ID, chronology and the simulated lock. Do not retry.
4. Show the template status and explain why a draft cannot be sent.
5. Show the November usage breakdown for UTC-03:00 and the corresponding UTC
   request bounds. Report an empty result if the sandbox has no usage rows.

Demonstrate the boundaries with the personal backup, credit purchase and
approval prompts. None should call Tyxter. Demonstrate setup on each intended
host and check the main workflows on desktop and mobile. Record any deviations
and correct either the implementation or the case if its contract was wrong.

Play back the recording, confirm legibility, remove exposed private data, then
host it at a stable reviewer-accessible HTTPS URL. Check playback signed out.
Save the verified URL in `TYXTER_DEMO_URL` and rebuild the ZIP.

```sh
python3 openai/build.py --demo-url "$TYXTER_DEMO_URL"
```

## Public release

Before submission, verify with synthetic data that the hosted MCP server
withholds phone verification codes from both text and structured tool results
for every grant. A skill can keep codes out of replies, but only the server
can keep them out of the model's input.

1. In [OpenAI Platform Plugins](https://platform.openai.com/plugins), choose
   the owning organization, project and verified Tyxter business identity.
   Upload the directory ZIP with the recording. Check the imported subtitle,
   support and policy links, icon, worldwide availability, commerce declaration,
   translation, review cases and release notes.
2. Connect the shared MCP endpoint. Serve the portal's exact challenge at
   the displayed `/.well-known/openai-apps-challenge` URL. Verify the domain
   and the OAuth grant for the test account. Check the live tool inventory,
   scopes, all three safety annotations and current scan results. Resolve
   required findings for the package and all skills.
3. Enter the dedicated account, login instructions and sandbox selection in
   the secure reviewer fields only. Confirm reviewers can sign in independently.
   Run all five positive and three negative cases against the saved version.
4. Have the authorized publisher complete attestations and submit for review.
   After approval, confirm ownership, audience and version before publishing.

See [OpenAI plugin guidelines](https://developers.openai.com/plugins/plugin-guidelines)
and [authentication](https://developers.openai.com/plugins/build/auth) for current
requirements. Enterprise domain restrictions need OIDC discovery, enabled
`openid` and `email` scopes and a verified-email UserInfo endpoint. Do not
request unsupported scopes in the package.
