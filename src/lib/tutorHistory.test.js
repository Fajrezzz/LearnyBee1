import { afterEach, describe, expect, it } from 'vitest';
import { clearTutorMessages, loadTutorMessages, saveTutorMessages } from './tutorHistory.js';

afterEach(() => window.localStorage.clear());

describe('per-user Tutor Bee browser history', () => {
  it('retains the localized welcome and labelled AI/demo turns without cross-user leakage', () => {
    expect(loadTutorMessages('learner-ja', 'ja')[0].text).toMatch(/こんにちは/u);
    saveTutorMessages('learner-ja', [
      { id: 'welcome', role: 'bee', text: 'ようこそ', source: 'system' },
      { id: 'question', role: 'you', text: 'Explain this briefly', source: 'user' },
      { id: 'answer', role: 'bee', text: 'Check the evidence.', source: 'ai' },
      { id: 'demo', role: 'bee', text: 'Local guidance', source: 'demo' },
    ]);
    expect(loadTutorMessages('learner-ja', 'ja').map((message) => message.source)).toEqual(['system', 'history', 'ai', 'demo']);
    expect(loadTutorMessages('learner-en', 'en')[0].text).toMatch(/Hi!/u);
    expect(clearTutorMessages('learner-ja')).toBe(true);
    expect(loadTutorMessages('learner-ja', 'ja')[0].text).toMatch(/こんにちは/u);
  });

  it('ignores malformed history and removes blank or oversized entries safely', () => {
    window.localStorage.setItem('learnybee:tutor-history:v1:learner-two', '{');
    expect(loadTutorMessages('learner-two', 'en')[0].text).toMatch(/Hi!/u);
    expect(saveTutorMessages('learner-two', [
      { id: 'blank', role: 'you', text: '   ' },
      { id: 'long', role: 'you', text: 'x'.repeat(20000) },
    ])).toBe(true);
    const messages = loadTutorMessages('learner-two', 'en');
    expect(messages).toHaveLength(1);
    expect(messages[0].text).toHaveLength(16000);
  });
});
