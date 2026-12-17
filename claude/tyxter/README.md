# Tyxter

Find out why a WhatsApp Business message failed, see which templates are approved, or check messaging costs by destination. You can also draft a template, plan a first sandbox reply and troubleshoot webhook delivery with synthetic examples.

## Connect your account

Choose **Connect** next to Tyxter. Sign in to Tyxter, select one project and environment, and review the permissions. Start by asking “Which project am I connected to, and can I send messages?” Account tools use OAuth at [Tyxter](https://api.tyxter.com/mcp). Never paste passwords, API keys or verification codes into chat.

If the Sandbox consent page says **Checks only**, reads use real production data. Supported writes are simulated and feedback is real. The account tool reports Production in this mode. For an isolated test, use a project containing only synthetic data and confirm the effective environment before continuing.

## Try it

- “Why did my last outbound WhatsApp message fail? Show the timeline and trace ID. Do not retry it.”
- “Draft a Portuguese order pickup notification with one sample order number.”
- “Break down last month's usage by destination country in my local timezone.”
- “Show me how to test my webhook receiver with a signed event and a duplicate.”

A new connection cannot send messages. The sandbox workflow requires permission and confirmation before a test send. Production sends can reach real recipients and incur charges. Template drafts and developer guidance need no account access. The SDK and webhook guides explain steps for your own application. This bundle installs no local software or background process.

## Data and support

The connector sends tool arguments to Tyxter and returns results for the authorized project. These can include recipient and sender details, message content, delivery history, templates and usage. A send can pass the destination and message to the channel provider. The skills use no separate data store. Tyxter applies its [retention policy](https://tyxter.com/docs/data-retention) to account data.

[Privacy](https://tyxter.com/privacy-policy) · [Terms](https://tyxter.com/terms-of-service) · [Support](https://tyxter.com/contact)
