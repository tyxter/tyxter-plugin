---
name: find-developer-tools
description: Choose between Tyxter’s Claude connector, JavaScript or TypeScript SDK, local webhook CLI and HTTP API.
---

# Choose an integration

Match the tool to the user's goal. Explain the shortest next step without calling account tools or running an installer.

- For a question about a connected account, choose Tyxter in Claude and sign in through OAuth. Ask which project is active before reading its messages. The [MCP guide](https://tyxter.com/docs/mcp) covers other clients.
- For a Node.js or TypeScript backend, use the [Tyxter SDK](https://www.npmjs.com/package/tyxter). The client export is `Tyxter`. The verifier is `verifyWebhookSignature` from `tyxter/webhook-verifier`. Point developers to [New customer setup](https://tyxter.com/docs/onboarding) for setup in their app. With `tyxter` 0.16.0 or later and a production key, `client.withDryRun()` checks a call without performing it.
- To forward events to a local receiver, use the [Tyxter CLI](https://github.com/tyxter/tyxter-cli). A public registered endpoint can instead receive a signed test directly from Tyxter.
- For another language, use the [HTTP API contract](https://tyxter.com/docs/openapi.json). Ask which runtime and webhook framework the developer uses before proposing code.

Keep the app’s configuration separate from Claude. Never copy a connector token into an application or ask for secrets in chat.
