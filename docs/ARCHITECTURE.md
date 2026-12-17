# Architecture

## Prototype implementation

The prototype is a static Vue 3 + TypeScript application. It has no server or database runtime. A single versioned JSON state is loaded from `localStorage`; on first launch, demo data is copied from `src/data/seed.json`. The repository validates candidate state and writes it before updating the reactive application state. FIFO and reporting calculations live in pure TypeScript, separate from Vue components and storage.

```mermaid
flowchart TD
  UI[Vue App and components] --> State[Reactive application state]
  State --> Domain[FIFO and analytics functions]
  State --> Repo[Local repository]
  Repo --> Seed[JSON demo seed]
  Repo --> LS[Versioned localStorage]
```

This static architecture is sufficient for a small, single-user demonstration dataset: it starts without services and is suitable for static hosting. The browser store is local to one browser profile and is not shared or backed up. For the prototype's small data volume, recalculating the complete FIFO history after an operation is simpler and safer than maintaining incremental allocations.

FIFO is shared across marketplaces per product. Operations are ordered by date, with receipts before sales on the same date and stable ordering within each type. Reports calculate FIFO for the full valid history before applying the selected report period.

## Proposed production architecture

This section is a proposal, not part of the current application. A production system could place an API between the web client and a relational database. Import workers would fetch marketplace events idempotently; canonical products would map to distinct external product identifiers for each marketplace. Receipts, sales, returns, expenses, and FIFO allocations would be stored with source event identifiers, import versions, and an audit history. Corrections to past events would trigger recalculation of dependent allocations and reports. Other modules could use the same canonical products and financial events through versioned API contracts.

The PostgreSQL DDL proposal is in [`sql/schema.sql`](sql/schema.sql). A fanout-safe period report is in [`sql/report.sql`](sql/report.sql). SQL is a proposed server-side model; the prototype computes reports in TypeScript.
