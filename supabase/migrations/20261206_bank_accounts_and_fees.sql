-- Migration: bank_accounts and payment_status $30 processing fee columns

CREATE TABLE IF NOT EXISTS public.bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_name text NOT NULL,
  account_holder text NOT NULL,
  account_number text NOT NULL,
  account_type text NULL,
  document_id_ref text NULL,
  currency text NOT NULL DEFAULT 'USD',
  notes text NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.payment_status
  ADD COLUMN IF NOT EXISTS fee_amount numeric(10,2) NOT NULL DEFAULT 30.00,
  ADD COLUMN IF NOT EXISTS payment_state text NOT NULL DEFAULT 'not_sent'
    CHECK (payment_state IN ('not_sent', 'sent', 'payment_pending', 'payment_done', 'confirmed')),
  ADD COLUMN IF NOT EXISTS bank_account_id uuid NULL REFERENCES public.bank_accounts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS bank_details_sent_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS confirmation_code text NULL,
  ADD COLUMN IF NOT EXISTS receipt_url text NULL,
  ADD COLUMN IF NOT EXISTS user_submitted_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS confirmed_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS confirmed_by uuid NULL REFERENCES auth.users(id);

ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;

NOTIFY pgrst, 'reload schema';
