import React, { useEffect, useMemo, useState } from 'react';
import './business-expansion.css';
import {
  ArrowLeft, ArrowRight, BookOpen, BriefcaseBusiness, Check, CheckCircle2,
  CircleHelp, Lightbulb, Sparkles, Trophy,
} from 'lucide-react';
import { ACADEMY_TITLES } from './i18n.js';
import { academyChapters } from './data.js';

const COPY = {
  id: {
    eyebrow: 'LEARNYBEE BUSINESS ACADEMY', title: 'Business Academy', subtitle: 'Pelajari dasar membangun usaha melalui modul singkat, contoh kasus, kuis, dan praktik.',
    progress: 'Progres belajar', completed: 'modul selesai', module: 'MODUL', learn: 'Materi', case: 'Studi kasus', quiz: 'Kuis interaktif', assignment: 'Tugas praktik', overview: 'Semua modul', moduleContent: 'Gagasan utama', example: 'Contoh penerapan', context: 'Konteks untuk modemu', takeaways: 'Ringkasan', caseTitle: 'Kasus ilustratif', casePrompt: 'Tinjau asumsi, bukti, dan risiko dalam kasus ini sebelum memilih tindakan.', practice: 'Latihan sesuai mode', quizQuestion: 'Pilih tindakan yang paling bertanggung jawab.', submit: 'Periksa jawaban', retry: 'Coba lagi', correct: 'Tepat. Baca penjelasannya dan hubungkan dengan situasimu.', incorrect: 'Belum tepat. Tidak apa-apa—baca penjelasan lalu coba lagi.', explanation: 'Penjelasan', save: 'Simpan tugas', saved: 'Tersimpan di profil akun.', complete: 'Tandai modul selesai', completedLabel: 'Modul selesai', completeHint: 'Jawab kuis dengan benar dan simpan tugas praktik untuk menandai modul selesai.', back: 'Kembali ke modul', illustrative: 'Contoh edukatif, bukan nasihat profesional.', next: 'Modul berikutnya', previous: 'Modul sebelumnya', businessTools: 'Lanjutkan dengan alat usaha', studentTools: 'Lanjutkan belajar',
  },
  en: {
    eyebrow: 'LEARNYBEE BUSINESS ACADEMY', title: 'Business Academy', subtitle: 'Learn business fundamentals through concise modules, case studies, quizzes, and practice.',
    progress: 'Learning progress', completed: 'modules completed', module: 'MODULE', learn: 'Learn', case: 'Case study', quiz: 'Interactive quiz', assignment: 'Practical task', overview: 'All modules', moduleContent: 'Key idea', example: 'Applied example', context: 'For your mode', takeaways: 'Summary', caseTitle: 'Illustrative case', casePrompt: 'Review assumptions, evidence, and risks in this case before choosing an action.', practice: 'Mode-specific practice', quizQuestion: 'Choose the most responsible action.', submit: 'Check answer', retry: 'Try again', correct: 'Correct. Read the explanation and connect it to your context.', incorrect: 'Not quite. Review the explanation and try again.', explanation: 'Explanation', save: 'Save task', saved: 'Saved to your account profile.', complete: 'Mark module complete', completedLabel: 'Module complete', completeHint: 'Answer the quiz correctly and save the practical task to complete this module.', back: 'Back to modules', illustrative: 'Educational example, not professional advice.', next: 'Next module', previous: 'Previous module', businessTools: 'Continue with business tools', studentTools: 'Continue learning',
  },
};
const copyFor = (locale) => COPY[locale] || COPY.id;
const titleFor = (index, locale) => ACADEMY_TITLES[locale]?.[index] || ACADEMY_TITLES.id[index];

function PageHeading({ eyebrow, title, subtitle, actions }) {
  return <div className="page-heading-row"><div className="page-heading-copy"><div className="section-kicker"><span className="eyebrow-dot" />{eyebrow}</div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{actions && <div className="page-heading-actions">{actions}</div>}</div>;
}

