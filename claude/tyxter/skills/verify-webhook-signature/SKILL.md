---
name: verify-webhook-signature
description: Implement or diagnose Tyxter webhook signature verification, timestamp freshness and replay protection in an application.
---

# Verify a webhook

Use synthetic examples and the [Tyxter webhook contract](https://tyxter.com/docs/webhooks). No account connection is needed. Never ask the developer to paste signing secrets or customer payloads, or forward them to another service.

1. Preserve the original request body bytes before JSON parsing. Require exactly one value for each of `tyxter-webhook-id`, `tyxter-webhook-timestamp` and `tyxter-webhook-signature`. Reject invalid timestamps and skew over five minutes.
2. In TypeScript, use `verifyWebhookSignature` from `tyxter/webhook-verifier`. The application supplies the endpoint signing secret, original timestamp string, signature and raw UTF-8 body. A local listener and a registered endpoint have different signing configurations.
3. In other runtimes, the signed input is the timestamp, a literal period and the original body bytes. Use HMAC-SHA256 with the endpoint secret, strict signature decoding and a constant-time comparison of equal-length values. Even a whitespace change can invalidate the signature.
4. Only after verification, parse the body and atomically persist the event ID with the job or business effect. Acknowledge a verified duplicate without repeating work. If persistence failed, allow a legitimate retry.

Give a test matrix for a valid request, a changed byte, a wrong secret, stale and future timestamps, duplicate headers, an already processed event and a retry after a failed transaction. Distinguish the expected outcome from any checks the developer actually ran.
