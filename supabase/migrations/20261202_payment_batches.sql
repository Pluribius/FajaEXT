-- Migration: Dedicated payment_batches table and payment_status.batch_id relation
CREATE TABLE IF NOT EXISTS public.payment_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  is_open boolean NOT NULL DEFAULT true,
  max_users integer NULL CHECK (max_users IS NULL OR max_users > 0),
  auto_close_at timestamptz NULL,
  rule_combiner text NOT NULL DEFAULT 'OR' CHECK (rule_combiner IN ('AND', 'OR')),
  created_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz NULL
);

-- Enforce at most ONE open payment batch at a time
CREATE UNIQUE INDEX IF NOT EXISTS only_one_open_payment_batch
  ON public.payment_batches (is_open)
  WHERE (is_open = true);

-- Align payment_status.batch_id with payment_batches.id
ALTER TABLE public.payment_status
  ADD COLUMN IF NOT EXISTS batch_id uuid NULL REFERENCES public.payment_batches(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_payment_status_batch_id
  ON public.payment_status (batch_id);
