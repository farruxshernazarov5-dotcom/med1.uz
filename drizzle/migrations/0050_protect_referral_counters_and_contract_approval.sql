CREATE OR REPLACE FUNCTION public.guard_referral_code_counters()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated','anon') AND NOT public.has_role(auth.uid(), 'admin') THEN
    IF NEW.total_uses IS DISTINCT FROM OLD.total_uses
       OR NEW.total_rewards_credits IS DISTINCT FROM OLD.total_rewards_credits
       OR NEW.total_rewards_months IS DISTINCT FROM OLD.total_rewards_months
       OR NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
      RAISE EXCEPTION 'Referral statistics cannot be changed directly';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_referral_code_counters ON public.referral_codes;
CREATE TRIGGER trg_guard_referral_code_counters BEFORE UPDATE ON public.referral_codes
FOR EACH ROW EXECUTE FUNCTION public.guard_referral_code_counters();
ALTER POLICY "owners update own codes" ON public.referral_codes
  WITH CHECK ((auth.uid() = owner_id) OR public.has_role(auth.uid(), 'admin'));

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
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_contract_approval ON public.contracts;
CREATE TRIGGER trg_guard_contract_approval BEFORE UPDATE ON public.contracts
FOR EACH ROW EXECUTE FUNCTION public.guard_contract_approval();

CREATE OR REPLACE FUNCTION public.guard_contract_approval_insert()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated','anon') AND NOT public.has_role(auth.uid(), 'admin')
     AND NEW.approval_status::text = 'approved' THEN
    NEW.approval_status := 'pending';
    NEW.approved_by := NULL;
    NEW.approved_at := NULL;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_guard_contract_approval_insert ON public.contracts;
CREATE TRIGGER trg_guard_contract_approval_insert BEFORE INSERT ON public.contracts
FOR EACH ROW EXECUTE FUNCTION public.guard_contract_approval_insert();