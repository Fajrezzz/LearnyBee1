import React, { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AcademyView, BookkeepingView, IdeasView, LearnView, PlannerView, SummaryView, TryoutView, UtbkView } from './Views.jsx';
import { academyChapters, businessCategories, businessIdeas } from './data.js';
import { defaultProfile } from './lib/profile.js';
import { t } from './i18n.js';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const tFn = (key, values) => t('id', key, values);

function ProfileHarness({ initialProfile, children: renderChild }) {
  const [profile, setProfile] = useState(initialProfile);
  const updateProfile = async (patch) => {
    setProfile((current) => ({ ...current, ...(typeof patch === 'function' ? patch(current) : patch) }));
    return true;
  };
  return renderChild(profile, updateProfile);
}

function AcademyHarness({ user: initialUser, updateUser }) {
  const [profile, setProfile] = useState(initialUser);
  const [selection, setSelection] = useState(null);
  const saveProfile = async (patch) => {
    const changes = typeof patch === 'function' ? patch(profile) : patch;
    const saved = await updateUser(patch);
    if (saved) setProfile((current) => ({ ...current, ...changes }));
    return saved;
  };
  return <AcademyView user={profile} updateUser={saveProfile} locale="id" tFn={tFn} selection={selection} setSelection={setSelection} navigate={vi.fn()} />;
}

describe('local study summary', () => {
  it('starts empty, validates input, and creates notes from pasted material', async () => {
    const onComplete = vi.fn(async () => true);
    render(<SummaryView locale="id" tFn={tFn} onComplete={onComplete} />);

    expect(screen.getByRole('heading', { name: tFn('summary.emptyTitle') })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: tFn('summary.button') }));
    expect((await screen.findByRole('alert')).textContent).toBe(tFn('summary.noContent'));
    expect(screen.queryByText(tFn('common.example'))).toBeNull();

    const material = 'Fotosintesis mengubah energi cahaya menjadi energi kimia. Klorofil membantu tumbuhan menangkap cahaya matahari. Proses ini menghasilkan glukosa yang digunakan tumbuhan untuk tumbuh.';
    fireEvent.change(screen.getByPlaceholderText(tFn('summary.placeholder')), { target: { value: material } });
    fireEvent.click(screen.getByRole('button', { name: tFn('summary.button') }));

    expect(await screen.findByText('Catatanmu')).toBeTruthy();
    expect(screen.getByText('Fotosintesis mengubah energi cahaya menjadi energi kimia.')).toBeTruthy();
    expect(screen.getAllByText(tFn('summary.localOnly'))).toHaveLength(2);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('uses a pasted YouTube transcript instead of claiming to fetch video captions', async () => {
    render(<SummaryView locale="id" tFn={tFn} onComplete={vi.fn()} />);
    fireEvent.click(screen.getByRole('tab', { name: tFn('summary.youtube') }));
    fireEvent.change(screen.getByLabelText(tFn('summary.url')), { target: { value: 'https://youtube.com/watch?v=example' } });
    fireEvent.click(screen.getByRole('button', { name: tFn('summary.button') }));
    expect((await screen.findByRole('alert')).textContent).toBe(tFn('summary.noTranscript'));

    const transcript = 'Kebiasaan belajar yang konsisten membantu siswa mengingat materi. Jeda singkat memberi otak waktu untuk memproses informasi. Latihan mengingat kembali dapat memperkuat pemahaman.';
    fireEvent.change(screen.getByLabelText(tFn('summary.transcript')), { target: { value: transcript } });
    fireEvent.click(screen.getByRole('button', { name: tFn('summary.button') }));
    expect(await screen.findByText('https://youtube.com/watch?v=example')).toBeTruthy();
    expect(screen.getByText('Kebiasaan belajar yang konsisten membantu siswa mengingat materi.')).toBeTruthy();
  });

  it('reads a TXT upload before allowing it to be summarized', async () => {
    const material = 'A TXT study file can be summarized privately. Its content stays in the browser and is not uploaded.';
    const file = new File([material], 'lesson.txt', { type: 'text/plain' });
    Object.defineProperty(file, 'text', { value: async () => material });
    render(<SummaryView locale="id" tFn={tFn} onComplete={vi.fn()} />);
    fireEvent.click(screen.getByRole('tab', { name: tFn('summary.file') }));
    fireEvent.change(screen.getByLabelText(tFn('summary.upload')), { target: { files: [file] } });

    expect(await screen.findByText('lesson.txt')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: tFn('summary.button') }));
    expect(await screen.findByText('A TXT study file can be summarized privately.')).toBeTruthy();
  });
});

