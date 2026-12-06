# Bug & Security Audit Report — Warsi Traders ERP

## Critical / High Severity Issues

1. **[CRITICAL] Authentication Middleware Disabled (`src/lib/supabase/middleware.ts`)**
   - `updateSession()` has its entire session validation, unauthenticated `/login` redirect, and `must_change_password` redirect commented out.
   - Any unauthenticated visitor can currently load `/dashboard` and all ERP pages.

2. **[CRITICAL] Dashboard Layout Auth Gate Disabled (`src/app/(dashboard)/layout.tsx`)**
   - `verifyAdminSession()` check is commented out and hardcoded to `setup@warsitraders.in` (`owner`).
   - `SidebarDrawer.tsx` has the Logout button commented out.

3. **[CRITICAL] Public Unauthenticated Owner Signup Backdoor (`src/app/login/page.tsx`, `src/app/login/actions.ts`)**
   - `quickSignupAction` uses `SUPABASE_SERVICE_ROLE_KEY` to create an `owner` admin account from the public `/login` page without authentication. Must be removed completely.

4. **[HIGH] Initial Admin Provisioning Password Mismatch (`scripts/create-admin.ts`, `src/app/change-password/actions.ts`)**
   - `scripts/create-admin.ts` defaults to `Admin@123` instead of `WarsiAdmin#2026`.
   - `changePasswordAction` only rejects `Admin@123`, not `WarsiAdmin#2026`.

5. **[HIGH] Non-Transactional Multi-Step Financial Mutations**
   - `createPurchaseAction`, `createSaleAction`, `recordPaymentAction`, `reversePaymentAction`, and `recordStockAdjustmentAction` perform multiple sequential Supabase REST calls without a database transaction. Partial failures can leave orphaned records or out-of-sync batch/invoice balances. Concurrent sales can also race on `inventory_batches.remaining_quantity_kg`.

## Medium Severity Issues (UI, UX & Functional Completeness)

6. **Design Language & Layout Gaps**
   - Current canvas uses `#F7F5F2` / `#1C1917` instead of `#F7F8FA` / `#202124` / `#57091C` / `#E5E7EB`.
   - Desktop lacks a collapsible sidebar toggle, breadcrumbs, active page title in the header, and header user profile/logout menu.

7. **Missing Reusable UI Primitives**
   - Lacks `PageHeader`, `StatCard`, `DataTable`, `SearchBar`, `FilterPanel`, `FormField`, `DatePicker`, `Modal`, `ConfirmationDialog`, `StatusBadge`, `EmptyState`, `LoadingState`, `ErrorState`, `Pagination`, `ToastNotification`.
   - Modules use `window.confirm()` and inline duplicated alert/card markup.

8. **Missing Printable Document Templates**
   - No A4 or compact receipt print templates for Customer Sale Receipt, Customer Ledger Statement, Supplier Purchase Receipt, Supplier Ledger Statement, or Payment Receipt.

9. **Module Feature Gaps**
   - **Dashboard:** No date range filter; missing supplier payable summary.
   - **Suppliers / Customers:** No search/status filter; no detail view or direct ledger link.
   - **Purchases / Sales:** No search/date filter, no printable receipt action.
   - **Payments:** No payment proof upload (`payment-proofs` bucket / `payment_proofs` table), no printable receipt.
   - **Expenses:** No edit action, no search/date range filter.
   - **Customer / Supplier Ledger:** No date range filter, no print statement button.
   - **Reports:** Only CSV export; no printable summary/reconciliation view.
   - **Settings:** Missing organized 8-section settings (Account/Password/Session, Business Preferences, Receipt Settings, Inventory Threshold, Security, Data Export/Backup, Appearance) persisted to backend.
