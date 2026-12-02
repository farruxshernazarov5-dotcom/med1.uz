ALTER TABLE public.platform_payments DROP CONSTRAINT platform_payments_provider_check;
ALTER TABLE public.platform_payments ADD CONSTRAINT platform_payments_provider_check CHECK (provider IN ('click','payme','uzum','paynet','cash_wallet','uzum_nasiya'));
CREATE TABLE public.nasiya_checkouts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 payment_id uuid UNIQUE REFERENCES public.platform_payments(id),
 ext_order_id bigint GENERATED ALWAYS AS IDENTITY (START WITH 2000000000) UNIQUE,
 state text NOT NULL DEFAULT 'quoted' CHECK (state IN ('quoted','creating','created','unknown','rejected','confirmed','cancelled')),
 base_amount numeric NOT NULL,
 purpose text NOT NULL,
 reference_id text,
 package_id uuid,
 phone text NOT NULL,
 quote jsonb NOT NULL,
 context jsonb NOT NULL DEFAULT '{}',
 contract_id bigint UNIQUE,
 bank_order_id text,
 webview_url text,
 contract_status integer,
 expires_at timestamptz NOT NULL DEFAULT (now() + interval '15 minutes'),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.nasiya_checkouts TO authenticated;
GRANT ALL ON public.nasiya_checkouts TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.nasiya_checkouts_ext_order_id_seq TO service_role;
ALTER TABLE public.nasiya_checkouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY nasiya_owner_read ON public.nasiya_checkouts FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE POLICY nasiya_admin_read ON public.nasiya_checkouts FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE FUNCTION public.claim_nasiya_checkout(_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF COALESCE(auth.role(),'') <> 'service_role' THEN RAISE EXCEPTION 'forbidden'; END IF;
 UPDATE public.nasiya_checkouts SET state='creating' WHERE id=_id AND state='quoted' AND expires_at>now();
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.claim_nasiya_checkout(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_nasiya_checkout(uuid) TO service_role;
CREATE FUNCTION public.settle_nasiya_checkout(_id uuid, _bank_status integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.nasiya_checkouts%ROWTYPE; p public.platform_payments%ROWTYPE; result jsonb; inv text;
BEGIN
 IF COALESCE(auth.role(),'') <> 'service_role' THEN RAISE EXCEPTION 'forbidden'; END IF;
 SELECT * INTO c FROM public.nasiya_checkouts WHERE id=_id FOR UPDATE;
 IF NOT FOUND OR c.contract_id IS NULL OR c.payment_id IS NULL THEN RAISE EXCEPTION 'contract_missing'; END IF;
 SELECT * INTO p FROM public.platform_payments WHERE id=c.payment_id FOR UPDATE;
 IF p.provider<>'uzum_nasiya' OR p.user_id<>c.user_id THEN RAISE EXCEPTION 'invalid_payment'; END IF;
 IF _bank_status=1 THEN
  IF p.status IN ('paid','completed') AND p.fulfilled_at IS NOT NULL THEN RETURN jsonb_build_object('ok',true,'already',true); END IF;
  IF p.status IN ('cancelled','refunded') THEN RAISE EXCEPTION 'terminal_payment'; END IF;
  UPDATE public.platform_payments SET status='paid',paid_at=now(),provider_transaction_id=c.contract_id::text WHERE id=p.id;
  IF c.package_id IS NOT NULL THEN
   result := public.fulfill_platform_payment(p.id);
   IF COALESCE((result->>'ok')::boolean,false) IS NOT TRUE THEN RAISE EXCEPTION 'fulfillment_failed'; END IF;
  ELSE
   inv := 'INV-'||to_char(now(),'YYYY')||'-'||lpad(nextval('public.payment_invoice_seq')::text,5,'0');
   INSERT INTO public.payment_invoices(invoice_number,payment_id,user_id,provider,provider_transaction_id,product_name,amount,currency,coin_amount,status)
   VALUES(inv,p.id,p.user_id,p.provider,c.contract_id::text,p.purpose,p.amount,p.currency,0,'paid') ON CONFLICT(payment_id) DO NOTHING;
   UPDATE public.platform_payments SET status='completed',fulfilled_at=now(),metadata=metadata||jsonb_build_object('invoice_number',inv) WHERE id=p.id;
  END IF;
  UPDATE public.nasiya_checkouts SET state='confirmed',contract_status=1 WHERE id=c.id;
 ELSIF _bank_status=5 THEN
  IF p.status IN ('paid','completed') THEN RAISE EXCEPTION 'refund_review_required'; END IF;
  UPDATE public.platform_payments SET status='cancelled' WHERE id=p.id;
  UPDATE public.nasiya_checkouts SET state='cancelled',contract_status=5 WHERE id=c.id;
 ELSE
  UPDATE public.nasiya_checkouts SET contract_status=_bank_status WHERE id=c.id;
 END IF;
 RETURN jsonb_build_object('ok',true);
END $$;
REVOKE ALL ON FUNCTION public.settle_nasiya_checkout(uuid,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.settle_nasiya_checkout(uuid,integer) TO service_role;