-- Adds opening raw cotton purchase + approved production batches so all 3 products
-- have positive Finished Product Stock (reflecting actual sales volume in the dataset).
-- Wrapped in a transaction so it either succeeds completely or rolls back cleanly.

BEGIN;

-- 1. Add opening raw cotton purchase to cover the opening production batches
INSERT INTO "Purchases" ("SupplierId", "Date", "QuantityKg", "PricePerKg", "Total")
SELECT "Id", '2025-01-01', 42000000.00, 65.00, 2730000000.00
FROM "Suppliers"
ORDER BY "Id"
LIMIT 1;

-- 2. Add approved opening production for each product that is below zero stock
--    (leaves each product with +250,000 kg / 250 tonnes available)
INSERT INTO "Productions" ("ProductId", "Date", "InputKg", "OutputKg", "WasteKg", "Status")
SELECT p."Id",
       '2025-01-02',
       GREATEST(0, COALESCE(s.sold, 0) - COALESCE(pr.prod, 0)) + 250000.00,
       GREATEST(0, COALESCE(s.sold, 0) - COALESCE(pr.prod, 0)) + 250000.00,
       0.00,
       'Approved'
FROM "Products" p
LEFT JOIN (
  SELECT "ProductId", SUM("QuantityKg") AS sold
  FROM "Sales"
  GROUP BY "ProductId"
) s ON s."ProductId" = p."Id"
LEFT JOIN (
  SELECT "ProductId", SUM("OutputKg") AS prod
  FROM "Productions"
  WHERE "Status" = 'Approved'
  GROUP BY "ProductId"
) pr ON pr."ProductId" = p."Id"
WHERE COALESCE(pr.prod, 0) - COALESCE(s.sold, 0) < 0;

-- 3. Sync sequences
SELECT setval(pg_get_serial_sequence('"Purchases"', 'Id'), COALESCE((SELECT MAX("Id") FROM "Purchases"), 1));
SELECT setval(pg_get_serial_sequence('"Productions"', 'Id'), COALESCE((SELECT MAX("Id") FROM "Productions"), 1));

COMMIT;
