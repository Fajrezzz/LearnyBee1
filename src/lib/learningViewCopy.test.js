import { describe, expect, it } from 'vitest';
import { getLearningCopyLocale, getQuizViewCopy, getTutorViewCopy, SUPPORTED_COPY_LOCALES } from './learningViewCopy.js';

describe('learning feature copy across supported locales', () => {
  it('provides complete quiz and Tutor Bee labels for every app language', () => {
    for (const locale of SUPPORTED_COPY_LOCALES) {
      for (const [feature, copy] of [['quiz', getQuizViewCopy(locale)], ['tutor', getTutorViewCopy(locale)]]) {
        for (const [key, value] of Object.entries(copy)) {
          expect(value.trim(), `${locale} ${feature}.${key}`).not.toBe('');
        }
      }
    }
    expect(getQuizViewCopy('ja').setupTitle).toMatch(/練習/u);
    expect(getQuizViewCopy('ar').setupTitle).toMatch(/تدريب/u);
    expect(getTutorViewCopy('ms').welcome).toMatch(/Hai/u);
    expect(getTutorViewCopy('ko').welcome).toMatch(/안녕하세요/u);
  });

  it('normalizes region-tagged locales and safely falls back only for unsupported codes', () => {
    expect(getLearningCopyLocale('ja-JP')).toBe('ja');
    expect(getLearningCopyLocale('en-GB')).toBe('en');
    expect(getLearningCopyLocale('unknown')).toBe('id');
  });
});