describe('UMKM business ideas', () => {
  it('provides the expanded 15-category catalog and complete economics, execution, and risk guidance', () => {
    const uncovered = businessCategories.flatMap((category) => category.subs
      .filter((subcategory) => !businessIdeas.some((idea) => idea.category === category.name && idea.sub === subcategory))
      .map((subcategory) => `${category.name} / ${subcategory}`));
    const expandedIdeas = businessIdeas.filter((idea) => !idea.id?.startsWith('legacy-'));

    expect(businessCategories).toHaveLength(15);
    expect(uncovered).toEqual([]);
    expect(expandedIdeas.length).toBeGreaterThanOrEqual(30);
    expect(new Set(businessIdeas.map((idea) => idea.name)).size).toBe(businessIdeas.length);
    for (const idea of businessIdeas) {
      expect(idea.opportunity).toBeTruthy();
      expect(idea.targetMarket).toBeTruthy();
      expect(idea.consumerProblem).toBeTruthy();
      expect(idea.advantage).toBeTruthy();
      expect(idea.capital).toBeGreaterThan(0);
      expect(idea.materials.length).toBeGreaterThan(0);
      expect(idea.equipment.length).toBeGreaterThan(0);
      expect(idea.costQuantity).toBeGreaterThan(0);
      expect(idea.costItems.length).toBeGreaterThan(0);
      expect(idea.unitHpp).toBeGreaterThan(0);
      expect(idea.suggestedPrice).toBeGreaterThan(idea.unitHpp);
      expect(Number.isFinite(idea.scenarioProfit)).toBe(true);
      expect(idea.steps.length).toBeGreaterThan(0);
      expect(idea.marketing.length).toBeGreaterThan(0);
      expect(idea.branding.length).toBeGreaterThan(0);
      expect(idea.risks.length).toBeGreaterThan(0);
    }
  });

  it('searches and filters the catalog, then exposes HPP, plan, and marketing actions', async () => {
    const initialProfile = { ...defaultProfile(), mode: 'umkm', lastBusinessType: '' };
    const onUseHpp = vi.fn();
    const onRecord = vi.fn();
    const onOpenMarketing = vi.fn(async () => true);
    const navigate = vi.fn();
    const updateSpy = vi.fn();
    render(<ProfileHarness initialProfile={initialProfile}>{(user, updateUser) => <IdeasView user={user} updateUser={async (patch) => { updateSpy(patch); return updateUser(patch); }} locale="id" tFn={tFn} onUseHpp={onUseHpp} onRecord={onRecord} onOpenMarketing={onOpenMarketing} navigate={navigate} />}</ProfileHarness>);

    fireEvent.change(screen.getByRole('searchbox', { name: 'Cari ide, kebutuhan, atau bahan' }), { target: { value: 'Cold Brew' } });
    expect(await screen.findByText('Cold Brew Konsentrat Botolan')).toBeTruthy();
    expect(screen.queryByText('Paket Bumbu Dasar Siap Masak')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Lihat detail' }));
    expect(await screen.findByRole('heading', { name: 'Peluang & Target pelanggan' })).toBeTruthy();
    expect(screen.getByText('HPP per unit')).toBeTruthy();
    expect(screen.getByText('Risiko dan mitigasi')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Hitung HPP' }));
    expect(onUseHpp).toHaveBeenCalledWith(expect.objectContaining({ items: expect.any(Array), quantity: 20 }));
    fireEvent.click(screen.getByRole('button', { name: 'Buka strategi pemasaran' }));
    expect(onOpenMarketing).toHaveBeenCalledWith(expect.objectContaining({ name: 'Cold Brew Konsentrat Botolan' }));
    fireEvent.click(screen.getByRole('button', { name: 'Buat rencana usaha' }));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('business-plans'));
    expect(updateSpy).toHaveBeenCalledWith(expect.any(Function));
    const planPatch = updateSpy.mock.calls.at(-1)[0]({ ...initialProfile, businessPlans: [] });
    expect(planPatch.businessPlans).toHaveLength(1);
    expect(planPatch.businessPlans[0]).toMatchObject({ ideaId: expect.any(String), targetMarket: expect.any(String), price: expect.any(Number) });
  });
});

describe('learn lesson practice', () => {
  const baseFlow = { step: 3, level: 'SMP', subject: 'Matematika', chapter: 'Persamaan Linear', chapterIndex: 0, major: '', course: '', semester: 1 };
  const renderLesson = (flow = baseFlow, navigate = vi.fn()) => render(<LearnView
    flow={flow} setFlow={vi.fn()} user={{ level: flow.level, completedLessonKeys: [] }} locale="id" tFn={tFn}
    onComplete={vi.fn(async () => true)} navigate={navigate}
  />);

  it('replaces the empty video placeholder with a real subject-topic practice question', () => {
    renderLesson();

    expect(screen.queryByText(tFn('learn.videoPlaceholder'))).toBeNull();
    expect(screen.getByText(tFn('learn.videoUnavailable'))).toBeTruthy();
    expect(document.querySelector('.bee-help-card')).toBeNull();
    expect(screen.getByText(/Tentukan nilai x/u)).toBeTruthy();
    expect(screen.getByText('Persamaan linear')).toBeTruthy();
    expect(screen.getByRole('button', { name: tFn('learn.practiceNow') })).toBeTruthy();
  });

  it('checks a learner answer and routes practice to the matching bank subtopic', () => {
    const navigate = vi.fn();
    renderLesson(baseFlow, navigate);

    const options = document.querySelectorAll('.exercise-options button');
    expect(options.length).toBe(4);
    fireEvent.click(options[0]);
    const feedback = screen.getByRole('status').textContent;
    expect(feedback.includes(tFn('quiz.correct')) || feedback.includes(tFn('quiz.wrong'))).toBe(true);
    expect([...options].every((option) => option.disabled)).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: tFn('learn.practiceNow') }));
    expect(navigate).toHaveBeenCalledWith('quiz', { quizPreset: expect.objectContaining({
      level: 'SMP', subject: 'Matematika', topic: 'Persamaan linear', difficulty: 'medium', count: 5,
    }) });
  });

  it('still offers transparent, subject-specific practice when a generic chapter has no exact bank topic', () => {
    renderLesson({ ...baseFlow, level: 'SMA', subject: 'Bahasa Indonesia', chapter: 'Pengenalan Bahasa Indonesia' });

    expect(screen.getByText(tFn('learn.practiceIntro'))).toBeTruthy();
    expect(screen.getByText(tFn('learn.videoUnavailable'))).toBeTruthy();
    expect(screen.getByRole('button', { name: tFn('learn.practiceNow') })).toBeTruthy();
  });
});

