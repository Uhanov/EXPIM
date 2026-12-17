# Operations and future development

These are recommendations for a future production system; the prototype does not connect to marketplace APIs or a server database.

## Ozon and Wildberries imports

Use each marketplace's official API and schedule bounded incremental imports with pagination and documented rate limits. Persist the marketplace and its immutable external event ID under a composite unique constraint so retries are idempotent. Store sale charges such as commission, logistics, and advertising once as expense rows linked to their sale. Retry transient errors with capped exponential backoff; record permanent failures for review. Re-fetch an overlapping recent window because marketplace events can be corrected late. Compare source versions or payload hashes, preserve prior versions for audit, and recalculate affected FIFO allocations and reports after a correction. Track per-marketplace cursor, last successful period, page counts, and imported totals; reconcile those totals with marketplace statements to detect gaps.

## If a report takes 40 seconds

1. Measure time by request, query, and calculation layer, and reproduce with the same date range.
2. Find the slowest step before changing the architecture.
3. Inspect the database execution plan, indexes, data volume, joins, and repeated queries.
4. Check whether FIFO is recomputed unnecessarily and whether the report reads more history than needed.
5. If measurement supports it, persist FIFO allocations or maintain period aggregates and cache reports.
6. Define cache invalidation for late corrections and verify totals against the source events.

## Safe updates and recovery

For the prototype, run the business checks, TypeScript check, and production build before releasing static assets; retain the previous deploy so it can be restored. For production, add regression tests around financial invariants and representative corrections, run type/build checks in CI, apply reviewed database migrations, and take backups before releases. Test restoration, keep a rollback path for application and schema changes, and audit changes to source operations and financial allocations. Reconcile report totals after changes so a release cannot silently change financial results.

## Requirements to clarify

- **Returns and partial returns:** define when stock is restored, how the original sale's FIFO cost is reversed, and how marketplace refunds affect profit.
- **Shared advertising and overhead allocation:** choose allocation rules (for example, by revenue or units) so product profitability is comparable and expenses are not omitted or counted twice.
- **Revenue recognition and period close:** specify whether a sale is recognized at order, shipment, or settlement, and how closed periods handle later corrections.
- **Multiple warehouses:** if applicable, define which inventory pool fulfills each sale and how transfers affect availability and cost.

These decisions affect financial results and should be agreed with business owners before production implementation.
