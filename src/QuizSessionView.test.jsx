import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { t } from './i18n.js';

const generatorMocks = vi.hoisted(() => ({ generateQuizSession: vi.fn(), getQuizSubjects: vi.fn(), getQuizBankMetadata: vi.fn() }));
vi.mock('./lib/quizGenerator.js', () => ({
  generateQuizSession: generatorMocks.generateQuizSession,
  getQuizSubjects: generatorMocks.getQuizSubjects,
  getQuizBankMetadata: generatorMocks.getQuizBankMetadata,
}));

import { GeneratedQuizView } from './QuizSessionView.jsx';
import { getQuestionHistory } from './lib/quizHistory.js';

const user = { id: 'quiz-view-user', lastLevel: 'SMP', quizResults: [{ questionIds: ['from-profile'] }] };
function tId(key, values) { return t('id', key, values); }
function makeSession(turn, count = 5) {
  const questions = Array.from({ length: count }, (_, index) => ({
    id: `quiz-session-${turn}-question-${index + 1}`,
    question: `Contoh soal sesi ${turn}, nomor ${index + 1}?`,
    options: [`${3 + index}`, `${4 + index}`, `${5 + index}`, `${6 + index}`],
    answer: 1,
    explanation: `Pembahasan untuk soal ${index + 1}.`,
    topic: 'Pecahan',
    subject: 'Matematika',
    difficulty: 'easy',
  }));
  return { id: `generated-session-${turn}`, level: 'SMP', subject: 'Matematika', topic: '', difficulty: 'mixed', count, questions };
}

beforeEach(() => {
  window.localStorage.clear();
  let turn = 0;
  generatorMocks.getQuizSubjects.mockImplementation((level) => level === 'UTBK'
    ? ['Penalaran Umum', 'Pemahaman Bacaan dan Menulis', 'Pengetahuan Kuantitatif', 'Literasi Bahasa Indonesia', 'Literasi Bahasa Inggris', 'Penalaran Matematika']
    : ['Matematika', 'IPA']);
  generatorMocks.getQuizBankMetadata.mockImplementation((level, subject) => {
    if (subject === 'all') return Object.fromEntries(generatorMocks.getQuizSubjects(level).map((item) => [item, { subtopics: ['Pecahan'] }]));
    return { subtopics: ['Pecahan', 'Persamaan linear'] };
  });
  generatorMocks.generateQuizSession.mockImplementation(({ count = 5 } = {}) => makeSession(++turn, count));
});
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.useRealTimers(); });

function renderQuiz(onComplete = vi.fn().mockResolvedValue(true), locale = 'id') {
  return { onComplete, ...render(<GeneratedQuizView locale={locale} tFn={(key, values) => t(locale, key, values)} user={user} onComplete={onComplete} />) };
}
function beginButton(locale = 'id') { return screen.getByRole('button', { name: t(locale, 'quiz.begin') }); }
function chooseCorrectAnswer(index) { fireEvent.click(screen.getByRole('button', { name: `B ${4 + index}` })); }

it('runs practice feedback, records the completed IDs, persists through onComplete, and generates an unseen New Quiz', async () => {
  const onComplete = vi.fn().mockResolvedValue(true);
  renderQuiz(onComplete);
  fireEvent.change(screen.getByLabelText('Mata pelajaran'), { target: { value: 'Matematika' } });
  fireEvent.change(screen.getByLabelText('Batas waktu'), { target: { value: '0' } });
  fireEvent.click(beginButton());
  expect(await screen.findByText('Contoh soal sesi 1, nomor 1?')).toBeTruthy();
  expect(screen.getByText('Tanpa timer')).toBeTruthy();
  expect(generatorMocks.generateQuizSession.mock.calls[0][0]).toMatchObject({ level: 'SMP', subject: 'Matematika', difficulty: 'mixed', count: 5, history: ['from-profile'] });

  for (let index = 0; index < 5; index += 1) {
    expect(screen.getByText(`Contoh soal sesi 1, nomor ${index + 1}?`)).toBeTruthy();
    chooseCorrectAnswer(index);
    expect(screen.getByText(`Pembahasan untuk soal ${index + 1}.`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: tId(index === 4 ? 'common.finish' : 'common.next') }));
    if (index < 4) await screen.findByText(`Contoh soal sesi 1, nomor ${index + 2}?`);
  }

  await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
  expect(onComplete.mock.calls[0][0]).toMatchObject({ score: 100, correct: 5, total: 5, mode: 'practice' });
  expect(onComplete.mock.calls[0][0].questionIds).toHaveLength(5);
  expect(getQuestionHistory(user)).toEqual(expect.arrayContaining(['from-profile', ...onComplete.mock.calls[0][0].questionIds]));
  expect(await screen.findByText(tId('quiz.savedToHistory'))).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Quiz Baru' }));
  expect(await screen.findByText('Contoh soal sesi 2, nomor 1?')).toBeTruthy();
  expect(generatorMocks.generateQuizSession).toHaveBeenCalledTimes(2);
  expect(generatorMocks.generateQuizSession.mock.calls[1][0].history).toEqual(expect.arrayContaining(onComplete.mock.calls[0][0].questionIds));
  expect(generatorMocks.generateQuizSession.mock.calls[1][0].history).toContain('from-profile');
});

