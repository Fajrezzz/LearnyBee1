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

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

beforeEach(() => {
  window.scrollTo = vi.fn();
  authMocks.getSession.mockResolvedValue({ data: { session: null }, error: null });
  authMocks.onAuthStateChange.mockImplementation(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }));
  authMocks.signInWithPassword.mockResolvedValue({ data: { user: authUser }, error: null });
  authMocks.resetPasswordForEmail.mockResolvedValue({ error: null });
  authMocks.updateUser.mockResolvedValue({ error: null });
  profileMocks.loadOrCreateProfile.mockResolvedValue(profile);
  profileMocks.persistProfilePatch.mockResolvedValue(true);
});

describe('LearnyBee authentication shell', () => {
  it('signs in through Supabase Auth and loads the cloud profile before opening the dashboard', async () => {
    render(<App />);
    const email = await screen.findByLabelText(t('id', 'auth.email'));
    fireEvent.change(email, { target: { value: 'STUDENT@example.com' } });
    fireEvent.change(screen.getByLabelText(t('id', 'auth.password')), { target: { value: 'long-enough-password' } });
    fireEvent.click(screen.getByRole('button', { name: t('id', 'auth.enter') }));

    expect(await screen.findByText(/Ruang belajarmu/)).toBeTruthy();
    expect(authMocks.signInWithPassword).toHaveBeenCalledWith({ email: 'student@example.com', password: 'long-enough-password' });
    expect(profileMocks.loadOrCreateProfile).toHaveBeenCalledWith(expect.anything(), authUser, 'id', null);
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
