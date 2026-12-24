DROP POLICY "Owners and admins read Click test payments" ON public.click_test_payments;
CREATE POLICY "Owners and admins read Click test payments" ON public.click_test_payments
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::app_role)));