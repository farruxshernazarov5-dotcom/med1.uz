CREATE TABLE public.nasiya_contract_documents (
 checkout_id uuid PRIMARY KEY REFERENCES public.nasiya_checkouts(id),
 user_id uuid NOT NULL,
 payment_id uuid NOT NULL UNIQUE REFERENCES public.platform_payments(id),
 contract_id bigint NOT NULL UNIQUE,
 source_url text,
 storage_path text,
 mime_type text,
 created_at timestamptz NOT NULL DEFAULT now(),
 archived_at timestamptz
);
GRANT SELECT(checkout_id,user_id,payment_id,contract_id,storage_path,mime_type,created_at,archived_at) ON public.nasiya_contract_documents TO authenticated;
GRANT ALL ON public.nasiya_contract_documents TO service_role;
ALTER TABLE public.nasiya_contract_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY nasiya_document_owner ON public.nasiya_contract_documents FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE POLICY nasiya_document_file_owner ON storage.objects FOR SELECT TO authenticated USING (bucket_id='nasiya-documents' AND EXISTS (SELECT 1 FROM public.nasiya_contract_documents d WHERE d.user_id=auth.uid() AND d.storage_path=name));
CREATE FUNCTION public.notify_nasiya_document_archived() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.storage_path IS NOT NULL AND (TG_OP='INSERT' OR OLD.storage_path IS NULL) THEN
  INSERT INTO public.notifications(user_id,title,message,type,link)
  VALUES(NEW.user_id,'Uzum Nasiya shartnomasi saqlandi','Imzolangan shartnomangiz shaxsiy kabinetdagi Hujjatlar va cheklar bo‘limida.','payment','/mobile-profile?section=documents');
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_nasiya_document_archived() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER nasiya_document_archived AFTER INSERT OR UPDATE ON public.nasiya_contract_documents FOR EACH ROW EXECUTE FUNCTION public.notify_nasiya_document_archived();