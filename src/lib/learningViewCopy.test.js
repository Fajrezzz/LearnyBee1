import { describe, expect, it } from 'vitest';
import { getLearningCopyLocale, getQuizViewCopy, SUPPORTED_COPY_LOCALES } from './learningViewCopy.js';

describe('quiz copy across supported locales', () => {
  it('provides complete setup, material, and review labels for every app language', () => {
    for (const locale of SUPPORTED_COPY_LOCALES) {
      const copy = getQuizViewCopy(locale);
      for (const [key, value] of Object.entries(copy)) {
        expect(value.trim(), `${locale} quiz.${key}`).not.toBe('');
      }
    }
    expect(getQuizViewCopy('ja').setupTitle).toMatch(/練習/u);
    expect(getQuizViewCopy('ar').setupTitle).toMatch(/تدريب/u);
    expect(getQuizViewCopy('en').materialHelp).toMatch(/device/u);
    expect(getQuizViewCopy('id').sideBody).toMatch(/tidak diunggah/u);
  });

  it('normalizes region-tagged locales and safely falls back only for unsupported codes', () => {
    expect(getLearningCopyLocale('ja-JP')).toBe('ja');
    expect(getLearningCopyLocale('en-GB')).toBe('en');
    expect(getLearningCopyLocale('unknown')).toBe('id');
  });
});
