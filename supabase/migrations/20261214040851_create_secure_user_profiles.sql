-- User-owned profile table for LearnyBee.
CREATE TABLE public.profiles (
  id uuid NOT NULL,
  display_name text NOT NULL,
  mode text,
  language text NOT NULL DEFAULT 'id'::text,
  app_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT profiles_display_name_check CHECK (
    char_length(btrim(display_name)) >= 1 AND char_length(btrim(display_name)) <= 100
  ),
  CONSTRAINT profiles_mode_check CHECK (
    mode IS NULL OR mode = ANY (ARRAY['student'::text, 'umkm'::text])
  ),
  CONSTRAINT profiles_language_check CHECK (
    language = ANY (ARRAY['id'::text, 'en'::text, 'ja'::text, 'ar'::text, 'ms'::text, 'ko'::text])
  ),
  CONSTRAINT profiles_app_data_check CHECK (jsonb_typeof(app_data) = 'object'::text)
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "read own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "insert own profile"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.set_profile_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profile_updated_at();

GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
