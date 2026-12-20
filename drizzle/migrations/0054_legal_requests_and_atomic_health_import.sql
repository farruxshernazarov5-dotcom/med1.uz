ALTER TABLE public.doctors_external ADD COLUMN is_hidden boolean NOT NULL DEFAULT false, ADD COLUMN verified_at timestamptz;
DROP POLICY "Doctors external are viewable by everyone" ON public.doctors_external;
CREATE POLICY "Visible external doctors anon" ON public.doctors_external FOR SELECT TO anon USING (NOT is_hidden);
CREATE POLICY "Visible external doctors authenticated" ON public.doctors_external FOR SELECT TO authenticated USING (NOT is_hidden);
CREATE INDEX doctors_external_visible_idx ON public.doctors_external(is_hidden,id);
CREATE TABLE public.legal_takedown_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 requester_id uuid NOT NULL,
 doctor_id uuid REFERENCES public.doctors_external(id) ON DELETE SET NULL,
 profile_path text NOT NULL,
 request_kind text NOT NULL,
 requester_name text NOT NULL,
 contact text NOT NULL,
 reason text NOT NULL,
 status text NOT NULL DEFAULT 'pending',
 admin_reply text,
 reviewed_by uuid,
 reviewed_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.legal_takedown_requests TO authenticated;
