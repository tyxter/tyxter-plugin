---
name: inspect-billing-usage
description: "Use to explain Tyxter usage, destination breakdowns, billing evidence, or a suspected billing-related delivery block."
---

# Read usage by environment

For usage questions, call `get_account_context` and verify the selected project and environment. Stop on a mismatch. Use OAuth, never ask for credentials. Do not access account data for a request to top up, purchase a plan, change a payment method, initiate a payment or alter spending limits. Explain that those are outside this plugin.

Resolve the user's timezone before computing the interval. Both bounds are inclusive. For a calendar month, find local midnight on day one and subtract one millisecond from the start of the next local month. Convert each boundary to UTC using the offset in effect there. Pass `period_start` and `period_end` to `get_usage_summary` as ISO 8601 strings ending in `Z`. Numeric offsets are rejected. For example, November 2026 in UTC−03:00 runs from `2026-11-01T03:00:00Z` through `2026-12-01T02:59:59.999Z`.

Use one supported `group_by` when needed: `destination_country`, `template_id`, `package_consumption`, `tyxter_markup` or `meta_pass_through_fee`. For comparisons keep units, periods and grouping explicit.

Report the effective interval, grouping, returned buckets and `total_cost_brl`. Retain decimal precision and label any external estimate separately. Sandbox simulations cannot establish production charges. Empty buckets, a reported zero, an inaccessible result and an unknown amount are different. Never substitute a total from another environment.

For disputes, identify missing ledger, balance or invoice evidence. The summary alone cannot prove a specific debit. If the user is building a reconciliation, explain the read-only `/v1/billing/balance`, `/v1/billing/ledger`, `/v1/usage` and `/v1/invoices` routes or match an existing sanitized event to its trace. Do not automate the dashboard, solicit payment information, make charges or provide checkout links.
