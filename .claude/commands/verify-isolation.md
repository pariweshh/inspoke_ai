## <!-- .claude/commands/verify-isolation.md -->

name: verify-isolation
description: Prove tenant isolation is enforced by RLS, not just app code
allowed-tools: Bash, Read

---

Run the cross-tenant test: as Tenant A's authenticated client (bypassing app-layer
scoping), attempt to read and write Tenant B's properties, units, inspections, and
work_orders. It MUST be blocked by RLS at the database layer. Report pass/fail per table.