function AcademyQuiz({ chapter, copy, savedAnswer, savedCorrect, onSubmit }) {
  const [answer, setAnswer] = useState(savedAnswer ?? null);
  const [checked, setChecked] = useState(Boolean(savedCorrect));
  const [saving, setSaving] = useState(false);
  useEffect(() => { setAnswer(savedAnswer ?? null); setChecked(Boolean(savedCorrect)); }, [chapter.id, savedAnswer, savedCorrect]);
  const submit = async () => {
    if (answer === null || saving) return;
    setSaving(true);
    try { if (await onSubmit(answer)) setChecked(true); }
    finally { setSaving(false); }
  };
  return <section className="academy-expanded-quiz card-surface">
    <div className="section-heading"><div><span className="mini-eyebrow">{copy.quiz}</span><h2>{chapter.quiz.question}</h2></div><CircleHelp size={20} /></div>
    <p>{copy.quizQuestion}</p>
    <div className="academy-quiz-options">{chapter.quiz.options.map((option, index) => <button type="button" key={option} className={`${answer === index ? 'chosen' : ''} ${checked && index === chapter.quiz.answer ? 'correct-answer' : ''}`} aria-pressed={answer === index} onClick={() => { setAnswer(index); setChecked(false); }}>{String.fromCharCode(65 + index)}. {option}</button>)}</div>
    <button type="button" className="button button-primary button-small" disabled={answer === null || saving} onClick={submit}>{saving ? '…' : checked ? copy.retry : copy.submit}<Check size={14} /></button>
    {checked && <div className={`academy-quiz-feedback ${answer === chapter.quiz.answer ? 'is-correct' : 'is-incorrect'}`} role="status"><strong>{answer === chapter.quiz.answer ? copy.correct : copy.incorrect}</strong><p><b>{copy.explanation}:</b> {chapter.quiz.explanation}</p></div>}
  </section>;
}

