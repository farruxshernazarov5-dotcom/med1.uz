CREATE OR REPLACE FUNCTION public.notify_telegram_on_notification() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.user_id IS NULL THEN RETURN NEW; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE user_id=NEW.user_id AND telegram_chat_id IS NOT NULL AND telegram_chat_id<>'') AND NOT EXISTS(SELECT 1 FROM public.push_tokens WHERE user_id=NEW.user_id) THEN RETURN NEW; END IF;
 BEGIN
  PERFORM net.http_post(url:='https://wiqcfyecdmararxqdmfk.supabase.co/functions/v1/emedinfo-bot/notify',headers:=jsonb_build_object('Content-Type','application/json','x-job-secret',(SELECT secret FROM public.internal_job_secrets WHERE name='emedinfo_notify')),body:=jsonb_build_object('id',NEW.id));
 EXCEPTION WHEN OTHERS THEN NULL;
 END;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_telegram_on_notification() FROM PUBLIC,anon,authenticated;