-- Compact, realistic demo dataset for Cotton Industry Management System
-- Safe to run on an existing database (preserves existing rows and Users).
-- Math check:
--   Raw cotton purchased: 30,000 kg | Used in production: 21,000 kg | Remaining raw stock: 9,000 kg
--   Approved output: Cotton Lint Bales 6,400 kg, Cotton Seeds 5,800 kg, Cotton Waste 1,900 kg
--   Sold:            Cotton Lint Bales 4,800 kg, Cotton Seeds 4,200 kg, Cotton Waste 1,200 kg
--   Remaining stock: Cotton Lint Bales 1,600 kg, Cotton Seeds 1,600 kg, Cotton Waste   700 kg

BEGIN;

-- 1. Products (3)
INSERT INTO "Products" ("Name") VALUES
  ('Cotton Lint Bales'),
  ('Cotton Seeds'),
  ('Cotton Waste')
ON CONFLICT ("Name") DO NOTHING;

-- 2. Suppliers (6)
CREATE TEMP TABLE _demo_suppliers (code text PRIMARY KEY, id int NOT NULL) ON COMMIT DROP;
WITH ins AS (
  INSERT INTO "Suppliers" ("Name", "Phone", "Address") VALUES
    ('Vidarbha Cotton Traders', '+91-98220-11001', 'Wardha, Maharashtra'),
    ('Nagpur Agro Ginning Co.', '+91-98220-11002', 'Nagpur, Maharashtra'),
    ('Akola Kisan Cooperative', '+91-98220-11003', 'Akola, Maharashtra'),
    ('Yavatmal Raw Cotton Mart', '+91-98220-11004', 'Yavatmal, Maharashtra'),
    ('Amravati Farm Supplies', '+91-98220-11005', 'Amravati, Maharashtra'),
    ('Deccan Fiber Suppliers', '+91-98220-11006', 'Jalgaon, Maharashtra')
  RETURNING "Id", "Name"
)
INSERT INTO _demo_suppliers (code, id)
SELECT CASE "Name"
  WHEN 'Vidarbha Cotton Traders'  THEN 'S1'
  WHEN 'Nagpur Agro Ginning Co.'  THEN 'S2'
  WHEN 'Akola Kisan Cooperative'  THEN 'S3'
  WHEN 'Yavatmal Raw Cotton Mart' THEN 'S4'
  WHEN 'Amravati Farm Supplies'   THEN 'S5'
  WHEN 'Deccan Fiber Suppliers'   THEN 'S6'
END, "Id"
FROM ins;

-- 3. Customers (6)
CREATE TEMP TABLE _demo_customers (code text PRIMARY KEY, id int NOT NULL) ON COMMIT DROP;
WITH ins AS (
  INSERT INTO "Customers" ("Name", "Phone", "Address") VALUES
    ('Pragati Textile Mills', '+91-98330-22001', 'Ichalkaranji, Maharashtra'),
    ('Surat Weave Fabrics', '+91-98330-22002', 'Surat, Gujarat'),
    ('Indore Spinning House', '+91-98330-22003', 'Indore, Madhya Pradesh'),
    ('Coimbatore Yarn Corp', '+91-98330-22004', 'Coimbatore, Tamil Nadu'),
    ('Mahalaxmi Oil Mills', '+91-98330-22005', 'Nagpur, Maharashtra'),
    ('Bharat Loom Exports', '+91-98330-22006', 'Pune, Maharashtra')
  RETURNING "Id", "Name"
)
INSERT INTO _demo_customers (code, id)
SELECT CASE "Name"
  WHEN 'Pragati Textile Mills' THEN 'C1'
  WHEN 'Surat Weave Fabrics'   THEN 'C2'
  WHEN 'Indore Spinning House' THEN 'C3'
  WHEN 'Coimbatore Yarn Corp'  THEN 'C4'
  WHEN 'Mahalaxmi Oil Mills'   THEN 'C5'
  WHEN 'Bharat Loom Exports'   THEN 'C6'
END, "Id"
FROM ins;

-- 4. Employees (10)
INSERT INTO "Employees" ("Name", "Phone", "Department", "Designation") VALUES
  ('Rajesh Deshmukh',  '+91-98440-33001', 'Production',      'Plant Manager'),
  ('Sunita Patil',     '+91-98440-33002', 'Quality Control', 'QA Supervisor'),
  ('Amit Kulkarni',    '+91-98440-33003', 'Accounts',        'Senior Accountant'),
  ('Priya Joshi',      '+91-98440-33004', 'Sales',           'Sales Executive'),
  ('Vikram Shinde',    '+91-98440-33005', 'Production',      'Ginning Operator'),
  ('Neha Tiwari',      '+91-98440-33006', 'Inventory',       'Store Keeper'),
  ('Suresh Gawande',   '+91-98440-33007', 'Maintenance',     'Technician'),
  ('Kiran Wankhede',   '+91-98440-33008', 'Production',      'Press Operator'),
  ('Pooja Sawant',     '+91-98440-33009', 'HR',              'HR Coordinator'),
  ('Manoj Bhosale',    '+91-98440-33010', 'Logistics',       'Dispatch Officer');