GRANT ALL ON public.legal_takedown_requests TO service_role;
ALTER TABLE public.legal_takedown_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Requester or admin reads legal requests" ON public.legal_takedown_requests FOR SELECT TO authenticated USING (requester_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE INDEX legal_requests_owner_idx ON public.legal_takedown_requests(requester_id,created_at DESC);
CREATE INDEX legal_requests_doctor_idx ON public.legal_takedown_requests(doctor_id);
CREATE INDEX legal_requests_pending_idx ON public.legal_takedown_requests(status,created_at DESC);
CREATE OR REPLACE FUNCTION public.submit_legal_request(p_doctor_id uuid,p_kind text,p_name text,p_contact text,p_reason text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid:=auth.uid(); d public.doctors_external; rid uuid;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF p_kind NOT IN ('remove','correct','claim') OR length(trim(p_name)) NOT BETWEEN 2 AND 120 OR length(trim(p_contact)) NOT BETWEEN 5 AND 160 OR length(trim(p_reason)) NOT BETWEEN 10 AND 2000 THEN RAISE EXCEPTION 'Invalid request'; END IF;
 SELECT * INTO d FROM public.doctors_external WHERE id=p_doctor_id AND NOT is_hidden;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profile unavailable'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(u::text||p_doctor_id::text||p_kind,0));
 SELECT id INTO rid FROM public.legal_takedown_requests WHERE requester_id=u AND doctor_id=p_doctor_id AND request_kind=p_kind AND status='pending' LIMIT 1;
 IF rid IS NOT NULL THEN RETURN rid; END IF;
 INSERT INTO public.legal_takedown_requests(requester_id,doctor_id,profile_path,request_kind,requester_name,contact,reason) VALUES(u,p_doctor_id,'/doctors/ext/'||d.slug,p_kind,trim(p_name),trim(p_contact),trim(p_reason)) RETURNING id INTO rid;
 INSERT INTO public.notifications(user_id,title,message,type,link) SELECT user_id,'Yangi huquqiy murojaat','Murojaat #'||left(rid::text,8)||'. Shaxsni va talabni tekshiring.','system','/admin/legal' FROM public.user_roles WHERE role='admin';
 RETURN rid;
END $$;
REVOKE ALL ON FUNCTION public.submit_legal_request(uuid,text,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_legal_request(uuid,text,text,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.review_legal_request(p_id uuid,p_action text,p_reply text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.legal_takedown_requests;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') OR auth.uid() IS NULL THEN RAISE EXCEPTION 'Admin required'; END IF;
 IF p_action NOT IN ('hide','reject','restore','verify','resolve') OR length(trim(p_reply)) NOT BETWEEN 10 AND 2000 THEN RAISE EXCEPTION 'A reasoned reply is required'; END IF;
 SELECT * INTO r FROM public.legal_takedown_requests WHERE id=p_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Request unavailable'; END IF;
 IF p_action IN ('hide','restore','verify') AND r.doctor_id IS NULL THEN RAISE EXCEPTION 'Profile unavailable'; END IF;
 IF p_action='hide' THEN UPDATE public.doctors_external SET is_hidden=true,updated_at=now() WHERE id=r.doctor_id;
 ELSIF p_action='restore' THEN UPDATE public.doctors_external SET is_hidden=false,updated_at=now() WHERE id=r.doctor_id;
 ELSIF p_action='verify' THEN UPDATE public.doctors_external SET verified_at=now(),updated_at=now() WHERE id=r.doctor_id;
 END IF;
 UPDATE public.legal_takedown_requests SET status=CASE WHEN p_action='hide' THEN 'hidden' WHEN p_action='reject' THEN 'rejected' WHEN p_action='restore' THEN 'restored' ELSE 'resolved' END,admin_reply=trim(p_reply),reviewed_by=auth.uid(),reviewed_at=now() WHERE id=p_id;
 INSERT INTO public.notifications(user_id,title,message,type,link) VALUES(r.requester_id,'Huquqiy murojaat holati yangilandi','Murojaat #'||left(r.id::text,8)||' bo‘yicha javobni shaxsiy sahifada o‘qing.','system','/legal-requests');
END $$;
REVOKE ALL ON FUNCTION public.review_legal_request(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.review_legal_request(uuid,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.save_health_import(p_rows jsonb,p_replace_types text[],p_day_start timestamptz,p_sleep_start timestamptz) RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE u uuid:=auth.uid(); n integer:=0; x jsonb;
BEGIN
 IF u IS NULL OR jsonb_typeof(p_rows) IS DISTINCT FROM 'array' OR jsonb_array_length(p_rows)>5000 THEN RAISE EXCEPTION 'Invalid import'; END IF;
 IF p_day_start IS NULL OR p_sleep_start IS NULL OR p_day_start<now()-interval '16 days' OR p_sleep_start<now()-interval '16 days' OR p_day_start>now() OR p_sleep_start>now() THEN RAISE EXCEPTION 'Invalid window'; END IF;
 IF NOT coalesce(p_replace_types,ARRAY[]::text[]) <@ ARRAY['activity_steps','activity_calories','sleep_session']::text[] THEN RAISE EXCEPTION 'Invalid replacement'; END IF;
 FOR x IN SELECT value FROM jsonb_array_elements(p_rows) LOOP
  IF x->>'record_type' IS NULL OR x->>'record_type' NOT IN ('activity_steps','activity_calories','sleep_session','vital_pulse','vital_spo2','vital_bp','vital_hrv') OR x->'value'->>'source' IS DISTINCT FROM 'health_connect' OR x->>'recorded_at' IS NULL THEN RAISE EXCEPTION 'Invalid record'; END IF;
 END LOOP;
 PERFORM pg_advisory_xact_lock(hashtextextended('health:'||u::text,0));
 DELETE FROM public.health_records WHERE user_id=u AND record_type=ANY(p_replace_types) AND value->>'source'='health_connect' AND recorded_at>=CASE WHEN record_type='sleep_session' THEN p_sleep_start ELSE p_day_start END;
 INSERT INTO public.health_records(user_id,record_type,recorded_at,value)
 SELECT u,x->>'record_type',(x->>'recorded_at')::timestamptz,x->'value' FROM jsonb_array_elements(p_rows) x WHERE NOT EXISTS (SELECT 1 FROM public.health_records h WHERE h.user_id=u AND h.record_type=x->>'record_type' AND h.recorded_at=(x->>'recorded_at')::timestamptz AND h.value->>'source'='health_connect');
 GET DIAGNOSTICS n=ROW_COUNT; RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.save_health_import(jsonb,text[],timestamptz,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_health_import(jsonb,text[],timestamptz,timestamptz) TO authenticated;