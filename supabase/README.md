# communX — Supabase Backend Setup Guide

This folder contains the complete, production-ready SQL schema, triggers, RPCs, RLS policies, private Storage buckets, roles seed, and self-locking Super Admin bootstrap script.

## Step-by-Step Setup

1. **Create a Supabase project** at https://supabase.com/dashboard.
2. **Configure Authentication** (`Authentication → Sign In / Providers → Email`):
   - Enable **Email** provider.
   - Ensure **Confirm email** is **ON** (required for communX).
   - Set **Site URL** to your production URL (or `http://localhost:5174` during local dev).
   - Add Redirect URLs:
     - `http://localhost:5174/login`
     - `http://localhost:5174/dashboard`
     - `http://localhost:5174/reset-password`
     - *(plus your deployed Vercel domain equivalents)*
3. **Run SQL Migrations in exact order** inside the **SQL Editor** (or via `supabase db push`):
   1. `migrations/0001_extensions_and_helpers.sql`
   2. `migrations/0002_core_tables.sql`
   3. `migrations/0003_workflow_tables.sql`
   4. `migrations/0004_auth_triggers_and_views.sql`
   5. `migrations/0005_security_functions_rpcs.sql`
   6. `migrations/0006_rls_policies.sql`
   7. `migrations/0007_storage_buckets_and_rls.sql`
4. **Seed the 11 roles**: run `seed.sql` (inserts zero fake members, events, projects, or financial records).
5. **Configure frontend environment**:
   - Copy `.env.example` → `.env.local` (gitignored).
   - Fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (**never** put `service_role` in frontend env vars).
6. **Bootstrap the first Super Admin (once)**:
   - Sign up using the owner email and **click the email verification link**.
   - Open `bootstrap/bootstrap_first_super_admin.sql`, replace `REPLACE_WITH_OWNER_EMAIL@example.com`, and execute **once** in the Supabase SQL Editor.
   - Re-running it afterward raises an error by design (`bootstrap locked`).
