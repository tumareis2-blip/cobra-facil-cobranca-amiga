CREATE TABLE public.profiles (id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, name text NOT NULL DEFAULT '' CHECK(length(name)<=120), email text NOT NULL DEFAULT '' CHECK(length(email)<=254), phone text NOT NULL DEFAULT '' CHECK(length(phone)<=40), pix text NOT NULL DEFAULT '' CHECK(length(pix)<=200));
GRANT SELECT ON public.profiles TO authenticated; GRANT UPDATE(name,phone,pix) ON public.profiles TO authenticated; GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profile_read ON public.profiles FOR SELECT TO authenticated USING(id=(select auth.uid()) AND (select public.is_authorized()));
CREATE POLICY profile_update ON public.profiles FOR UPDATE TO authenticated USING(id=(select auth.uid()) AND (select public.is_authorized())) WITH CHECK(id=(select auth.uid()) AND (select public.is_authorized()));
CREATE FUNCTION public.sync_cobra_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
INSERT INTO public.profiles(id,name,email,phone) VALUES(NEW.id,left(coalesce(NEW.raw_user_meta_data->>'name',''),120),coalesce(NEW.email,''),left(coalesce(NEW.raw_user_meta_data->>'phone',''),40)) ON CONFLICT(id) DO UPDATE SET email=EXCLUDED.email;
IF lower(NEW.email)='tumareis2@gmail.com' AND NEW.email_confirmed_at IS NOT NULL THEN INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'admin') ON CONFLICT(user_id,role) DO NOTHING; END IF;
IF TG_OP='UPDATE' AND lower(coalesce(NEW.email,'')) <> 'tumareis2@gmail.com' THEN DELETE FROM public.user_roles WHERE user_id=NEW.id AND role='admin'; END IF;
RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.sync_cobra_user() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER cobra_user_sync AFTER INSERT OR UPDATE OF email,email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.sync_cobra_user();
INSERT INTO public.profiles(id,name,email,phone) SELECT id,left(coalesce(raw_user_meta_data->>'name',''),120),coalesce(email,''),left(coalesce(raw_user_meta_data->>'phone',''),40) FROM auth.users ON CONFLICT(id) DO NOTHING;
INSERT INTO public.user_roles(user_id,role) SELECT id,'admin' FROM auth.users WHERE lower(email)='tumareis2@gmail.com' AND email_confirmed_at IS NOT NULL ON CONFLICT(user_id,role) DO NOTHING;
COMMENT ON TABLE public.user_settings IS 'DEPRECATED: user-owned Pix now stored in profiles.pix';