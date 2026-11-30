ALTER TABLE public.platform_payments
  DROP CONSTRAINT IF EXISTS platform_payments_provider_check;

ALTER TABLE public.platform_payments
  ADD CONSTRAINT platform_payments_provider_check
  CHECK (provider = ANY (ARRAY['click'::text, 'payme'::text, 'uzum'::text, 'paynet'::text, 'cash_wallet'::text]));

CREATE TABLE IF NOT EXISTS public.paynet_transactions (
  provider_trn_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  transaction_id BIGINT NOT NULL UNIQUE,
  service_id BIGINT NOT NULL,
  user_id UUID NOT NULL,
  phone TEXT NOT NULL,
  amount_tiyin BIGINT NOT NULL CHECK (amount_tiyin > 0),
  amount_uzs NUMERIC(14,2) NOT NULL CHECK (amount_uzs > 0),
  payment_id UUID REFERENCES public.platform_payments(id) ON DELETE SET NULL,
  state SMALLINT NOT NULL DEFAULT 1 CHECK (state IN (1, 2)),
  performed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelled_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_paynet_transactions_service_performed
  ON public.paynet_transactions (service_id, performed_at)
  WHERE state = 1;

CREATE INDEX IF NOT EXISTS idx_paynet_transactions_user_id
  ON public.paynet_transactions (user_id);

REVOKE ALL ON public.paynet_transactions FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.paynet_transactions TO service_role;
GRANT SELECT ON public.paynet_transactions TO authenticated;

ALTER TABLE public.paynet_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view paynet transactions" ON public.paynet_transactions;
CREATE POLICY "Admins can view paynet transactions"
  ON public.paynet_transactions
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.paynet_lookup_account(_phone_digits text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_row RECORD;
BEGIN
  IF _phone_digits IS NULL OR _phone_digits !~ '^998[0-9]{9}$' THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  SELECT
    p.user_id,
    COALESCE(NULLIF(trim(p.full_name), ''), 'MED ALL foydalanuvchisi') AS full_name,
    p.phone,
    COALESCE(w.balance, 0) AS balance
  INTO v_row
  FROM public.profiles p
  LEFT JOIN public.cash_wallets w ON w.user_id = p.user_id
  WHERE regexp_replace(COALESCE(p.phone, ''), '\D', '', 'g') = _phone_digits
  ORDER BY (w.user_id IS NOT NULL) DESC, p.updated_at DESC, p.created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  RETURN jsonb_build_object(
    'found', true,
    'user_id', v_row.user_id,
    'full_name', v_row.full_name,
    'phone', _phone_digits,
    'balance', v_row.balance
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.paynet_perform_transaction(
  _transaction_id bigint,
  _service_id bigint,
  _phone_digits text,
  _amount_tiyin bigint,
  _metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_existing public.paynet_transactions%ROWTYPE;
  v_profile RECORD;
  v_amount_uzs NUMERIC(14,2);
  v_payment_id UUID;
  v_tx public.paynet_transactions%ROWTYPE;
  v_balance NUMERIC(14,2);
BEGIN
  SELECT * INTO v_existing
  FROM public.paynet_transactions
  WHERE transaction_id = _transaction_id
  FOR UPDATE;

  IF FOUND THEN
    IF v_existing.state = 2 THEN
      RETURN jsonb_build_object('ok', false, 'error_code', 202, 'message', 'Транзакция уже отменена');
    END IF;
    RETURN jsonb_build_object('ok', false, 'error_code', 201, 'message', 'Транзакция уже существует');
  END IF;

  IF _phone_digits IS NULL OR _phone_digits !~ '^998[0-9]{9}$' THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 401, 'message', 'Ошибка валидации параметра phone');
  END IF;

  IF _amount_tiyin IS NULL OR _amount_tiyin <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 413, 'message', 'Неверная сумма');
  END IF;

  SELECT p.user_id, COALESCE(NULLIF(trim(p.full_name), ''), 'MED ALL foydalanuvchisi') AS full_name
  INTO v_profile
  FROM public.profiles p
  LEFT JOIN public.cash_wallets w ON w.user_id = p.user_id
  WHERE regexp_replace(COALESCE(p.phone, ''), '\D', '', 'g') = _phone_digits
  ORDER BY (w.user_id IS NOT NULL) DESC, p.updated_at DESC, p.created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 302, 'message', 'Клиент не найден');
  END IF;

  v_amount_uzs := round((_amount_tiyin::numeric / 100.0), 2);

  INSERT INTO public.platform_payments (
    user_id, provider, amount, currency, status, purpose,
    provider_transaction_id, metadata
  )
  VALUES (
    v_profile.user_id,
    'paynet',
    v_amount_uzs,
    'UZS',
    'pending',
    'cash_wallet_topup',
    _transaction_id::text,
    jsonb_build_object(
      'paynet_service_id', _service_id,
      'paynet_transaction_id', _transaction_id,
      'phone', '+' || _phone_digits
    ) || COALESCE(_metadata, '{}'::jsonb)
  )
  RETURNING id INTO v_payment_id;

  UPDATE public.platform_payments
  SET status = 'paid', paid_at = now()
  WHERE id = v_payment_id;

  PERFORM public.fulfill_platform_payment(v_payment_id);

  INSERT INTO public.paynet_transactions (
    transaction_id, service_id, user_id, phone,
    amount_tiyin, amount_uzs, payment_id, state, performed_at, metadata
  )
  VALUES (
    _transaction_id, _service_id, v_profile.user_id, _phone_digits,
    _amount_tiyin, v_amount_uzs, v_payment_id, 1, now(),
    COALESCE(_metadata, '{}'::jsonb)
  )
  RETURNING * INTO v_tx;

  SELECT COALESCE(balance, 0) INTO v_balance
  FROM public.cash_wallets
  WHERE user_id = v_profile.user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'provider_trn_id', v_tx.provider_trn_id,
    'performed_at', v_tx.performed_at,
    'payment_id', v_payment_id,
    'user_id', v_profile.user_id,
    'full_name', v_profile.full_name,
    'phone', _phone_digits,
    'amount_uzs', v_amount_uzs,
    'balance_after', COALESCE(v_balance, 0)
  );
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 201, 'message', 'Транзакция уже существует');
END;
$$;

