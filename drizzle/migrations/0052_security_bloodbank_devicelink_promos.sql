CREATE OR REPLACE FUNCTION public.guard_blood_bank_activation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.role() = 'service_role' OR public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.is_active := false;
  ELSIF NEW.is_active IS DISTINCT FROM OLD.is_active AND NEW.is_active = true THEN
    NEW.is_active := OLD.is_active;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_blood_bank_activation ON public.blood_banks_registered;
CREATE TRIGGER trg_guard_blood_bank_activation BEFORE INSERT OR UPDATE ON public.blood_banks_registered
FOR EACH ROW EXECUTE FUNCTION public.guard_blood_bank_activation();

ALTER TABLE public.device_link_tokens ADD COLUMN IF NOT EXISTS session_id uuid;
DROP POLICY IF EXISTS "Owner creates own link tokens" ON public.device_link_tokens;

CREATE OR REPLACE FUNCTION public.device_link_session_active(_session_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM auth.sessions s WHERE s.id = _session_id AND s.user_id = _user_id
    AND (s.not_after IS NULL OR s.not_after > now()));
$$;
REVOKE EXECUTE ON FUNCTION public.device_link_session_active(uuid, uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.device_link_session_active(uuid, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.increment_promo_impressions(_ids uuid[])
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.promotions SET view_count = COALESCE(view_count, 0) + 1 WHERE id = ANY(_ids[1:10]);
$$;
REVOKE EXECUTE ON FUNCTION public.increment_promo_impressions(uuid[]) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_promo_impressions(uuid[]) TO service_role;