-- 5. Purchases (12 rows across Jul–Dec 2026 | Total = 30,000 kg)
CREATE TEMP TABLE _demo_purchases (code text PRIMARY KEY, id int NOT NULL, dt date NOT NULL, total numeric(18,2) NOT NULL) ON COMMIT DROP;
INSERT INTO _demo_purchases (code, id, dt, total) VALUES
  ('P01', nextval(pg_get_serial_sequence('"Purchases"', 'Id')), '2026-07-05', 160000.00),
  ('P02', nextval(pg_get_serial_sequence('"Purchases"', 'Id')), '2026-07-22', 198000.00),
  ('P03', nextval(pg_get_serial_sequence('"Purchases"', 'Id')), '2026-08-08', 132000.00),
  ('P04', nextval(pg_get_serial_sequence('"Purchases"', 'Id')), '2026-08-25', 216000.00),
  ('P05', nextval(pg_get_serial_sequence('"Purchases"', 'Id')), '2026-09-10', 175000.00),
  ('P06', nextval(pg_get_serial_sequence('"Purchases"', 'Id')), '2026-09-28', 162500.00),
  ('P07', nextval(pg_get_serial_sequence('"Purchases"', 'Id')), '2026-10-06', 189000.00),
  ('P08', nextval(pg_get_serial_sequence('"Purchases"', 'Id')), '2026-10-20', 140000.00),
  ('P09', nextval(pg_get_serial_sequence('"Purchases"', 'Id')), '2026-11-04', 204000.00),
  ('P10', nextval(pg_get_serial_sequence('"Purchases"', 'Id')), '2026-11-18', 156000.00),
  ('P11', nextval(pg_get_serial_sequence('"Purchases"', 'Id')), '2026-12-03', 192000.00),
  ('P12', nextval(pg_get_serial_sequence('"Purchases"', 'Id')), '2026-12-16', 136000.00);

INSERT INTO "Purchases" ("Id", "SupplierId", "Date", "QuantityKg", "PricePerKg", "Total")
SELECT p.id, s.id, p.dt, v.qty, v.price, p.total
FROM (VALUES
  ('P01', 'S1', 2500.00, 64.00),
  ('P02', 'S2', 3000.00, 66.00),
  ('P03', 'S3', 2000.00, 66.00),
  ('P04', 'S4', 3200.00, 67.50),
  ('P05', 'S5', 2500.00, 70.00),
  ('P06', 'S6', 2500.00, 65.00),
  ('P07', 'S1', 2700.00, 70.00),
  ('P08', 'S2', 2000.00, 70.00),
  ('P09', 'S3', 3000.00, 68.00),
  ('P10', 'S4', 2400.00, 65.00),
  ('P11', 'S5', 3000.00, 64.00),
  ('P12', 'S6', 1200.00, 68.00)  -- adjusted below to keep total consistent
) AS v(code, scode, qty, price)
JOIN _demo_purchases p ON p.code = v.code
JOIN _demo_suppliers s ON s.code = v.scode
ORDER BY p.id;

-- Ensure exact P12 Total = QuantityKg * PricePerKg
UPDATE "Purchases" SET "Total" = ROUND("QuantityKg" * "PricePerKg", 2)
WHERE "Id" IN (SELECT id FROM _demo_purchases);
UPDATE _demo_purchases dp SET total = p."Total" FROM "Purchases" p WHERE p."Id" = dp.id;

-- 6. Productions (10 rows across Jul–Dec 2026 | Total Input = 21,000 kg)
CREATE TEMP TABLE _demo_productions (code text PRIMARY KEY, id int NOT NULL) ON COMMIT DROP;
INSERT INTO _demo_productions (code, id) VALUES
  ('PR1',  nextval(pg_get_serial_sequence('"Productions"', 'Id'))),
  ('PR2',  nextval(pg_get_serial_sequence('"Productions"', 'Id'))),
  ('PR3',  nextval(pg_get_serial_sequence('"Productions"', 'Id'))),
  ('PR4',  nextval(pg_get_serial_sequence('"Productions"', 'Id'))),
  ('PR5',  nextval(pg_get_serial_sequence('"Productions"', 'Id'))),
  ('PR6',  nextval(pg_get_serial_sequence('"Productions"', 'Id'))),
  ('PR7',  nextval(pg_get_serial_sequence('"Productions"', 'Id'))),
  ('PR8',  nextval(pg_get_serial_sequence('"Productions"', 'Id'))),
  ('PR9',  nextval(pg_get_serial_sequence('"Productions"', 'Id'))),
  ('PR10', nextval(pg_get_serial_sequence('"Productions"', 'Id')));

