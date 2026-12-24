-- 1. Partner applications: review fields are admin-only
DROP POLICY IF EXISTS "Users create own application" ON public.api_partner_applications;
CREATE POLICY "Users create own application" ON public.api_partner_applications
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND status = 'pending'
    AND reviewed_at IS NULL AND reviewed_by IS NULL
    AND review_notes IS NULL AND partner_id IS NULL
  );

-- 2. Partners: owners cannot change approval stamps
CREATE OR REPLACE FUNCTION public.guard_api_partner_approval()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT COALESCE(public.has_role(auth.uid(), 'admin'), false) THEN
    NEW.approved_at := OLD.approved_at;
    NEW.approved_by := OLD.approved_by;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_api_partner_approval ON public.api_partners;
CREATE TRIGGER trg_guard_api_partner_approval BEFORE UPDATE ON public.api_partners
  FOR EACH ROW EXECUTE FUNCTION public.guard_api_partner_approval();

-- 3. Public catalogue rows only for active parents
CREATE OR REPLACE FUNCTION public.is_active_clinic(_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.registered_clinics c WHERE c.id = _id AND c.is_active = true);
$$;
CREATE OR REPLACE FUNCTION public.is_active_diagnostics(_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.registered_diagnostics c WHERE c.id = _id AND c.is_active = true);
$$;
REVOKE ALL ON FUNCTION public.is_active_clinic(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_active_diagnostics(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_clinic(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_active_diagnostics(uuid) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Anyone can view active services" ON public.clinic_services;
CREATE POLICY "Anyone can view active services" ON public.clinic_services
  FOR SELECT USING (is_active = true AND public.is_active_clinic(clinic_id));

DROP POLICY IF EXISTS "Anyone can view active doctors" ON public.doctors;
CREATE POLICY "Anyone can view active doctors" ON public.doctors
  FOR SELECT USING (is_active = true AND (clinic_id IS NULL OR public.is_active_clinic(clinic_id)));

DROP POLICY IF EXISTS "Anyone can view active diagnostics services" ON public.diagnostics_services;
CREATE POLICY "Anyone can view active diagnostics services" ON public.diagnostics_services
  FOR SELECT USING (is_active = true AND public.is_active_diagnostics(center_id));

-- 4. Appointments: patient and clinic are fixed once booked
CREATE OR REPLACE FUNCTION public.guard_appointment_identity()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT COALESCE(public.has_role(auth.uid(), 'admin'), false) THEN
    IF NEW.patient_id IS DISTINCT FROM OLD.patient_id OR NEW.clinic_id IS DISTINCT FROM OLD.clinic_id THEN
      RAISE EXCEPTION 'appointment_owner_immutable' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_appointment_identity ON public.appointments;
CREATE TRIGGER trg_guard_appointment_identity BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.guard_appointment_identity();

-- 5. Visit totals are recounted, so re-completing a visit cannot inflate them
CREATE OR REPLACE FUNCTION public.sync_appointment_to_doctor_patients()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_existing_id UUID;
BEGIN
  IF NEW.doctor_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT id INTO v_existing_id
  FROM public.doctor_patients
  WHERE doctor_id = NEW.doctor_id AND phone = NEW.patient_phone
  LIMIT 1;

  IF v_existing_id IS NULL THEN
    INSERT INTO public.doctor_patients (
      doctor_id, patient_user_id, full_name, phone,
      source, appointment_id, last_visit_date, total_visits
    ) VALUES (
      NEW.doctor_id, NEW.patient_id, NEW.patient_name, NEW.patient_phone,
      'appointment', NEW.id, NEW.appointment_date::timestamptz,
      CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END
    );
  ELSIF NEW.status = 'completed' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'completed') THEN
    UPDATE public.doctor_patients
    SET total_visits = (
          SELECT count(*) FROM public.appointments a
          WHERE a.doctor_id = NEW.doctor_id AND a.patient_phone = NEW.patient_phone AND a.status = 'completed'
        ),
        last_visit_date = NEW.appointment_date::timestamptz,
        updated_at = now()
    WHERE id = v_existing_id;
  END IF;

  RETURN NEW;
END;
$function$;

-- 6. Audit log: direct user inserts get the real time and only a role they hold
CREATE OR REPLACE FUNCTION public.guard_audit_log_insert()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_user = 'authenticated' THEN
    NEW.created_at := now();
    IF NEW.role IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM unnest(enum_range(NULL::public.app_role)) r
      WHERE r::text = NEW.role AND public.has_role(auth.uid(), r)
    ) THEN
      NEW.role := NULL;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_audit_log_insert ON public.audit_logs;
CREATE TRIGGER trg_guard_audit_log_insert BEFORE INSERT ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.guard_audit_log_insert();

-- 7. AI usage rows are written by the server only
DROP POLICY IF EXISTS "Users can insert own usage" ON public.ai_usage;
REVOKE INSERT, UPDATE, DELETE ON public.ai_usage FROM authenticated, anon;

-- 8. Referrals: only the invited user may create a bare pending row; rewards need a paid plan
DROP POLICY IF EXISTS referral_self_insert_pending ON public.referrals;
CREATE POLICY referral_self_insert_pending ON public.referrals
  FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = referred_user_id
    AND referrer_id <> (select auth.uid())
    AND status = 'pending'::referral_status
    AND COALESCE(reward_credits, 0) = 0
    AND COALESCE(reward_months, 0) = 0
    AND COALESCE(reward_ai_credits, 0) = 0
    AND approved_at IS NULL AND subscribed_at IS NULL AND hold_until IS NULL
    AND subscription_amount IS NULL AND subscription_tier IS NULL
  );

