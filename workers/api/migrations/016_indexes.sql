-- Performance indexes for the magic-link order history and stock reservation
-- lookups (both existed without an index and full-scanned growing tables).
CREATE INDEX IF NOT EXISTS idx_orders_email_lower ON orders(lower(customer_email));
CREATE INDEX IF NOT EXISTS idx_reservations_order_ref ON stock_reservations(order_ref);
