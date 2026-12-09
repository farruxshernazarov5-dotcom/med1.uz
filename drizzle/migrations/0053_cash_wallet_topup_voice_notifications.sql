CREATE OR REPLACE FUNCTION public.notify_cash_wallet_topup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, title, message, type, link, is_read)
  VALUES (
    NEW.user_id,
    'Avans karta to‘ldirildi',
    to_char(NEW.amount, 'FM999G999G999G999') || ' so‘m avans kartangizga qo‘shildi.',
    'wallet',
    '/mobile-profile?section=cash_wallet',
    false
  );
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_cash_wallet_topup() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS cash_wallet_topup_notification ON public.cash_wallet_transactions;
CREATE TRIGGER cash_wallet_topup_notification
AFTER INSERT ON public.cash_wallet_transactions
FOR EACH ROW
WHEN (NEW.kind = 'topup')
EXECUTE FUNCTION public.notify_cash_wallet_topup();