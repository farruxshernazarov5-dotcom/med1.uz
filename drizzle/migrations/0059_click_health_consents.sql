CREATE TABLE public.click_health_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  service_id text NOT NULL CHECK (service_id ~ '^[a-z0-9-]{2,60}$'),
  subject text NOT NULL CHECK (subject IN ('self','child')),
  lang text NOT NULL CHECK (lang IN ('uz','ru','en')),
  consent_version text NOT NULL CHECK (char_length(consent_version) BETWEEN 1 AND 40),
  consent_text text NOT NULL CHECK (char_length(consent_text) BETWEEN 50 AND 8000),
  text_sha256 text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
CREATE INDEX click_health_consents_user_idx ON public.click_health_consents (user_id, service_id, subject, created_at DESC);

GRANT SELECT, INSERT ON public.click_health_consents TO authenticated;
GRANT ALL ON public.click_health_consents TO service_role;
ALTER TABLE public.click_health_consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Own health consents are readable" ON public.click_health_consents
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Users record their own health consent" ON public.click_health_consents
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- The server, not the browser, sets the time and the checksum of the signed text.
CREATE OR REPLACE FUNCTION public.click_health_consent_stamp() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.created_at := now();
  NEW.revoked_at := NULL;
  NEW.text_sha256 := encode(sha256(convert_to(NEW.consent_text, 'UTF8')), 'hex');
  RETURN NEW;
END $$;
CREATE TRIGGER click_health_consent_stamp BEFORE INSERT ON public.click_health_consents
  FOR EACH ROW EXECUTE FUNCTION public.click_health_consent_stamp();

-- A consent record is never edited or deleted; its owner can only withdraw it.
CREATE OR REPLACE FUNCTION public.click_revoke_health_consent(_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  UPDATE public.click_health_consents SET revoked_at = now()
   WHERE id = _id AND user_id = auth.uid() AND revoked_at IS NULL;
  RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.click_revoke_health_consent(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.click_revoke_health_consent(uuid) TO authenticated;