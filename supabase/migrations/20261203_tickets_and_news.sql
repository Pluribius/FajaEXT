-- Migration: Normalized support_tickets, support_ticket_nodes, news, and email_server_settings

-- 1. Support Tickets & Nodes (with ON DELETE CASCADE)
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  user_name text NOT NULL,
  user_email text NOT NULL,
  subject text NOT NULL,
  category text NOT NULL,
  priority text NOT NULL DEFAULT 'Media',
  status text NOT NULL DEFAULT 'Abierto',
  forked_from_ticket_id text NULL,
  forked_from_node_id text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz NULL
);

CREATE TABLE IF NOT EXISTS public.support_ticket_nodes (
  node_id text PRIMARY KEY,
  ticket_id text NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  parent_node_id text NULL,
  type text NOT NULL CHECK (type IN ('start', 'middle', 'end')),
  author_id text NULL,
  author_name text NOT NULL,
  issue_type text NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_ticket_nodes_ticket_id
  ON public.support_ticket_nodes (ticket_id);

-- 2. News Table
CREATE TABLE IF NOT EXISTS public.news (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL,
  summary text NOT NULL,
  content text NOT NULL,
  author text NOT NULL,
  important boolean NOT NULL DEFAULT false,
  image_url text NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  scopes text[] NOT NULL DEFAULT ARRAY['anonymous', 'users', 'viewers', 'admins'],
  show_author boolean NOT NULL DEFAULT true,
  send_email boolean NOT NULL DEFAULT false,
  email_sent_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Email Server Settings
CREATE TABLE IF NOT EXISTS public.email_server_settings (
  id text PRIMARY KEY DEFAULT 'default',
  host text NOT NULL,
  port integer NOT NULL DEFAULT 587,
  secure boolean NOT NULL DEFAULT false,
  sender_name text NOT NULL DEFAULT 'FAJAEXT',
  sender_email text NOT NULL,
  username text NOT NULL,
  password text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS (service role bypasses RLS; authenticated users can read active news)
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_ticket_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_server_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active news" ON public.news;
CREATE POLICY "Public read active news"
  ON public.news FOR SELECT
  USING (status = 'active');
