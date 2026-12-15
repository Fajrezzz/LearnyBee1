const STORAGE_PREFIX = 'learnybee:quiz-question-history:v1:';
const MAX_STORED_IDS = 10000;

function storageKey(user) {
  const owner = String(user?.id || 'guest').replace(/[^a-zA-Z0-9_-]/gu, '').slice(0, 100) || 'guest';
  return `${STORAGE_PREFIX}${owner}`;
}
function readLocal(user) {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(storageKey(user));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string' && id.length < 300).slice(-MAX_STORED_IDS) : [];
  } catch {
    return [];
  }
}

export function getQuestionHistory(user) {
  const stored = readLocal(user);
  const profileIds = (Array.isArray(user?.quizResults) ? user.quizResults : [])
    .slice(-200)
    .flatMap((result) => Array.isArray(result?.questionIds) ? result.questionIds : [])
    .filter((id) => typeof id === 'string' && id.length < 300);
  return [...new Set([...stored, ...profileIds])].slice(-MAX_STORED_IDS);
}

export function rememberQuestionIds(user, questionIds) {
  const ids = Array.isArray(questionIds) ? questionIds.filter((id) => typeof id === 'string' && id.length > 0 && id.length < 300) : [];
  if (!ids.length || typeof window === 'undefined' || !window.localStorage) return false;
  try {
    const merged = [...new Set([...readLocal(user), ...ids])].slice(-MAX_STORED_IDS);
    window.localStorage.setItem(storageKey(user), JSON.stringify(merged));
    return true;
  } catch {
    return false;
  }
}