INSERT INTO "Productions" ("Id", "ProductId", "Date", "InputKg", "OutputKg", "WasteKg", "Status")
SELECT d.id, pr."Id", v.dt::date, v.inp, v.outp, (v.inp - v.outp), v.st
FROM (VALUES
  ('PR1',  'Cotton Lint Bales', '2026-07-12', 2500.00, 1600.00, 'Approved'),
  ('PR2',  'Cotton Seeds',      '2026-07-28', 2200.00, 1500.00, 'Approved'),
  ('PR3',  'Cotton Lint Bales', '2026-08-14', 2500.00, 1650.00, 'Approved'),
  ('PR4',  'Cotton Waste',      '2026-08-29', 1500.00,  950.00, 'Approved'),
  ('PR5',  'Cotton Seeds',      '2026-09-16', 2600.00, 2100.00, 'Approved'),
  ('PR6',  'Cotton Lint Bales', '2026-10-12', 2400.00, 1600.00, 'Approved'),
  ('PR7',  'Cotton Waste',      '2026-10-26', 1400.00,  950.00, 'Approved'),
  ('PR8',  'Cotton Seeds',      '2026-11-11', 2600.00, 2200.00, 'Approved'),
  ('PR9',  'Cotton Lint Bales', '2026-11-24', 2300.00, 1550.00, 'Approved'),
  ('PR10', 'Cotton Lint Bales', '2026-12-18', 1000.00,  650.00, 'Pending')
) AS v(code, pname, dt, inp, outp, st)
JOIN _demo_productions d ON d.code = v.code
JOIN "Products" pr ON pr."Name" = v.pname
ORDER BY d.id;

-- 7. Quality Inspections (9 rows linked 1-to-1 with approved productions)
INSERT INTO "QualityInspections" ("ProductionId", "Date", "MoisturePercent", "Notes")
SELECT d.id, v.dt::date, v.moist, v.notes
FROM (VALUES
  ('PR1', '2026-07-13', 7.40, 'Grade A — clean fiber, approved for baling.'),
  ('PR2', '2026-07-29', 8.10, 'Good oil-seed quality, low trash.'),
  ('PR3', '2026-08-15', 7.15, 'Grade A — staple length 29.5 mm.'),
  ('PR4', '2026-08-30', 8.80, 'Acceptable grade for recycled yarn.'),
  ('PR5', '2026-09-17', 7.90, 'Dry and uniform lot.'),
  ('PR6', '2026-10-13', 6.95, 'Grade A — excellent brightness.'),
  ('PR7', '2026-10-27', 8.40, 'Meets dispatch standards.'),
  ('PR8', '2026-11-12', 7.60, 'Clean seed lot, approved.'),
  ('PR9', '2026-11-25', 7.30, 'Grade A — ready for shipment.')
) AS v(code, dt, moist, notes)
JOIN _demo_productions d ON d.code = v.code;

-- 8. Sales (10 rows across Jul–Dec 2026)
CREATE TEMP TABLE _demo_sales (code text PRIMARY KEY, id int NOT NULL, dt date NOT NULL, total numeric(18,2) NOT NULL) ON COMMIT DROP;
INSERT INTO _demo_sales (code, id, dt, total) VALUES
  ('SL1',  nextval(pg_get_serial_sequence('"Sales"', 'Id')), '2026-07-18', 155000.00),
  ('SL2',  nextval(pg_get_serial_sequence('"Sales"', 'Id')), '2026-07-31',  84000.00),
  ('SL3',  nextval(pg_get_serial_sequence('"Sales"', 'Id')), '2026-08-20', 189600.00),
  ('SL4',  nextval(pg_get_serial_sequence('"Sales"', 'Id')), '2026-09-05',  28000.00),
  ('SL5',  nextval(pg_get_serial_sequence('"Sales"', 'Id')), '2026-09-22', 112000.00),
  ('SL6',  nextval(pg_get_serial_sequence('"Sales"', 'Id')), '2026-10-15', 162000.00),
  ('SL7',  nextval(pg_get_serial_sequence('"Sales"', 'Id')), '2026-10-30',  25200.00),
  ('SL8',  nextval(pg_get_serial_sequence('"Sales"', 'Id')), '2026-11-15', 123000.00),
  ('SL9',  nextval(pg_get_serial_sequence('"Sales"', 'Id')), '2026-11-28', 160000.00),
  ('SL10', nextval(pg_get_serial_sequence('"Sales"', 'Id')), '2026-12-19',  98000.00);

