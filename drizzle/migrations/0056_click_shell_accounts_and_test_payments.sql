CREATE TABLE public.click_accounts (
  click_client_id bigint PRIMARY KEY CHECK (click_client_id > 0),
  user_id uuid NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.click_accounts TO service_role;
ALTER TABLE public.click_accounts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.click_test_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount integer NOT NULL DEFAULT 1000 CHECK (amount = 1000),
  status text NOT NULL DEFAULT 'paid' CHECK (status IN ('paid','refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz NOT NULL DEFAULT now(),
  refunded_at timestamptz
);
CREATE INDEX click_test_payments_user_idx ON public.click_test_payments (user_id, created_at DESC);
GRANT SELECT ON public.click_test_payments TO authenticated;
GRANT ALL ON public.click_test_payments TO service_role;
ALTER TABLE public.click_test_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners and admins read Click test payments" ON public.click_test_payments
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.click_test_pay()
RETURNS public.click_test_payments
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_row public.click_test_payments;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF (SELECT count(*) FROM public.click_test_payments
      WHERE user_id = auth.uid() AND created_at > now() - interval '1 day') >= 20 THEN
    RAISE EXCEPTION 'TEST_LIMIT';
  END IF;
  INSERT INTO public.click_test_payments (user_id) VALUES (auth.uid()) RETURNING * INTO v_row;
  RETURN v_row;
END $$;

CREATE OR REPLACE FUNCTION public.click_test_refund(p_id uuid)
RETURNS public.click_test_payments
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_row public.click_test_payments;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  -- Repeated refunds return the already refunded record unchanged.
  UPDATE public.click_test_payments SET status = 'refunded', refunded_at = now()
    WHERE id = p_id AND user_id = auth.uid() AND status = 'paid';
  SELECT * INTO v_row FROM public.click_test_payments WHERE id = p_id AND user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  RETURN v_row;
END $$;

REVOKE ALL ON FUNCTION public.click_test_pay() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.click_test_refund(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.click_test_pay() TO authenticated;
GRANT EXECUTE ON FUNCTION public.click_test_refund(uuid) TO authenticated;