describe('learner and UMKM views', () => {
  it('keeps UTBK analysis empty until there are three saved practice results', () => {
    render(<UtbkView user={{ ...defaultProfile(), mode: 'student', utbkResults: [{ score: 65, subtest: 'Penalaran Umum' }] }} updateUser={vi.fn()} locale="id" tFn={tFn} navigate={vi.fn()} />);

    expect(screen.getByText(tFn('utbk.notEnough'))).toBeTruthy();
    expect(screen.queryByRole('img', { name: tFn('utbk.scoreHistoryTitle') })).toBeNull();
    expect(screen.queryByText('65%')).toBeNull();
  });

  it('shows each UTBK subtest and sends its selected bank preset to the quiz route', () => {
    const navigate = vi.fn();
    render(<UtbkView user={{ ...defaultProfile(), mode: 'student', utbkResults: [] }} updateUser={vi.fn()} locale="id" tFn={tFn} navigate={navigate} />);

    expect(screen.getByRole('heading', { name: tFn('utbk.subtestsTitle') })).toBeTruthy();
    for (const subtest of ['Penalaran Umum', 'Pemahaman Bacaan dan Menulis', 'Pengetahuan Kuantitatif', 'Literasi Bahasa Indonesia', 'Literasi Bahasa Inggris', 'Penalaran Matematika']) {
      expect(screen.getByText(subtest)).toBeTruthy();
    }
    const englishCard = screen.getByText('Literasi Bahasa Inggris').closest('.utbk-subtest-card');
    fireEvent.click(within(englishCard).getByRole('button', { name: tFn('utbk.practice') }));
    expect(navigate).toHaveBeenCalledWith('quiz', { quizPreset: { level: 'UTBK', subject: 'Literasi Bahasa Inggris', difficulty: 'medium', count: 5 } });
  });

  it('labels the mixed demo tryout as illustrative and keeps it out of UTBK scoring', async () => {
    const onComplete = vi.fn(async () => true);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<TryoutView locale="id" tFn={tFn} user={defaultProfile()} onComplete={onComplete} navigate={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Latihan Campuran · Paket Contoh' })).toBeTruthy();
    expect(screen.getByText(tFn('tryout.disclaimer'))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: tFn('tryout.start') }));
    fireEvent.click(screen.getAllByRole('button', { name: tFn('quiz.submit') })[0]);

    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    expect(onComplete.mock.calls[0][0]).toMatchObject({ isUtbk: false, subtest: 'Latihan campuran LearnyBee', source: 'demo-sample' });
    expect(screen.getByText(tFn('tryout.disclaimer'))).toBeTruthy();
    expect(screen.queryByText(/Tutor Bee/i)).toBeNull();
  });

  it('draws UTBK chart points and radar only from recorded practice results', () => {
    const results = [
      { id: 'r1', score: 40, subtest: 'Penalaran Umum', seconds: 180, date: '2026-01-01T10:00:00Z', isUtbk: true },
      { id: 'r2', score: 60, subtest: 'Pengetahuan Kuantitatif', seconds: 240, date: '2026-01-02T10:00:00Z', isUtbk: true },
      { id: 'r3', score: 80, subtest: 'Penalaran Matematika', seconds: 300, date: '2026-01-03T10:00:00Z', isUtbk: true },
    ];
    render(<UtbkView user={{ ...defaultProfile(), mode: 'student', utbkResults: results }} updateUser={vi.fn()} locale="id" tFn={tFn} navigate={vi.fn()} />);

    const chart = screen.getByRole('img', { name: tFn('utbk.scoreHistoryTitle') });
    expect(chart.querySelectorAll('circle')).toHaveLength(3);
    expect([...chart.querySelectorAll('circle')].map((point) => Number(point.getAttribute('cy')))).toEqual([115, 85, 56]);
    const radar = screen.getByRole('img', { name: tFn('utbk.subtestRadar') });
    expect(radar.querySelectorAll('polygon')).toHaveLength(1);
    expect(screen.getByText('40%')).toBeTruthy();
    expect(screen.getByText('80%')).toBeTruthy();
    expect(screen.queryByText('65%')).toBeNull();
  });

  it('validates and persists a user-entered UTBK target', async () => {
    const updateUser = vi.fn(async () => true);
    const results = [
      { id: 'a', score: 50, subtest: 'Penalaran Umum' },
      { id: 'b', score: 60, subtest: 'Penalaran Umum' },
      { id: 'c', score: 70, subtest: 'Penalaran Umum' },
    ];
    render(<UtbkView user={{ ...defaultProfile(), mode: 'student', utbkTarget: 650, utbkResults: results }} updateUser={updateUser} locale="id" tFn={tFn} navigate={vi.fn()} />);

    fireEvent.change(screen.getByRole('spinbutton', { name: tFn('utbk.target') }), { target: { value: '700' } });
    fireEvent.click(screen.getByRole('button', { name: tFn('utbk.setTarget') }));
    await waitFor(() => expect(updateUser).toHaveBeenCalledWith({ utbkTarget: 700 }));
  });

  it('persists mode-specific Academy quiz, assignment, progress, and completion', async () => {
    const initialProfile = { ...defaultProfile(), mode: 'umkm', academyData: {} };
    let savedProfile = initialProfile;
    const updateUser = vi.fn(async (patch) => {
      const changes = typeof patch === 'function' ? patch(savedProfile) : patch;
      savedProfile = { ...savedProfile, ...changes };
      return true;
    });
    const app = render(<AcademyHarness user={savedProfile} updateUser={updateUser} />);
    const chapter = academyChapters[0];

    expect(academyChapters).toHaveLength(16);
    expect(chapter.modeContent.student.assignment).not.toBe(chapter.modeContent.umkm.assignment);
    fireEvent.click(document.querySelector('.academy-card'));
    fireEvent.click(screen.getByRole('tab', { name: 'Kuis interaktif' }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(chapter.quiz.options[chapter.quiz.answer]) }));
    fireEvent.click(screen.getByRole('button', { name: 'Periksa jawaban' }));
    await waitFor(() => expect(savedProfile.academyData.umkm[chapter.id].quizCorrect).toBe(true));

    fireEvent.click(screen.getByRole('tab', { name: 'Tugas praktik' }));
    fireEvent.change(screen.getByLabelText('Jawabanmu'), { target: { value: 'Saya akan menguji ide ini lewat wawancara singkat.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan tugas' }));
    await waitFor(() => expect(savedProfile.academyData.umkm[chapter.id].assignmentSaved).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Tandai modul selesai' }));
    await waitFor(() => expect(savedProfile.academyData.umkm[chapter.id].completed).toBe(true));
    expect(savedProfile.academyData.student).toBeUndefined();

    app.unmount();
    render(<AcademyHarness user={savedProfile} updateUser={updateUser} />);
    expect(document.querySelector('.academy-card.module-complete')).toBeTruthy();
  });

  it('supports creating, editing, and deleting real bookkeeping transactions', async () => {
    const notify = vi.fn();
    const initialProfile = { ...defaultProfile(), mode: 'umkm', transactions: [] };
    render(<ProfileHarness initialProfile={initialProfile}>{(profile, updateProfile) => <BookkeepingView user={profile} updateUser={updateProfile} locale="id" tFn={tFn} notify={notify} />}</ProfileHarness>);

    fireEvent.click(screen.getByRole('button', { name: tFn('business.addTransaction') }));
    let form = document.querySelector('.transaction-form');
    fireEvent.change(within(form).getByLabelText(tFn('business.transactionName')), { target: { value: 'Kopi Susu' } });
    fireEvent.change(within(form).getByLabelText(tFn('business.amount')), { target: { value: '25000' } });
    fireEvent.click(within(form).getByRole('button', { name: tFn('common.save') }));
    await screen.findByText('Kopi Susu');

    let row = screen.getByText('Kopi Susu').closest('.transaction-row');
    fireEvent.click(within(row).getByRole('button', { name: tFn('common.edit') }));
    form = document.querySelector('.transaction-form');
    fireEvent.change(within(form).getByLabelText(tFn('business.transactionName')), { target: { value: 'Kopi Aren' } });
    fireEvent.click(within(form).getByRole('button', { name: tFn('common.edit') }));
    await screen.findByText('Kopi Aren');
    expect(notify).toHaveBeenCalledWith(tFn('business.transactionUpdated'));

    row = screen.getByText('Kopi Aren').closest('.transaction-row');
    fireEvent.click(within(row).getByRole('button', { name: tFn('common.delete') }));
    await waitFor(() => expect(screen.queryByText('Kopi Aren')).toBeNull());
  });

  it('supports planner task editing and records completion only after the task is saved', async () => {
    const onComplete = vi.fn(async () => true);
    const onSaved = vi.fn();
    const initialProfile = { ...defaultProfile(), mode: 'student', tasks: [] };
    render(<ProfileHarness initialProfile={initialProfile}>{(profile, updateProfile) => <PlannerView user={profile} updateUser={updateProfile} locale="id" tFn={tFn} onComplete={onComplete} onSaved={onSaved} />}</ProfileHarness>);

    const form = document.querySelector('.planner-add');
    fireEvent.change(within(form).getByLabelText(tFn('planner.task')), { target: { value: 'Belajar aljabar' } });
    fireEvent.click(within(form).getByRole('button', { name: tFn('planner.addTask') }));
    await screen.findByText('Belajar aljabar');
    expect(onSaved).toHaveBeenCalledTimes(1);

    const task = screen.getByText('Belajar aljabar').closest('.planner-task');
    fireEvent.click(within(task).getByRole('button', { name: tFn('common.edit') }));
    fireEvent.change(within(document.querySelector('.planner-add')).getByLabelText(tFn('planner.task')), { target: { value: 'Belajar aljabar dasar' } });
    fireEvent.click(within(document.querySelector('.planner-add')).getByRole('button', { name: tFn('common.save') }));
    await screen.findByText('Belajar aljabar dasar');

    const updatedTask = screen.getByText('Belajar aljabar dasar').closest('.planner-task');
    fireEvent.click(within(updatedTask).getByRole('button', { name: tFn('common.finish') }));
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
  });
});