CREATE OR REPLACE FUNCTION public.trg_referral_on_subscription()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_ref_id UUID;
BEGIN
  -- Only a paid, active plan counts; free trials never earn a reward.
  IF NEW.plan_id IS NULL OR COALESCE(NEW.tier, 'free') = 'free' OR COALESCE(NEW.status, '') <> 'active' THEN
    RETURN NEW;
  END IF;

  SELECT id INTO v_ref_id FROM public.referrals
    WHERE referred_user_id = NEW.owner_id AND status IN ('pending','registered')
    ORDER BY created_at ASC LIMIT 1;
  IF v_ref_id IS NULL THEN RETURN NEW; END IF;

  UPDATE public.referrals SET
    status = 'subscribed',
    subscribed_at = now(),
    subscription_tier = COALESCE(NEW.tier, subscription_tier),
    subscription_module = COALESCE(NEW.module_id, subscription_module),
    updated_at = now()
  WHERE id = v_ref_id;

  PERFORM public.apply_referral_reward(v_ref_id);
  RETURN NEW;
END;
$function$;
DROP TRIGGER IF EXISTS trg_referral_subscription_apply ON public.tenant_subscriptions;
CREATE TRIGGER trg_referral_subscription_apply
  AFTER INSERT OR UPDATE OF status, plan_id, tier ON public.tenant_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.trg_referral_on_subscription();

-- 9. Contract review happens once
CREATE OR REPLACE FUNCTION public.admin_review_contract(_contract_id uuid, _decision text, _notes text DEFAULT NULL::text)
 RETURNS contracts LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_row public.contracts;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  IF _decision NOT IN ('approved','rejected') THEN
    RAISE EXCEPTION 'invalid decision';
  END IF;

  UPDATE public.contracts
    SET approval_status = _decision::public.contract_approval_status,
        approved_by = auth.uid(),
        approved_at = now(),
        approval_notes = CASE WHEN _decision = 'approved' THEN _notes ELSE approval_notes END,
        rejected_reason = CASE WHEN _decision = 'rejected' THEN _notes ELSE rejected_reason END,
        status = CASE
          WHEN _decision = 'rejected' THEN 'cancelled'::contract_status
          WHEN _decision = 'approved' AND collected_signatures >= required_signatures THEN 'active'::contract_status
          ELSE status
        END,
        signed_at = CASE
          WHEN _decision = 'approved' AND collected_signatures >= required_signatures AND signed_at IS NULL THEN now()
          ELSE signed_at
        END,
        updated_at = now()
    WHERE id = _contract_id AND approval_status = 'pending'::public.contract_approval_status
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'already_reviewed';
  END IF;

  INSERT INTO public.contract_notifications(contract_id, user_id, channel, kind, payload)
  VALUES (
    _contract_id,
    v_row.owner_id,
    'in_app',
    'admin_' || _decision,
    jsonb_build_object('notes', _notes, 'admin_id', auth.uid())
  );

  RETURN v_row;
