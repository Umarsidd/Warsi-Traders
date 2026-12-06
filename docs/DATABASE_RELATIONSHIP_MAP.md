# Database Relationship Map — Warsi Traders ERP

Defined in `supabase/migrations/0001_initial_schema.sql`, `0002_rls_and_storage.sql`, and `0003_auth_security.sql`.

## Core Tables (20)

1. **`admins`** (`user_id` -> `auth.users.id` UNIQUE; `role` IN `owner | manager | staff`; `must_change_password`, `password_changed_at`, `deleted_at`)
2. **`profiles`** (`admin_id` -> `admins.id` UNIQUE)
3. **`business_settings`** (singleton config: `business_name`, `tagline`, `phone`, `email`, `address`, `gstin`, `logo_url`, `receipt_footer`, `currency_symbol`, `allow_negative_stock_override`)
4. **`customers`** (`customer_code` UNIQUE, `default_selling_pct`, `opening_balance`, `status`, `created_by` -> `admins.id`)
5. **`suppliers`** (`supplier_code` UNIQUE, `opening_balance`, `status`, `created_by` -> `admins.id`)
6. **`daily_rates`** (`rate_date` UNIQUE, `purchase_rate_per_kg`, `created_by` -> `admins.id`)
7. **`purchases`** (`purchase_number` UNIQUE, `supplier_id` -> `suppliers.id`, `due_amount` GENERATED `grand_total - paid_amount`, `payment_status`, `deleted_at`)
8. **`purchase_items`** (`purchase_id` -> `purchases.id` CASCADE)
9. **`purchase_returns`** (`return_number` UNIQUE, `purchase_id` -> `purchases.id`, `supplier_id` -> `suppliers.id`)
10. **`sales`** (`receipt_number` UNIQUE, `customer_id` -> `customers.id`, `fifo_cogs_amount`, `due_amount` GENERATED `total_sale_amount - paid_amount`, `negative_stock_override`, `deleted_at`)
11. **`inventory_batches`** (`batch_code` UNIQUE, `purchase_id` -> `purchases.id`, `remaining_quantity_kg`, `landed_cost_per_kg`, `is_exhausted` GENERATED)
12. **`sale_items`** (`sale_id` -> `sales.id` CASCADE, `inventory_batch_id` -> `inventory_batches.id`)
13. **`sale_returns`** (`return_number` UNIQUE, `sale_id` -> `sales.id`, `customer_id` -> `customers.id`)
14. **`payments`** (`payment_number` UNIQUE, `party_type` `customer | supplier`, `customer_id` -> `customers.id`, `supplier_id` -> `suppliers.id`, `is_reversed`, unique ref index on `(party_type, payment_mode, reference_number)` where non-reversed)
15. **`payment_allocations`** (`payment_id` -> `payments.id` CASCADE, `sale_id` -> `sales.id` OR `purchase_id` -> `purchases.id`)
16. **`payment_proofs`** (`payment_id` -> `payments.id` CASCADE, `mime_type` jpeg/jpg/png/pdf, `status`)
17. **`stock_movements`** (`movement_type` IN `opening | purchase_in | sale_out | purchase_return | sale_return | wastage | damaged | adjustment`, `inventory_batch_id`, `purchase_id`, `sale_id`)
18. **`expense_categories`** (`name` UNIQUE, `is_system`, `is_active`)
19. **`expenses`** (`expense_number` UNIQUE, `category_id` -> `expense_categories.id`, `deleted_at`)
20. **`audit_logs`** (`admin_id` -> `admins.id`, `action`, `entity_type`, `entity_id`, `old_data`, `new_data`)

## Key Relationship Flows
- **Purchase Inward:** `purchases` -> `purchase_items` + `inventory_batches` + `stock_movements` (`purchase_in`) + optional `payments` -> `payment_allocations`
- **Sale Outward (FIFO):** `sales` -> consumes oldest `inventory_batches` (`remaining_quantity_kg > 0`) -> `sale_items` + `stock_movements` (`sale_out`) + optional `payments` -> `payment_allocations`
- **Payment & Reversal:** `payments` -> FIFO `payment_allocations` -> updates `sales.paid_amount` / `purchases.paid_amount` (`due_amount` is DB-generated). Reversal restores `paid_amount` and `payment_status`.
- **RLS Enforcement:** Every table has RLS enabled. `is_active_admin()` gates all operational tables; `is_owner_admin()` gates `admins` and `business_settings` writes.
