-- Customers span multiple countries / languages — surface those for filtering and
-- localised display on the detail page.

ALTER TABLE customer
    ADD COLUMN country  TEXT,
    ADD COLUMN language TEXT;

CREATE INDEX idx_customer_country  ON customer(country);
CREATE INDEX idx_customer_language ON customer(language);