CREATE OR REPLACE FUNCTION public.paynet_cancel_transaction(
  _transaction_id bigint,
  _service_id bigint
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_tx public.paynet_transactions%ROWTYPE;
  v_balance NUMERIC(14,2);
  v_cancelled_at TIMESTAMPTZ := now();
BEGIN
  SELECT * INTO v_tx
  FROM public.paynet_transactions
  WHERE transaction_id = _transaction_id AND service_id = _service_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 203, 'message', 'Транзакция не найдена');
  END IF;

  IF v_tx.state = 2 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 202, 'message', 'Транзакция уже отменена');
  END IF;

  SELECT balance INTO v_balance
  FROM public.cash_wallets
  WHERE user_id = v_tx.user_id
  FOR UPDATE;

  IF v_balance IS NULL OR v_balance < v_tx.amount_uzs THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 77,
      'message', 'Недостаточно средств на счету клиента для отмены платежа'
    );
  END IF;

  IF v_tx.payment_id IS NOT NULL THEN
    PERFORM public.refund_platform_payment(
      v_tx.payment_id,
      'Paynet CancelTransaction #' || _transaction_id::text
    );
  END IF;

  UPDATE public.paynet_transactions
  SET state = 2,
      cancelled_at = v_cancelled_at,
      updated_at = now()
  WHERE provider_trn_id = v_tx.provider_trn_id;

  RETURN jsonb_build_object(
    'ok', true,
    'provider_trn_id', v_tx.provider_trn_id,
    'cancelled_at', v_cancelled_at,
    'transaction_state', 2
  );
END;
$$;

REVOKE ALL ON FUNCTION public.paynet_lookup_account(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.paynet_lookup_account(text) TO service_role;

REVOKE ALL ON FUNCTION public.paynet_perform_transaction(bigint, bigint, text, bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.paynet_perform_transaction(bigint, bigint, text, bigint, jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.paynet_cancel_transaction(bigint, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.paynet_cancel_transaction(bigint, bigint) TO service_role;