END $function$;

-- 10. Card lookup returns a shortened holder name only
CREATE OR REPLACE FUNCTION public.cash_wallet_lookup_card(_card text)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  rid uuid;
  rname text;
  masked text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  IF _card !~ '^[0-9]{16}$' THEN RETURN jsonb_build_object('ok', false, 'error', 'invalid_card'); END IF;
  SELECT w.user_id INTO rid FROM public.cash_wallets w WHERE w.card_number = _card;
  IF rid IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'not_found'); END IF;
  IF rid = auth.uid() THEN RETURN jsonb_build_object('ok', false, 'error', 'self'); END IF;

  SELECT COALESCE(
    NULLIF(trim(p.full_name), ''),
    NULLIF(trim(u.raw_user_meta_data->>'full_name'), ''),
    NULLIF(trim(u.raw_user_meta_data->>'name'), '')
  ) INTO rname
  FROM auth.users u
  LEFT JOIN public.profiles p ON p.user_id = u.id
  WHERE u.id = rid;

  IF rname IS NULL THEN
    masked := 'Med ALL foydalanuvchisi';
  ELSE
    rname := regexp_replace(rname, '\s+', ' ', 'g');
    masked := split_part(rname, ' ', 1)
      || CASE WHEN split_part(rname, ' ', 2) <> '' THEN ' ' || left(split_part(rname, ' ', 2), 1) || '.' ELSE '' END;
  END IF;

  RETURN jsonb_build_object('ok', true, 'name', masked, 'card_last4', right(_card, 4));
END $function$;

-- 11. Sign-up: only self-service roles may come from sign-up data
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_role TEXT;
BEGIN
  INSERT INTO public.profiles (user_id, full_name, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  );

  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'patient');
  IF v_role NOT IN ('patient','clinic','vendor','diagnostics','maternity','cosmetology','doctor','pharmacy','bloodbank','dental') THEN
    v_role := 'patient';
  END IF;
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, v_role::app_role);

  PERFORM public.ensure_referral_code(
    NEW.id,
    CASE WHEN v_role = 'patient' THEN 'patient' ELSE 'org' END,
    v_role
  );

  PERFORM public.ensure_referral_wallet(NEW.id);

  RETURN NEW;
END;
$function$;

-- 12. A payment that names a package cannot be created below that package's price
CREATE OR REPLACE FUNCTION public.guard_platform_payment_package_price()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE
  v_hint text;
  v_price numeric;
BEGIN
  IF COALESCE(NEW.purpose, '') = 'cash_wallet_topup' THEN RETURN NEW; END IF;
  IF NEW.package_id IS NOT NULL THEN
    SELECT price INTO v_price FROM public.payment_packages WHERE id = NEW.package_id;
  ELSE
    v_hint := NULLIF(split_part(COALESCE(NEW.purpose, ''), ':', 2), '');
    IF v_hint IS NOT NULL THEN
      SELECT max(price) INTO v_price FROM public.payment_packages
       WHERE is_active AND (code = v_hint OR code = 'sub_' || v_hint OR code = 'coin_' || v_hint);
    END IF;
  END IF;
  IF v_price IS NOT NULL AND NEW.amount < v_price THEN
    RAISE EXCEPTION 'amount_below_package_price' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_platform_payment_package_price ON public.platform_payments;
CREATE TRIGGER trg_guard_platform_payment_package_price
  BEFORE INSERT ON public.platform_payments
  FOR EACH ROW EXECUTE FUNCTION public.guard_platform_payment_package_price();