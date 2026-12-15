import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { t } from './i18n.js';

const authMocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
}));
const profileMocks = vi.hoisted(() => ({
  loadOrCreateProfile: vi.fn(),
  persistProfilePatch: vi.fn(),
}));

vi.mock('./lib/supabase.js', () => ({
  backendConfigured: true,
  supabase: {
    auth: authMocks,
    functions: { invoke: vi.fn() },
  },
}));
vi.mock('./lib/profile.js', () => ({
  PROFILE_FIELDS: ['tasks', 'transactions', 'favorites', 'quizResults', 'utbkResults', 'activityDates', 'activityLog', 'xp', 'streak', 'longestStreak', 'lastActiveDate', 'weeklySessions'],
  loadOrCreateProfile: profileMocks.loadOrCreateProfile,
  persistProfilePatch: profileMocks.persistProfilePatch,
}));

import App from './App.jsx';

const authUser = { id: 'cloud-user-1', email: 'student@example.com', user_metadata: { display_name: 'A Student', language: 'id' } };
const profile = {
  id: authUser.id,
  name: 'A Student',
  email: authUser.email,
  mode: 'student',
  language: 'id',
  lastLevel: '',
  lastSemester: 1,
  streak: 0,
  longestStreak: 0,
  activityDates: [],
  activityLog: [],
  xp: 0,
  weeklySessions: 0,
  weeklyGoal: 5,
  tasks: [],
  transactions: [],
  favorites: [],
  quizResults: [],
  utbkResults: [],
  completedLessons: 0,
  completedLessonKeys: [],
  gameRounds: 0,
  utbkTarget: 650,
};

let savedProfile;
const originalOnLineDescriptor = Object.getOwnPropertyDescriptor(window.navigator, 'onLine');

afterEach(() => {
  cleanup();
  if (originalOnLineDescriptor) Object.defineProperty(window.navigator, 'onLine', originalOnLineDescriptor);
  else delete window.navigator.onLine;
  vi.clearAllMocks();
});

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.localStorage.removeItem('learnybee-language');
  window.scrollTo = vi.fn();
  authMocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
  authMocks.onAuthStateChange.mockImplementation(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }));
  authMocks.signInWithPassword.mockResolvedValue({ data: { user: authUser }, error: null });
  authMocks.signUp.mockResolvedValue({ data: { user: authUser, session: { user: authUser } }, error: null });
  authMocks.signOut.mockResolvedValue({ error: null });
  authMocks.resetPasswordForEmail.mockResolvedValue({ error: null });
  authMocks.updateUser.mockResolvedValue({ error: null });
  savedProfile = { ...profile };
  profileMocks.loadOrCreateProfile.mockImplementation(async () => ({ ...savedProfile }));
  profileMocks.persistProfilePatch.mockImplementation(async (_client, changes) => {
    savedProfile = { ...savedProfile, ...changes };
    return { ...savedProfile };
  });
});

