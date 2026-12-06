# Existing API & Server Actions Map — Warsi Traders ERP

Warsi Traders uses Next.js Server Actions (`"use server"`) and Server Component Supabase queries rather than REST API routes.

## 1. Authentication Actions
| Action | File | Purpose | Auth Guard |
| :--- | :--- | :--- | :--- |
| `loginAction` | `src/app/login/actions.ts` | Email/password login via `supabase.auth.signInWithPassword`, rate-limited, verifies `public.admins` | Public (rate-limited) |
| `forgotPasswordAction` | `src/app/login/actions.ts` | Sends password reset link via `supabase.auth.resetPasswordForEmail` | Public (rate-limited) |
| `quickSignupAction` | `src/app/login/actions.ts` | **CRITICAL VULNERABILITY**: Creates owner account without auth | None (MUST REMOVE) |
| `logoutAction` | `src/app/login/actions.ts` | Signs out Supabase session and redirects to `/login` | Session |
| `changePasswordAction` | `src/app/change-password/actions.ts` | Updates password & clears `must_change_password` in auth metadata + `public.admins` | `verifyAdminSession()` |

## 2. ERP Module Server Actions
All actions below call `requireAdminContext()` before mutating data and log to `audit_logs`.

| Module | Action | File | Tables Touched |
| :--- | :--- | :--- | :--- |
| **Suppliers** | `saveSupplierAction` | `src/app/(dashboard)/suppliers/actions.ts` | `suppliers`, `audit_logs` |
| **Suppliers** | `toggleSupplierStatusAction` | `src/app/(dashboard)/suppliers/actions.ts` | `suppliers`, `audit_logs` |
| **Customers** | `saveCustomerAction` | `src/app/(dashboard)/customers/actions.ts` | `customers`, `audit_logs` |
| **Customers** | `toggleCustomerStatusAction` | `src/app/(dashboard)/customers/actions.ts` | `customers`, `audit_logs` |
| **Daily Rates** | `saveDailyRateAction` | `src/app/(dashboard)/daily-rates/actions.ts` | `daily_rates`, `audit_logs` |
| **Purchases** | `createPurchaseAction` | `src/app/(dashboard)/purchases/actions.ts` | `purchases`, `purchase_items`, `inventory_batches`, `stock_movements`, `payments`, `payment_allocations`, `audit_logs` |
| **Purchases** | `deletePurchaseAction` | `src/app/(dashboard)/purchases/actions.ts` | `inventory_batches`, `purchases` (soft-delete), `audit_logs` |
| **Sales** | `createSaleAction` | `src/app/(dashboard)/sales/actions.ts` | `inventory_batches`, `business_settings`, `sales`, `sale_items`, `stock_movements`, `payments`, `payment_allocations`, `audit_logs` |
| **Payments** | `recordPaymentAction` | `src/app/(dashboard)/payments/actions.ts` | `payments`, `sales` / `purchases`, `payment_allocations`, `audit_logs` |
| **Payments** | `reversePaymentAction` | `src/app/(dashboard)/payments/actions.ts` | `payments`, `payment_allocations`, `sales` / `purchases`, `audit_logs` |
| **Inventory** | `recordStockAdjustmentAction` | `src/app/(dashboard)/inventory/actions.ts` | `inventory_batches`, `stock_movements`, `audit_logs` |
| **Expenses** | `createExpenseAction` | `src/app/(dashboard)/expenses/actions.ts` | `expenses`, `audit_logs` |
| **Expenses** | `deleteExpenseAction` | `src/app/(dashboard)/expenses/actions.ts` | `expenses` (soft-delete), `audit_logs` |
| **Settings** | `saveBusinessSettingsAction` | `src/app/(dashboard)/settings/actions.ts` | `business_settings`, `audit_logs` (owner only) |

## 3. Private Storage Buckets (`supabase/migrations/0002_rls_and_storage.sql`)
- `payment-proofs` (private, `is_active_admin()`)
- `purchase-invoices` (private, `is_active_admin()`)
- `expense-receipts` (private, `is_active_admin()`)
