-- Consolidated Idempotent Migration for FAJAEXT
-- Anchored to existing: public.users_info, public.contact_info, public.documents, public.verification_status, public.payment_status

-- 1. Payment Batches
CREATE TABLE IF NOT EXISTS public.payment_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  max_users integer NULL CHECK (max_users IS NULL OR max_users > 0),
  close_date timestamptz NULL,
  condition_combiner text NOT NULL DEFAULT 'OR' CHECK (condition_combiner IN ('AND', 'OR')),
  created_by uuid NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  closed_at timestamptz NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_single_open_payment_batch
  ON public.payment_batches ((status))
  WHERE status = 'open';

ALTER TABLE public.payment_status
  ADD COLUMN IF NOT EXISTS batch_id uuid NULL REFERENCES public.payment_batches(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_payment_status_batch_id
  ON public.payment_status (batch_id);

-- 2. Support Tickets & Nodes (ON DELETE CASCADE)
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code text UNIQUE,
  user_id uuid NULL REFERENCES public.users_info(id) ON DELETE SET NULL,
  user_name text NOT NULL,
  user_email text NOT NULL,
  subject text NOT NULL,
  category text NOT NULL,
  priority text NOT NULL DEFAULT 'Media',
  status text NOT NULL DEFAULT 'Abierto',
  forked_from_ticket_id uuid NULL REFERENCES public.support_tickets(id) ON DELETE SET NULL,
  forked_from_node_id text NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  closed_at timestamptz NULL
);

CREATE TABLE IF NOT EXISTS public.support_ticket_nodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  node_id text NOT NULL UNIQUE,
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  parent_node_id text NULL,
  type text NOT NULL CHECK (type IN ('start', 'middle', 'end')),
  author_id uuid NULL REFERENCES auth.users(id),
  author_name text NOT NULL,
  issue_type text NULL,
  body text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_ticket_nodes_ticket_id
  ON public.support_ticket_nodes (ticket_id);

-- 3. Activity Logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NULL REFERENCES public.users_info(id) ON DELETE SET NULL,
  actor_name text,
  actor_email text,
  event_type text NOT NULL,
  description text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at
  ON public.activity_logs (created_at DESC);

-- Backfill initial registration & verification events from existing users_info / verification_status
INSERT INTO public.activity_logs (user_id, actor_name, actor_email, event_type, description, created_at)
SELECT
  u.id,
  TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')),
  c.email,
  'register',
  'Registro de usuario en plataforma',
  u.created_at
FROM public.users_info u
LEFT JOIN public.contact_info c ON c.id = u.id
WHERE NOT EXISTS (
  SELECT 1 FROM public.activity_logs al WHERE al.user_id = u.id AND al.event_type = 'register'
);

INSERT INTO public.activity_logs (user_id, actor_name, actor_email, event_type, description, created_at)
SELECT
  v.id,
  TRIM(COALESCE(u.first_name, '') || ' ' || COALESCE(u.last_name, '')),
  c.email,
  'verification_update',
  'Expediente verificado en plataforma',
  v.verified_at
FROM public.verification_status v
JOIN public.users_info u ON u.id = v.id
LEFT JOIN public.contact_info c ON c.id = u.id
WHERE v.verified_at IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.activity_logs al WHERE al.user_id = v.id AND al.event_type = 'verification_update'
  );

-- 4. News Table
CREATE TABLE IF NOT EXISTS public.news (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL,
  summary text NOT NULL,
  content text NOT NULL,
  author text NOT NULL,
  important boolean DEFAULT false,
  image_url text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  scopes text[] NOT NULL DEFAULT ARRAY['anonymous', 'users']::text[],
  show_author boolean NOT NULL DEFAULT true,
  send_email boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS Policies
ALTER TABLE public.payment_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_ticket_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active news" ON public.news;
CREATE POLICY "Public read active news"
  ON public.news FOR SELECT
  USING (status = 'active');

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
