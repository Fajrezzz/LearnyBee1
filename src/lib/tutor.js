import { getLearningCopyLocale, getTutorViewCopy } from './learningViewCopy.js';

export const MAX_TUTOR_MESSAGE_LENGTH = 12000;
export const TUTOR_TIMEOUT_MS = 12000;

export class TutorRequestError extends Error {
  constructor(code, message, options = {}) {
    super(message, options);
    this.name = 'TutorRequestError';
    this.code = code;
  }
}

const configuredEndpoint = () => {
  try { return String(import.meta.env?.VITE_TUTOR_API_URL || '').trim(); }
  catch { return ''; }
};

export function isTutorApiConfigured(endpoint = configuredEndpoint()) {
  return typeof endpoint === 'string' && endpoint.trim().length > 0;
}

function demoReply(locale) {
  return getTutorViewCopy(locale).demoReply;
}

function textFromContent(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.map((part) => typeof part === 'string' ? part : typeof part?.text === 'string' ? part.text : '').filter(Boolean).join('\n');
}

async function readResponsePayload(response) {
  if (typeof response?.text !== 'function') return response?.json?.();
  const raw = await response.text();
  const body = String(raw ?? '').trim();
  if (!body) return null;
  const contentType = String(response.headers?.get?.('content-type') || '').toLowerCase();
  try { return JSON.parse(body); }
  catch (error) {
    if (contentType.includes('json') || /^[\[{]/u.test(body)) throw error;
    return body;
  }
}

export function extractTutorAnswer(payload) {
  const answer = typeof payload === 'string' ? payload
    : payload?.answer ?? payload?.reply ?? payload?.text ?? payload?.message?.content
      ?? payload?.choices?.[0]?.message?.content ?? payload?.choices?.[0]?.text
      ?? payload?.output_text ?? payload?.data?.answer ?? payload?.data?.reply ?? payload?.data?.text;
  const value = textFromContent(answer).trim();
  if (!value) return '';
  return value.length > 16000 ? value.slice(0, 16000).trimEnd() : value;
}

function safeConversation(history) {
  if (!Array.isArray(history)) return [];
  return history.slice(-12).map((item) => ({
    role: item?.role === 'you' || item?.role === 'user' ? 'user' : 'assistant',
    content: String(item?.text ?? item?.content ?? '').trim().slice(0, 3000),
  })).filter((item) => item.content);
}

export async function requestTutorReply({
  message,
  history = [],
  locale = 'id',
  endpoint = configuredEndpoint(),
  fetchImpl = globalThis.fetch,
  signal,
  timeoutMs = TUTOR_TIMEOUT_MS,
} = {}) {
  const question = String(message ?? '').trim();
  if (!question) throw new TutorRequestError('empty-message', 'Please write a question first.');
  if (question.length > MAX_TUTOR_MESSAGE_LENGTH) throw new TutorRequestError('message-too-long', 'This message is too long. Please shorten it and try again.');
  if (!isTutorApiConfigured(endpoint)) return { answer: demoReply(locale), source: 'demo' };
  if (typeof fetchImpl !== 'function') throw new TutorRequestError('network', 'Tutor Bee could not connect. Check your connection and try again.');

  const controller = new AbortController();
  let timedOut = false;
  let rejectTimeout;
  const timeoutPromise = new Promise((_, reject) => { rejectTimeout = reject; });
  const timeoutError = new TutorRequestError('timeout', 'Tutor Bee took too long to respond. Please try again.');
  const abortFromCaller = () => controller.abort(signal?.reason);
  if (signal?.aborted) abortFromCaller();
  else signal?.addEventListener?.('abort', abortFromCaller, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error('Tutor request timed out.'));
    rejectTimeout(timeoutError);
  }, Math.max(500, Number(timeoutMs) || TUTOR_TIMEOUT_MS));

  try {
    let response;
    try {
      response = await Promise.race([fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ message: question, history: safeConversation(history), locale: getLearningCopyLocale(locale) }),
        signal: controller.signal,
      }), timeoutPromise]);
    } catch (error) {
      if (timedOut) throw timeoutError;
      if (signal?.aborted) throw new TutorRequestError('aborted', 'The request was cancelled.', { cause: error });
      throw new TutorRequestError('network', 'Tutor Bee could not connect. Check your connection and try again.', { cause: error });
    }
    if (!response || typeof response.ok !== 'boolean') throw new TutorRequestError('invalid-response', 'Tutor Bee returned an unexpected response. Please try again.');
    if (!response.ok) throw new TutorRequestError('http', `Tutor Bee could not answer right now (status ${response.status || 'unknown'}). Please try again.`);

    let payload;
    try { payload = await Promise.race([readResponsePayload(response), timeoutPromise]); }
    catch (error) {
      if (timedOut) throw timeoutError;
      if (signal?.aborted) throw new TutorRequestError('aborted', 'The request was cancelled.', { cause: error });
      if (error instanceof SyntaxError) throw new TutorRequestError('invalid-json', 'Tutor Bee returned an unreadable response. Please try again.', { cause: error });
      throw new TutorRequestError('invalid-response', 'Tutor Bee returned an unreadable response. Please try again.', { cause: error });
    }
    const answer = extractTutorAnswer(payload);
    if (!answer) throw new TutorRequestError('empty-response', 'Tutor Bee returned an empty answer. Please try again.');
    return { answer, source: 'ai' };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener?.('abort', abortFromCaller);
  }
}
