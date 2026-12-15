import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { t } from './i18n.js';
import AppErrorBoundary from './AppErrorBoundary.jsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('global rendering recovery', () => {
  it('shows a localized recovery screen instead of leaving the user with a blank page', () => {
    window.localStorage.setItem('learnybee-language', JSON.stringify('en'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    function BrokenView() { throw new Error('render failure'); }

    render(<AppErrorBoundary><BrokenView /></AppErrorBoundary>);

    expect(screen.getByRole('heading', { name: t('en', 'appError.title') })).toBeTruthy();
    expect(screen.getByRole('button', { name: t('en', 'appError.reload') })).toBeTruthy();
  });
});
