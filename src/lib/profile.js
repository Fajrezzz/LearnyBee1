export const PROFILE_FIELDS = [
  'lastLevel', 'lastMajor', 'lastSemester', 'lastBusinessType', 'lastCourse', 'lastSubject', 'lastChapter',
  'lastLearningFlow', 'streak', 'longestStreak', 'lastActiveDate', 'activityDates', 'activityLog', 'xp',
  'weeklySessions', 'weeklyGoal', 'tasks', 'transactions', 'favorites', 'quizResults', 'utbkResults',
  'completedLessons', 'completedLessonKeys', 'gameRounds', 'utbkTarget', 'hppPreset', 'academyData', 'lastAcademySelection',
  'businessPlans', 'lastBusinessIdea', 'audioSettings',
];

export function defaultProfile({ id = null, name = '', email = '', language = 'id' } = {}) {
  return {
    id,
    name,
    email,
    language,
    mode: null,
    lastLevel: '',
    lastMajor: '',
    lastSemester: 1,
    lastBusinessType: '',
    lastCourse: '',
    lastSubject: '',
    lastChapter: '',
    lastLearningFlow: null,
    streak: 0,
    longestStreak: 0,
    lastActiveDate: '',
    activityDates: [],
    activityLog: [],
    xp: 0,
    weeklySessions: 0,
    weeklyGoal: 5,
    tasks: [],
    transactions: [],
    favorites: [],
    quizResults: [],
    utbkResults: [],
    completedLessons: 0,
    completedLessonKeys: [],
    gameRounds: 0,
    utbkTarget: 650,
    hppPreset: null,
    academyData: {},
    lastAcademySelection: null,
    businessPlans: [],
    lastBusinessIdea: '',
    audioSettings: { enabled: true, volume: 0.35, musicEnabled: false },
  };
}

export function profileFromRow(row, authUser) {
  const metadata = authUser?.user_metadata ?? {};
  const profile = defaultProfile({
    id: authUser?.id ?? row?.id ?? null,
    name: row?.display_name ?? metadata.display_name ?? metadata.name ?? '',
    email: authUser?.email ?? '',
    language: row?.language ?? metadata.language ?? 'id',
  });
  const appData = row?.app_data && typeof row.app_data === 'object' && !Array.isArray(row.app_data)
    ? row.app_data
    : {};
  for (const field of PROFILE_FIELDS) {
    if (Object.hasOwn(appData, field)) profile[field] = appData[field];
  }
  profile.mode = row?.mode === 'student' || row?.mode === 'umkm' ? row.mode : null;
  return profile;
}

export function profileToRow(profile) {
  const appData = {};
  for (const field of PROFILE_FIELDS) {
    if (Object.hasOwn(profile, field)) appData[field] = profile[field];
  }
  return {
    id: profile.id,
    display_name: String(profile.name ?? '').trim(),
    mode: profile.mode === 'student' || profile.mode === 'umkm' ? profile.mode : null,
    language: ['id', 'en', 'ja', 'ar', 'ms', 'ko'].includes(profile.language) ? profile.language : 'id',
    app_data: appData,
  };
}

export async function loadOrCreateProfile(client, authUser, preferredLanguage = 'id', legacyState = null) {
  const { data, error } = await client
    .from('profiles')
    .select('id, display_name, mode, language, app_data')
    .eq('id', authUser.id)
    .maybeSingle();
  if (error) throw error;
  if (data) {
    const current = profileFromRow(data, authUser);
    if (!legacyState || typeof legacyState !== 'object') return current;

    // Import only legacy fields that are still at their cloud defaults. Existing cloud data wins.
    const defaults = defaultProfile();
    const merged = { ...current };
    let changed = false;
    for (const field of PROFILE_FIELDS) {
      if (!Object.hasOwn(legacyState, field)) continue;
      const value = legacyState[field];
      const hasValue = Array.isArray(value) ? value.length > 0
        : value && typeof value === 'object' ? Object.keys(value).length > 0
          : typeof value === 'string' ? value.trim().length > 0
            : typeof value === 'number' ? Number.isFinite(value) && value !== 0
              : typeof value === 'boolean' ? value : value != null;
      const atDefault = JSON.stringify(current[field]) === JSON.stringify(defaults[field]);
      if (hasValue && atDefault) { merged[field] = value; changed = true; }
    }
    if (!current.mode && (legacyState.mode === 'student' || legacyState.mode === 'umkm')) {
      merged.mode = legacyState.mode;
      changed = true;
    }
    const hasAuthDisplayName = Boolean(authUser.user_metadata?.display_name || authUser.user_metadata?.name);
    if (!hasAuthDisplayName && !current.name && typeof legacyState.name === 'string' && legacyState.name.trim()) {
      merged.name = legacyState.name.trim();
      changed = true;
    }
    if ((!data.language || data.language === 'id') && ['id', 'en', 'ja', 'ar', 'ms', 'ko'].includes(legacyState.language) && legacyState.language !== current.language) {
      merged.language = legacyState.language;
      changed = true;
    }
    if (changed) {
      const { data: updated, error: updateError } = await client
        .from('profiles')
        .upsert(profileToRow(merged), { onConflict: 'id' })
        .select('id, display_name, mode, language, app_data')
        .single();
      if (updateError) throw updateError;
      return profileFromRow(updated, authUser);
    }
    return current;
  }

  const initial = defaultProfile({
    id: authUser.id,
    name: authUser.user_metadata?.display_name ?? authUser.user_metadata?.name ?? legacyState?.name ?? authUser.email?.split('@')[0] ?? '',
    email: authUser.email ?? '',
    language: legacyState?.language ?? authUser.user_metadata?.language ?? preferredLanguage,
  });
  if (legacyState && typeof legacyState === 'object') {
    for (const field of PROFILE_FIELDS) {
      if (Object.hasOwn(legacyState, field)) initial[field] = legacyState[field];
    }
    if (legacyState.mode === 'student' || legacyState.mode === 'umkm') initial.mode = legacyState.mode;
  }
  const { data: created, error: createError } = await client
    .from('profiles')
    .upsert(profileToRow(initial), { onConflict: 'id' })
    .select('id, display_name, mode, language, app_data')
    .single();
  if (createError) throw createError;
  return profileFromRow(created, authUser);
}

export async function persistProfilePatch(client, patch) {
  const appDataPatch = {};
  for (const field of PROFILE_FIELDS) {
    if (Object.hasOwn(patch, field)) appDataPatch[field] = patch[field];
  }
  const { data, error } = await client.rpc('patch_my_profile', {
    p_display_name: Object.hasOwn(patch, 'name') ? String(patch.name).trim() : null,
    p_mode: Object.hasOwn(patch, 'mode') ? patch.mode : null,
    p_language: Object.hasOwn(patch, 'language') ? patch.language : null,
    p_app_data_patch: appDataPatch,
  });
  if (error) throw error;
  return data;
}