INSERT INTO "Sales" ("Id", "CustomerId", "ProductId", "Date", "QuantityKg", "PricePerKg", "Total")
SELECT ds.id, c.id, pr."Id", ds.dt, v.qty, v.price, ROUND(v.qty * v.price, 2)
FROM (VALUES
  ('SL1',  'C1', 'Cotton Lint Bales', 1000.00, 155.00),
  ('SL2',  'C5', 'Cotton Seeds',      1200.00,  70.00),
  ('SL3',  'C2', 'Cotton Lint Bales', 1200.00, 158.00),
  ('SL4',  'C6', 'Cotton Waste',       700.00,  40.00),
  ('SL5',  'C5', 'Cotton Seeds',      1600.00,  70.00),
  ('SL6',  'C3', 'Cotton Lint Bales', 1000.00, 162.00),
  ('SL7',  'C6', 'Cotton Waste',       500.00,  42.00),
  ('SL8',  'C5', 'Cotton Seeds',      1400.00,  72.00),
  ('SL9',  'C4', 'Cotton Lint Bales', 1000.00, 160.00),
  ('SL10', 'C2', 'Cotton Lint Bales',  600.00, 162.00)
) AS v(code, ccode, pname, qty, price)
JOIN _demo_sales ds ON ds.code = v.code
JOIN _demo_customers c ON c.code = v.ccode
JOIN "Products" pr ON pr."Name" = v.pname
ORDER BY ds.id;

UPDATE _demo_sales ds SET total = s."Total" FROM "Sales" s WHERE s."Id" = ds.id;

-- 9. Payments (mix of full and partial payments on Purchases and Sales)
INSERT INTO "Payments" ("PurchaseId", "SaleId", "Date", "Amount", "Method")
SELECT dp.id, NULL, dp.dt,
       CASE WHEN dp.code IN ('P11', 'P12') THEN ROUND(dp.total * 0.5, 2) ELSE dp.total END,
       CASE (dp.id % 4)
         WHEN 0 THEN 'NEFT'
         WHEN 1 THEN 'RTGS'
         WHEN 2 THEN 'UPI'
         ELSE 'Cheque'
       END
FROM _demo_purchases dp
WHERE dp.code <> 'P10';  -- leave P10 unpaid so Pending Payables shows up

INSERT INTO "Payments" ("PurchaseId", "SaleId", "Date", "Amount", "Method")
SELECT NULL, ds.id, ds.dt,
       CASE WHEN ds.code IN ('SL9', 'SL10') THEN ROUND(ds.total * 0.5, 2) ELSE ds.total END,
       CASE (ds.id % 4)
         WHEN 0 THEN 'RTGS'
         WHEN 1 THEN 'NEFT'
         WHEN 2 THEN 'UPI'
         ELSE 'Cash'
       END
FROM _demo_sales ds
WHERE ds.code <> 'SL8';  -- leave SL8 unpaid so Pending Receivables shows up

-- 10. Sync identity sequences
SELECT setval(pg_get_serial_sequence('"Products"', 'Id'), COALESCE((SELECT MAX("Id") FROM "Products"), 1));
SELECT setval(pg_get_serial_sequence('"Suppliers"', 'Id'), COALESCE((SELECT MAX("Id") FROM "Suppliers"), 1));
SELECT setval(pg_get_serial_sequence('"Customers"', 'Id'), COALESCE((SELECT MAX("Id") FROM "Customers"), 1));
SELECT setval(pg_get_serial_sequence('"Employees"', 'Id'), COALESCE((SELECT MAX("Id") FROM "Employees"), 1));
SELECT setval(pg_get_serial_sequence('"Purchases"', 'Id'), COALESCE((SELECT MAX("Id") FROM "Purchases"), 1));
SELECT setval(pg_get_serial_sequence('"Productions"', 'Id'), COALESCE((SELECT MAX("Id") FROM "Productions"), 1));
SELECT setval(pg_get_serial_sequence('"QualityInspections"', 'Id'), COALESCE((SELECT MAX("Id") FROM "QualityInspections"), 1));
SELECT setval(pg_get_serial_sequence('"Sales"', 'Id'), COALESCE((SELECT MAX("Id") FROM "Sales"), 1));
SELECT setval(pg_get_serial_sequence('"Payments"', 'Id'), COALESCE((SELECT MAX("Id") FROM "Payments"), 1));

COMMIT;
