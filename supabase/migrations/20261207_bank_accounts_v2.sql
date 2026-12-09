-- Migration: Recreate bank_accounts with Venezuelan Pago Móvil / bank code fields & align payment_status.payment_state

ALTER TABLE public.payment_status
  DROP CONSTRAINT IF EXISTS payment_status_bank_account_id_fkey;

DROP TABLE IF EXISTS public.bank_accounts CASCADE;

CREATE TABLE public.bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_prefix varchar(4) NOT NULL CHECK (phone_prefix ~ '^\d{4}$'),
  phone_number varchar(7) NOT NULL CHECK (phone_number ~ '^\d{7}$'),
  id_type varchar(1) NOT NULL CHECK (id_type IN ('V', 'E', 'P', 'R', 'J', 'G')),
  id_number integer NOT NULL CHECK (id_number > 0 AND id_number < 99999999),
  bank varchar(4) NOT NULL,
  currency text NOT NULL DEFAULT 'USD',
  notes text NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

UPDATE public.payment_status
SET bank_account_id = NULL
WHERE bank_account_id IS NOT NULL;

ALTER TABLE public.payment_status
  ADD CONSTRAINT payment_status_bank_account_id_fkey
  FOREIGN KEY (bank_account_id) REFERENCES public.bank_accounts(id) ON DELETE SET NULL;

ALTER TABLE public.payment_status
  DROP CONSTRAINT IF EXISTS payment_status_payment_state_check;

UPDATE public.payment_status
SET payment_state = CASE
  WHEN payment_state = 'not_sent' THEN 'unassigned'
  WHEN payment_state = 'sent' THEN 'pending'
  WHEN payment_state IN ('payment_pending', 'payment_done') THEN 'in_review'
  WHEN payment_state = 'confirmed' THEN 'completed'
  ELSE payment_state
END
WHERE payment_state IN ('not_sent', 'sent', 'payment_pending', 'payment_done', 'confirmed');

ALTER TABLE public.payment_status
  ALTER COLUMN payment_state SET DEFAULT 'unassigned';

ALTER TABLE public.payment_status
  ADD CONSTRAINT payment_status_payment_state_check
  CHECK (payment_state IN ('unassigned', 'pending', 'in_review', 'completed', 'approved'));

ALTER TABLE public.payment_batches
  ADD COLUMN IF NOT EXISTS alias text NULL;

ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;

NOTIFY pgrst, 'reload schema';
