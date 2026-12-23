-- ============================================================================
-- communX — Migration 0001: Extensions, Utility Triggers & Sequences
-- Target: Supabase PostgreSQL 15+
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Sequence for human-readable verified member codes (e.g. CX-2026-0001)
CREATE SEQUENCE IF NOT EXISTS public.member_code_seq
  AS bigint
  START WITH 1
  INCREMENT BY 1
  NO CYCLE;

-- Strictly deny direct sequence access to client roles
REVOKE ALL ON SEQUENCE public.member_code_seq FROM PUBLIC;
REVOKE ALL ON SEQUENCE public.member_code_seq FROM anon, authenticated;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- Helper generating the next formatted member code
CREATE OR REPLACE FUNCTION public.next_member_code()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_seq bigint;
BEGIN
  v_seq := nextval('public.member_code_seq');
  RETURN 'CX-' || to_char(now(), 'YYYY') || '-' || lpad(v_seq::text, 4, '0');
END;
$$;

REVOKE ALL ON FUNCTION public.next_member_code() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.next_member_code() FROM anon, authenticated;

-- Helper deriving uppercase initials from a full name
CREATE OR REPLACE FUNCTION public.derive_initials(p_full_name text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v_parts text[];
  v_clean text;
BEGIN
  v_clean := trim(regexp_replace(COALESCE(p_full_name, ''), '\s+', ' ', 'g'));
  IF v_clean = '' THEN
    RETURN 'CX';
  END IF;
  v_parts := string_to_array(v_clean, ' ');
  IF array_length(v_parts, 1) = 1 THEN
    RETURN upper(left(v_parts[1], 2));
  END IF;
  RETURN upper(left(v_parts[1], 1) || left(v_parts[array_length(v_parts, 1)], 1));
END;
$$;
