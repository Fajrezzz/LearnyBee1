import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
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
  PROFILE_FIELDS: ['tasks', 'transactions', 'favorites', 'quizResults', 'utbkResults', 'activityDates'],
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

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

beforeEach(() => {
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
    fireEvent.click(within(mainNavigation).getByRole('button', { name: t('id', 'nav.planner') }));
    expect(await screen.findByRole('heading', { name: t('id', 'planner.title') })).toBeTruthy();
    expect(menuToggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'LearnyBee home' }));
    expect(await screen.findByRole('heading', { name: /Ruang belajarmu/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: t('id', 'aria.profile') }));
    fireEvent.click(screen.getByRole('button', { name: t('id', 'account.logout') }));
    fireEvent.change(await screen.findByLabelText(t('id', 'auth.email')), { target: { value: 'student@example.com' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.password')), { target: { value: 'long-enough-password' } });
    fireEvent.click(screen.getByRole('button', { name: t('id', 'auth.enter') }));

    expect(await screen.findByRole('heading', { name: t('id', 'mode.chooseTitle') })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t('id', 'mode.umkm')) }));
    fireEvent.click(screen.getByRole('button', { name: t('id', 'mode.continue') }));
    expect(await screen.findByRole('heading', { name: new RegExp(t('id', 'business.dashboard')) })).toBeTruthy();
    expect(savedProfile.mode).toBe('umkm');

    fireEvent.click(screen.getByRole('button', { name: t('id', 'aria.profile') }));
    fireEvent.click(screen.getByRole('button', { name: t('id', 'account.logout') }));
    fireEvent.change(await screen.findByLabelText(t('id', 'auth.email')), { target: { value: 'student@example.com' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.password')), { target: { value: 'long-enough-password' } });
    fireEvent.click(screen.getByRole('button', { name: t('id', 'auth.enter') }));

    expect(await screen.findByRole('heading', { name: t('id', 'mode.chooseTitle') })).toBeTruthy();
    const umkmChoice = screen.getByRole('button', { name: new RegExp(t('id', 'mode.umkm')) });
    expect(umkmChoice.className).toContain('selected');
    expect(screen.queryByRole('heading', { name: new RegExp(t('id', 'business.dashboard')) })).toBeNull();
    expect(authMocks.signInWithPassword).toHaveBeenCalledTimes(2);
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
    fireEvent.click(screen.getByRole('button', { name: t('id', 'account.settings') }));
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
