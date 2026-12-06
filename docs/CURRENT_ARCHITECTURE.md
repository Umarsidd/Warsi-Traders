# Current Architecture — Warsi Traders ERP

## 1. Technology Stack
- **Framework:** Next.js `15.3.0` (App Router, Turbopack dev, Server Components + Server Actions)
- **UI:** React `19.1.0`, Tailwind CSS `^4.1.3` (`@tailwindcss/postcss`), `lucide-react` `^0.487.0`, `clsx`, `tailwind-merge`, `class-variance-authority`
- **Validation:** `zod` `^4.6.7`, `react-hook-form` `^7.55.0`, `@hookform/resolvers` `^5.0.1`
- **Backend / Database / Auth / Storage:** Supabase (`@supabase/ssr` `^0.6.1`, `@supabase/supabase-js` `^2.49.4`)
- **Language:** TypeScript `^5.8.3`

## 2. Directory Structure
- `src/app/layout.tsx` — Root layout, metadata, globals CSS
- `src/app/page.tsx` — Redirects `/` to `/dashboard`
- `src/app/login/` — Login & Forgot Password UI + `loginAction`, `forgotPasswordAction`, `quickSignupAction` (to be removed), `logoutAction`
- `src/app/change-password/` — Forced initial password change page & `changePasswordAction`
- `src/app/(dashboard)/layout.tsx` — Dashboard shell wrapper (`AppShell`)
- `src/app/(dashboard)/<module>/` — 14 ERP modules (`page.tsx` Server Component + `*Client.tsx` + `actions.ts`)
- `src/components/layout/` — `AppShell.tsx`, `SidebarDrawer.tsx`, `MobileHeader.tsx`, `MobileBottomNav.tsx`, `nav-config.ts`, `ModuleShell.tsx`
- `src/components/ui/` — `badge.tsx`, `button.tsx`, `card.tsx`, `input.tsx`, `select.tsx`
- `src/components/erp/` — `PartyLedgerClient.tsx`
- `src/lib/supabase/` — `client.ts`, `server.ts`, `middleware.ts`
- `src/lib/auth/` — `admin-check.ts` (`verifyAdminSession`), `rate-limit.ts` (sliding-window memory limiter)
- `src/lib/erp/helpers.ts` — `requireAdminContext`, `generateDocNumber`, `generatePartyCode`, `computePaymentStatus`, `recordAuditLog`, `todayISO`
- `src/lib/utils.ts` — `cn`, `formatINR`, `formatKg`, `roundMoney`, `roundKg`, `formatDateIN`
- `src/types/database.ts` — TypeScript interfaces for all core entities
- `supabase/migrations/` — `0001_initial_schema.sql`, `0002_rls_and_storage.sql`, `0003_auth_security.sql`
- `scripts/create-admin.ts` — Idempotent CLI admin provisioning script

## 3. Authentication & Authorization Flow
- **Intended Flow:**
  1. `src/middleware.ts` -> `updateSession()` refreshes Supabase SSR cookies, checks `supabase.auth.getUser()`, redirects unauthenticated requests to `/login`, and enforces `/change-password` when `must_change_password` is true. *(Currently commented out!)*
  2. `src/app/(dashboard)/layout.tsx` calls `verifyAdminSession()` to verify `public.admins` (`is_active = true`, `deleted_at IS NULL`) and `must_change_password`. *(Currently commented out!)*
  3. Every Server Action calls `requireAdminContext()` -> `verifyAdminSession()` before executing any DB write.
  4. Supabase RLS (`is_active_admin()`, `is_owner_admin()`) enforces row-level access at the PostgreSQL layer.