describe('LearnyBee authentication shell', () => {
  it('requires an explicit mode confirmation after signing in with a profile that already has one', async () => {
    render(<App />);
    const email = await screen.findByLabelText(t('id', 'auth.email'));
    fireEvent.change(email, { target: { value: 'STUDENT@example.com' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.password')), { target: { value: 'long-enough-password' } });
    fireEvent.click(screen.getByRole('button', { name: t('id', 'auth.enter') }));

    expect(await screen.findByRole('heading', { name: t('id', 'mode.chooseTitle') })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /Ruang belajarmu/ })).toBeNull();
    expect(authMocks.signInWithPassword).toHaveBeenCalledWith({ email: 'student@example.com', password: 'long-enough-password' });
    expect(profileMocks.loadOrCreateProfile).toHaveBeenCalledWith(expect.anything(), authUser, 'id', null);
    expect(profileMocks.persistProfilePatch).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('id', 'mode.student')) }));
    fireEvent.click(screen.getByRole('button', { name: t('id', 'mode.continue') }));
    expect(await screen.findByRole('heading', { name: /Ruang belajarmu/ })).toBeTruthy();
    expect(profileMocks.persistProfilePatch).toHaveBeenCalledWith(expect.anything(), { mode: 'student' });
  });

  it('requires a mode chooser for signup and every later login while preserving the last mode', async () => {
    render(<App />);
    await screen.findByLabelText(t('id', 'auth.email'));
    const authCard = document.querySelector('.auth-card');
    fireEvent.click(within(authCard.querySelector('.auth-tabs')).getByRole('button', { name: t('id', 'auth.signUp') }));
    fireEvent.change(screen.getByLabelText(t('id', 'auth.name')), { target: { value: 'A Student' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.email')), { target: { value: 'STUDENT@example.com' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.password')), { target: { value: 'long-enough-password' } });
    fireEvent.click(screen.getByRole('button', { name: t('id', 'auth.create') }));

    expect(await screen.findByRole('heading', { name: t('id', 'mode.chooseTitle') })).toBeTruthy();
    expect(authMocks.signUp).toHaveBeenCalledWith(expect.objectContaining({
      email: 'student@example.com',
      password: 'long-enough-password',
      options: expect.objectContaining({ data: { display_name: 'A Student', language: 'id' } }),
    }));
    expect(screen.queryByRole('heading', { name: /Ruang belajarmu/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('id', 'mode.student')) }));
    fireEvent.click(screen.getByRole('button', { name: t('id', 'mode.continue') }));
    expect(await screen.findByRole('heading', { name: /Ruang belajarmu/ })).toBeTruthy();

    const menuToggle = screen.getByRole('button', { name: t('id', 'aria.menu') });
    fireEvent.click(menuToggle);
    expect(menuToggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menuToggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(menuToggle);
    const mainNavigation = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(within(mainNavigation).queryByText(/Tutor Bee/i)).toBeNull();
    expect(within(mainNavigation).queryByText('nav.tutor')).toBeNull();
    fireEvent.click(within(mainNavigation).getByRole('button', { name: t('id', 'nav.planner') }));
    expect(await screen.findByRole('heading', { name: t('id', 'planner.title') })).toBeTruthy();
    expect(menuToggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'LearnyBee home' }));
    expect(await screen.findByRole('heading', { name: /Ruang belajarmu/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: t('id', 'aria.profile') }));
    fireEvent.click(screen.getByRole('menuitem', { name: t('id', 'account.logout') }));
    fireEvent.change(await screen.findByLabelText(t('id', 'auth.email')), { target: { value: 'student@example.com' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.password')), { target: { value: 'long-enough-password' } });
    fireEvent.click(screen.getByRole('button', { name: t('id', 'auth.enter') }));

    expect(await screen.findByRole('heading', { name: t('id', 'mode.chooseTitle') })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('id', 'mode.umkm')) }));
    fireEvent.click(screen.getByRole('button', { name: t('id', 'mode.continue') }));
    expect(await screen.findByRole('heading', { name: new RegExp(t('id', 'business.dashboard')) })).toBeTruthy();
    expect(savedProfile.mode).toBe('umkm');

    fireEvent.click(screen.getByRole('button', { name: t('id', 'aria.profile') }));
    fireEvent.click(screen.getByRole('menuitem', { name: t('id', 'account.logout') }));
    fireEvent.change(await screen.findByLabelText(t('id', 'auth.email')), { target: { value: 'student@example.com' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.password')), { target: { value: 'long-enough-password' } });
    fireEvent.click(screen.getByRole('button', { name: t('id', 'auth.enter') }));

    expect(await screen.findByRole('heading', { name: t('id', 'mode.chooseTitle') })).toBeTruthy();
    const umkmChoice = screen.getByRole('button', { name: new RegExp(t('id', 'mode.umkm')) });
    expect(umkmChoice.className).toContain('selected');
    expect(screen.queryByRole('heading', { name: new RegExp(t('id', 'business.dashboard')) })).toBeNull();
    expect(authMocks.signInWithPassword).toHaveBeenCalledTimes(2);
  });

  it('persists a completed generated quiz through the app profile activity flow', async () => {
    authMocks.getSession.mockResolvedValue({ data: { session: { user: authUser } }, error: null });
    render(<App />);

    expect(await screen.findByRole('heading', { name: t('id', 'mode.chooseTitle') })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('id', 'mode.student')) }));
    fireEvent.click(screen.getByRole('button', { name: t('id', 'mode.continue') }));
    expect(await screen.findByRole('heading', { name: /Ruang belajarmu/ })).toBeTruthy();

    const navigation = screen.getByRole('navigation', { name: 'Main navigation' });
    fireEvent.click(within(navigation).getByRole('button', { name: t('id', 'nav.quiz') }));
    expect(await screen.findByRole('heading', { name: t('id', 'quiz.title') })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t('id', 'quiz.begin') }));
    expect(await screen.findByText('Soal 1 / 5')).toBeTruthy();
    for (let question = 2; question <= 5; question += 1) {
      fireEvent.click(screen.getByRole('button', { name: t('id', 'common.next') }));
      expect(await screen.findByText(`Soal ${question} / 5`)).toBeTruthy();
    }
    fireEvent.click(screen.getByRole('button', { name: t('id', 'common.finish') }));

    await waitFor(() => expect(savedProfile.quizResults).toHaveLength(1));
    expect(savedProfile.quizResults[0]).toMatchObject({ total: 5, correct: 0, score: 0, mode: 'practice' });
    expect(savedProfile.quizResults[0].questionIds).toHaveLength(5);
    expect(savedProfile.activityLog.at(-1)).toMatchObject({ kind: 'quiz', resultId: savedProfile.quizResults[0].id, xp: 25 });
  });

  it('returns to sign-in after registration requires email confirmation', async () => {
    authMocks.signUp.mockResolvedValue({ data: { user: authUser, session: null }, error: null });
    render(<App />);
    await screen.findByLabelText(t('id', 'auth.email'));
    const authCard = document.querySelector('.auth-card');
    const tabs = within(authCard.querySelector('.auth-tabs'));
    fireEvent.click(tabs.getByRole('button', { name: t('id', 'auth.signUp') }));
    fireEvent.change(screen.getByLabelText(t('id', 'auth.name')), { target: { value: 'A Student' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.email')), { target: { value: 'student@example.com' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.password')), { target: { value: 'long-enough-password' } });
    fireEvent.click(authCard.querySelector('.auth-form button[type="submit"]'));

    expect(await within(authCard).findByText(t('id', 'auth.confirmationSent'))).toBeTruthy();
    expect(tabs.getByRole('button', { name: t('id', 'auth.signIn') }).className).toContain('active');
    expect(window.history.state.__learnybeeRoute.authTab).toBe('signin');
    expect(profileMocks.loadOrCreateProfile).not.toHaveBeenCalled();
  });

  it('switches modes only after confirmation and keeps saved student data intact', async () => {
    const studentTask = { id: 'task-1', title: 'Review algebra', date: '2026-12-20', done: false };
    const transaction = { id: 'tx-1', name: 'Coffee sales', amount: 45000, type: 'income', date: '2026-12-01' };
    savedProfile = { ...profile, tasks: [studentTask], transactions: [transaction], quizResults: [{ id: 'quiz-1', score: 80 }], xp: 35 };
    authMocks.getSession.mockResolvedValue({ data: { session: { user: authUser } }, error: null });
    render(<App />);

    expect(await screen.findByRole('heading', { name: t('id', 'mode.chooseTitle') })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t('id', 'mode.continue') }));
    expect(await screen.findByRole('heading', { name: /Ruang belajarmu/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: t('id', 'aria.profile') }));
    fireEvent.click(screen.getByRole('menuitem', { name: t('id', 'account.settings') }));
    const settings = screen.getByRole('dialog', { name: t('id', 'account.settings') });
    fireEvent.click(within(settings).getByRole('button', { name: t('id', 'account.changeMode') }));
    const modeDialog = await screen.findByRole('dialog', { name: t('id', 'mode.confirmTitle') });
    fireEvent.click(within(modeDialog).getByRole('button', { name: new RegExp(t('id', 'mode.umkm')) }));
    fireEvent.click(within(modeDialog).getByRole('button', { name: t('id', 'account.changeMode') }));

    expect(await screen.findByRole('heading', { name: new RegExp(t('id', 'business.dashboard')) })).toBeTruthy();
    expect(savedProfile.mode).toBe('umkm');
    expect(savedProfile.tasks).toEqual([studentTask]);
    expect(savedProfile.quizResults).toEqual([{ id: 'quiz-1', score: 80 }]);
    expect(savedProfile.transactions).toEqual([transaction]);
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name: t('id', 'nav.bookkeeping') }));
    expect(await screen.findByText('Coffee sales')).toBeTruthy();
  });

  it('restores internal pages with browser Back and Forward without adding redirect loops', async () => {
    authMocks.getSession.mockResolvedValue({ data: { session: { user: authUser } }, error: null });
    render(<App />);

    expect(await screen.findByRole('heading', { name: t('id', 'mode.chooseTitle') })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t('id', 'mode.continue') }));
    expect(await screen.findByRole('heading', { name: /Ruang belajarmu/ })).toBeTruthy();
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name: t('id', 'nav.planner') }));
    expect(await screen.findByRole('heading', { name: t('id', 'planner.title') })).toBeTruthy();
    expect(window.history.state.__learnybeeRoute.page).toBe('planner');
    const lengthAfterNavigation = window.history.length;

    await act(async () => {
      window.history.back();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(await screen.findByRole('heading', { name: /Ruang belajarmu/ })).toBeTruthy();
    expect(window.history.state.__learnybeeRoute.page).toBe('dashboard');
    expect(window.history.length).toBe(lengthAfterNavigation);

    await act(async () => {
      window.history.forward();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(await screen.findByRole('heading', { name: t('id', 'planner.title') })).toBeTruthy();
    expect(window.history.state.__learnybeeRoute.page).toBe('planner');
  });

  it('moves through navigation with keyboard arrows and closes account dialogs with Escape', async () => {
    authMocks.getSession.mockResolvedValue({ data: { session: { user: authUser } }, error: null });
    render(<App />);
    expect(await screen.findByRole('heading', { name: t('id', 'mode.chooseTitle') })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t('id', 'mode.continue') }));
    expect(await screen.findByRole('heading', { name: /Ruang belajarmu/ })).toBeTruthy();

    const navigation = screen.getByRole('navigation', { name: 'Main navigation' });
    const dashboardLink = within(navigation).getByRole('button', { name: t('id', 'nav.dashboard') });
    const summaryLink = within(navigation).getByRole('button', { name: t('id', 'nav.summary') });
    const quizLink = within(navigation).getByRole('button', { name: t('id', 'nav.quiz') });
    const originalMatchMedia = window.matchMedia;
    try {
      window.matchMedia = () => ({ matches: true });
      dashboardLink.focus();
      fireEvent.keyDown(dashboardLink, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(summaryLink);
      fireEvent.keyDown(summaryLink, { key: 'ArrowRight' });
      expect(document.activeElement).toBe(quizLink);
    } finally {
      if (originalMatchMedia) window.matchMedia = originalMatchMedia;
      else delete window.matchMedia;
    }

    const accountTrigger = screen.getByRole('button', { name: t('id', 'aria.profile') });
    fireEvent.click(accountTrigger);
    fireEvent.click(screen.getByRole('menuitem', { name: t('id', 'account.settings') }));
    const settings = screen.getByRole('dialog', { name: t('id', 'account.settings') });
    fireEvent.keyDown(settings, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: t('id', 'account.settings') })).toBeNull();
    expect(document.activeElement).toBe(accountTrigger);
  });

  it('moves focus through the language menu and restores it after changing locale', async () => {
    render(<App />);
    const trigger = await screen.findByRole('button', { name: t('id', 'aria.language') });
    fireEvent.click(trigger);
    const menu = screen.getByRole('menu');
    const firstLocale = within(menu).getByRole('menuitemradio', { name: 'Bahasa Indonesia' });
    const englishLocale = within(menu).getByRole('menuitemradio', { name: 'English' });
    expect(document.activeElement).toBe(firstLocale);

    fireEvent.keyDown(firstLocale, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(englishLocale);
    fireEvent.click(englishLocale);
    expect(document.activeElement).toBe(trigger);
    expect(document.documentElement.lang).toBe('en');
  });

  it('announces when the device reports it is offline and clears the notice when reconnected', async () => {
    Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: false });
    render(<App />);
    await screen.findByLabelText(t('id', 'auth.email'));
    expect(screen.getByText(t('id', 'common.offlineNotice'))).toBeTruthy();

    await act(async () => {
      Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: true });
      window.dispatchEvent(new Event('online'));
    });
    expect(screen.queryByText(t('id', 'common.offlineNotice'))).toBeNull();
  });

  it('requires mode confirmation when restoring an existing Supabase session', async () => {
    authMocks.getSession.mockResolvedValue({ data: { session: { user: authUser } }, error: null });
    render(<App />);

    expect(await screen.findByRole('heading', { name: t('id', 'mode.chooseTitle') })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /Ruang belajarmu/ })).toBeNull();
    expect(profileMocks.loadOrCreateProfile).toHaveBeenCalledWith(expect.anything(), authUser, 'id', null);
    fireEvent.click(screen.getByRole('button', { name: t('id', 'mode.continue') }));
    expect(await screen.findByRole('heading', { name: /Ruang belajarmu/ })).toBeTruthy();
  });

  it('enforces the minimum password length before sending a sign-up request', async () => {
    render(<App />);
    await screen.findByLabelText(t('id', 'auth.email'));
    const authCard = document.querySelector('.auth-card');
    fireEvent.click(within(authCard.querySelector('.auth-tabs')).getByRole('button', { name: t('id', 'auth.signUp') }));
    fireEvent.change(screen.getByLabelText(t('id', 'auth.name')), { target: { value: 'New Learner' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.email')), { target: { value: 'new@example.com' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.password')), { target: { value: 'short' } });
    fireEvent.submit(document.querySelector('.auth-form'));

    expect((await screen.findByRole('alert')).textContent).toContain(t('id', 'auth.passwordLength'));
    expect(authMocks.signUp).not.toHaveBeenCalled();
  });

  it('explains that cloud profile data is not removed by clearing browser storage', async () => {
    render(<App />);
    await screen.findByLabelText(t('id', 'auth.email'));
    fireEvent.click(screen.getByRole('button', { name: t('id', 'footer.privacy') }));

    expect(await screen.findByText(/LearnyBee menggunakan Supabase/)).toBeTruthy();
    expect(screen.getByText(/tidak menghapus data cloud/i)).toBeTruthy();
    expect(screen.queryByText(/tidak dikirim ke server/i)).toBeNull();
  });

  it('requests a password-reset email using the normalized address', async () => {
    render(<App />);
    const email = await screen.findByLabelText(t('id', 'auth.email'));
    fireEvent.change(email, { target: { value: 'STUDENT@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: t('id', 'auth.resetPassword') }));

    expect(authMocks.resetPasswordForEmail).toHaveBeenCalledWith('student@example.com', { redirectTo: window.location.origin });
    expect(await screen.findByText(t('id', 'auth.resetSent'), { selector: '.toast-message' })).toBeTruthy();
  });

  it('allows a new password after Supabase reports a recovery callback', async () => {
    let emitAuthEvent;
    authMocks.onAuthStateChange.mockImplementation((callback) => {
      emitAuthEvent = callback;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
    render(<App />);
    await screen.findByLabelText(t('id', 'auth.email'));
    act(() => emitAuthEvent('PASSWORD_RECOVERY', null));

    fireEvent.change(await screen.findByLabelText(t('id', 'auth.newPassword')), { target: { value: 'a-new-secure-password' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.confirmPassword')), { target: { value: 'a-new-secure-password' } });
    fireEvent.click(screen.getByRole('button', { name: t('id', 'auth.updatePassword') }));

    expect(await screen.findByText(t('id', 'auth.recoverySuccess'), { selector: '.toast-message' })).toBeTruthy();
    expect(authMocks.updateUser).toHaveBeenCalledWith({ password: 'a-new-secure-password' });
  });

  it('shows the supplied contact email as a mailto link and the example address', async () => {
    render(<App />);
    await screen.findByLabelText(t('id', 'auth.email'));
    fireEvent.click(screen.getByRole('button', { name: t('id', 'footer.contact') }));

    const emailLink = await screen.findByRole('link', { name: 'LearnyBee03@gmail.com' });
    expect(emailLink.getAttribute('href')).toBe('mailto:LearnyBee03@gmail.com');
    expect(screen.getByText('Rawamangun, Jakarta Timur, DKI Jakarta, Indonesia')).toBeTruthy();
  });
});
