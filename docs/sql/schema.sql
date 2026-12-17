-- Proposed PostgreSQL schema for a future server-backed system.
-- The current prototype uses JSON and localStorage and does not execute this DDL.

CREATE TABLE products (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE marketplaces (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE product_mappings (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id text NOT NULL REFERENCES products(id),
  marketplace_id text NOT NULL REFERENCES marketplaces(id),
  external_product_id text NOT NULL,
  external_sku text,
  UNIQUE (marketplace_id, external_product_id)
);

CREATE TABLE receipts (
  id text PRIMARY KEY,
  product_id text NOT NULL REFERENCES products(id),
  occurred_on date NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_cost_kopecks bigint NOT NULL CHECK (unit_cost_kopecks >= 0),
  source_event_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX receipts_product_date_idx ON receipts(product_id, occurred_on, id);

CREATE TABLE sales (
  id text PRIMARY KEY,
  product_id text NOT NULL REFERENCES products(id),
  marketplace_id text NOT NULL REFERENCES marketplaces(id),
  occurred_on date NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price_kopecks bigint NOT NULL CHECK (unit_price_kopecks >= 0),
  source_event_id text,
  UNIQUE (marketplace_id, source_event_id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sales_product_date_idx ON sales(product_id, occurred_on, id);
CREATE INDEX sales_marketplace_date_idx ON sales(marketplace_id, occurred_on);

CREATE TABLE returns (
  id text PRIMARY KEY,
  sale_id text NOT NULL REFERENCES sales(id),
  occurred_on date NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  refund_kopecks bigint NOT NULL CHECK (refund_kopecks >= 0),
  source_event_id text UNIQUE
);
CREATE INDEX returns_sale_idx ON returns(sale_id);

CREATE TABLE expenses (
  id text PRIMARY KEY,
  sale_id text REFERENCES sales(id),
  product_id text REFERENCES products(id),
  marketplace_id text REFERENCES marketplaces(id),
  occurred_on date NOT NULL,
  category text NOT NULL,
  amount_kopecks bigint NOT NULL CHECK (amount_kopecks >= 0),
  source_event_id text,
  UNIQUE (marketplace_id, source_event_id),
  CHECK (sale_id IS NOT NULL OR product_id IS NOT NULL OR marketplace_id IS NOT NULL)
);
CREATE INDEX expenses_sale_idx ON expenses(sale_id);
CREATE INDEX expenses_date_idx ON expenses(occurred_on);

CREATE TABLE fifo_allocations (
  sale_id text NOT NULL REFERENCES sales(id),
  receipt_id text NOT NULL REFERENCES receipts(id),
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_cost_kopecks bigint NOT NULL CHECK (unit_cost_kopecks >= 0),
  PRIMARY KEY (sale_id, receipt_id)
);
CREATE INDEX fifo_allocations_receipt_idx ON fifo_allocations(receipt_id);

-- In production, source_event_id uniqueness should be scoped by the importing
-- account/tenant as well as marketplace. Record each sale charge (commission,
-- logistics, advertising) as a category row in expenses linked by sale_id.
-- Store raw event revisions separately when the source can revise an event.
