CREATE UNIQUE INDEX nasiya_one_active_purchase ON public.nasiya_checkouts(user_id,purpose,COALESCE(reference_id,''),base_amount) WHERE state IN ('creating','created','unknown');
CREATE FUNCTION public.nasiya_settle_patient_invoice() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.nasiya_checkouts%ROWTYPE;
BEGIN
 IF NEW.provider<>'uzum_nasiya' OR NEW.status<>'paid' OR OLD.status IN ('paid','completed') THEN RETURN NEW; END IF;
 SELECT * INTO c FROM public.nasiya_checkouts WHERE payment_id=NEW.id;
 IF NOT FOUND OR c.user_id<>NEW.user_id OR c.contract_id IS NULL THEN RAISE EXCEPTION 'nasiya_contract_missing'; END IF;
 IF split_part(c.purpose,':',1)='clinic_invoice' THEN
  UPDATE public.clinic_payments SET status='paid',provider='uzum_nasiya',transaction_id=c.contract_id::text,updated_at=now()
  WHERE id=c.reference_id::uuid AND patient_id=c.user_id AND status NOT IN ('paid','completed','cancelled') AND amount=c.base_amount;
  IF NOT FOUND THEN RAISE EXCEPTION 'invoice_changed'; END IF;
 ELSIF split_part(c.purpose,':',1)='dental_invoice' THEN
  UPDATE public.dental_transactions SET paid_amount=total_amount,status='paid',payment_method='uzum_nasiya',updated_at=now()
  WHERE id=c.reference_id::uuid AND patient_id=c.user_id AND status NOT IN ('paid','completed','cancelled') AND total_amount-paid_amount=c.base_amount;
  IF NOT FOUND THEN RAISE EXCEPTION 'invoice_changed'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.nasiya_settle_patient_invoice() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.nasiya_settle_patient_invoice() TO service_role;
CREATE TRIGGER nasiya_patient_invoice_settlement AFTER UPDATE ON public.platform_payments FOR EACH ROW EXECUTE FUNCTION public.nasiya_settle_patient_invoice();