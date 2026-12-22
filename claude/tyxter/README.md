# Tyxter

Find out why a WhatsApp Business message failed, see which templates are approved, or check messaging costs by destination. You can also draft a template, check a message without sending it, plan a first reply and troubleshoot webhook delivery.

## Connect your account

Choose **Connect** next to Tyxter. Sign in to Tyxter, select one project and environment, and review the permissions. Start by asking “Which project am I connected to, and can I send messages?” Account tools use OAuth at [Tyxter](https://api.tyxter.com/mcp). Never paste passwords, API keys or verification codes into chat.

Choose Production to send real messages. Any supported write can be checked first without performing it.

If the Sandbox consent page says **Checks only**, reads use real production data, supported writes are only checked and feedback is real. The account tool reports Production in this mode. From January 19, 2027 (12:00 UTC) a Sandbox connection works this way when its sign-in screen said so. Any other Sandbox connection simulates messages that reach no phone.

## Try it

- “Why did my last outbound WhatsApp message fail? Show the timeline and trace ID. Do not retry it.”
- “Draft a Portuguese order pickup notification with one sample order number.”
- “Break down last month's usage by destination country in my local timezone.”
- “Show me how to test my webhook receiver with a signed event and a duplicate.”

A new connection cannot send messages. The test message workflow requires permission, checks the message first and asks for confirmation before it sends to your own phone. Production sends reach real recipients and incur charges. Template drafts and developer guidance need no account access. The SDK and webhook guides explain steps for your own application. This bundle installs no local software or background process.

## What the Tyxter tools can do in your account

Connecting adds Tyxter's account tools. A new connection can read your account, ask Meta to check a number, send feedback to Tyxter and ask for more access. Messaging, projects and phone numbers each need their own permission, which an owner or admin approves in Tyxter.

With the messaging permission, the tools can:

- **Send a WhatsApp message**, or **start or resume a broadcast** to the recipients you choose. In production these reach real people, can cost money and can't be unsent.
- **Pause or cancel a broadcast.** A cancelled broadcast can't be resumed.

With the projects permission, they can **create a project**.

With the phone numbers permission, they can:

- **Cancel the renewal of a number rented from Tyxter.** This can't be undone. The number is released at the end of the month.
- **Disconnect a number from Meta.** WhatsApp stops working on it in Tyxter until you connect it again. A rented number stays rented and billed.
- **Import a number from your own Salvy account, refresh the saved list and register the number with Meta.** Registering a number that is already active can interrupt its messages.
- **Create a link for connecting a Salvy account.** An owner or admin enters the key in Tyxter, not in chat.

A request for more access changes nothing until an owner or admin approves it.

## Data and support

The connector sends tool arguments to Tyxter and returns results for the authorized project. These can include recipient and sender details, message content, delivery history, templates and usage. A send can pass the destination and message to the channel provider. The skills use no separate data store. Tyxter applies its [retention policy](https://tyxter.com/docs/data-retention) to account data.

[Privacy](https://tyxter.com/privacy-policy) · [Terms](https://tyxter.com/terms-of-service) · [Support](https://tyxter.com/contact)
