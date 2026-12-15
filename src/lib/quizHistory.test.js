import { afterEach, describe, expect, it } from 'vitest';
import { getQuestionHistory, rememberQuestionIds } from './quizHistory.js';

afterEach(() => { window.localStorage.clear(); });

describe('per-user quiz question history', () => {
  it('merges saved quiz result IDs with browser-local history without leaking across users', () => {
    const user = { id: 'user-one', quizResults: [{ questionIds: ['q-old-1', 'q-old-2'] }] };
    expect(rememberQuestionIds(user, ['q-new-1', 'q-new-2'])).toBe(true);
    expect(getQuestionHistory(user)).toEqual(['q-new-1', 'q-new-2', 'q-old-1', 'q-old-2']);
    expect(getQuestionHistory({ id: 'user-two' })).toEqual([]);
  });

  it('deduplicates malformed and repeated IDs safely', () => {
    const user = { id: 'user-three' };
    rememberQuestionIds(user, ['q-1', '', null, 'q-1', 12]);
    expect(getQuestionHistory(user)).toEqual(['q-1']);
    window.localStorage.setItem('learnybee:quiz-question-history:v1:user-three', '{');
    expect(getQuestionHistory(user)).toEqual([]);
  });
});