export function ExpandedAcademyView({ user, updateUser, locale = 'id', tFn, selection, setSelection, navigate }) {
  const copy = copyFor(locale);
  const mode = user.mode === 'umkm' ? 'umkm' : 'student';
  const chapterIndex = selection === null || selection === undefined ? null
    : typeof selection === 'string' ? academyChapters.findIndex((item) => item.id === selection) : Number(selection);
  const chapter = Number.isInteger(chapterIndex) && chapterIndex >= 0 ? academyChapters[chapterIndex] : null;
  const [tab, setTab] = useState('learn');
  const [assignmentText, setAssignmentText] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState(false);
  const academyData = user.academyData && typeof user.academyData === 'object' && !Array.isArray(user.academyData) ? user.academyData : {};
  const modeData = academyData[mode] && typeof academyData[mode] === 'object' && !Array.isArray(academyData[mode]) ? academyData[mode] : {};
  const chapterData = chapter ? (modeData[chapter.id] || modeData[String(chapterIndex)] || {}) : {};
  const completedCount = useMemo(() => academyChapters.filter((item, index) => Boolean(modeData[item.id]?.completed || modeData[String(index)]?.completed)).length, [modeData]);
  const percent = Math.round((completedCount / academyChapters.length) * 100);
  const modeContent = chapter?.modeContent?.[mode] || { context: '', assignment: chapter?.assignment || '' };
  const savedQuizCorrect = Boolean(chapterData.quizCorrect);
  const taskSaved = Boolean(chapterData.assignmentSaved && String(chapterData.assignment || '').trim());
  const canComplete = savedQuizCorrect && taskSaved;
  useEffect(() => {
    setTab('learn'); setSaveMessage(''); setSaveError(false);
    setAssignmentText(String(chapterData.assignment || ''));
  }, [chapter?.id, mode, user.id]);
  useEffect(() => {
    if (selection !== null && selection !== undefined && !chapter) setSelection(null);
  }, [chapter, selection, setSelection]);

  const saveChapterData = async (patch) => {
    if (!chapter || saving) return false;
    setSaving(true); setSaveMessage(''); setSaveError(false);
    try {
      const saved = await updateUser((profile) => {
        const current = profile.academyData && typeof profile.academyData === 'object' && !Array.isArray(profile.academyData) ? profile.academyData : {};
        const currentMode = current[mode] && typeof current[mode] === 'object' && !Array.isArray(current[mode]) ? current[mode] : {};
        const currentChapter = currentMode[chapter.id] && typeof currentMode[chapter.id] === 'object' ? currentMode[chapter.id] : {};
        return { academyData: { ...current, [mode]: { ...currentMode, [chapter.id]: { ...currentChapter, ...patch, updatedAt: new Date().toISOString() } } } };
      });
      if (!saved) { setSaveMessage(tFn('auth.saveFailed')); setSaveError(true); return false; }
      setSaveMessage(copy.saved);
      return true;
    } catch {
      setSaveMessage(tFn('auth.saveFailed')); setSaveError(true); return false;
    } finally { setSaving(false); }
  };

  const saveAssignment = async () => {
    if (!assignmentText.trim()) { setSaveMessage(locale === 'en' ? 'Write a short response first.' : 'Tuliskan jawaban singkat terlebih dahulu.'); setSaveError(true); return; }
    await saveChapterData({ assignment: assignmentText.trim(), assignmentSaved: true });
  };
  const markCompleted = async () => {
    if (!canComplete) return;
    await saveChapterData({ completed: true, completedAt: new Date().toISOString() });
  };
  const submitQuiz = async (answer) => saveChapterData({ quizAnswer: answer, quizCorrect: answer === chapter.quiz.answer, quizCompleted: true });
  const selectModule = (index) => { setSelection(index); setTab('learn'); };
  const goBack = () => { setSelection(null); setTab('learn'); };
  const moduleData = chapter ? [
    [copy.learn, chapter.learn],
    [copy.example, chapter.example],
    [copy.context, modeContent.context],
  ] : [];

  if (!chapter) return <div className="page-shell academy-expanded-page">
    <PageHeading eyebrow={copy.eyebrow} title={copy.title} subtitle={copy.subtitle} actions={<span className="small-pill"><BookOpen size={14} />{academyChapters.length} {locale === 'en' ? 'modules' : 'modul'}</span>} />
    <section className="academy-progress-card card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{copy.progress}</span><h2>{completedCount} / {academyChapters.length} {copy.completed}</h2></div><span className="academy-progress-percent">{percent}%</span></div><div className="academy-progress-track"><i style={{ width: `${percent}%` }} /></div><small>{mode === 'umkm' ? (locale === 'en' ? 'Progress is saved separately for UMKM mode.' : 'Progres mode UMKM tersimpan terpisah.') : (locale === 'en' ? 'Progress is saved separately for Student mode.' : 'Progres mode Pelajar/Mahasiswa tersimpan terpisah.')}</small></section>
    <div className="academy-grid">{academyChapters.map((item, index) => {
      const progressData = modeData[item.id] || modeData[String(index)] || {};
      const complete = Boolean(progressData.completed);
      const quizAttempted = Boolean(progressData.quizCompleted);
      return <button type="button" className={`academy-card card-surface ${complete ? 'module-complete' : ''}`} key={item.id} onClick={() => selectModule(index)}>
        <span className="academy-chapter-label">{copy.module} {String(item.week).padStart(2, '0')}<i>{complete ? <><CheckCircle2 size={13} />{copy.completedLabel}</> : quizAttempted ? (locale === 'en' ? 'In progress' : 'Sedang dipelajari') : (locale === 'en' ? 'Not started' : 'Belum dimulai')}</i></span>
        <span className="academy-card-icon">{complete ? <CheckCircle2 size={20} /> : index < 8 ? <BookOpen size={20} /> : <BriefcaseBusiness size={20} />}</span>
        <strong>{titleFor(index, locale)}</strong>
        <span className="academy-card-bottom"><small>{progressData.quizCorrect ? (locale === 'en' ? 'Quiz passed' : 'Kuis benar') : copy.learn}</small><ArrowRight size={15} /></span>
      </button>;
    })}</div>
  </div>;

  const activeTabLabel = tab === 'learn' ? copy.learn : tab === 'case' ? copy.case : tab === 'quiz' ? copy.quiz : copy.assignment;
  const nextIndex = (chapterIndex + 1) % academyChapters.length;
  const previousIndex = (chapterIndex + academyChapters.length - 1) % academyChapters.length;
  return <div className="page-shell academy-expanded-page">
    <div className="academy-detail-top"><button className="back-link" type="button" onClick={goBack}><ArrowLeft size={16} />{copy.back}</button><span className="rps-badge">{copy.module} {String(chapter.week).padStart(2, '0')}</span></div>
    <PageHeading eyebrow={`${copy.eyebrow} · ${String(chapter.week).padStart(2, '0')}/16`} title={titleFor(chapterIndex, locale)} subtitle={modeContent.context} actions={<span className={`small-pill ${chapterData.completed ? 'completed' : ''}`}>{chapterData.completed ? <CheckCircle2 size={14} /> : <Sparkles size={14} />}{chapterData.completed ? copy.completedLabel : copy.progress}</span>} />
    <div className="academy-tabs academy-expanded-tabs" role="tablist" aria-label={titleFor(chapterIndex, locale)}>
      {[["learn", copy.learn, BookOpen], ["case", copy.case, BriefcaseBusiness], ["quiz", copy.quiz, Lightbulb], ["assignment", copy.assignment, Check]].map(([id, label, Icon]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={15} />{label}</button>)}
    </div>
    <div className="academy-detail-grid academy-expanded-detail-grid">
      <main className="academy-content card-surface">
        <div className="section-heading"><div><span className="mini-eyebrow">{activeTabLabel}</span><h2>{tab === 'learn' ? copy.moduleContent : tab === 'case' ? copy.caseTitle : activeTabLabel}</h2></div><span className="week-number">{String(chapter.week).padStart(2, '0')}</span></div>
        {tab === 'learn' && <div className="academy-expanded-content">{moduleData.map(([label, body]) => <section key={label}><h3>{label}</h3><p>{body}</p></section>)}<section><h3>{copy.takeaways}</h3><ul className="lesson-recap">{chapter.summary.map((point) => <li key={point}>{point}</li>)}</ul></section></div>}
        {tab === 'case' && <div className="academy-expanded-content"><span className="sample-badge"><Sparkles size={12} />{copy.illustrative}</span><p className="academy-copy">{chapter.case}</p><div className="academy-case-prompt"><strong>{copy.casePrompt}</strong><p>{modeContent.context}</p></div><h3>{copy.takeaways}</h3><ul className="lesson-recap">{chapter.summary.map((point) => <li key={point}>{point}</li>)}</ul></div>}
        {tab === 'quiz' && <AcademyQuiz chapter={chapter} copy={copy} savedAnswer={Number.isInteger(chapterData.quizAnswer) ? chapterData.quizAnswer : null} savedCorrect={savedQuizCorrect} onSubmit={submitQuiz} />}
        {tab === 'assignment' && <div className="academy-expanded-assignment"><span className="mini-eyebrow">{copy.practice}</span><h3>{modeContent.assignment}</h3><label className="field-label">{locale === 'en' ? 'Your response' : 'Jawabanmu'}<textarea rows="6" maxLength={4000} value={assignmentText} onChange={(event) => { setAssignmentText(event.target.value); setSaveMessage(''); }} placeholder={locale === 'en' ? 'Write a short reflection, outline, or action you will try…' : 'Tulis refleksi, kerangka, atau tindakan yang ingin kamu coba…'} /></label><div className="academy-save-control"><button className="button button-primary button-small" type="button" onClick={saveAssignment} disabled={saving}>{saving ? tFn('common.saving') : copy.save}<Check size={14} /></button>{saveMessage && <p className={saveError ? 'form-error' : 'form-success'} role="status">{saveMessage}</p>}</div></div>}
        {tab !== 'quiz' && tab !== 'assignment' && <div className="academy-expanded-actions">
          <button className="button button-ghost button-small" type="button" onClick={() => selectModule(previousIndex)}><ArrowLeft size={14} />{copy.previous}</button>
          <button className="button button-primary button-small" type="button" onClick={() => selectModule(nextIndex)}>{copy.next}<ArrowRight size={14} /></button>
        </div>}
      </main>
      <aside className="academy-summary-card academy-progress-aside"><span className="summary-bulb"><Trophy size={20} /></span><span className="mini-eyebrow">{copy.progress}</span><h3>{chapterData.completed ? copy.completedLabel : `${chapter.week} / ${academyChapters.length}`}</h3><ul>{chapter.summary.map((point, index) => <li key={point}><span>{index + 1}</span>{point}</li>)}</ul><div className="academy-complete-control"><button className={`button ${chapterData.completed ? 'button-ghost' : 'button-primary'} button-wide`} type="button" disabled={!canComplete || Boolean(chapterData.completed) || saving} onClick={markCompleted}>{chapterData.completed ? <><CheckCircle2 size={15} />{copy.completedLabel}</> : <><Check size={15} />{copy.complete}</>}</button>{!canComplete && <small>{copy.completeHint}</small>}{saveMessage && <p className={saveError ? 'form-error' : 'form-success'} role="status">{saveMessage}</p>}</div>
        <div className="academy-mode-tools"><strong>{mode === 'umkm' ? copy.businessTools : copy.studentTools}</strong>{mode === 'umkm' ? <><button type="button" className="text-button" onClick={() => navigate('hpp')}>{tFn('nav.hpp')}<ArrowRight size={13} /></button><button type="button" className="text-button" onClick={() => navigate('business-plans')}>{tFn('nav.businessPlans')}<ArrowRight size={13} /></button><button type="button" className="text-button" onClick={() => navigate('marketing')}>{tFn('nav.marketing')}<ArrowRight size={13} /></button></> : <><button type="button" className="text-button" onClick={() => navigate('learn')}>{tFn('nav.learn')}<ArrowRight size={13} /></button><button type="button" className="text-button" onClick={() => navigate('quiz')}>{tFn('nav.quiz')}<ArrowRight size={13} /></button></>}</div>
      </aside>
    </div>
    {saveMessage && <p className={saveError ? 'form-error' : 'form-success'} role="status">{saveMessage}</p>}
  </div>;
}
