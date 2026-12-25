-- Run once, on the database the app uses, before this version goes live. The app
-- also works without it: slower, and amounts above $9,999.99 lose cents.
-- It DELETES items whose receipt is already gone. Look at them first, see below.
--
-- PlanetScale: turn on "Allow foreign key constraints" in the database settings
-- first, or leave out the last statement. The app deletes a receipt's items
-- itself, so it works either way.

-- Find someone's receipts, newest first, and this month's.
CREATE INDEX receipts_user_updated_idx ON csc_480_receipts (user_id, updated_at);
CREATE INDEX receipts_user_created_idx ON csc_480_receipts (user_id, created_at);

-- Find the items of a receipt.
CREATE INDEX purchases_receipt_id_idx ON csc_480_purchases (receipt_id);

-- Keep amounts to the cent. The old type kept six digits: 12345.67 became 12345.7.
ALTER TABLE csc_480_purchases MODIFY price DECIMAL(10, 2) NOT NULL;
ALTER TABLE csc_480_budgets
  MODIFY groceries DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY clothing_and_accessories DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY electronics DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY home_and_garden DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY health_and_beauty DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY entertainment DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY travel DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY automotive DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY services DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY gifts_and_special_occasions DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY education DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY fitness_and_sports DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY pets DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY office_supplies DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY financial_services DECIMAL(10, 2) NOT NULL DEFAULT 100,
  MODIFY other DECIMAL(10, 2) NOT NULL DEFAULT 100;

-- Items whose receipt was deleted earlier. Nothing can show them any more.
-- To see them first, replace "DELETE p" with "SELECT p.*".
DELETE p
FROM csc_480_purchases p
LEFT JOIN csc_480_receipts r ON r.id = p.receipt_id
WHERE r.id IS NULL;

-- From now on the database deletes a receipt's items along with it.
ALTER TABLE csc_480_purchases
  ADD CONSTRAINT csc_480_purchases_receipt_id_csc_480_receipts_id_fk
  FOREIGN KEY (receipt_id) REFERENCES csc_480_receipts (id) ON DELETE CASCADE;
