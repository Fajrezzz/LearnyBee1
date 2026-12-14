-- Keep browser clients on the least-privilege path: read, create, and update only.
REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;

-- A caller may patch only fields understood by the client profile mapper.
CREATE OR REPLACE FUNCTION public.patch_my_profile(
  p_display_name text DEFAULT NULL::text,
  p_mode text DEFAULT NULL::text,
  p_language text DEFAULT NULL::text,
  p_app_data_patch jsonb DEFAULT '{}'::jsonb
)
RETURNS public.profiles
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  updated_profile public.profiles;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_display_name is not null and char_length(btrim(p_display_name)) not between 1 and 100 then
    raise exception 'Display name must be 1 to 100 characters';
  end if;
  if p_mode is not null and p_mode not in ('student', 'umkm') then
    raise exception 'Invalid account mode';
  end if;
  if p_language is not null and p_language not in ('id', 'en', 'ja', 'ar', 'ms', 'ko') then
    raise exception 'Invalid language';
  end if;
  if p_app_data_patch is not null and jsonb_typeof(p_app_data_patch) <> 'object' then
    raise exception 'App data patch must be a JSON object';
  end if;
  if exists (
    select 1
    from jsonb_object_keys(coalesce(p_app_data_patch, '{}'::jsonb)) as keys(profile_key)
    where keys.profile_key <> all (array[
      'lastLevel', 'lastMajor', 'lastSemester', 'lastBusinessType', 'lastCourse', 'lastSubject', 'lastChapter',
      'lastLearningFlow', 'streak', 'longestStreak', 'lastActiveDate', 'activityDates', 'activityLog', 'xp',
      'weeklySessions', 'weeklyGoal', 'tasks', 'transactions', 'favorites', 'quizResults', 'utbkResults',
      'completedLessons', 'completedLessonKeys', 'gameRounds', 'utbkTarget', 'hppPreset', 'academyData',
      'lastAcademySelection'
    ]::text[])
  ) then
    raise exception 'Profile patch contains unsupported fields';
  end if;

  update public.profiles
  set display_name = coalesce(p_display_name, display_name),
      mode = coalesce(p_mode, mode),
      language = coalesce(p_language, language),
      app_data = app_data || coalesce(p_app_data_patch, '{}'::jsonb)
  where id = auth.uid()
  returning * into updated_profile;

  if not found then
    raise exception 'Profile not found';
  end if;
  return updated_profile;
end;
$function$;

REVOKE ALL ON FUNCTION public.patch_my_profile(text, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.patch_my_profile(text, text, text, jsonb) TO authenticated, service_role;
