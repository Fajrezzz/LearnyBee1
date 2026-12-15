import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { t } from './i18n.js';

const tutorMocks = vi.hoisted(() => ({ requestTutorReply: vi.fn(), isTutorApiConfigured: vi.fn() }));
vi.mock('./lib/tutor.js', () => ({
  requestTutorReply: tutorMocks.requestTutorReply,
  isTutorApiConfigured: tutorMocks.isTutorApiConfigured,
  MAX_TUTOR_MESSAGE_LENGTH: 12000,
}));

import { TutorChatView } from './TutorChat.jsx';
import TutorErrorBoundary from './TutorErrorBoundary.jsx';

const props = { user: { id: 'tutor-test-user', name: 'Test Learner' }, locale: 'id', tFn: (key) => t('id', key) };

afterEach(() => { cleanup(); vi.clearAllMocks(); });
beforeEach(() => {
  window.localStorage.clear();
  tutorMocks.isTutorApiConfigured.mockReturnValue(false);
  tutorMocks.requestTutorReply.mockResolvedValue({ answer: 'Demo response, clearly labelled.', source: 'demo' });
});

function chatInput() { return screen.getByLabelText('Pertanyaanmu'); }

it('sends repeat messages, keeps earlier turns, and restores history from this browser', async () => {
  const view = render(<TutorChatView {...props} />);
  fireEvent.change(chatInput(), { target: { value: 'Apa itu fotosintesis?' } });
  fireEvent.click(screen.getByRole('button', { name: t('id', 'tutor.send') }));
  expect(await screen.findByText('Demo response, clearly labelled.')).toBeTruthy();
  await waitFor(() => expect(screen.queryByRole('status', { name: 'Tutor Bee sedang menyiapkan jawaban' })).toBeNull());
  fireEvent.change(chatInput(), { target: { value: 'Bisa beri contoh lain?' } });
  fireEvent.click(screen.getByRole('button', { name: t('id', 'tutor.send') }));
  await waitFor(() => expect(screen.getAllByText('Demo response, clearly labelled.')).toHaveLength(2));
  expect(screen.getByText('Apa itu fotosintesis?')).toBeTruthy();
  expect(screen.getByText('Bisa beri contoh lain?')).toBeTruthy();
  expect(tutorMocks.requestTutorReply).toHaveBeenCalledTimes(2);
  expect(tutorMocks.requestTutorReply.mock.calls[0][0].history.map((item) => item.text)).not.toContain('Apa itu fotosintesis?');
  expect(tutorMocks.requestTutorReply.mock.calls[1][0].history.map((item) => item.text)).toContain('Apa itu fotosintesis?');
  expect(tutorMocks.requestTutorReply.mock.calls[1][0].history.map((item) => item.text)).not.toContain('Bisa beri contoh lain?');
  await waitFor(() => expect(screen.queryByRole('status', { name: 'Tutor Bee sedang menyiapkan jawaban' })).toBeNull());
  fireEvent.change(chatInput(), { target: { value: 'Apa itu fotosintesis?' } });
  fireEvent.click(screen.getByRole('button', { name: t('id', 'tutor.send') }));
  await waitFor(() => expect(screen.getAllByText('Demo response, clearly labelled.')).toHaveLength(3));
  expect(screen.getAllByText('Apa itu fotosintesis?')).toHaveLength(2);
  view.unmount();
  render(<TutorChatView {...props} />);
  expect(screen.getAllByText('Apa itu fotosintesis?')).toHaveLength(2);
  expect(screen.getByText('Bisa beri contoh lain?')).toBeTruthy();
});

it('updates localized welcome and heading copy when the app language changes mid-chat', async () => {
  const view = render(<TutorChatView {...props} />);
  expect(screen.getByText(/Hai, aku Bee/u)).toBeTruthy();
  view.rerender(<TutorChatView {...props} locale="ms" tFn={(key, values) => t('ms', key, values)} />);
  expect(await screen.findByText(/Hai, saya Bee/u)).toBeTruthy();
  expect(screen.getByText('RUANG BELAJAR LEARNYBEE')).toBeTruthy();
});

it('supports Enter to send, Shift+Enter to keep composing, and prevents rapid double submits', async () => {
  let resolveRequest;
  tutorMocks.requestTutorReply.mockImplementation(() => new Promise((resolve) => { resolveRequest = resolve; }));
  render(<TutorChatView {...props} />);
  const input = chatInput();
  fireEvent.change(input, { target: { value: 'Pertanyaan panjang yang tetap bisa diedit' } });
  fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', shiftKey: true });
  expect(tutorMocks.requestTutorReply).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: 'Enter', code: 'Enter', shiftKey: false });
  fireEvent.submit(document.querySelector('.tutor-input-row'));
  expect(tutorMocks.requestTutorReply).toHaveBeenCalledTimes(1);
  expect(await screen.findByRole('status', { name: 'Tutor Bee sedang menyiapkan jawaban' })).toBeTruthy();
  expect(screen.getByRole('button', { name: t('id', 'tutor.send') }).disabled).toBe(true);
  resolveRequest({ answer: 'Jawaban diterima.', source: 'ai' });
  expect(await screen.findByText('Jawaban diterima.')).toBeTruthy();
});

it('accepts long questions up to the visible limit without truncating their text', async () => {
  const longQuestion = `Tolong jelaskan langkah ini dengan contoh. ${'Konteks belajar bahasa Indonesia dan English. '.repeat(170)}`.trim();
  render(<TutorChatView {...props} />);
  const input = chatInput();
  expect(input.maxLength).toBe(12000);
  fireEvent.change(input, { target: { value: longQuestion } });
  expect(input.value).toBe(longQuestion);
  fireEvent.click(screen.getByRole('button', { name: t('id', 'tutor.send') }));
  await screen.findByText('Demo response, clearly labelled.');
  expect(tutorMocks.requestTutorReply.mock.calls[0][0].message).toBe(longQuestion);
});

it('keeps a failed question visible and in the draft, then retries without duplicating the user turn', async () => {
  tutorMocks.requestTutorReply
    .mockRejectedValueOnce(Object.assign(new Error('offline'), { code: 'network' }))
    .mockResolvedValueOnce({ answer: 'Kita coba lagi dengan aman.', source: 'ai' });
  render(<TutorChatView {...props} />);
  fireEvent.change(chatInput(), { target: { value: 'Tolong jelaskan persamaan linear' } });
  fireEvent.click(screen.getByRole('button', { name: t('id', 'tutor.send') }));
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(chatInput().value).toBe('Tolong jelaskan persamaan linear');
  expect(screen.getAllByText('Tolong jelaskan persamaan linear')).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
  expect(await screen.findByText('Kita coba lagi dengan aman.')).toBeTruthy();
  expect(tutorMocks.requestTutorReply).toHaveBeenCalledTimes(2);
  expect(screen.getAllByText('Tolong jelaskan persamaan linear')).toHaveLength(1);
  expect(chatInput().value).toBe('');
});

it('uses the error boundary to keep Tutor Bee failures from replacing the application with a white screen', () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  function CrashingTutor() { throw new Error('render crash'); }
  render(<TutorErrorBoundary locale="id"><CrashingTutor /></TutorErrorBoundary>);
  expect(screen.getByRole('alert')).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Tutor Bee perlu dimuat ulang' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
  expect(consoleError).toHaveBeenCalled();
  consoleError.mockRestore();
});
