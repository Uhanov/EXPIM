-- PostgreSQL: period report grouped by product.
-- $1 and $2 are inclusive DATE bounds. Expenses and FIFO allocations are
-- aggregated independently before joining, preventing row multiplication.
-- Sale commission, logistics, and advertising are stored as expense rows linked
-- to the sale, so each charge is counted once here.
WITH period_sales AS (
  SELECT s.id, s.product_id, s.occurred_on, s.quantity,
         (s.quantity::bigint * s.unit_price_kopecks) AS revenue_kopecks
  FROM sales s
  WHERE s.occurred_on >= $1::date AND s.occurred_on <= $2::date
),
fifo_by_sale AS (
  SELECT fa.sale_id,
         SUM(fa.quantity::bigint * fa.unit_cost_kopecks) AS cogs_kopecks
  FROM fifo_allocations fa
  JOIN period_sales ps ON ps.id = fa.sale_id
  GROUP BY fa.sale_id
),
expenses_by_sale AS (
  SELECT e.sale_id, SUM(e.amount_kopecks) AS expenses_kopecks
  FROM expenses e
  JOIN period_sales ps ON ps.id = e.sale_id
  GROUP BY e.sale_id
)
SELECT p.id AS product_id,
       p.name AS product_name,
       SUM(ps.quantity) AS units_sold,
       SUM(ps.revenue_kopecks) AS revenue_kopecks,
       SUM(COALESCE(fs.cogs_kopecks, 0)) AS cogs_kopecks,
       SUM(COALESCE(es.expenses_kopecks, 0)) AS expenses_kopecks,
       SUM(ps.revenue_kopecks
           - COALESCE(fs.cogs_kopecks, 0)
           - COALESCE(es.expenses_kopecks, 0)) AS profit_kopecks,
       CASE WHEN SUM(ps.revenue_kopecks) = 0 THEN NULL
            ELSE 100.0 * SUM(ps.revenue_kopecks
                     - COALESCE(fs.cogs_kopecks, 0)
                     - COALESCE(es.expenses_kopecks, 0))
                 / SUM(ps.revenue_kopecks)
       END AS margin_percent
FROM period_sales ps
JOIN products p ON p.id = ps.product_id
LEFT JOIN fifo_by_sale fs ON fs.sale_id = ps.id
LEFT JOIN expenses_by_sale es ON es.sale_id = ps.id
GROUP BY p.id, p.name
ORDER BY p.name;
