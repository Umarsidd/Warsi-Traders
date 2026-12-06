-- ============================================================================
-- Warsi Traders — Seed Data
-- ============================================================================

INSERT INTO public.business_settings (
  business_name,
  tagline,
  receipt_footer,
  currency_symbol,
  allow_negative_stock_override
)
VALUES (
  'Warsi Traders',
  'Poultry Purchase • Sales • Stock • Accounts',
  'Thank you for your business with Warsi Traders.',
  '₹',
  FALSE
)
ON CONFLICT DO NOTHING;

INSERT INTO public.expense_categories (name, description, is_system)
VALUES
  ('Transportation', 'Vehicle hire, fuel, and bird transport charges', TRUE),
  ('Labour', 'Daily wages and shop staff labour', TRUE),
  ('Shop Rent', 'Monthly shop and godown rent', TRUE),
  ('Electricity', 'Electricity and cold-storage power bills', TRUE),
  ('Loading / Unloading', 'Crate loading and unloading charges', TRUE),
  ('Packaging', 'Bags, crates, and ice packaging', TRUE),
  ('Maintenance', 'Scale calibration, shop cleaning, and repairs', TRUE),
  ('Wastage', 'Bird mortality, shrinkage, and spoilage loss', TRUE),
  ('Miscellaneous', 'Other day-to-day shop expenses', TRUE)
ON CONFLICT (name) DO NOTHING;
