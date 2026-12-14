import { describe, expect, it } from 'vitest';
import { LOCALES, t } from './i18n.js';

describe('localized account and progress copy', () => {
  it('provides specific translations for new auth, persistence, and UTBK states in all six locales', () => {
    const keys = [
      'auth.backendUnavailable',
      'auth.passwordMismatch',
      'auth.recoveryTitle',
      'auth.saveFailed',
      'account.savedCloud',
      'account.deleteConfirm',
      'business.transactionUpdated',
      'summary.localOnly',
      'summary.youtubeHelp',
      'summary.fileReadError',
      'summary.promptOne',
      'summary.download',
      'utbk.needSubtests',
      'utbk.radarExplanation',
      'utbk.noMeasuredSubtests',
      'aria.menu',
    ];

    for (const { code } of LOCALES) {
      for (const key of keys) {
        expect(t(code, key), `${code}:${key}`).not.toBe(key);
      }
    }
  });

  it('interpolates the saved game reward without translating user data', () => {
    expect(t('id', 'games.rewardSaved', { xp: 35 })).toContain('35');
    expect(t('en', 'games.rewardSaved', { xp: 35 })).toContain('Honey');
  });
});
