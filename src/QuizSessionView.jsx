import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock3, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { LEVELS, SUBJECTS, localizedSubject } from './i18n.js';
import { getQuestionHistory, rememberQuestionIds } from './lib/quizHistory.js';
import { generateQuizSession, getQuizBankMetadata, getQuizSubjects } from './lib/quizGenerator.js';
import { getQuizViewCopy } from './lib/learningViewCopy.js';
const validLevel = (value) => LEVELS.some((item) => item.id === value);

function PageHeading({ eyebrow, title, subtitle, actions }) {
  return <div className="page-heading-row"><div className="page-heading-copy"><div className="section-kicker"><span className="eyebrow-dot" />{eyebrow}</div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{actions && <div className="page-heading-actions">{actions}</div>}</div>;
}
function Badge({ children }) { return <span className="small-pill">{children}</span>; }
function randomId() { return `quiz-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`; }

export function GeneratedQuizView({ locale = 'id', tFn, user, onComplete, initialPreset = null }) {
  const copy = getQuizViewCopy(locale);
  const initialLevel = validLevel(initialPreset?.level) ? initialPreset.level : validLevel(user?.lastLevel) ? user.lastLevel : 'SMP';
  const [level, setLevel] = useState(initialLevel);
  const [subject, setSubject] = useState(() => typeof initialPreset?.subject === 'string' ? initialPreset.subject : 'all');
  const [topic, setTopic] = useState(() => String(initialPreset?.topic || ''));
  const [material, setMaterial] = useState('');
  const [mode, setMode] = useState('practice');
  const [difficulty, setDifficulty] = useState(() => ['easy', 'medium', 'hard', 'mixed'].includes(initialPreset?.difficulty) ? initialPreset.difficulty : 'mixed');
  const [count, setCount] = useState(() => String([5, 10, 15, 20].includes(Number(initialPreset?.count)) ? Number(initialPreset.count) : 5));
  const [timerChoice, setTimerChoice] = useState(() => String(Number.isFinite(Number(initialPreset?.timerSeconds)) ? Math.max(0, Number(initialPreset.timerSeconds)) : 300));
  const [session, setSession] = useState(null);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [remaining, setRemaining] = useState(300);
  const [lastResult, setLastResult] = useState(null);
  const [resultSaved, setResultSaved] = useState(null);
  const [quizError, setQuizError] = useState('');
  const finishRef = useRef(false);
  const finishQuizRef = useRef(null);
  const sessionRef = useRef(null);
  const answersRef = useRef({});
  const remainingRef = useRef(300);
  const elapsedRef = useRef(0);
  const subjects = getQuizSubjects(level);
  const questions = session?.questions || [];
  const current = questions[index];
  const currentAnswer = answers[index];
  const answered = Number.isInteger(currentAnswer);
  const isCorrect = answered && currentAnswer === current?.answer;
  const timerSeconds = Number(session?.timerSeconds || 0);
  const minutes = String(Math.floor(Math.max(0, remaining) / 60)).padStart(2, '0');
  const seconds = String(Math.max(0, remaining) % 60).padStart(2, '0');
  const topicSuggestions = useMemo(() => {
    const metadata = getQuizBankMetadata(level, subject);
    const entries = subject === 'all' ? Object.values(metadata || {}) : metadata ? [metadata] : [];
    return [...new Set(entries.flatMap((entry) => entry.subtopics || []))];
  }, [level, subject]);
  const previousLevelRef = useRef(level);

  useEffect(() => {
    if (previousLevelRef.current !== level) {
      setSubject('all'); setTopic(''); setQuizError('');
      previousLevelRef.current = level;
    }
  }, [level]);

  const finishQuiz = async () => {
    if (finishRef.current || !sessionRef.current) return;
    finishRef.current = true;
    const active = sessionRef.current;
    const submittedAnswers = answersRef.current;
    const correct = active.questions.reduce((sum, question, questionIndex) => sum + (submittedAnswers[questionIndex] === question.answer ? 1 : 0), 0);
    const remainingSeconds = Math.max(0, remainingRef.current);
    const totalSeconds = Math.max(0, elapsedRef.current);
    const questionIds = active.questions.map((question) => question.id);
    const result = {
      id: randomId(), sessionId: active.id, score: Math.round((correct / active.questions.length) * 100), correct,
      total: active.questions.length, topic: active.topic || active.subjectLabel || 'Semua mata pelajaran',
      subject: active.subject, level: active.level, difficulty: active.difficulty, mode: active.mode,
      questionIds, date: new Date().toISOString(), seconds: totalSeconds,
      isUtbk: active.level === 'UTBK' && active.subject !== 'all' && SUBJECTS.UTBK.includes(active.subject),
      subtest: active.subject === 'all' ? active.topic || 'Campuran' : active.subject,
      source: active.source === 'material' ? 'learner-notes' : 'curriculum-bank',
      bonus: active.timerSeconds > 0 ? Math.floor(remainingSeconds / 20) : 0,
    };
    setLastResult(result);
    setStarted(false);
    setFinished(true);
    rememberQuestionIds(user, questionIds);
    try {
      const saved = await onComplete?.(result);
      setResultSaved(saved === true);
    } catch (error) {
      console.error('[Quiz] Could not save quiz result:', error);
      setResultSaved(false);
    }
  };
  finishQuizRef.current = finishQuiz;

  useEffect(() => {
    if (!started || !session) return undefined;
    const interval = window.setInterval(() => {
      elapsedRef.current += 1;
      if (session.timerSeconds > 0) {
        remainingRef.current = Math.max(0, remainingRef.current - 1);
        setRemaining(remainingRef.current);
        if (remainingRef.current === 0) {
          window.clearInterval(interval);
          void finishQuizRef.current?.();
        }
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [started, session?.id]);

  const start = () => {
    setQuizError('');
    if (Number(count) < 1 || Number(count) > 20) { setQuizError(copy.questionCount); return; }
    try {
      const generated = generateQuizSession({
        level, subject, topic, material, locale, difficulty, count: Number(count), history: getQuestionHistory(user),
      });
      const nextSession = {
        ...generated,
        mode,
        timerSeconds: Math.max(0, Number(timerChoice) || 0),
        subjectLabel: subject === 'all' ? copy.allSubjects : subject,
      };
      finishRef.current = false;
      finishQuizRef.current = null;
      sessionRef.current = nextSession;
      answersRef.current = {};
      remainingRef.current = nextSession.timerSeconds;
      elapsedRef.current = 0;
      setSession(nextSession);
      setAnswers({}); setIndex(0); setRemaining(nextSession.timerSeconds);
      setLastResult(null); setResultSaved(null); setFinished(false); setStarted(true);
    } catch (error) {
      console.error('[Quiz] Could not generate a session:', error);
      setQuizError(error?.code === 'unknown-topic' ? copy.unknownTopic : error?.code === 'insufficient-material' ? copy.insufficientMaterial : error?.code === 'material-too-long' ? copy.materialTooLong : copy.noQuestions);
    }
  };

  const chooseAnswer = (answerIndex) => {
    if (!current || !Number.isInteger(answerIndex)) return;
    const updated = { ...answersRef.current, [index]: answerIndex };
    answersRef.current = updated;
    setAnswers(updated);
  };
  const next = () => {
    if (index < questions.length - 1) setIndex((value) => value + 1);
    else void finishQuiz();
  };
  const backToSetup = () => { setStarted(false); setQuizError(''); };

  if (finished && lastResult) return <div className="page-shell quiz-page">
    <PageHeading eyebrow={copy.kicker} title={tFn('quiz.result')} subtitle={`${lastResult.topic} · ${lastResult.level} · ${lastResult.mode === 'challenge' ? copy.challenge : copy.practice}`} />
    <section className="quiz-result-hero card-surface"><div className="quiz-score-orb"><span>{lastResult.score}</span><small>/ 100</small></div><div><Badge>{lastResult.mode === 'challenge' ? copy.challenge : copy.practice}</Badge><h2>{lastResult.correct} / {lastResult.total} {tFn('quiz.correct')}</h2><p className={resultSaved === false ? 'form-error' : 'form-success'} role="status">{resultSaved === null ? tFn('common.saving') : resultSaved ? tFn('quiz.savedToHistory') : tFn('auth.saveFailed')}</p><p>{copy.elapsed}: {Math.floor(lastResult.seconds / 60)}:{String(lastResult.seconds % 60).padStart(2, '0')} · {copy.progress}: 100%</p><button className="button button-primary" type="button" onClick={start}><RotateCcw size={16} />{copy.newQuiz}</button></div><Trophy className="result-trophy" size={55} /></section>
    <div className="answer-review-grid">{questions.map((question, questionIndex) => {
      const answerIndex = answers[questionIndex];
      return <article className="answer-review card-surface" key={question.id}><div className="review-question"><span>{questionIndex + 1}</span><strong>{question.question}</strong></div><p className={answerIndex === question.answer ? 'answer-correct' : 'answer-wrong'}>{Number.isInteger(answerIndex) ? `${answerIndex === question.answer ? tFn('quiz.correct') : tFn('quiz.wrong')}: ${question.options[answerIndex]}` : `${copy.noAnswer} · ${copy.answer}: ${question.options[question.answer]}`}</p><small><b>{copy.review}:</b> {question.explanation}</small></article>;
    })}</div>
    {lastResult.source === 'learner-notes' && <p className="quiz-history-note">{copy.materialResultNote}</p>}
    <p className="quiz-history-note">{copy.localHistory}</p>
  </div>;

  if (started && current) return <div className="page-shell quiz-page">
    <div className="quiz-top-line"><button className="back-link" type="button" onClick={backToSetup}><ArrowLeft size={16} />{tFn('common.back')}</button>{timerSeconds > 0 ? <span className={`timer-chip ${remaining <= 60 ? 'warning' : ''}`}><Clock3 size={16} />{minutes}:{seconds}</span> : <Badge>{copy.noTimer}</Badge>}</div>
    <section className="active-quiz card-surface">
      <div className="quiz-progress-row"><span>{tFn('quiz.question')} {index + 1} / {questions.length}</span><div className="quiz-progress-track"><i style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div><Badge>{localizedSubject(current.subject, locale)} · {current.difficulty === 'easy' ? copy.easy : current.difficulty === 'hard' ? copy.hard : copy.medium}</Badge></div>
      <div className="quiz-session-meta"><Badge>{mode === 'challenge' ? copy.challenge : copy.practice}</Badge><Badge>{current.topic}</Badge></div>
      {session.source === 'material' && questions.length < session.requestedCount && <p className="quiz-history-note" role="status">{copy.materialCountNote.replace('{count}', new Intl.NumberFormat(locale).format(questions.length))}</p>}
      <h1>{current.question}</h1>
      <div className="quiz-options">{current.options.map((option, optionIndex) => <button key={`${current.id}-${optionIndex}`} type="button" aria-label={`${String.fromCharCode(65 + optionIndex)} ${option}`} aria-pressed={currentAnswer === optionIndex} className={`quiz-option ${currentAnswer === optionIndex ? 'chosen' : ''} ${mode === 'practice' && answered && optionIndex === current.answer ? 'correct-option' : ''} ${mode === 'practice' && answered && currentAnswer === optionIndex && !isCorrect ? 'incorrect-option' : ''}`} onClick={() => chooseAnswer(optionIndex)}><span>{String.fromCharCode(65 + optionIndex)}</span>{option}{mode === 'practice' && answered && optionIndex === current.answer && <Check size={17} />}</button>)}</div>
      {mode === 'practice' && answered && <div className={`quiz-inline-explanation ${isCorrect ? 'is-correct' : 'is-incorrect'}`} role="status"><strong>{isCorrect ? copy.correct : copy.incorrect}</strong><p><b>{copy.review}:</b> {current.explanation}</p></div>}
      {mode === 'challenge' && !answered && <p className="quiz-challenge-hint">{copy.challengeNote}</p>}
      <div className="quiz-nav-row"><button className="button button-ghost" type="button" disabled={index === 0} onClick={() => setIndex((value) => Math.max(0, value - 1))}><ArrowLeft size={16} />{tFn('common.back')}</button><button className="button button-primary" type="button" onClick={next}>{index < questions.length - 1 ? tFn('common.next') : tFn('common.finish')}<ArrowRight size={16} /></button></div>
    </section>
  </div>;

  return <div className="page-shell quiz-page">
    <PageHeading eyebrow={copy.kicker} title={tFn('quiz.title')} subtitle={tFn('quiz.subtitle')} />
    <div className="quiz-start-grid">
      <section className="quiz-setup card-surface">
        <span className="setup-icon"><Sparkles size={21} /></span><h2>{copy.setupTitle}</h2>
        <label className="field-label">{tFn('quiz.level')}<select value={level} onChange={(event) => setLevel(event.target.value)}>{LEVELS.map((item) => <option key={item.id} value={item.id}>{tFn(item.key)}</option>)}</select></label>
        <label className="field-label">{copy.subject}<select value={subject} onChange={(event) => { setSubject(event.target.value); setTopic(''); setQuizError(''); }}><option value="all">{copy.allSubjects}</option>{subjects.map((item) => <option key={item} value={item}>{localizedSubject(item, locale)}</option>)}</select></label>
        <label className="field-label">{copy.topicFilter}<input aria-label={copy.topicFilter} value={topic} list="quiz-topic-suggestions" onChange={(event) => { setTopic(event.target.value); setQuizError(''); }} placeholder={copy.topicHint} /><datalist id="quiz-topic-suggestions">{topicSuggestions.map((item) => <option key={item} value={item} />)}</datalist><small>{copy.topicHelp}</small></label>
        <label className="field-label">{copy.materialLabel}<textarea aria-label={copy.materialLabel} rows="5" maxLength={80_000} value={material} onChange={(event) => { setMaterial(event.target.value); setQuizError(''); }} placeholder={copy.materialPlaceholder} /><small>{copy.materialHelp} · {new Intl.NumberFormat(locale).format(material.length)} / {new Intl.NumberFormat(locale).format(80_000)}</small></label>
        <div className="form-row quiz-setting-grid">
          <label className="field-label">{copy.mode}<select value={mode} onChange={(event) => setMode(event.target.value)}><option value="practice">{copy.practice}</option><option value="challenge">{copy.challenge}</option></select></label>
          <label className="field-label">{copy.difficulty}<select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option value="mixed">{copy.mixed}</option><option value="easy">{copy.easy}</option><option value="medium">{copy.medium}</option><option value="hard">{copy.hard}</option></select></label>
          <label className="field-label">{tFn('quiz.count')}<select value={count} onChange={(event) => setCount(event.target.value)}>{[5, 10, 15, 20].map((value) => <option value={value} key={value}>{value}</option>)}</select></label>
          <label className="field-label">{copy.timer}<select value={timerChoice} onChange={(event) => setTimerChoice(event.target.value)}><option value="0">{copy.noTimer}</option>{[5, 10, 15].map((value) => <option value={value * 60} key={value}>{value} {tFn('common.minutes')}</option>)}</select></label>
        </div>
        {quizError && <p className="form-error quiz-error" role="alert">{quizError}</p>}
        <button className="button button-primary button-wide" type="button" onClick={start}>{tFn('quiz.begin')}<ArrowRight size={16} /></button>
        <p className="micro-note"><Clock3 size={13} />{copy.localHistory}</p>
      </section>
      <aside className="quiz-side-card"><img src="/assets/bee-mascot.jpg" alt="" /><span className="mini-eyebrow">{copy.sideKicker}</span><h3>{copy.sideTitle}</h3><p>{copy.sideBody}</p></aside>
    </div>
  </div>;
}
