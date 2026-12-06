# Implementation Plan — Warsi Traders ERP Redesign & Hardening

## Phase 1: Audit & Documentation (Completed)
- Inspect Warsi Traders codebase, schema, and DAN ERP reference repos (`dev3` / `dev`).
- Produce `PROJECT_AUDIT.md`, `CURRENT_ARCHITECTURE.md`, `EXISTING_API_MAP.md`, `DATABASE_RELATIONSHIP_MAP.md`, `BUG_REPORT.md`, `IMPLEMENTATION_PLAN.md`.

## Phase 2: Authentication, Middleware & Security Hardening
- Remove `quickSignupAction` and the quick-signup UI from `src/app/login/`.
- Re-enable `updateSession()` in `src/lib/supabase/middleware.ts` with proper cookie refresh, `/login` redirect, `must_change_password` enforcement, and Server Action POST safety.
- Re-enable `verifyAdminSession()` gate in `src/app/(dashboard)/layout.tsx` and restore Logout in `SidebarDrawer.tsx` & Header.
- Update `scripts/create-admin.ts` default password to `WarsiAdmin#2026` (`admin123@gmail.com`) and block both `WarsiAdmin#2026` and `Admin@123` in `change-password/actions.ts`.
- Add `/auth/callback` or ensure `/change-password` handles Supabase password recovery code exchange cleanly.

## Phase 3: Database Atomicity & Settings Schema Migration
- Add `supabase/migrations/0004_atomic_erp_rpcs_and_settings.sql`:
  - Extend `business_settings` with columns for Business Preferences (date format, KG unit, decimal precision, default selling %), Receipt Settings (header, number format, print layout), Inventory Settings (stock warning threshold, costing method), and Appearance (compact mode, sidebar collapsed default).
  - Add PostgreSQL transactional RPC functions (`create_purchase_atomic`, `create_sale_atomic`, `record_payment_atomic`, `reverse_payment_atomic`, `adjust_stock_atomic`) using `SECURITY INVOKER` + row locking (`FOR UPDATE`) so RLS is preserved and multi-table financial writes are 100% ACID.

## Phase 4: Reusable UI Library, DAN-Inspired Layout & Print Templates
- Update `src/app/globals.css` with exact design tokens (`#790D26`, `#57091C`, `#F7F8FA`, `#FFFFFF`, `#E5E7EB`, `#202124`, `#6B7280`, `#15803D`, `#DC2626`, `#D97706`) and `@media print` A4/80mm rules.
- Build reusable components under `src/components/ui/` and `src/components/erp/`: `PageHeader`, `StatCard`, `DataTable`, `SearchBar`, `FilterPanel`, `FormField`, `DatePicker`, `Modal`, `ConfirmationDialog`, `StatusBadge`, `EmptyState`, `LoadingState`, `ErrorState`, `Pagination`, `ToastNotification`.
- Upgrade `AppShell`, `SidebarDrawer` (desktop collapsible + mobile drawer), `Header` (breadcrumbs, page title, user profile, logout, notifications, mobile toggle), and `MobileBottomNav`.
- Build reusable safe React print templates (`src/components/print/`): Sale Receipt, Purchase Receipt, Payment Receipt, Party Ledger Statement (A4 & compact).

## Phase 5: Repair & Enhance All 14 ERP Modules
- Wire atomic RPCs into `purchases`, `sales`, `payments`, and `inventory` actions.
- Add search, date/status filters, pagination, confirmation dialogs, edit flows, payment proof upload, and print buttons across all 14 modules.
- Organize `/settings` into the 8 required sections with full backend persistence.

## Phase 6: Verification & Testing
- Run `npx tsc --noEmit`, `npm run lint`, `npm run build`.
- Write and run unit/integration tests for financial calculations, auth guards, and schema validation.
- Verify responsive layouts across mobile (320px–430px), tablet (768px–1024px), and desktop (1280px–1440px).