it('withholds challenge explanations until results and keeps skipped answers visible in review', async () => {
  const onComplete = vi.fn().mockResolvedValue(true);
  renderQuiz(onComplete);
  fireEvent.change(screen.getByLabelText('Mode'), { target: { value: 'challenge' } });
  fireEvent.change(screen.getByLabelText('Batas waktu'), { target: { value: '0' } });
  fireEvent.click(beginButton());
  expect(await screen.findByText('Pembahasan mode tantangan muncul setelah quiz selesai.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'A 3' }));
  expect(screen.queryByText('Pembahasan untuk soal 1.')).toBeNull();
  for (let index = 0; index < 5; index += 1) {
    fireEvent.click(screen.getByRole('button', { name: tId(index === 4 ? 'common.finish' : 'common.next') }));
    if (index < 4) await screen.findByText(`Contoh soal sesi 1, nomor ${index + 2}?`);
  }
  expect(await screen.findByText('Pembahasan untuk soal 1.')).toBeTruthy();
  expect(onComplete.mock.calls[0][0]).toMatchObject({ correct: 0, total: 5, mode: 'challenge' });
  expect(screen.getAllByText(/Belum dijawab/u)).toHaveLength(4);
});

it('counts down an enabled timer without starting another interval after unmount', async () => {
  vi.useFakeTimers();
  renderQuiz();
  fireEvent.click(beginButton());
  expect(screen.getByText('05:00')).toBeTruthy();
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  expect(screen.getByText('04:59')).toBeTruthy();
});

it('keeps the quiz setup and generated state translated in a supported non-English locale', async () => {
  renderQuiz(vi.fn().mockResolvedValue(true), 'ja');
  expect(screen.getByText('新しい練習を設定')).toBeTruthy();
  expect(screen.getByLabelText('科目')).toBeTruthy();
  expect(screen.getByLabelText('学習教材やノートを貼り付け（任意）')).toBeTruthy();
  expect(screen.getByText(/ノートの文から問題を作成します/u)).toBeTruthy();
});

it('opens quiz setup with the selected UTBK subtest instead of a generic subject', async () => {
  render(<GeneratedQuizView locale="id" tFn={tId} user={user} onComplete={vi.fn().mockResolvedValue(true)} initialPreset={{ level: 'UTBK', subject: 'Literasi Bahasa Inggris', difficulty: 'medium' }} />);

  expect(screen.getByLabelText('Tingkat').value).toBe('UTBK');
  expect(screen.getByLabelText('Mata pelajaran').value).toBe('Literasi Bahasa Inggris');
  fireEvent.click(beginButton());
  expect(await screen.findByText('Contoh soal sesi 1, nomor 1?')).toBeTruthy();
  expect(generatorMocks.generateQuizSession.mock.calls[0][0]).toMatchObject({ level: 'UTBK', subject: 'Literasi Bahasa Inggris', difficulty: 'medium' });
});

it('passes pasted notes to the local material question flow', () => {
  renderQuiz();
  const notes = 'Fotosintesis mengubah energi cahaya menjadi energi kimia. Klorofil membantu tumbuhan menangkap cahaya matahari. Proses ini menghasilkan glukosa.';
  fireEvent.change(screen.getByLabelText('Tempel materi atau catatan (opsional)'), { target: { value: notes } });
  fireEvent.change(screen.getByLabelText('Topik atau materi (opsional)'), { target: { value: 'Fotosintesis' } });
  fireEvent.click(beginButton());
  expect(generatorMocks.generateQuizSession.mock.calls[0][0]).toMatchObject({ subject: 'all', topic: 'Fotosintesis', material: notes, locale: 'id' });
});
