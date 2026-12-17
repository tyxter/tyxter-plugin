---
name: inspect-billing-usage
description: Inspect Tyxter usage and cost by period, destination or template and explain what the billing evidence establishes.
---

# Explain messaging usage

For a usage lookup, verify the project and effective environment with `get_account_context` over OAuth. Stop on a mismatch or refusal. Payments, top-ups and changes to billing settings are outside this workflow.

Determine the requested timezone and dates. Convert inclusive bounds to UTC with the offset in effect at each boundary. For a month, subtract one millisecond from the start of the next local month. November 2026 at UTC−03:00 runs from `2026-11-01T03:00:00Z` through `2026-12-01T02:59:59.999Z`.

Call `get_usage_summary` with `period_start` and `period_end` ending in `Z`. For a breakdown choose one supported `group_by` value from `destination_country`, `template_id`, `package_consumption`, `tyxter_markup` or `meta_pass_through_fee`.

Report the effective interval and environment, returned groups with units and `total_cost_brl` at the returned precision. Distinguish a reported zero from empty buckets or a failed lookup. A simulated result cannot establish a live charge. For a disputed debit, identify what would need to be reconciled against the ledger or invoice. Never claim a specific payment from a usage summary.
