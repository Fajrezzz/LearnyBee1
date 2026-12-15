import { afterEach, describe, expect, it, vi } from 'vitest';
import { extractTutorAnswer, isTutorApiConfigured, requestTutorReply, TutorRequestError } from './tutor.js';

const jsonResponse = (payload, ok = true, status = 200) => ({ ok, status, json: vi.fn().mockResolvedValue(payload) });

afterEach(() => { vi.useRealTimers(); });

describe('Tutor Bee request safety', () => {
  it('parses common response shapes and rejects empty or malformed answers', () => {
    expect(extractTutorAnswer({ answer: '  Langkah pertama…  ' })).toBe('Langkah pertama…');
    expect(extractTutorAnswer({ choices: [{ message: { content: 'An answer' } }] })).toBe('An answer');
    expect(extractTutorAnswer({ output_text: [{ text: 'Part A' }, { text: 'Part B' }] })).toBe('Part A\nPart B');
    expect(extractTutorAnswer({ data: { reply: 'Response' } })).toBe('Response');
    expect(extractTutorAnswer({ choices: [] })).toBe('');
    expect(isTutorApiConfigured('/api/tutor')).toBe(true);
    expect(isTutorApiConfigured('')).toBe(false);
  });

  it('uses plainly labelled local guidance when no AI endpoint is configured, including supported locales', async () => {
    const result = await requestTutorReply({ message: 'Apa itu fotosintesis?', locale: 'id', endpoint: '' });
    expect(result.source).toBe('demo');
    expect(result.answer).toMatch(/AI belum terhubung/u);
    expect(result.answer).not.toMatch(/fotosintesis adalah/u);
    const japanese = await requestTutorReply({ message: '植物について教えて', locale: 'ja', endpoint: '' });
    expect(japanese.answer).toMatch(/AIサービスに接続/u);
    expect(japanese.answer).not.toMatch(/Tutor Bee berjalan/u);
  });

  it('sends only a bounded conversation and parses a real configured endpoint response', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ choices: [{ message: { content: 'Use the evidence to check your claim.' } }] }));
    const history = Array.from({ length: 15 }, (_, index) => ({ role: index % 2 ? 'bee' : 'you', text: `message ${index}` }));
    const result = await requestTutorReply({ message: 'How should I check this?', history, locale: 'en', endpoint: '/api/tutor', fetchImpl });
    expect(result).toEqual({ answer: 'Use the evidence to check your claim.', source: 'ai' });
    const [, options] = fetchImpl.mock.calls[0];
    const body = JSON.parse(options.body);
    expect(options.method).toBe('POST');
    expect(body.message).toBe('How should I check this?');
    expect(body.history).toHaveLength(12);
    expect(body.locale).toBe('en');
  });

  it('accepts a validated plain-text endpoint response and preserves a supported locale', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'text/plain; charset=utf-8' },
      text: vi.fn().mockResolvedValue('まず条件を整理して、次に一つずつ確認しましょう。'),
    });
    const result = await requestTutorReply({ message: 'どこから始めればよいですか？', locale: 'ja', endpoint: '/api/tutor', fetchImpl });
    expect(result).toEqual({ answer: 'まず条件を整理して、次に一つずつ確認しましょう。', source: 'ai' });
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body).locale).toBe('ja');
  });

  it('handles non-OK status, malformed JSON, empty payloads, and network rejection with typed errors', async () => {
    await expect(requestTutorReply({ message: 'question', endpoint: '/api/tutor', fetchImpl: vi.fn().mockResolvedValue(jsonResponse({}, false, 503)) }))
      .rejects.toMatchObject({ code: 'http' });
    await expect(requestTutorReply({ message: 'question', endpoint: '/api/tutor', fetchImpl: vi.fn().mockResolvedValue({ ok: true, status: 200, json: vi.fn().mockRejectedValue(new SyntaxError('bad JSON')) }) }))
      .rejects.toMatchObject({ code: 'invalid-json' });
    await expect(requestTutorReply({ message: 'question', endpoint: '/api/tutor', fetchImpl: vi.fn().mockResolvedValue(jsonResponse({ answer: ' ' })) }))
      .rejects.toMatchObject({ code: 'empty-response' });
    await expect(requestTutorReply({ message: 'question', endpoint: '/api/tutor', fetchImpl: vi.fn().mockRejectedValue(new TypeError('offline')) }))
      .rejects.toMatchObject({ code: 'network' });
  });

  it('times out stalled requests and rejects empty or oversized user messages before fetch', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn((_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    }));
    const request = requestTutorReply({ message: 'help', endpoint: '/api/tutor', fetchImpl, timeoutMs: 1000 });
    const rejected = expect(request).rejects.toMatchObject({ code: 'timeout' });
    await vi.advanceTimersByTimeAsync(1000);
    await rejected;
    expect(fetchImpl).toHaveBeenCalledOnce();
    const slowBodyFetch = vi.fn().mockResolvedValue({ ok: true, status: 200, text: () => new Promise(() => {}) });
    const slowBodyRequest = requestTutorReply({ message: 'still waiting', endpoint: '/api/tutor', fetchImpl: slowBodyFetch, timeoutMs: 1000 });
    const slowBodyRejected = expect(slowBodyRequest).rejects.toMatchObject({ code: 'timeout' });
    await vi.advanceTimersByTimeAsync(1000);
    await slowBodyRejected;
    await expect(requestTutorReply({ message: '   ', endpoint: '/api/tutor', fetchImpl })).rejects.toBeInstanceOf(TutorRequestError);
    await expect(requestTutorReply({ message: 'x'.repeat(12001), endpoint: '/api/tutor', fetchImpl })).rejects.toMatchObject({ code: 'message-too-long' });
  });
});
