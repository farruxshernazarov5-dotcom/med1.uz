CREATE OR REPLACE FUNCTION public.guard_contract_approval_insert()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated','anon') AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.approval_status := 'pending';
    NEW.approved_by := NULL;
    NEW.approved_at := NULL;
    IF NEW.status::text NOT IN ('draft','pending_signature') THEN
      NEW.status := 'draft';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.guard_contract_approval()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated','anon') AND NOT public.has_role(auth.uid(), 'admin') THEN
    IF NEW.approval_status IS DISTINCT FROM OLD.approval_status
       OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
       OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
       OR NEW.approval_notes IS DISTINCT FROM OLD.approval_notes THEN
      RAISE EXCEPTION 'Only administrators can change contract approval';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status::text = 'active' THEN
      RAISE EXCEPTION 'Only administrators or the signing process can activate contracts';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP POLICY IF EXISTS ads_public_read_active ON public.med1_ad_campaigns;
CREATE OR REPLACE VIEW public.med1_ad_campaigns_public AS
SELECT id, owner_id, placement_id, entity_type, entity_id, title, brand_name, logo_url, website_url,
       telegram_url, instagram_url, youtube_url, phone, address, region, specialty, lat, lng,
       description, bid_amount, top_rank, status, duration_days, start_date, end_date,
       impressions, clicks, created_at, updated_at
FROM public.med1_ad_campaigns
WHERE status = 'active' AND (end_date IS NULL OR end_date > now());
GRANT SELECT ON public.med1_ad_campaigns_public TO anon, authenticated;
GRANT ALL ON public.med1_ad_campaigns_public TO service_role;

CREATE OR REPLACE FUNCTION public.sync_doctor_appointment_payment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
  IF NEW.purpose = 'doctor_appointment' AND NEW.reference_id IS NOT NULL
     AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'paid' THEN
      UPDATE public.doctor_ext_appointments
        SET payment_status = 'paid', status = 'confirmed',
            paid_at = COALESCE(NEW.paid_at, now()), payment_id = NEW.id, updated_at = now()
      WHERE id = NEW.reference_id::uuid
        AND patient_id = NEW.user_id
        AND COALESCE(price, 0) > 0
        AND NEW.amount >= price;
    ELSIF NEW.status IN ('cancelled', 'failed', 'expired') THEN
      UPDATE public.doctor_ext_appointments
        SET payment_status = 'failed', status = 'cancelled', updated_at = now()
      WHERE id = NEW.reference_id::uuid AND payment_status <> 'paid' AND patient_id = NEW.user_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;