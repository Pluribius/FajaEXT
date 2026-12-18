-- Migration: Server-side onboarding trigger on auth.users to prevent 401/42501 RLS
-- and 23503/409 FK errors during signup when email confirmation is enabled.

-- 1. Trigger function: provision users_info, contact_info, and verification_status
-- (trg_users_info_create_payment_status on public.users_info automatically creates payment_status)
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_meta jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_full_name text := NULLIF(trim(COALESCE(v_meta->>'full_name', '')), '');
  v_first_name text := NULLIF(trim(COALESCE(v_meta->>'first_name', '')), '');
  v_last_name text := NULLIF(trim(COALESCE(v_meta->>'last_name', '')), '');
  v_raw_id text := regexp_replace(COALESCE(v_meta->>'id_number', ''), '\D', '', 'g');
  v_id_number text;
  v_id_type boolean := COALESCE((v_meta->>'id_type')::boolean, true);
  v_phone text := NULLIF(trim(COALESCE(v_meta->>'phone', '')), '');
  v_company text := NULLIF(trim(COALESCE(v_meta->>'company', '')), '');
  v_raw_role text := lower(trim(COALESCE(v_meta->>'role', 'user')));
  v_role public.user_role := 'user'::public.user_role;
BEGIN
  IF v_first_name IS NULL AND v_full_name IS NOT NULL THEN
    v_first_name := split_part(v_full_name, ' ', 1);
    v_last_name := NULLIF(trim(substring(v_full_name from length(v_first_name) + 2)), '');
  END IF;

  v_first_name := COALESCE(v_first_name, 'Usuario');
  v_last_name := COALESCE(v_last_name, 'Registrado');

  IF v_raw_id <> '' THEN
    v_id_number := v_raw_id;
  ELSE
    v_id_number := 'TEMP-' || substr(replace(NEW.id::text, '-', ''), 1, 12);
  END IF;

  IF v_raw_role IN ('admin', 'administrador') THEN
    v_role := 'admin'::public.user_role;
  ELSIF v_raw_role IN ('viewer', 'visor', 'auditor') THEN
    v_role := 'viewer'::public.user_role;
  ELSE
    v_role := 'user'::public.user_role;
  END IF;

  INSERT INTO public.users_info (id, first_name, last_name, id_number, role, "ID_Type")
  VALUES (NEW.id, v_first_name, v_last_name, v_id_number, v_role, v_id_type)
  ON CONFLICT (id) DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    id_number = CASE
      WHEN public.users_info.id_number LIKE 'TEMP-%' THEN EXCLUDED.id_number
      ELSE public.users_info.id_number
    END,
    "ID_Type" = EXCLUDED."ID_Type";

  INSERT INTO public.contact_info (id, email, phone)
  VALUES (NEW.id, lower(trim(COALESCE(NEW.email, ''))), v_phone)
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    phone = COALESCE(EXCLUDED.phone, public.contact_info.phone);

  INSERT INTO public.verification_status (id, status, company)
  VALUES (NEW.id, 'pending', v_company)
  ON CONFLICT (id) DO UPDATE SET
    company = COALESCE(EXCLUDED.company, public.verification_status.company);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- 2. Ensure authenticated users can read/insert/update their own documents row after confirmation
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can select own documents" ON public.documents;
CREATE POLICY "Users can select own documents"
  ON public.documents FOR SELECT
  TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own documents" ON public.documents;
CREATE POLICY "Users can insert own documents"
  ON public.documents FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "Users can update own documents" ON public.documents;
CREATE POLICY "Users can update own documents"
  ON public.documents FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

NOTIFY pgrst, 'reload schema';
