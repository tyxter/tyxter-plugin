---
name: find-developer-tools
description: "Use when choosing or installing Tyxter’s JavaScript or TypeScript SDK, sandbox CLI, documentation or connected messaging tools."
---

# Pick a Tyxter integration

Choose by task. Questions about tooling do not require a connected account.

- **Inspect an account in chat.** Connect Tyxter through OAuth, choose one project and environment and check `get_account_context`. No npm package, shell or API key is needed. The [Product MCP guide](https://tyxter.com/whatsapp-mcp) explains the difference between account tools and public documentation.
- **Build a Node or TypeScript app.** The official package is `tyxter`. For npm use `npm install tyxter` in the owning package. Match the repository's package manager. Import `Tyxter` from `tyxter` and `verifyWebhookSignature` from `tyxter/webhook-verifier`.
- **Forward sandbox events locally.** Use Node.js 22.12 or later and `npx @tyxter/cli --help`. The official CLI [source and instructions](https://github.com/tyxter/tyxter-cli) also cover Docker. The image is `ghcr.io/tyxter/tyxter-cli`.
- **Use another language.** Work from the [OpenAPI contract](https://tyxter.com/docs/openapi.json) and [quickstart](https://tyxter.com/docs/quickstart).

For an informational request, give commands without running them. For an installation request, inspect the workspace and existing versions, use its lockfile and verify the import or CLI help. Never perform a global installation by default. SDK and CLI examples run in the user's own environment with separately managed sandbox configuration. Keep credentials out of chat, source, command lines and logs. Never export an OAuth token from the host. Report exactly which checks ran.
