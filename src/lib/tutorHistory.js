import { getTutorViewCopy } from './learningViewCopy.js';

const PREFIX = 'learnybee:tutor-history:v1:';
const MAX_MESSAGES = 60;
const MAX_MESSAGE_LENGTH = 16000;

function keyFor(userId) {
  const safeId = String(userId || 'guest').replace(/[^a-zA-Z0-9_-]/gu, '').slice(0, 100) || 'guest';
  return `${PREFIX}${safeId}`;
}

export function tutorWelcomeMessage(locale = 'id') {
  return { id: 'tutor-welcome', role: 'bee', text: getTutorViewCopy(locale).welcome, source: 'system' };
}

export function loadTutorMessages(userId, locale = 'id') {
  if (typeof window === 'undefined' || !window.localStorage) return [tutorWelcomeMessage(locale)];
  try {
    const raw = window.localStorage.getItem(keyFor(userId));
    const stored = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(stored)) return [tutorWelcomeMessage(locale)];
    const messages = stored.slice(-MAX_MESSAGES).map((item, index) => ({
      id: typeof item?.id === 'string' ? item.id.slice(0, 120) : `stored-${index}`,
      role: item?.role === 'you' ? 'you' : 'bee',
      text: typeof item?.text === 'string' ? item.text.slice(0, MAX_MESSAGE_LENGTH) : '',
      source: item?.source === 'ai' || item?.source === 'demo' || item?.source === 'system' ? item.source : 'history',
    })).filter((item) => item.text.trim());
    return messages.length ? messages : [tutorWelcomeMessage(locale)];
  } catch {
    return [tutorWelcomeMessage(locale)];
  }
}

export function saveTutorMessages(userId, messages) {
  if (typeof window === 'undefined' || !window.localStorage || !Array.isArray(messages)) return false;
  const safeMessages = messages.slice(-MAX_MESSAGES).map((item) => ({
    id: String(item?.id || '').slice(0, 120),
    role: item?.role === 'you' ? 'you' : 'bee',
    text: String(item?.text || '').slice(0, MAX_MESSAGE_LENGTH),
    source: item?.source === 'ai' || item?.source === 'demo' || item?.source === 'system' ? item.source : 'history',
  })).filter((item) => item.id && item.text.trim());
  try {
    window.localStorage.setItem(keyFor(userId), JSON.stringify(safeMessages));
    return true;
  } catch {
    return false;
  }
}

export function clearTutorMessages(userId) {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.removeItem(keyFor(userId));
    return true;
  } catch {
    return false;
  }
}
