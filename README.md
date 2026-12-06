# Warsi Traders — Chicken Trading ERP

A mobile-first, lightweight, production-ready Chicken Trading ERP built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase (PostgreSQL + Auth + Storage)**.

## Tech Stack
- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS, Lucide React
- **Backend**: Next.js Server Actions, Route Handlers, Zod Validation
- **Database & Auth**: Supabase PostgreSQL (20 normalized tables + RLS), Supabase Auth, Supabase Storage
- **PWA**: Installable on iPhone Safari & Android Chrome

## Setup Instructions
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Supabase URL, Anon Key, and Service Role Key.
3. Run the SQL migrations in `supabase/migrations/` and `supabase/seed.sql` in your Supabase SQL Editor.
4. Start the development server:
   ```bash
   npm run dev
   ```
