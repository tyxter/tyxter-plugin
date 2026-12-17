---
name: verify-webhook-signature
description: "Use to implement or diagnose Tyxter webhook authentication, raw-body handling, timestamp validation and replay protection."
---

# Verify a webhook before acting

Use local synthetic requests. Never send a signing secret or customer payload to chat or a remote debugging service. The connected MCP account is unnecessary for local verification.

1. Capture the exact UTF-8 body bytes before parsing. Require one unambiguous value for each header: `tyxter-webhook-id`, `tyxter-webhook-timestamp` and `tyxter-webhook-signature`. Reject missing or duplicate headers. Use the raw timestamp string in the signature calculation and reject invalid times or clock skew over five minutes.
2. Prefer the official verifier. Pass it the endpoint secret loaded by the application, never an API key. Keep local CLI and registered endpoint secrets separate.

```ts
import { verifyWebhookSignature } from 'tyxter/webhook-verifier';

const valid = verifyWebhookSignature({
  secret, timestamp, signature, rawBody: rawBytes.toString('utf8')
});
```

For a different runtime, check the [webhook contract](https://tyxter.com/docs/webhooks). The signed input is the timestamp, a period and the original body bytes. Use HMAC-SHA256, the exact configured secret string, strict decoding and a constant-time comparison of equal-length signatures. Re-serializing JSON, changing whitespace or using the wrong endpoint secret invalidates the signature.

3. Reject invalid signatures before parsing or persisting business data. After verification, atomically deduplicate the webhook ID with the durable enqueue or write. Acknowledge only after durable handling. A verified duplicate must not repeat the effect. Preserve legitimate retries after a failed transaction.
4. Exercise a valid event, one changed byte, a wrong secret, an expired or future timestamp, a missing header, a duplicate ID and a retry after a storage failure. Report status codes and effect counts without logging sensitive values. Where a test cannot run, state what remains unverified.
