import React, { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AcademyView, BookkeepingView, IdeasView, PlannerView, SummaryView, UtbkView } from './Views.jsx';
import { businessCategories, businessIdeas } from './data.js';
import { defaultProfile } from './lib/profile.js';
import { t } from './i18n.js';

afterEach(cleanup);
const tFn = (key, values) => t('id', key, values);

function ProfileHarness({ initialProfile, children: renderChild }) {
  const [profile, setProfile] = useState(initialProfile);
  const updateProfile = async (patch) => {
    setProfile((current) => ({ ...current, ...(typeof patch === 'function' ? patch(current) : patch) }));
    return true;
  };
  return renderChild(profile, updateProfile);
}

function AcademyHarness({ user, updateUser }) {
  const [selection, setSelection] = useState(null);
  return <AcademyView user={user} updateUser={updateUser} locale="id" tFn={tFn} selection={selection} setSelection={setSelection} navigate={vi.fn()} />;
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
  it('provides a complete practical example for every business subcategory', () => {
    const uncovered = businessCategories.flatMap((category) => category.subs
      .filter((subcategory) => !businessIdeas.some((idea) => idea.category === category.name && idea.sub === subcategory))
      .map((subcategory) => `${category.name} / ${subcategory}`));

    const subcategoryCount = businessCategories.reduce((total, category) => total + category.subs.length, 0);
    expect(uncovered).toEqual([]);
    expect(businessIdeas).toHaveLength(subcategoryCount);
    expect(new Set(businessIdeas.map((idea) => idea.name)).size).toBe(businessIdeas.length);
    for (const idea of businessIdeas) {
      expect(idea.costQuantity).toBeGreaterThan(0);
      expect(idea.costItems.length).toBeGreaterThan(0);
      expect(idea.steps.length).toBeGreaterThan(0);
      expect(idea.starting.length).toBeGreaterThan(0);
      expect(idea.tips.length).toBeGreaterThan(0);
    }
  });

  it('shows useful idea details and a filter-specific empty state, not a coming-soon placeholder', async () => {
    const initialProfile = { ...defaultProfile(), mode: 'umkm', lastBusinessType: '' };
    render(<ProfileHarness initialProfile={initialProfile}>{(user, updateUser) => <IdeasView user={user} updateUser={updateUser} locale="id" tFn={tFn} onUseHpp={vi.fn()} onRecord={vi.fn()} />}</ProfileHarness>);

    fireEvent.click(screen.getByRole('button', { name: /Jasa/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Les & Pelatihan/ }));
    expect(await screen.findByText('Les Privat Materi Dasar')).toBeTruthy();
    expect(screen.queryByText('Segera hadir')).toBeNull();

    fireEvent.click(within(document.querySelector('.capital-filter')).getByRole('button', { name: tFn('business.filterHigh') }));
    expect(await screen.findByText('Tidak ada ide pada rentang modal ini')).toBeTruthy();
    expect(screen.queryByText('Segera hadir')).toBeNull();
    fireEvent.click(within(document.querySelector('.idea-empty-state')).getByRole('button', { name: tFn('business.filterAll') }));
    expect(await screen.findByText('Les Privat Materi Dasar')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: tFn('business.details') }));
    expect(await screen.findByText('Rencana usaha awal')).toBeTruthy();
    expect(screen.getByText('Cara menjalankan')).toBeTruthy();
    expect(screen.queryByText(/segera hadir/i)).toBeNull();
  });
});

describe('learner and UMKM views', () => {
  it('keeps UTBK analysis empty until there are three saved practice results', () => {
    render(<UtbkView user={{ ...defaultProfile(), mode: 'student', utbkResults: [{ score: 65, subtest: 'Penalaran Umum' }] }} updateUser={vi.fn()} locale="id" tFn={tFn} navigate={vi.fn()} />);

    expect(screen.getByText(tFn('utbk.notEnough'))).toBeTruthy();
    expect(screen.queryByRole('img', { name: tFn('utbk.scoreHistoryTitle') })).toBeNull();
    expect(screen.queryByText('65%')).toBeNull();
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

  it('saves Business Academy worksheets to the current mode and restores them later', async () => {
    const initialProfile = { ...defaultProfile(), mode: 'umkm', academyData: {} };
    let savedProfile = initialProfile;
    const updateUser = vi.fn(async (patch) => {
      const changes = typeof patch === 'function' ? patch(savedProfile) : patch;
      savedProfile = { ...savedProfile, ...changes };
      return true;
    });
    const app = render(<AcademyHarness user={savedProfile} updateUser={updateUser} />);

    fireEvent.click(document.querySelector('.academy-card'));
    fireEvent.click(screen.getByRole('button', { name: tFn('academy.apply') }));
    fireEvent.change(screen.getByLabelText('Nama usaha'), { target: { value: 'Dapur Sore' } });
    fireEvent.click(screen.getByRole('button', { name: tFn('common.save') }));
    expect(await screen.findByText(tFn('account.savedCloud'))).toBeTruthy();
    expect(savedProfile.academyData.umkm['0'].values.name).toBe('Dapur Sore');
    expect(savedProfile.academyData.student).toBeUndefined();

    app.unmount();
    render(<AcademyHarness user={savedProfile} updateUser={updateUser} />);
    fireEvent.click(document.querySelector('.academy-card'));
    fireEvent.click(screen.getByRole('button', { name: tFn('academy.apply') }));
    expect(screen.getByLabelText('Nama usaha').value).toBe('Dapur Sore');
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
