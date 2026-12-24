-- RUN BEFORE MERGE, once, on the database the app uses.
-- PlanetScale: turn on "Foreign key constraints" in the database settings
-- first, or leave out the last statement. The app deletes a receipt's items
-- itself, so it works either way.

-- Find someone's receipts, newest first, and this month's.
CREATE INDEX receipts_user_updated_idx ON csc_480_receipts (user_id, updated_at);
CREATE INDEX receipts_user_created_idx ON csc_480_receipts (user_id, created_at);

-- Find the items of a receipt.
CREATE INDEX purchases_receipt_id_idx ON csc_480_purchases (receipt_id);

-- Keep prices to the cent. The old type kept six digits: 12345.67 became 12345.7.
ALTER TABLE csc_480_purchases MODIFY price DECIMAL(10, 2) NOT NULL;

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
