CREATE TABLE public.diet_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  table_no smallint NOT NULL CHECK (table_no IN (1, 5, 7, 9, 10)),
  source text NOT NULL DEFAULT 'ai' CHECK (source IN ('ai', 'manual')),
  reasons jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (octet_length(reasons::text) < 4000),
  status text NOT NULL DEFAULT 'suggested' CHECK (status IN ('suggested', 'pending_doctor', 'confirmed', 'declined')),
  patient_name text,
  doctor_user_id uuid,
  doctor_name text,
  doctor_note text,
  requested_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX diet_plans_user_idx ON public.diet_plans (user_id, created_at DESC);
CREATE INDEX diet_plans_doctor_idx ON public.diet_plans (doctor_user_id, requested_at DESC) WHERE doctor_user_id IS NOT NULL;

GRANT SELECT, INSERT ON public.diet_plans TO authenticated;
GRANT ALL ON public.diet_plans TO service_role;

ALTER TABLE public.diet_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner or asked doctor reads diet plans" ON public.diet_plans
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (doctor_user_id = (select auth.uid()) AND status <> 'suggested'));

CREATE POLICY "Owner adds a suggested diet plan" ON public.diet_plans
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid()) AND status = 'suggested'
    AND doctor_user_id IS NULL AND doctor_name IS NULL AND doctor_note IS NULL
    AND patient_name IS NULL AND requested_at IS NULL AND reviewed_at IS NULL
  );

CREATE OR REPLACE FUNCTION public.request_diet_confirmation(p_plan uuid, p_doctor uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_doc_user uuid;
  v_doc_name text;
  v_name text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  SELECT d.user_id, d.full_name INTO v_doc_user, v_doc_name
    FROM public.doctors d WHERE d.id = p_doctor AND d.is_active AND d.user_id IS NOT NULL;
  IF v_doc_user IS NULL OR NOT public.has_role(v_doc_user, 'doctor'::public.app_role) THEN RAISE EXCEPTION 'doctor_unavailable'; END IF;
  IF v_doc_user = v_uid THEN RAISE EXCEPTION 'self_review'; END IF;
  IF (SELECT count(*) FROM public.diet_plans WHERE user_id = v_uid AND requested_at > now() - interval '1 day') >= 3 THEN
    RAISE EXCEPTION 'too_many_requests';
  END IF;
  SELECT full_name INTO v_name FROM public.profiles WHERE user_id = v_uid;
  UPDATE public.diet_plans
     SET status = 'pending_doctor', doctor_user_id = v_doc_user, doctor_name = v_doc_name, doctor_note = NULL,
         patient_name = COALESCE(NULLIF(trim(v_name), ''), 'Bemor'), requested_at = now(), reviewed_at = NULL
   WHERE id = p_plan AND user_id = v_uid AND status IN ('suggested', 'declined');
  IF NOT FOUND THEN RAISE EXCEPTION 'plan_not_found'; END IF;
  INSERT INTO public.notifications (user_id, title, message, type, link)
  VALUES (v_doc_user, 'Parhez tavsiyasini ko‘rib chiqing', 'Bemor parhez stoli tavsiyasini tasdiqlashingizni so‘radi.', 'system', '/diet-review');
END $$;

CREATE OR REPLACE FUNCTION public.review_diet_plan(p_plan uuid, p_approve boolean, p_note text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_patient uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  UPDATE public.diet_plans
     SET status = CASE WHEN p_approve THEN 'confirmed' ELSE 'declined' END,
         doctor_note = NULLIF(left(trim(COALESCE(p_note, '')), 500), ''), reviewed_at = now()
   WHERE id = p_plan AND doctor_user_id = v_uid AND status = 'pending_doctor'
   RETURNING user_id INTO v_patient;
  IF v_patient IS NULL THEN RAISE EXCEPTION 'plan_not_found'; END IF;
  INSERT INTO public.notifications (user_id, title, message, type, link)
  VALUES (v_patient, 'Parhez stoli bo‘yicha javob',
          CASE WHEN p_approve THEN 'Shifokor parhez stoli tavsiyasini tasdiqladi.' ELSE 'Shifokor parhez stoli tavsiyasini tasdiqlamadi. Izohni ilovada ko‘ring.' END,
          'system', '/nutrition/diet-table');
END $$;

REVOKE EXECUTE ON FUNCTION public.request_diet_confirmation(uuid, uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.review_diet_plan(uuid, boolean, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.request_diet_confirmation(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.review_diet_plan(uuid, boolean, text) TO authenticated, service_role;