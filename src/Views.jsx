import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BarChart3, BookOpen, Bookmark, CalendarDays, Check, CheckCircle2,
  ChevronDown, ChevronRight, CircleHelp, Clock3, Download, Flame, Heart, Lightbulb, ListChecks,
  MessageCircle, Pause, Play, Plus, RotateCcw, Search, Send, Sparkles, Target, Timer, TrendingUp,
  Upload, Volume2, VolumeX, Trophy, FileText, Youtube, Brain, PieChart, Star, X, Calculator, Pencil,
  DollarSign, BriefcaseBusiness, GraduationCap, ShieldCheck, CircleDot, PartyPopper, Users
} from 'lucide-react';
import { ACADEMY_TITLES, LEVELS, SUBJECTS, localizeData, localizedSubject } from './i18n.js';
import { academyChapters, majors, businessCategories, businessIdeas, quizQuestions, sampleTransactions } from './data.js';
import { countDaysInCurrentWeek, localDateKey } from './lib/dates.js';
import { MAX_STUDY_TEXT_LENGTH, readStudyFile, summarizeStudyText } from './lib/summary.js';

const formatMoney = (amount, locale = 'id') => new Intl.NumberFormat(locale === 'en' ? 'en-ID' : locale === 'ja' ? 'ja-JP' : locale === 'ar' ? 'ar' : locale === 'ko' ? 'ko-KR' : 'id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(amount || 0));
const localDate = (locale) => new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : locale === 'ja' ? 'ja-JP' : locale === 'ar' ? 'ar' : locale === 'ko' ? 'ko-KR' : locale === 'ms' ? 'ms-MY' : 'en-US', { dateStyle: 'medium' }).format(new Date());
const dateKey = localDateKey;
const currentWeekActiveCount = countDaysInCurrentWeek;
const localText = (locale, values) => values[locale] || values.id;
const capitalize = (value) => value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

const LONG_SAMPLE = {
  en: {
    case: 'This translated preview presents the page’s central ideas in English. It describes an illustrative learning and small-business platform, the decisions involved, and the practical implications for users. The details remain examples for an academic prototype, not verified company results.',
    learn: 'This translated preview introduces the concept, explains why it matters, and suggests how to apply it. Use the ideas as a starting point, then compare them with reliable course materials and your own context.',
    apply: 'This translated preview offers a practical starting point. Write down the relevant facts, choose one small action, and review what changed. The example is illustrative and is not financial, legal, or professional advice.',
    lesson: 'A linear equation states that two expressions are equal. Keep the equation balanced by applying the same operation to both sides. Isolate the variable, then substitute your result to check it.',
  },
  ja: {
    case: 'この翻訳プレビューでは、ページの主な考え方を日本語で紹介します。学習と小規模事業をつなぐサービスの例、意思決定、利用者への実践的な意味を説明します。内容は学術プロトタイプ用の例であり、確認済みの企業実績ではありません。',
    learn: 'この翻訳プレビューでは、概念とその重要性、活用方法を紹介します。信頼できる授業資料や自分の状況と照らし合わせてください。',
    apply: '実践の出発点として、関連する事実を書き出し、小さな行動を一つ選び、変化を振り返りましょう。これは例であり、専門的な助言ではありません。',
    lesson: '一次方程式は二つの式が等しいことを表します。両辺に同じ操作をして等式のバランスを保ち、文字を一つにしてから代入して確認します。',
  },
  ar: {
    case: 'تعرض هذه المعاينة المترجمة الأفكار الأساسية للصفحة باللغة العربية. وتشرح مثالًا لمنصة تجمع بين التعلّم والمشروعات الصغيرة والقرارات ذات الصلة. هذه التفاصيل توضيحية لمشروع أكاديمي وليست نتائج مؤكدة لشركة.',
    learn: 'تقدم هذه المعاينة المفهوم وأهميته وطريقة تطبيقه. استخدم الأفكار كنقطة بداية وقارنها بمراجع موثوقة وبسياقك الخاص.',
    apply: 'اكتب الحقائق ذات الصلة، واختر خطوة صغيرة، ثم راجع ما تغيّر. هذا المثال توضيحي وليس نصيحة مالية أو قانونية أو مهنية.',
    lesson: 'تعبّر المعادلة الخطية عن تساوي عبارتين. حافظ على التوازن بإجراء العملية نفسها على الطرفين، ثم اعزل المتغير وتحقق من النتيجة بالتعويض.',
  },
  ms: {
    case: 'Pratonton terjemahan ini menerangkan idea utama halaman dalam Bahasa Melayu. Ia menghuraikan contoh platform yang menghubungkan pembelajaran dengan perniagaan kecil, pilihan yang terlibat serta kesannya kepada pengguna. Butiran ini ialah ilustrasi projek akademik, bukan prestasi syarikat yang disahkan.',
    learn: 'Pratonton terjemahan ini memperkenalkan konsep, kepentingannya dan cara menggunakannya. Jadikan idea ini sebagai titik mula, kemudian bandingkan dengan bahan kursus yang boleh dipercayai dan keadaan anda.',
    apply: 'Catat fakta yang berkaitan, pilih satu tindakan kecil dan semak perubahan yang berlaku. Ini contoh ilustrasi, bukannya nasihat kewangan, undang-undang atau profesional.',
    lesson: 'Persamaan linear menyatakan dua ungkapan adalah sama. Kekalkan keseimbangan dengan melakukan operasi yang sama pada kedua-dua belah, asingkan pemboleh ubah dan semak jawapan dengan menggantikannya semula.',
  },
  ko: {
    case: '이 번역 미리보기는 페이지의 핵심 내용을 한국어로 소개합니다. 학습과 소상공인을 연결하는 플랫폼 사례와 관련 의사결정, 사용자에게 주는 실천적 의미를 설명합니다. 내용은 학업용 프로토타입 예시이며 검증된 기업 실적이 아닙니다.',
    learn: '이 번역 미리보기는 개념과 중요성, 적용 방법을 소개합니다. 신뢰할 수 있는 수업 자료와 자신의 상황을 함께 비교해 보세요.',
    apply: '관련 사실을 적고 작은 행동 하나를 선택한 뒤 변화를 확인해 보세요. 이 내용은 예시이며 금융·법률·전문가 조언이 아닙니다.',
    lesson: '일차방정식은 두 식이 같다는 뜻입니다. 양쪽에 같은 연산을 하여 균형을 유지하고, 변수를 분리한 다음 답을 대입해 확인합니다.',
  },
};

function PageHeading({ eyebrow, title, subtitle, icon: Icon, actions }) {
  return <div className="page-heading-row"><div className="page-heading-copy"><div className="section-kicker"><span className="eyebrow-dot" />{eyebrow}</div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{actions && <div className="page-heading-actions">{actions}</div>}</div>;
}
function MetricCard({ icon: Icon, label, value, detail, tone = 'lavender', extra }) {
  return <article className={`metric-card metric-${tone}`}><div className="metric-top"><span className="metric-icon"><Icon size={18} /></span>{extra}</div><div className="metric-value">{value}</div><div className="metric-label">{label}</div>{detail && <small>{detail}</small>}</article>;
}
function TranslationButton({ translated, onChange, tFn }) {
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);
  const handleClick = () => {
    if (translated) { onChange(false); return; }
    setLoading(true);
    timerRef.current = setTimeout(() => { setLoading(false); onChange(true); }, 780);
  };
  return <div className="translation-control-wrap"><button className="button button-ghost button-small translate-button" type="button" disabled={loading} onClick={handleClick}>{loading ? <><span className="small-spinner" />{tFn('language.translating')}</> : translated ? <><BookOpen size={15} />{tFn('language.original')}</> : <><span className="translate-glyph">文</span>{tFn('language.translate')}</>}</button>{translated && <span className="translation-note">{tFn('language.demo')}</span>}</div>;
}
function SampleBadge({ children }) { return <span className="sample-badge"><Sparkles size={12} />{children}</span>; }

function WeekStreak({ user, locale, tFn }) {
  const active = new Set(user.activityDates || []);
  const today = new Date(); const start = new Date(today); const day = (today.getDay() + 6) % 7; start.setDate(today.getDate() - day);
  const days = Array.from({ length: 7 }, (_, index) => { const date = new Date(start); date.setDate(start.getDate() + index); return date; });
  return <section className="streak-calendar card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{tFn('streak.week')}</span><h3>{tFn('streak.title')}</h3></div><div className="flame-count"><Flame size={21} fill="currentColor" /><strong>{user.streakDisplay ?? user.streak ?? 0}</strong></div></div><div className="streak-days">{days.map((date) => { const key = dateKey(date); const isActive = active.has(key); const label = new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : locale === 'ja' ? 'ja-JP' : locale === 'ar' ? 'ar' : locale === 'ko' ? 'ko-KR' : locale === 'ms' ? 'ms-MY' : 'en-US', { weekday: 'short' }).format(date); return <div className={`streak-day ${isActive ? 'done' : ''} ${key === dateKey(today) ? 'today' : ''}`} key={key}><span>{label}</span><b>{isActive ? <Check size={14} /> : date.getDate()}</b></div>; })}</div><div className="streak-record-row"><span>{tFn('streak.record')}</span><strong><Flame size={14} />{user.longestStreak || 0} {tFn('common.days')}</strong></div></section>;
}

export function DashboardView({ user, locale, tFn, navigate }) {
  const isStudent = user.mode === 'student';
  const progress = Math.min(100, Math.round(((user.completedLessons || 0) / 12) * 100));
  const weekly = Math.min(currentWeekActiveCount(user.activityDates || []), user.weeklyGoal || 5);
  const activeToday = user.lastActiveDate === dateKey(new Date());
  const streakWasBroken = Boolean(user.streak && !activeToday && user.streakDisplay === 0 && user.lastActiveDate !== dateKey(new Date(Date.now() - 86400000)));
  const sampleScores = [68, 77, 72, 86, 81];
  const scores = (user.quizResults || []).slice(-5).map((item) => item.score).length ? (user.quizResults || []).slice(-5).map((item) => item.score) : sampleScores;
  const sampleChart = !user.quizResults?.length;
  const transactions = user.transactions?.length ? user.transactions : sampleTransactions;
  const txIncome = transactions.filter((tx) => tx.type === 'income').reduce((sum, tx) => sum + Number(tx.amount), 0);
  const txExpense = transactions.filter((tx) => tx.type === 'expense').reduce((sum, tx) => sum + Number(tx.amount), 0);
  const cashflowScale = Math.max(txIncome, txExpense, 1);
  return <div className="page-shell dashboard-page">
    <section className="welcome-banner"><div className="welcome-copy"><span className="welcome-pill"><Sparkles size={14} />{tFn('common.welcomeBack')}</span><h1>{isStudent ? tFn('dashboard.title') : tFn('business.dashboard')}, <em>{user.name?.split(' ')[0]}</em></h1><p>{tFn('dashboard.subtitle')}</p><div className="welcome-actions"><button type="button" className="button button-primary" onClick={() => navigate(isStudent ? 'learn' : 'bookkeeping')}>{isStudent ? tFn('dashboard.continueLearning') : tFn('business.addTransaction')}<ArrowRight size={17} /></button><span className="welcome-date"><CalendarDays size={15} />{localDate(locale)}</span></div></div><div className="welcome-art"><div className="welcome-art-circle" /><img src="/assets/bee-mascot.jpg" alt="Bee" /><span className="welcome-art-tag">{tFn('app.tagline')}</span></div></section>
    {isStudent && !activeToday && <div className={`streak-reminder-banner ${streakWasBroken ? 'broken' : ''}`}><span className="reminder-flame"><Flame size={17} /></span><p>{streakWasBroken ? tFn('streak.gentle') : tFn('streak.reminder')}</p><button type="button" onClick={() => navigate(streakWasBroken ? 'learn' : 'quiz')}>{streakWasBroken ? tFn('streak.start') : tFn('dashboard.quickStart')}<ArrowRight size={14} /></button></div>}
    {isStudent ? <>
      <div className="metrics-grid four-metrics"><MetricCard icon={BookOpen} label={tFn('dashboard.progress')} value={`${progress}%`} detail={`${user.completedLessons || 0} ${locale === 'en' ? 'lessons completed' : 'materi terselesaikan'}`} tone="lavender" /><MetricCard icon={Target} label={tFn('dashboard.weeklyGoal')} value={`${weekly}/${user.weeklyGoal || 5}`} detail={tFn('dashboard.weeklyCaption')} tone="yellow" /><MetricCard icon={Flame} label={tFn('streak.title')} value={`${user.streakDisplay || 0} ${tFn('common.days')}`} detail={`${tFn('streak.record')}: ${user.longestStreak || 0}`} tone="peach" /><MetricCard icon={Sparkles} label={tFn('dashboard.honey')} value={user.xp || 0} detail={tFn('common.points')} tone="mint" /></div>
      <div className="dashboard-columns"><section className="chart-card card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{tFn('dashboard.recent')}</span><h2>{tFn('dashboard.quizHistory')}</h2></div>{sampleChart && <SampleBadge>{tFn('common.example')}</SampleBadge>}</div><div className="quiz-chart"><div className="chart-y-labels"><span>100</span><span>75</span><span>50</span><span>25</span></div><div className="chart-bars">{scores.map((score, index) => <div className="chart-bar-column" key={`${score}-${index}`}><div className="chart-bar-track"><span className="chart-bar" style={{ height: `${Math.max(12, score)}%` }}><i>{score}</i></span></div><small>{locale === 'en' ? `Quiz ${index + 1}` : `Quiz ${index + 1}`}</small></div>)}</div></div><div className="chart-baseline"><span>{locale === 'en' ? 'Last 5 quizzes' : locale === 'ja' ? '直近5回のクイズ' : locale === 'ar' ? 'آخر 5 اختبارات' : locale === 'ko' ? '최근 퀴즈 5회' : '5 quiz terakhir'}</span><button className="text-button" type="button" onClick={() => navigate('quiz')}>{tFn('dashboard.quickStart')}<ArrowRight size={14} /></button></div></section>
        <WeekStreak user={user} locale={locale} tFn={tFn} /></div>
      <div className="dashboard-bottom-grid"><section className="next-card card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{tFn('dashboard.upcoming')}</span><h2>{user.tasks?.find((task) => !task.done)?.title || (locale === 'en' ? 'Make a little time to learn' : locale === 'ja' ? '少し学ぶ時間をつくる' : locale === 'ar' ? 'خصص وقتًا قصيرًا للتعلّم' : locale === 'ko' ? '잠깐 배울 시간을 만들어 보세요' : 'Luangkan sedikit waktu untuk belajar')}</h2></div><span className="next-icon"><BookOpen size={20} /></span></div><p>{user.tasks?.find((task) => !task.done)?.date || tFn('streak.reminder')}</p><button type="button" className="text-button" onClick={() => navigate('planner')}>{tFn('nav.planner')}<ArrowRight size={14} /></button></section><section className="quick-tools card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{tFn('dashboard.quickStart')}</span><h2>{locale === 'en' ? 'Pick a starting point' : locale === 'ja' ? '学習を始める' : locale === 'ar' ? 'اختر نقطة البداية' : locale === 'ko' ? '시작점을 선택하세요' : 'Pilih langkah awal'}</h2></div></div><div className="quick-tool-grid"><button type="button" onClick={() => navigate('summary')}><span className="quick-tool-icon lilac"><FileText size={18} /></span><span>{tFn('nav.summary')}</span><ChevronRight size={14} /></button><button type="button" onClick={() => navigate('focus')}><span className="quick-tool-icon yellow"><Timer size={18} /></span><span>{tFn('nav.focus')}</span><ChevronRight size={14} /></button><button type="button" onClick={() => navigate('tutor')}><span className="quick-tool-icon pink"><MessageCircle size={18} /></span><span>{tFn('nav.tutor')}</span><ChevronRight size={14} /></button></div></section></div>
    </> : <>
      <div className="metrics-grid three-metrics"><MetricCard icon={TrendingUp} label={tFn('business.income')} value={formatMoney(txIncome, locale)} detail={!user.transactions?.length ? tFn('common.example') : tFn('business.actualData')} tone="mint" /><MetricCard icon={DollarSign} label={tFn('business.expense')} value={formatMoney(txExpense, locale)} detail={!user.transactions?.length ? tFn('common.example') : tFn('business.actualData')} tone="peach" /><MetricCard icon={PieChart} label={tFn('business.profit')} value={formatMoney(txIncome - txExpense, locale)} detail={!user.transactions?.length ? tFn('common.example') : tFn('business.actualData')} tone="lavender" /></div>
      <div className="dashboard-columns"><section className="chart-card card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{tFn('business.dashboard')}</span><h2>{locale === 'en' ? 'Cash flow snapshot' : locale === 'ja' ? '収支の概要' : locale === 'ar' ? 'لمحة عن التدفق النقدي' : locale === 'ko' ? '현금 흐름 요약' : 'Ringkasan arus kas'}</h2></div><SampleBadge>{!user.transactions?.length ? tFn('common.example') : tFn('business.actualData')}</SampleBadge></div><div className="cashflow-bars"><div><span className="cashflow-label">{tFn('business.income')}</span><div className="cashflow-track"><i className="income-bar" style={{ width: `${Math.round((txIncome / cashflowScale) * 100)}%` }} /></div><strong>{formatMoney(txIncome, locale)}</strong></div><div><span className="cashflow-label">{tFn('business.expense')}</span><div className="cashflow-track"><i className="expense-bar" style={{ width: `${Math.round((txExpense / cashflowScale) * 100)}%` }} /></div><strong>{formatMoney(txExpense, locale)}</strong></div></div><button className="text-button" type="button" onClick={() => navigate('bookkeeping')}>{tFn('nav.bookkeeping')}<ArrowRight size={14} /></button></section><section className="business-quick card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{tFn('dashboard.quickStart')}</span><h2>{locale === 'en' ? 'Tools for your next step' : locale === 'ja' ? '次の一歩のためのツール' : locale === 'ar' ? 'أدوات لخطوتك التالية' : locale === 'ko' ? '다음 단계를 위한 도구' : 'Alat untuk langkah berikutnya'}</h2></div><BriefcaseBusiness size={21} /></div><button className="business-shortcut" type="button" onClick={() => navigate('hpp')}><span className="quick-tool-icon lilac"><Calculator size={19} /></span><span><strong>{tFn('nav.hpp')}</strong><small>{locale === 'en' ? 'Estimate your production cost' : 'Perkirakan biaya produksi'}</small></span><ChevronRight size={15} /></button><button className="business-shortcut" type="button" onClick={() => navigate('ideas')}><span className="quick-tool-icon yellow"><Lightbulb size={19} /></span><span><strong>{tFn('nav.ideas')}</strong><small>{tFn('business.ideaNote')}</small></span><ChevronRight size={15} /></button></section></div>
    </>}
  </div>;
}

export function SummaryView({ locale, tFn, onComplete }) {
  const [tab, setTab] = useState('paste');
  const [pastedText, setPastedText] = useState('');
  const [transcript, setTranscript] = useState('');
  const [url, setUrl] = useState('');
  const [fileText, setFileText] = useState('');
  const [fileName, setFileName] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [fileLoading, setFileLoading] = useState(false);
  const [error, setError] = useState('');
  const tabs = [['youtube', Youtube, 'summary.youtube'], ['file', Upload, 'summary.file'], ['paste', FileText, 'summary.paste']];
  const activeText = tab === 'youtube' ? transcript : tab === 'file' ? fileText : pastedText;
  const errorKeys = {
    missingFile: 'summary.noFile',
    fileTooLarge: 'summary.fileTooLarge',
    textTooLong: 'summary.textTooLong',
    pdfNoText: 'summary.pdfNoText',
    tooManyPages: 'summary.tooManyPages',
    unsupportedFile: 'summary.unsupportedFile',
    emptyFile: 'summary.emptyFile',
    fileReadError: 'summary.fileReadError',
  };

  const handleFileSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFileName(file.name);
    setFileText('');
    setResult(null);
    setError('');
    setFileLoading(true);
    try {
      setFileText(await readStudyFile(file));
    } catch (readError) {
      setError(tFn(errorKeys[readError?.code] || 'summary.fileReadError'));
    } finally {
      setFileLoading(false);
    }
  };

  const summarize = async () => {
    setError('');
    const sourceText = activeText.trim();
    if (!sourceText) {
      setError(tFn(tab === 'youtube' ? 'summary.noTranscript' : tab === 'file' ? 'summary.noFile' : 'summary.noContent'));
      return;
    }
    if (sourceText.length > MAX_STUDY_TEXT_LENGTH) {
      setError(tFn('summary.textTooLong'));
      return;
    }

    setBusy(true);
    const notes = summarizeStudyText(sourceText, locale);
    if (!notes.points.length) {
      setError(tFn('summary.noContent'));
      setBusy(false);
      return;
    }
    const source = tab === 'youtube'
      ? (url.trim() || tFn('summary.youtube'))
      : tab === 'file' ? fileName : tFn('summary.paste');
    setResult({ ...notes, source });
    try {
      await onComplete?.();
    } catch {
      // The local notes remain useful even if saving the learning activity fails.
    } finally {
      setBusy(false);
    }
  };

  const downloadNotes = () => {
    if (!result || typeof document === 'undefined') return;
    const pointList = result.points.map((point, index) => `${index + 1}. ${point}`).join('\n');
    const content = `${tFn('summary.result')}\n${result.source}\n\n${result.summary}\n\n${tFn('summary.keyPoints')}\n${pointList}\n`;
    const objectUrl = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `learnybee-notes-${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
  };

  const formattedCount = new Intl.NumberFormat(locale).format(activeText.length);
  const formattedLimit = new Intl.NumberFormat(locale).format(MAX_STUDY_TEXT_LENGTH);

  return <div className="page-shell">
    <PageHeading eyebrow="LEARNYBEE STUDY SPACE" title={tFn('summary.title')} subtitle={tFn('summary.subtitle')} icon={FileText} />
    <div className="summary-layout">
      <section className="summary-input-card card-surface">
        <div className="summary-tabs" role="tablist" aria-label={tFn('summary.title')}>
          {tabs.map(([id, Icon, label]) => <button key={id} id={`summary-tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls="summary-input-panel" className={tab === id ? 'active' : ''} onClick={() => { setTab(id); setError(''); }}><Icon size={16} />{tFn(label)}</button>)}
        </div>
        <div id="summary-input-panel" role="tabpanel" aria-labelledby={`summary-tab-${tab}`}>
          {tab === 'youtube' ? <div className="summary-source-fields">
            <label className="field-label">{tFn('summary.url')}<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://youtube.com/watch?v=…" /></label>
            <label className="field-label">{tFn('summary.transcript')}<textarea rows="7" value={transcript} onChange={(event) => { setTranscript(event.target.value); setError(''); }} placeholder={tFn('summary.placeholder')} /></label>
            <small className="summary-source-help">{tFn('summary.youtubeHelp')}</small>
          </div> : tab === 'file' ? <label className="file-drop">
            <Upload size={24} />
            <strong>{fileName || tFn('summary.upload')}</strong>
            <span>PDF / TXT</span>
            <input type="file" accept=".pdf,.txt,application/pdf,text/plain" aria-label={tFn('summary.upload')} disabled={fileLoading} onChange={handleFileSelect} />
            <small>{fileLoading ? tFn('summary.fileLoading') : fileText ? tFn('summary.textLength', { count: formattedCount, max: formattedLimit }) : tFn('summary.fileHelp')}</small>
          </label> : <label className="field-label">{tFn('summary.paste')}<textarea rows="9" value={pastedText} onChange={(event) => { setPastedText(event.target.value); setError(''); }} placeholder={tFn('summary.placeholder')} /><small className="summary-character-count">{tFn('summary.textLength', { count: formattedCount, max: formattedLimit })}</small></label>}
        </div>
        {error && <p className="summary-error" role="alert">{error}</p>}
        <div className="summary-input-bottom">
          <span><ShieldCheck size={14} />{tFn('summary.localOnly')}</span>
          <button className="button button-primary" type="button" disabled={busy || fileLoading} onClick={summarize}>{busy || fileLoading ? <><span className="small-spinner" />{tFn('common.loading')}</> : <>{tFn('summary.button')}<Sparkles size={16} /></>}</button>
        </div>
      </section>
      <section className="summary-results" aria-live="polite">
        <div className="section-heading summary-result-heading">
          <div><span className="mini-eyebrow">{tFn('summary.result')}</span><h2>{result ? tFn('summary.sample') : tFn('summary.emptyTitle')}</h2></div>
          {result && <button className="button button-ghost button-small" type="button" onClick={downloadNotes}><Download size={15} />{tFn('summary.download')}</button>}
        </div>
        {result ? <>
          <div className="summary-note card-surface">
            <div className="note-source"><span className="note-icon"><BookOpen size={16} /></span><span title={result.source}>{result.source}</span><span className="summary-local-badge"><ShieldCheck size={12} />{tFn('summary.localOnly')}</span></div>
            <p>{result.summary}</p>
          </div>
          <div className="summary-points card-surface"><h3><Sparkles size={17} />{tFn('summary.keyPoints')}</h3><ul>{result.points.map((point, index) => <li key={`${index}-${point}`}><span>{index + 1}</span>{point}</li>)}</ul></div>
          <div className="practice-callout"><div><strong>{tFn('summary.questions')}</strong><ul className="summary-prompts">{['summary.promptOne', 'summary.promptTwo', 'summary.promptThree'].map((key) => <li key={key}>{tFn(key)}</li>)}</ul></div><CircleHelp size={21} /></div>
        </> : <div className="empty-summary card-surface"><span><BookOpen size={23} /></span><p>{tFn('summary.emptyDescription')}</p></div>}
      </section>
    </div>
  </div>;
}

const quizLevelOptions = [
  { value: 'SD', key: 'learn.elementary' }, { value: 'SMP', key: 'learn.middle' }, { value: 'SMA', key: 'learn.high' }, { value: 'Mahasiswa', key: 'learn.university' },
];
export function QuizView({ locale, tFn, user, onComplete }) {
  const [topic, setTopic] = useState(''); const [level, setLevel] = useState('SMP'); const [count, setCount] = useState(5); const [started, setStarted] = useState(false); const [finished, setFinished] = useState(false); const [index, setIndex] = useState(0); const [answers, setAnswers] = useState({}); const [seconds, setSeconds] = useState(300); const [lastResult, setLastResult] = useState(null); const [resultSaved, setResultSaved] = useState(null);
  const finishRef = useRef(false);
  const questions = quizQuestions.slice(0, Number(count));
  const finishQuiz = async () => {
    if (finished || finishRef.current) return;
    finishRef.current = true;
    setStarted(false); setFinished(true);
    const correct = questions.filter((item, i) => answers[i] === item.answer).length;
    const bonus = Math.max(0, Math.floor(seconds / 20));
    const result = { score: Math.round((correct / questions.length) * 100), correct, total: questions.length, topic: topic.trim() || 'Penalaran Umum', level, date: new Date().toISOString(), seconds: 300 - seconds, isUtbk: level === 'UTBK', subtest: topic.trim() || 'Penalaran Umum', bonus };
    setLastResult(result);
    try { setResultSaved(await onComplete(result) === true); } catch { setResultSaved(false); }
  };
  useEffect(() => { if (!started || finished) return; const timer = setInterval(() => setSeconds((value) => { if (value <= 1) { clearInterval(timer); setTimeout(() => { void finishQuiz(); }, 0); return 0; } return value - 1; }), 1000); return () => clearInterval(timer); }, [started, finished, index, answers]);
  const start = () => { finishRef.current = false; setResultSaved(null); setAnswers({}); setIndex(0); setSeconds(300); setFinished(false); setStarted(true); };
  const current = questions[index]; const mins = String(Math.floor(seconds / 60)).padStart(2, '0'); const secs = String(seconds % 60).padStart(2, '0');
  if (finished && lastResult) return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE PRACTICE" title={tFn('quiz.result')} subtitle={`${lastResult.topic} · ${tFn('common.example')}`} /><div className="quiz-result-hero card-surface"><div className="quiz-score-orb"><span>{lastResult.score}</span><small>/ 100</small></div><div><SampleBadge>{tFn('common.example')}</SampleBadge><h2>{lastResult.correct} / {lastResult.total} {tFn('quiz.correct')}</h2><p className={resultSaved === false ? 'form-error' : 'form-success'} role="status">{resultSaved === null ? tFn('common.saving') : resultSaved ? tFn('quiz.savedToHistory') : tFn('auth.saveFailed')}</p><p>{tFn('quiz.speedBonus')}: +{lastResult.bonus} {tFn('common.points')}</p><button className="button button-primary" type="button" onClick={start}>{tFn('quiz.again')}<RotateCcw size={16} /></button></div><Trophy className="result-trophy" size={55} /></div><div className="answer-review-grid">{questions.map((question, qIndex) => <article className="answer-review card-surface" key={question.question}><div className="review-question"><span>{qIndex + 1}</span><strong>{question.question}</strong></div><p className={answers[qIndex] === question.answer ? 'answer-correct' : 'answer-wrong'}>{answers[qIndex] === question.answer ? tFn('quiz.correct') : tFn('quiz.wrong')}: {question.options[question.answer]}</p><small>{question.explanation}</small></article>)}</div></div>;
  if (started && current) return <div className="page-shell"><div className="quiz-top-line"><button className="back-link" type="button" onClick={() => setStarted(false)}><ArrowLeft size={16} className="directional-icon" />{tFn('common.back')}</button><span className="timer-chip"><Clock3 size={16} />{mins}:{secs}</span></div><section className="active-quiz card-surface"><div className="quiz-progress-row"><span>{tFn('quiz.question')} {index + 1} / {questions.length}</span><div className="quiz-progress-track"><i style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div><span className="small-pill">{level}</span></div><h1>{current.question}</h1><div className="quiz-options">{current.options.map((option, optionIndex) => <button key={option} type="button" className={`quiz-option ${answers[index] === optionIndex ? 'chosen' : ''}`} onClick={() => setAnswers({ ...answers, [index]: optionIndex })}><span>{String.fromCharCode(65 + optionIndex)}</span>{option}{answers[index] === optionIndex && <Check size={17} />}</button>)}</div><div className="quiz-nav-row"><button className="button button-ghost" type="button" disabled={index === 0} onClick={() => setIndex((value) => value - 1)}><ArrowLeft size={16} />{tFn('common.back')}</button>{index < questions.length - 1 ? <button className="button button-primary" type="button" onClick={() => setIndex((value) => value + 1)}>{tFn('common.next')}<ArrowRight size={16} /></button> : <button className="button button-primary" type="button" onClick={finishQuiz}>{tFn('quiz.submit')}<Check size={16} /></button>}</div></section></div>;
  return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE PRACTICE" title={tFn('quiz.title')} subtitle={tFn('quiz.subtitle')} /><div className="quiz-start-grid"><section className="quiz-setup card-surface"><span className="setup-icon"><Sparkles size={21} /></span><h2>{locale === 'en' ? 'Set up a quick practice' : locale === 'ja' ? '練習を準備する' : locale === 'ar' ? 'جهّز تدريبًا سريعًا' : locale === 'ko' ? '간단한 연습 준비하기' : 'Siapkan latihan singkat'}</h2><label className="field-label">{tFn('quiz.topic')}<input value={topic} onChange={(event) => setTopic(event.target.value)} placeholder={tFn('quiz.topicPlaceholder')} /></label><div className="form-row"><label className="field-label">{tFn('quiz.count')}<select value={count} onChange={(event) => setCount(event.target.value)}><option value="5">5</option><option value="10">10</option></select></label><label className="field-label">{tFn('quiz.level')}<select value={level} onChange={(event) => setLevel(event.target.value)}>{quizLevelOptions.map((option) => <option key={option.value} value={option.value}>{tFn(option.key)}</option>)}</select></label></div><button className="button button-primary button-wide" type="button" onClick={start}>{tFn('quiz.begin')}<ArrowRight size={16} /></button><p className="micro-note"><Clock3 size={13} />5 {tFn('common.minutes')} · {tFn('quiz.speedBonus')} · {tFn('common.example')}</p></section><aside className="quiz-side-card"><img src="/assets/bee-mascot.jpg" alt="" /><span className="mini-eyebrow">BEE TIP</span><h3>{locale === 'en' ? 'A calm practice beats a perfect score.' : locale === 'ja' ? '完璧な点数より、落ち着いた練習を。' : locale === 'ar' ? 'التدريب الهادئ أهم من الدرجة الكاملة.' : locale === 'ko' ? '완벽한 점수보다 차분한 연습이 중요해요.' : 'Latihan santai lebih berarti daripada nilai sempurna.'}</h3><p>{tFn('tutor.disclaimer')}</p></aside></div></div>;
}

export function PlannerView({ user, updateUser, locale, tFn, onComplete, onSaved }) {
  const [title, setTitle] = useState(''); const [note, setNote] = useState(''); const [date, setDate] = useState(localDateKey()); const [editingId, setEditingId] = useState(null); const tasks = Array.isArray(user.tasks) ? user.tasks : [];
  const resetForm = () => { setTitle(''); setNote(''); setDate(localDateKey()); setEditingId(null); };
  const addTask = async (event) => {
    event.preventDefault();
    if (!title.trim() || title.trim().length > 140) return;
    const task = { id: editingId || `task-${globalThis.crypto?.randomUUID?.() || Date.now()}`, title: title.trim(), note: note.trim().slice(0, 500), date, done: false };
    const saved = await updateUser((profile) => {
      const currentTasks = Array.isArray(profile.tasks) ? profile.tasks : [];
      return { tasks: editingId ? currentTasks.map((item) => item.id === editingId ? { ...item, ...task, done: item.done } : item) : [...currentTasks, task] };
    });
    if (!saved) return;
    resetForm();
    onSaved?.();
  };
  const editTask = (task) => { setEditingId(task.id); setTitle(task.title); setNote(task.note || ''); setDate(task.date || localDateKey()); };
  const toggleTask = async (task) => {
    const nextDone = !task.done;
    const saved = await updateUser((profile) => ({ tasks: (profile.tasks || []).map((item) => item.id === task.id ? { ...item, done: nextDone } : item) }));
    if (saved && nextDone) await onComplete();
  };
  const removeTask = (taskId) => updateUser((profile) => ({ tasks: (profile.tasks || []).filter((item) => item.id !== taskId) }));
  return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE STUDY SPACE" title={tFn('planner.title')} subtitle={tFn('planner.subtitle')} /><div className="planner-layout"><form className="planner-add card-surface" onSubmit={addTask}><span className="setup-icon"><CalendarDays size={21} /></span><h2>{editingId ? tFn('common.edit') : tFn('planner.addTask')}</h2><label className="field-label">{tFn('planner.task')}<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={locale === 'en' ? 'Read chapter 2' : locale === 'ja' ? '第2章を読む' : locale === 'ar' ? 'اقرأ الفصل الثاني' : locale === 'ko' ? '2장 읽기' : 'Baca bab 2'} /></label><label className="field-label">{tFn('planner.date')}<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><label className="field-label">{tFn('planner.note')}<textarea rows="2" value={note} onChange={(event) => setNote(event.target.value)} /></label><div className="form-actions"><button className="button button-primary" type="submit">{editingId ? <Check size={17} /> : <Plus size={17} />}{editingId ? tFn('common.save') : tFn('planner.addTask')}</button>{editingId && <button className="button button-ghost" type="button" onClick={resetForm}>{tFn('common.cancel')}</button>}</div></form><section className="planner-list"><div className="section-heading"><div><span className="mini-eyebrow">{tFn('common.today')}</span><h2>{tFn('dashboard.upcoming')}</h2></div><span className="task-count">{tasks.filter((task) => !task.done).length}</span></div>{tasks.length ? tasks.slice().sort((a, b) => a.date.localeCompare(b.date)).map((task) => <article className={`planner-task card-surface ${task.done ? 'completed' : ''}`} key={task.id}><button type="button" aria-label={task.done ? tFn('common.cancel') : tFn('common.finish')} className="task-check" onClick={() => toggleTask(task)}>{task.done && <Check size={14} />}</button><div className="planner-task-main"><strong>{task.title}</strong><span><CalendarDays size={13} />{task.date}</span>{task.note && <small>{task.note}</small>}</div><div className="task-actions"><button type="button" className="icon-only-button" onClick={() => editTask(task)} aria-label={tFn('common.edit')}><Pencil size={14} /></button><button type="button" className="icon-only-button" onClick={() => removeTask(task.id)} aria-label={tFn('common.delete')}><X size={15} /></button></div></article>) : <div className="empty-state card-surface"><span><CalendarDays size={22} /></span><p>{tFn('planner.empty')}</p></div>}<div className="deadline-hint"><Clock3 size={16} /><span><strong>{tFn('planner.deadline')}</strong><small>{locale === 'en' ? 'Add a date to keep the plan visible and manageable.' : locale === 'ja' ? '日付を追加して計画を確認しやすくしましょう。' : locale === 'ar' ? 'أضف تاريخًا لتبقى خطتك واضحة.' : locale === 'ko' ? '날짜를 추가해 계획을 확인하세요.' : 'Tambahkan tanggal agar rencanamu mudah dipantau.'}</small></span></div></section></div></div>;
}

export function FocusView({ locale, tFn, onComplete }) {
  const [duration, setDuration] = useState(25); const [remaining, setRemaining] = useState(25 * 60); const [running, setRunning] = useState(false); const [sound, setSound] = useState(true); const completedRef = useRef(false);
  useEffect(() => { setRemaining(Number(duration) * 60); completedRef.current = false; }, [duration]);
  useEffect(() => { if (!running) return; const timer = setInterval(() => setRemaining((value) => Math.max(0, value - 1)), 1000); return () => clearInterval(timer); }, [running]);
  useEffect(() => { if (running && remaining === 0 && !completedRef.current) { completedRef.current = true; setRunning(false); if (sound && globalThis.AudioContext) { try { const context = new AudioContext(); const oscillator = context.createOscillator(); const gain = context.createGain(); oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(660, context.currentTime); oscillator.frequency.setValueAtTime(880, context.currentTime + 0.18); gain.gain.setValueAtTime(0.045, context.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.5); oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + 0.5); } catch { /* audio is optional */ } } onComplete(); } }, [remaining, running, sound, onComplete]);
  const reset = () => { setRunning(false); setRemaining(Number(duration) * 60); completedRef.current = false; };
  const minutes = String(Math.floor(remaining / 60)).padStart(2, '0'); const seconds = String(remaining % 60).padStart(2, '0'); const progress = 1 - remaining / (Number(duration) * 60);
  return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE STUDY SPACE" title={tFn('focus.title')} subtitle={tFn('focus.subtitle')} /><div className="focus-layout"><section className="focus-timer-card card-surface"><div className="timer-ring" style={{ '--progress': `${progress * 360}deg` }}><div className="timer-ring-inner"><span>{minutes}:{seconds}</span><small>{running ? tFn('focus.start') : tFn('common.today')}</small></div></div><div className="timer-presets">{[15, 25, 50].map((value) => <button type="button" key={value} className={duration === value ? 'active' : ''} onClick={() => { setDuration(value); setRunning(false); }}>{value} {tFn('common.minutes')}</button>)}</div><div className="timer-controls"><button className="button button-primary" type="button" onClick={() => { if (remaining === 0) reset(); setRunning((value) => !value); }}>{running ? <><Pause size={17} />{tFn('focus.pause')}</> : <><Play size={17} />{tFn('focus.start')}</>}</button><button className="button button-ghost" type="button" onClick={reset}><RotateCcw size={16} />{tFn('focus.reset')}</button></div><button type="button" className="sound-toggle" onClick={() => setSound((value) => !value)}>{sound ? <Volume2 size={17} /> : <VolumeX size={17} />}<span>{tFn('focus.sound')}</span><strong>{sound ? 'ON' : 'OFF'}</strong></button></section><aside className="focus-aside"><img src="/assets/bee-mascot.jpg" alt="" /><div className="focus-quote"><span className="mini-eyebrow">A LITTLE REMINDER</span><h2>{locale === 'en' ? 'Take one kind step at a time.' : locale === 'ja' ? 'やさしい一歩をひとつずつ。' : locale === 'ar' ? 'خطوة لطيفة واحدة في كل مرة.' : locale === 'ko' ? '한 번에 한 걸음씩 나아가요.' : 'Satu langkah baik dalam satu waktu.'}</h2><p>{tFn('games.break')}</p></div></aside></div></div>;
}

export function TutorView({ locale, tFn }) {
  const [messages, setMessages] = useState([{ role: 'bee', text: locale === 'en' ? 'Hi! I’m Bee. Tell me what feels tricky, and we’ll break it down together.' : locale === 'ja' ? 'こんにちは、Beeです。難しいところを教えてください。一緒に整理しましょう。' : locale === 'ar' ? 'مرحبًا، أنا Bee. أخبرني بما يصعب عليك وسنقسّمه معًا.' : locale === 'ko' ? '안녕, Bee예요. 어려운 부분을 말해주면 함께 나눠서 살펴볼게요.' : 'Hai, aku Bee. Ceritakan bagian yang terasa sulit, kita uraikan pelan-pelan.' }]);
  const [input, setInput] = useState(''); const [typing, setTyping] = useState(false); const endRef = useRef(null);
  useEffect(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), [messages, typing]);
  const send = (event) => { event.preventDefault(); if (!input.trim() || typing) return; const question = input.trim(); setMessages((previous) => [...previous, { role: 'you', text: question }]); setInput(''); setTyping(true); setTimeout(() => { const reply = locale === 'en' ? `Let’s take this one step at a time. First, identify what is known: “${question.slice(0, 70)}${question.length > 70 ? '…' : ''}”. Then write down the rule or idea you already know, try one small step, and check whether the result makes sense. I’m a demo tutor here, so please verify important details with your teacher or course material.` : locale === 'ja' ? `一つずつ整理しましょう。まず分かっていることを書き出し、使えそうなルールを一つ選び、小さな手順を試して結果を確認します。私はデモのチューターなので、大切な内容は先生や教材でも確認してください。` : locale === 'ar' ? 'لنبدأ خطوة بخطوة: اكتب ما تعرفه، واختر قاعدة مناسبة، وجرّب خطوة صغيرة ثم تحقق من النتيجة. أنا معلّم تجريبي؛ تحقّق من المعلومات المهمة مع معلّمك أو مواد المقرر.' : locale === 'ko' ? '한 단계씩 살펴봐요. 먼저 알고 있는 것을 적고, 적용할 규칙을 하나 고른 뒤 작은 단계로 풀고 결과를 확인하세요. 저는 데모 튜터이므로 중요한 내용은 교사나 수업 자료로 확인해 주세요.' : 'Yuk kita pecah bertahap. Pertama, tulis hal yang sudah diketahui. Lalu pilih aturan yang sesuai, coba satu langkah kecil, dan periksa apakah hasilnya masuk akal. Aku tutor demo, jadi pastikan kembali informasi penting ke guru atau materi kelas.'; setMessages((previous) => [...previous, { role: 'bee', text: reply }]); setTyping(false); }, 800); };
  return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE STUDY SPACE" title={tFn('tutor.title')} subtitle={tFn('tutor.subtitle')} /><div className="tutor-layout"><section className="tutor-chat card-surface"><div className="chat-top"><div className="tutor-avatar"><img src="/assets/bee-mascot.jpg" alt="Bee" /></div><div><strong>Tutor Bee</strong><small><span className="online-dot" />{locale === 'en' ? 'Ready to help · demo' : locale === 'ja' ? '質問受付中 · デモ' : locale === 'ar' ? 'جاهز للمساعدة · تجريبي' : locale === 'ko' ? '질문 가능 · 데모' : 'Siap membantu · demo'}</small></div><span className="chat-sparkle"><Sparkles size={18} /></span></div><div className="chat-messages">{messages.map((message, index) => <div key={index} className={`chat-line ${message.role}`}><span className="chat-bubble">{message.text}</span></div>)}{typing && <div className="chat-line bee"><span className="typing-dots"><i /><i /><i /></span></div>}<div ref={endRef} /></div><form className="chat-input-row" onSubmit={send}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder={tFn('tutor.placeholder')} /><button type="submit" className="button button-primary" aria-label={tFn('tutor.send')}><Send size={17} /></button></form><div className="chat-disclaimer"><ShieldCheck size={14} />{tFn('tutor.disclaimer')}</div></section><aside className="tutor-side"><div className="tutor-side-card"><span className="mini-eyebrow">BEE'S WAY</span><h3>{locale === 'en' ? 'A good question is a great start.' : locale === 'ja' ? '良い質問が学びの始まり。' : locale === 'ar' ? 'السؤال الجيد بداية رائعة.' : locale === 'ko' ? '좋은 질문이 훌륭한 시작이에요.' : 'Pertanyaan yang baik adalah awal yang hebat.'}</h3><ol><li>{locale === 'en' ? 'Name the part that feels confusing.' : locale === 'ja' ? '分からない部分を言葉にする。' : locale === 'ar' ? 'حدّد الجزء غير الواضح.' : locale === 'ko' ? '헷갈리는 부분을 말해요.' : 'Sebutkan bagian yang membingungkan.'}</li><li>{locale === 'en' ? 'Try one step at a time.' : locale === 'ja' ? '一度に一つずつ試す。' : locale === 'ar' ? 'جرّب خطوة في كل مرة.' : locale === 'ko' ? '한 번에 한 단계씩 시도해요.' : 'Coba satu langkah dahulu.'}</li><li>{locale === 'en' ? 'Check with trusted materials.' : locale === 'ja' ? '信頼できる教材で確認する。' : locale === 'ar' ? 'تحقق من مصادر موثوقة.' : locale === 'ko' ? '신뢰할 수 있는 자료로 확인해요.' : 'Periksa ke sumber tepercaya.'}</li></ol><SampleBadge>{tFn('common.example')}</SampleBadge></div></aside></div></div>;
}

function Breadcrumb({ items, onBack, tFn }) {
  return <div className="breadcrumb-row"><button className="back-link" type="button" onClick={onBack}><ArrowLeft size={15} className="directional-icon" />{tFn('common.back')}</button><div className="breadcrumbs">{items.filter(Boolean).map((item, index) => <React.Fragment key={`${item}-${index}`}>{index > 0 && <ChevronRight size={13} className="directional-icon" />}<span className={index === items.filter(Boolean).length - 1 ? 'current' : ''}>{item}</span></React.Fragment>)}</div></div>;
}
const chapterNames = (subject, level, locale) => {
  const keySubject = localizedSubject(subject, locale);
  if (subject === 'Matematika' && level === 'SMP') return [locale === 'en' ? 'Linear Equations' : locale === 'ja' ? '一次方程式' : locale === 'ar' ? 'المعادلات الخطية' : locale === 'ko' ? '일차방정식' : 'Persamaan Linear', locale === 'en' ? 'Ratios and Proportions' : locale === 'ja' ? '比と比例' : locale === 'ar' ? 'النسب والتناسب' : locale === 'ko' ? '비와 비례' : 'Perbandingan dan Skala', locale === 'en' ? 'Plane Geometry' : locale === 'ja' ? '平面図形' : locale === 'ar' ? 'الهندسة المستوية' : locale === 'ko' ? '평면 도형' : 'Bangun Datar'];
  return [locale === 'en' ? `Introduction to ${keySubject}` : locale === 'ja' ? `${keySubject}の基礎` : locale === 'ar' ? `مقدمة في ${keySubject}` : locale === 'ko' ? `${keySubject} 기초` : `Pengenalan ${keySubject}`, locale === 'en' ? 'Key Concepts' : locale === 'ja' ? '重要な概念' : locale === 'ar' ? 'المفاهيم الأساسية' : locale === 'ko' ? '핵심 개념' : 'Konsep Penting', locale === 'en' ? 'Practice and Review' : locale === 'ja' ? '練習と復習' : locale === 'ar' ? 'تدريب ومراجعة' : locale === 'ko' ? '연습과 복습' : 'Latihan dan Ulasan'];
};

export function LearnView({ flow, setFlow, user, locale, tFn, onComplete, navigate }) {
  const [translated, setTranslated] = useState(false); const [lessonMarked, setLessonMarked] = useState(false); const [quizAnswer, setQuizAnswer] = useState(''); const [majorSearch, setMajorSearch] = useState('');
  const back = () => { setTranslated(false); setLessonMarked(false); setQuizAnswer(''); if (flow.step <= 0) return; if (flow.level === 'Mahasiswa' && flow.step === 4) setFlow({ ...flow, step: 3, chapter: '', chapterIndex: null }); else if (flow.level === 'Mahasiswa' && flow.step === 3) setFlow({ ...flow, step: 2, course: '', chapter: '', chapterIndex: null }); else if (flow.level === 'Mahasiswa' && flow.step === 2) setFlow({ ...flow, step: 1, major: '', course: '' }); else setFlow({ ...flow, step: flow.step - 1, subject: '', chapter: '', chapterIndex: null }); };
  const levels = LEVELS;
  const selectLevel = (level) => setFlow({ ...flow, level: level.id, step: 1, subject: '', major: '', course: '', chapter: '', chapterIndex: null });
  const chooseMajor = (major) => setFlow({ ...flow, major: major.name, step: 2 });
  const chooseSemester = (semester) => setFlow({ ...flow, semester });
  const chooseCourse = (course) => setFlow({ ...flow, course, step: 3 });
  const chooseSubject = (subject) => setFlow({ ...flow, subject, step: 2 });
  const chooseChapter = (chapter) => { setFlow({ ...flow, chapter, chapterIndex: chapters.indexOf(chapter), step: flow.level === 'Mahasiswa' ? 4 : 3 }); setTranslated(false); };
  const isUniversity = flow.level === 'Mahasiswa';
  const levelLabel = flow.level === 'Mahasiswa' ? tFn('learn.university') : flow.level === 'UTBK' ? tFn('learn.utbkPrep') : flow.level === 'SD' ? tFn('learn.elementary') : flow.level === 'SMP' ? tFn('learn.middle') : flow.level === 'SMA' ? tFn('learn.high') : flow.level;
  const semesterWord = locale === 'en' ? 'Semester' : locale === 'ja' ? '学期' : locale === 'ar' ? 'الفصل' : locale === 'ko' ? '학기' : locale === 'ms' ? 'Semester' : 'Semester';
  const lessonPage = flow.step === (isUniversity ? 4 : 3);
  const chapters = flow.level === 'Mahasiswa' ? [locale === 'en' ? 'Fundamentals' : locale === 'ja' ? '基礎' : locale === 'ar' ? 'الأساسيات' : locale === 'ko' ? '기초 개념' : 'Dasar Konsep', locale === 'en' ? 'Applied Concepts' : locale === 'ja' ? '応用概念' : locale === 'ar' ? 'مفاهيم تطبيقية' : locale === 'ko' ? '응용 개념' : 'Konsep Terapan', locale === 'en' ? 'Practice' : locale === 'ja' ? '演習' : locale === 'ar' ? 'تدريب' : locale === 'ko' ? '연습' : 'Latihan'] : chapterNames(flow.subject, flow.level, locale);
  const chapterIndex = Number.isInteger(flow.chapterIndex) ? flow.chapterIndex : chapters.indexOf(flow.chapter);
  const displayedChapter = chapterIndex >= 0 ? chapters[chapterIndex] : flow.chapter;
  const completedLessonKeys = Array.isArray(user.completedLessonKeys) ? user.completedLessonKeys : [];
  const lessonKeyForIndex = (index) => [flow.level || '', flow.major || '', flow.semester || 1, flow.course || '', flow.subject || '', `chapter-${index + 1}`].join('::');
  const lessonKey = [flow.level || '', flow.major || '', flow.semester || 1, flow.course || '', flow.subject || '', chapterIndex >= 0 ? `chapter-${chapterIndex + 1}` : flow.chapter || ''].join('::');
  const currentTitle = displayedChapter;
  const isLinear = flow.level === 'SMP' && flow.subject === 'Matematika' && chapterIndex === 0;
  const breadcrumbs = [tFn('nav.learn'), levelLabel, isUniversity ? localMajor(flow.major, locale) : localizedSubject(flow.subject, locale), isUniversity ? `${semesterWord} ${flow.semester}` : '', isUniversity ? localizeData(flow.course, locale) : '', displayedChapter];
  const lessonDone = lessonMarked || completedLessonKeys.includes(lessonKey);
  const pathProgress = chapters.length ? Math.round((chapters.filter((_, index) => completedLessonKeys.includes(lessonKeyForIndex(index))).length / chapters.length) * 100) : 0;
  useEffect(() => { setLessonMarked(false); }, [lessonKey]);
  if (!flow.level || flow.step === 0) return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE LEARNING PATH" title={tFn('learn.chooseLevel')} subtitle={locale === 'en' ? 'Choose a starting point that feels right for you.' : locale === 'ja' ? '自分に合った学習段階を選びましょう。' : locale === 'ar' ? 'اختر نقطة البداية المناسبة لك.' : locale === 'ko' ? '자신에게 맞는 학습 단계를 선택하세요.' : 'Pilih titik mulai yang terasa pas untukmu.'} /><div className="level-card-grid">{levels.map((level, index) => <button type="button" key={level.id} className={`level-card level-${index}`} onClick={() => selectLevel(level)}><span className="level-emoji">{level.icon}</span><strong>{tFn(level.key)}</strong><small>{locale === 'en' ? 'Explore subjects and lessons' : locale === 'ja' ? '科目とレッスンを見る' : locale === 'ar' ? 'استكشف المواد والدروس' : locale === 'ko' ? '과목과 학습 내용을 살펴보세요' : 'Jelajahi mapel dan materi'}</small><span className="level-arrow"><ArrowRight size={18} /></span></button>)}</div></div>;
  if (flow.level === 'Mahasiswa' && flow.step === 1) return <div className="page-shell"><Breadcrumb items={breadcrumbs.slice(0, 2)} onBack={() => setFlow({ ...flow, step: 0, level: '' })} tFn={tFn} /><PageHeading eyebrow="LEARNYBEE LEARNING PATH" title={tFn('learn.chooseMajor')} subtitle={locale === 'en' ? 'Find your study area.' : locale === 'ja' ? '学びたい専攻を選択します。' : locale === 'ar' ? 'ابحث عن مجال دراستك.' : locale === 'ko' ? '관심 전공 분야를 선택하세요.' : 'Temukan bidang studimu.'} /><div className="major-search"><Search size={17} /><input placeholder={tFn('learn.searchMajor')} value={majorSearch} onChange={(event) => setMajorSearch(event.target.value)} /></div><div className="major-card-grid">{majors.filter((major) => localMajor(major.name, locale).toLocaleLowerCase().includes(majorSearch.toLocaleLowerCase()) || major.name.toLocaleLowerCase().includes(majorSearch.toLocaleLowerCase())).map((major) => <button data-major={major.name} key={major.name} className="major-card card-surface" type="button" onClick={() => chooseMajor(major)}><span>{major.icon}</span><strong>{localMajor(major.name, locale)}</strong><ArrowRight size={16} /></button>)}</div></div>;
  if (flow.level === 'Mahasiswa' && flow.step === 2) { const selectedMajor = majors.find((major) => major.name === flow.major) || majors[0]; return <div className="page-shell"><Breadcrumb items={breadcrumbs.slice(0, 3)} onBack={back} tFn={tFn} /><PageHeading eyebrow="LEARNYBEE LEARNING PATH" title={tFn('learn.chooseSemester')} subtitle={localMajor(selectedMajor.name, locale)} /><div className="semester-pills">{Array.from({ length: 8 }, (_, index) => index + 1).map((semester) => <button className={Number(flow.semester) === semester ? 'active' : ''} type="button" key={semester} onClick={() => chooseSemester(semester)}>{locale === 'en' ? 'Semester ' : locale === 'ja' ? '第' : locale === 'ar' ? 'الفصل ' : locale === 'ko' ? '학기 ' : 'Semester '}{semester}</button>)}</div><h2 className="subsection-title">{tFn('learn.chooseCourse')}</h2><div className="subject-list-grid">{selectedMajor.courses.map((course, index) => { const prefix = `Mahasiswa::${flow.major}::${flow.semester || 1}::${course}::`; const done = completedLessonKeys.filter((key) => key.startsWith(prefix)).length; const progress = Math.min(100, Math.round((done / 3) * 100)); return <button className="subject-card card-surface" type="button" key={course} onClick={() => chooseCourse(course)}><span className="subject-symbol">{index % 2 ? <BookOpen size={19} /> : <GraduationCap size={19} />}</span><span><strong>{localizeData(course, locale)}</strong><small>3 {locale === 'en' ? 'chapters' : locale === 'ja' ? '章' : locale === 'ar' ? 'فصول' : locale === 'ko' ? '개 단원' : 'bab'} · {progress}% {tFn('learn.progress')}</small><i className="progress-line"><b style={{ width: `${progress}%` }} /></i></span><ChevronRight size={17} /></button>; })}</div><p className="note-line"><CircleHelp size={14} />{tFn('learn.exampleNote')}</p></div>; }
  if (flow.level !== 'Mahasiswa' && flow.step === 1) { const subjects = SUBJECTS[flow.level] || SUBJECTS.SMP; return <div className="page-shell"><Breadcrumb items={breadcrumbs.slice(0, 2)} onBack={back} tFn={tFn} /><PageHeading eyebrow="LEARNYBEE LEARNING PATH" title={tFn('learn.chooseSubject')} subtitle={`${tFn(flow.level === 'UTBK' ? 'learn.utbkPrep' : flow.level === 'SD' ? 'learn.elementary' : flow.level === 'SMP' ? 'learn.middle' : 'learn.high')} · ${locale === 'en' ? 'Subjects for your level' : locale === 'ja' ? '学年に合わせた科目' : locale === 'ar' ? 'مواد تناسب مرحلتك' : locale === 'ko' ? '단계별 과목' : 'Mata pelajaran sesuai jenjang'}`} /><div className="subject-card-grid">{subjects.map((subject, index) => <button key={subject} type="button" className="subject-tile card-surface" onClick={() => chooseSubject(subject)}><span className={`subject-tile-icon tone-${index % 5}`}><BookOpen size={20} /></span><strong>{localizedSubject(subject, locale)}</strong><small>{3 + (index % 3)} {locale === 'en' ? 'chapters' : locale === 'ja' ? '章' : locale === 'ar' ? 'فصول' : locale === 'ko' ? '개 단원' : 'bab'}</small><ArrowRight size={16} className="directional-icon" /></button>)}</div></div>; }
  if ((flow.level === 'Mahasiswa' && flow.step === 3) || (flow.level !== 'Mahasiswa' && flow.step === 2)) { const list = chapters; return <div className="page-shell"><Breadcrumb items={breadcrumbs.slice(0, isUniversity ? 5 : 3)} onBack={back} tFn={tFn} /><PageHeading eyebrow="LEARNYBEE LEARNING PATH" title={tFn('learn.chooseChapter')} subtitle={isUniversity ? localizeData(flow.course, locale) : localizedSubject(flow.subject, locale)} /><div className="chapter-list">{list.map((chapter, index) => { const progress = completedLessonKeys.includes(lessonKeyForIndex(index)) ? 100 : 0; return <button type="button" className="chapter-row card-surface" key={chapter} onClick={() => chooseChapter(chapter)}><span className="chapter-number">{String(index + 1).padStart(2, '0')}</span><span className="chapter-main"><strong>{chapter}</strong><small>{progress}% {tFn('learn.progress')}</small><i className="progress-line"><b style={{ width: `${progress}%` }} /></i></span><ChevronRight size={18} className="directional-icon" /></button>; })}</div></div>; }
  if (lessonPage) return <div className="page-shell"><Breadcrumb items={breadcrumbs} onBack={back} tFn={tFn} /><PageHeading eyebrow={tFn('learn.lesson')} title={currentTitle} subtitle={`${isUniversity ? `${localMajor(flow.major, locale)} · ${semesterWord} ${flow.semester} · ${localizeData(flow.course, locale)}` : `${flow.level} · ${localizedSubject(flow.subject, locale)}`} · ${tFn('common.example')}`} actions={<TranslationButton translated={translated} onChange={setTranslated} tFn={tFn} />} />{translated && <p className="translation-local-note">{tFn('language.demo')}</p>}<div className="lesson-layout"><div className="lesson-main-column"><section className="lesson-video card-surface"><div className="video-placeholder"><span><Play size={27} fill="currentColor" /></span><strong>{tFn('learn.videoPlaceholder')}</strong><small>{tFn('learn.video')} · {tFn('common.example')}</small></div></section><section className="lesson-section card-surface"><div className="lesson-section-title"><span className="lesson-step">01</span><div><span className="mini-eyebrow">{tFn('learn.practice')}</span><h2>{locale === 'en' ? 'Try it together' : locale === 'ja' ? '一緒に練習しましょう' : locale === 'ar' ? 'جرّب معنا' : locale === 'ko' ? '함께 풀어봐요' : 'Coba kerjakan bersama'}</h2></div></div><p>{translated ? LONG_SAMPLE[locale]?.lesson : isLinear ? 'Selesaikan persamaan 3x + 5 = 20. Kurangi kedua ruas dengan 5, lalu bagi kedua ruas dengan 3.' : `${tFn('learn.notReady')}. Ini contoh area latihan untuk ${currentTitle}.`}</p><div className="exercise-box"><strong>{isLinear ? '3x + 5 = 20' : `${currentTitle}: ${locale === 'en' ? 'What is one key concept?' : locale === 'ja' ? '重要な概念を一つ挙げてください。' : locale === 'ar' ? 'ما أحد المفاهيم الأساسية؟' : locale === 'ko' ? '핵심 개념 하나를 말해보세요.' : 'Sebutkan salah satu konsep penting.'}`}</strong><div className="exercise-options">{(isLinear ? ['x = 3', 'x = 5', 'x = 7'] : ['Konsep A', 'Konsep B', 'Konsep C']).map((answer) => <button key={answer} type="button" className={quizAnswer === answer ? 'selected' : ''} onClick={() => setQuizAnswer(answer)}>{answer}</button>)}</div></div><button type="button" className="text-button" onClick={() => setQuizAnswer(isLinear ? 'x = 5' : 'Konsep A')}>{locale === 'en' ? 'Show a hint' : locale === 'ja' ? 'ヒントを見る' : locale === 'ar' ? 'عرض تلميح' : locale === 'ko' ? '힌트 보기' : 'Lihat petunjuk'}<Lightbulb size={14} /></button></section><section className="lesson-section card-surface"><div className="lesson-section-title"><span className="lesson-step">02</span><div><span className="mini-eyebrow">{tFn('learn.summary')}</span><h2>{tFn('learn.lesson')}</h2></div></div><ul className="lesson-recap"><li>{translated ? LONG_SAMPLE[locale]?.lesson : isLinear ? 'Persamaan tetap seimbang jika operasi yang sama dilakukan pada kedua ruas.' : `${tFn('learn.notReady')}: pahami pengertian dan istilah utama ${currentTitle}.`}</li><li>{translated ? (locale === 'en' ? 'Check your answer by substituting the result back into the original problem.' : locale === 'ja' ? '元の問題に答えを代入して確認しましょう。' : locale === 'ar' ? 'تحقق من الإجابة بالتعويض في المسألة الأصلية.' : locale === 'ko' ? '원래 문제에 답을 대입해 확인하세요.' : 'Periksa jawaban dengan memasukkan kembali hasil ke soal awal.') : isLinear ? 'Setelah menemukan nilai variabel, substitusikan kembali untuk memeriksa jawaban.' : 'Hubungkan konsep dengan contoh sederhana yang kamu kenal.'}</li></ul></section><section className="lesson-section card-surface"><div className="lesson-section-title"><span className="lesson-step">03</span><div><span className="mini-eyebrow">{tFn('learn.finalPractice')}</span><h2>{tFn('learn.miniQuiz')}</h2></div></div><p>{locale === 'en' ? 'What should you do to both sides of an equation to keep it balanced?' : locale === 'ja' ? '方程式のバランスを保つには、両辺に何をしますか？' : locale === 'ar' ? 'ماذا نفعل بالطرفين للحفاظ على توازن المعادلة؟' : locale === 'ko' ? '방정식의 균형을 유지하려면 양쪽에 무엇을 해야 하나요?' : 'Apa yang perlu dilakukan pada kedua ruas agar persamaan tetap seimbang?'}</p><div className="mini-quiz-options">{(locale === 'en' ? ['Apply the same operation', 'Change only one side', 'Remove the variable'] : locale === 'ja' ? ['同じ操作をする', '片側だけ変える', '文字を消す'] : locale === 'ar' ? ['إجراء العملية نفسها', 'تغيير طرف واحد فقط', 'حذف المتغير'] : locale === 'ko' ? ['같은 연산을 하기', '한쪽만 바꾸기', '변수 없애기'] : ['Lakukan operasi yang sama', 'Ubah satu sisi saja', 'Hapus variabel']).map((option) => <button type="button" className={quizAnswer === option ? 'selected' : ''} key={option} onClick={() => setQuizAnswer(option)}>{option}</button>)}</div></section><div className="lesson-footer-actions"><button type="button" className="button button-primary" disabled={lessonDone} onClick={async () => { const saved = await onComplete(lessonKey); if (saved) setLessonMarked(true); }}>{lessonDone ? <><Check size={16} />{locale === 'en' ? 'Lesson complete' : locale === 'ja' ? '学習完了' : locale === 'ar' ? 'اكتمل الدرس' : locale === 'ko' ? '학습 완료' : 'Materi selesai'}</> : <>{locale === 'en' ? 'Mark lesson complete' : locale === 'ja' ? '学習を完了にする' : locale === 'ar' ? 'وضع علامة إكمال الدرس' : locale === 'ko' ? '학습 완료 표시' : 'Tandai materi selesai'}<Check size={16} /></>}</button><button type="button" className="button button-outline-purple" onClick={() => navigate('tutor')}><MessageCircle size={16} />{tFn('learn.askBee')}</button></div></div><aside className="lesson-aside"><div className="lesson-progress-card"><span className="mini-eyebrow">{locale === 'en' ? 'YOUR LEARNING PATH' : locale === 'ja' ? '学習の進捗' : locale === 'ar' ? 'مسارك التعليمي' : locale === 'ko' ? '학습 경로' : 'JALUR BELAJARMU'}</span><h3>{flow.subject ? localizedSubject(flow.subject, locale) : localizeData(flow.course, locale)}</h3><div className="aside-progress"><i style={{ width: `${pathProgress}%` }} /></div><small>{pathProgress}% {tFn('learn.progress')}</small><button className="text-button" type="button" onClick={back}>{tFn('common.back')}<ArrowRight size={14} /></button></div><div className="bee-help-card"><img src="/assets/bee-mascot.jpg" alt="Bee" /><strong>{tFn('learn.askBee')}</strong><p>{tFn('tutor.subtitle')}</p><button type="button" onClick={() => navigate('tutor')}>{tFn('tutor.send')}<ArrowRight size={14} /></button></div></aside></div></div>;
  return null;
}

export function GamesView({ locale, tFn, user, onComplete, navigate }) {
  const [game, setGame] = useState('quick'); const [quickIndex, setQuickIndex] = useState(0); const [quickAnswer, setQuickAnswer] = useState(null); const [quickScore, setQuickScore] = useState(0); const [quickFinished, setQuickFinished] = useState(false); const [quickSeconds, setQuickSeconds] = useState(20); const [selected, setSelected] = useState(null); const [matched, setMatched] = useState([]); const [matchComplete, setMatchComplete] = useState(false); const [rounds, setRounds] = useState(0);
  const quickItems = [quizQuestions[0], quizQuestions[2], quizQuestions[6]]; const pairs = [{ a: 'Study', b: 'Belajar' }, { a: 'Focus', b: 'Fokus' }, { a: 'Progress', b: 'Kemajuan' }];
  useEffect(() => { if (game !== 'quick' || quickFinished || quickAnswer !== null) return; if (quickSeconds <= 0) { const timeout = setTimeout(() => answerQuick(-1), 0); return () => clearTimeout(timeout); } const timer = setInterval(() => setQuickSeconds((value) => value - 1), 1000); return () => clearInterval(timer); }, [game, quickFinished, quickAnswer, quickSeconds, quickIndex]);
  const finishQuick = (points) => { setQuickFinished(true); setRounds((value) => value + 1); onComplete(points); };
  const answerQuick = (choice) => { if (quickAnswer !== null) return; setQuickAnswer(choice); const correct = choice === quickItems[quickIndex].answer; const points = correct ? 10 + Math.ceil(quickSeconds / 5) : 0; const updatedScore = quickScore + points; setQuickScore(updatedScore); setTimeout(() => { if (quickIndex >= quickItems.length - 1) finishQuick(25 + updatedScore); else { setQuickIndex((value) => value + 1); setQuickAnswer(null); setQuickSeconds(20); } }, 650); };
  const resetQuick = () => { setQuickIndex(0); setQuickAnswer(null); setQuickScore(0); setQuickSeconds(20); setQuickFinished(false); };
  const clickMatch = (value, type) => { if (matched.includes(value)) return; if (!selected) { setSelected({ value, type }); return; } if (selected.type !== type && pairs.find((pair) => pair[selected.type] === selected.value)?.[type] === value) { const next = [...matched, selected.value, value]; setMatched(next); setSelected(null); if (next.length === pairs.length * 2) { setMatchComplete(true); setRounds((count) => count + 1); onComplete(35); } } else setSelected({ value, type }); };
  const resetMatch = () => { setMatched([]); setSelected(null); setMatchComplete(false); };
  const breakMessage = (user.gameRounds || 0) + rounds >= 3;
  return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE PLAY LAB" title={tFn('games.title')} subtitle={locale === 'en' ? 'Short playful rounds are part of healthy learning.' : locale === 'ja' ? '短いゲームで楽しく学びましょう。' : locale === 'ar' ? 'جولات قصيرة وممتعة تدعم التعلّم الصحي.' : locale === 'ko' ? '짧고 즐거운 게임으로 건강하게 배워요.' : 'Ronde singkat yang menyenangkan adalah bagian dari belajar sehat.'} /><div className="game-switcher"><button className={game === 'quick' ? 'active' : ''} type="button" onClick={() => setGame('quick')}><Sparkles size={16} />{tFn('games.quick')}</button><button className={game === 'match' ? 'active' : ''} type="button" onClick={() => setGame('match')}><BookOpen size={16} />{tFn('games.match')}</button></div>{breakMessage && <div className="rest-reminder"><Heart size={16} />{tFn('games.break')}</div>}<div className="game-area card-surface">{game === 'quick' ? quickFinished ? <div className="game-complete"><div className="complete-medal"><Trophy size={31} /></div><span className="mini-eyebrow">{tFn('games.points')}</span><h2>{quickScore + 25} Honey</h2><p>{locale === 'en' ? 'Nice work! Want another quick round or a lesson?' : locale === 'ja' ? 'よくできました！もう一度遊ぶか、レッスンを見ますか？' : locale === 'ar' ? 'أحسنت! هل تريد جولة أخرى أم درسًا؟' : locale === 'ko' ? '잘했어요! 한 판 더 하거나 학습할까요?' : 'Bagus! Mau ronde lagi atau pelajari materinya?'}</p><div className="button-row"><button className="button button-ghost" type="button" onClick={resetQuick}>{tFn('games.playAgain')}<RotateCcw size={15} /></button><button className="button button-primary" type="button" onClick={() => navigate('learn')}>{tFn('games.study')}<ArrowRight size={15} /></button></div></div> : <div className="quick-round"><div className="game-status"><span className="small-pill">{tFn('games.quick')}</span><span>{quickIndex + 1} / {quickItems.length}</span><span className="quick-countdown"><Clock3 size={13} />{quickSeconds}s</span><span className="honey-score"><Sparkles size={14} />{quickScore} XP</span></div><div className="quick-question"><span className="quick-question-label">{locale === 'en' ? 'QUICK QUESTION' : locale === 'ja' ? 'スピード問題' : locale === 'ar' ? 'سؤال سريع' : locale === 'ko' ? '빠른 문제' : 'SOAL KILAT'}</span><h2>{quickItems[quickIndex].question}</h2></div><div className="quick-options">{quickItems[quickIndex].options.map((option, index) => <button type="button" key={option} className={`${quickAnswer === index ? index === quickItems[quickIndex].answer ? 'correct' : 'incorrect' : ''}`} onClick={() => answerQuick(index)}><span>{String.fromCharCode(65 + index)}</span>{option}{quickAnswer === index && (index === quickItems[quickIndex].answer ? <Check size={17} /> : <X size={16} />)}</button>)}</div><div className="quick-game-footer"><span><Flame size={15} />{tFn('quiz.speedBonus')}</span><span>{tFn('learn.chooseLevel')}: {user.lastLevel || 'SMP'}</span></div></div> : <div className="match-game"><div className="game-status"><span className="small-pill">{tFn('games.match')}</span><span>{matched.length / 2} / {pairs.length} {locale === 'en' ? 'pairs' : locale === 'ja' ? '組' : locale === 'ar' ? 'أزواج' : locale === 'ko' ? '쌍' : 'pasangan'}</span><span className="honey-score"><Sparkles size={14} />+35 XP</span></div>{matchComplete ? <div className="game-complete small-complete"><div className="complete-medal"><CheckCircle2 size={29} /></div><h2>{locale === 'en' ? 'All matched!' : locale === 'ja' ? 'すべてマッチしました！' : locale === 'ar' ? 'تمت المطابقة!' : locale === 'ko' ? '모두 맞췄어요!' : 'Semua pasangan cocok!'}</h2><p>{tFn('games.points')}: 35 Honey</p><div className="button-row"><button className="button button-ghost" type="button" onClick={resetMatch}>{tFn('games.playAgain')}<RotateCcw size={15} /></button><button className="button button-primary" type="button" onClick={() => navigate('learn')}>{tFn('games.study')}<ArrowRight size={15} /></button></div></div> : <div className="match-board"><div className="match-column">{pairs.map((pair) => <button key={pair.a} type="button" className={`match-card ${matched.includes(pair.a) ? 'matched' : selected?.value === pair.a ? 'selected' : ''}`} onClick={() => clickMatch(pair.a, 'a')}>{pair.a}</button>)}</div><span className="match-connector">↔</span><div className="match-column">{pairs.map((pair) => <button key={pair.b} type="button" className={`match-card ${matched.includes(pair.b) ? 'matched' : selected?.value === pair.b ? 'selected' : ''}`} onClick={() => clickMatch(pair.b, 'b')}>{pair.b}</button>)}</div></div>}<p className="match-helper">{locale === 'en' ? 'Select a word, then select its matching meaning.' : locale === 'ja' ? '単語を選び、対応する意味を選んでください。' : locale === 'ar' ? 'اختر كلمة ثم اختر معناها المطابق.' : locale === 'ko' ? '단어를 고른 뒤 알맞은 뜻을 선택하세요.' : 'Pilih istilah, lalu pilih arti yang sesuai.'}</p></div>}</div><p className="gamification-note"><ShieldCheck size={15} />{locale === 'en' ? 'No purchases, gambling, or public rankings. Take breaks at your own pace.' : locale === 'ja' ? '購入、賭け、公開ランキングはありません。自分のペースで休憩しましょう。' : locale === 'ar' ? 'لا توجد مشتريات أو مراهنات أو تصنيفات محرجة. خذ استراحة حسب وتيرتك.' : locale === 'ko' ? '구매·도박·공개 순위가 없습니다. 자신의 속도로 쉬어가세요.' : 'Tanpa pembelian, perjudian, atau peringkat publik. Beristirahatlah sesuai ritmemu.'}</p></div>;
}

export function UtbkView({ user, updateUser, locale, tFn, navigate }) {
  const savedResults = Array.isArray(user.utbkResults) ? user.utbkResults : [];
  const results = savedResults.filter((result) => Number.isFinite(Number(result?.score)) && Number(result.score) >= 0 && Number(result.score) <= 100);
  const [target, setTarget] = useState(user.utbkTarget || 650);
  const [savedTarget, setSavedTarget] = useState(false);
  const [targetError, setTargetError] = useState('');
  const standardNames = ['Penalaran Umum', 'Pemahaman Bacaan dan Menulis', 'Pengetahuan Kuantitatif', 'Literasi Bahasa Indonesia', 'Literasi Bahasa Inggris', 'Penalaran Matematika'];
  const names = [...new Set([...standardNames, ...results.map((result) => String(result.subtest || result.topic || '').trim()).filter(Boolean)])];
  const stats = names.map((name) => {
    const relevant = results.filter((result) => String(result.subtest || result.topic || '').trim().toLocaleLowerCase() === name.toLocaleLowerCase());
    const scores = relevant.map((result) => Number(result.score));
    const score = scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : null;
    const seconds = relevant.reduce((sum, result) => sum + Math.max(0, Number(result.seconds) || 0), 0);
    return { name, label: localizedSubject(name, locale), score, count: relevant.length, time: relevant.length ? Math.round(seconds / relevant.length / 60) : 0 };
  });
  const measuredStats = stats.filter((item) => item.count > 0);
  const sortedStats = [...measuredStats].sort((a, b) => b.score - a.score);
  const strongest = sortedStats[0] || null;
  const weakest = sortedStats.length > 1 ? sortedStats[sortedStats.length - 1] : null;
  const enough = results.length >= 3;
  const averageScore = results.length ? Math.round(results.reduce((sum, result) => sum + Number(result.score), 0) / results.length) : 0;
  const savedTargetValue = Number(user.utbkTarget) || 650;
  const targetProgress = Math.min(100, Math.round((averageScore * 10 / savedTargetValue) * 100));
  const chartResults = [...results].sort((a, b) => Date.parse(a.date || '') - Date.parse(b.date || '')).slice(-7);
  const chartPoints = chartResults.map((result, index) => {
    const x = chartResults.length === 1 ? 300 : 24 + index * (552 / (chartResults.length - 1));
    const y = Math.round(174 - Math.max(0, Math.min(100, Number(result.score) || 0)) * 1.48);
    return { x, y, score: Number(result.score) || 0, date: result.date, id: result.id || `${result.date}-${index}` };
  });
  const linePoints = chartPoints.map((point) => `${point.x},${point.y}`).join(' ');
  const chartArea = chartPoints.length > 1
    ? `M ${chartPoints[0].x},190 L ${chartPoints.map((point) => `${point.x},${point.y}`).join(' L ')} L ${chartPoints[chartPoints.length - 1].x},190 Z`
    : '';
  const localeTag = locale === 'ja' ? 'ja-JP' : locale === 'ar' ? 'ar' : locale === 'ko' ? 'ko-KR' : locale === 'ms' ? 'ms-MY' : locale === 'en' ? 'en-ID' : 'id-ID';
  const chartDate = (value, index) => {
    const date = new Date(value || '');
    return Number.isNaN(date.getTime()) ? String(index + 1) : new Intl.DateTimeFormat(localeTag, { day: 'numeric', month: 'short' }).format(date);
  };
  const radarPoints = measuredStats.map((stat, index) => {
    const angle = (-90 + index * 360 / measuredStats.length) * Math.PI / 180;
    const radius = Math.max(0, Math.min(100, stat.score)) * 0.82;
    return { x: 110 + Math.cos(angle) * radius, y: 110 + Math.sin(angle) * radius, label: stat.label, score: stat.score };
  });
  const radarPolygon = radarPoints.map((point) => `${point.x},${point.y}`).join(' ');
  const saveTarget = async () => {
    const value = Number(target);
    if (!Number.isFinite(value) || value < 100 || value > 1000) { setTargetError(tFn('utbk.targetInvalid')); setSavedTarget(false); return; }
    setTargetError('');
    const saved = await updateUser({ utbkTarget: value });
    if (saved) setSavedTarget(true);
  };

  return <div className="page-shell">
    <PageHeading eyebrow="LEARNYBEE LEARNING INSIGHTS" title={tFn('utbk.title')} subtitle={tFn('utbk.subtitle')} />
    <div className="utbk-note"><ShieldCheck size={15} />{tFn('utbk.disclaimer')}</div>
    {!enough ? <section className="utbk-empty card-surface">
      <div className="utbk-empty-art"><img src="/assets/bee-mascot.jpg" alt="Bee" /></div>
      <span className="mini-eyebrow">{tFn('utbk.title')}</span>
      <h2>{tFn('utbk.notEnough')}</h2>
      <p>{locale === 'en' ? `You have ${results.length} practice result${results.length === 1 ? '' : 's'} saved so far.` : locale === 'ja' ? `現在、${results.length}件の練習結果が保存されています。` : locale === 'ar' ? `لديك ${results.length} نتيجة تدريب محفوظة حتى الآن.` : locale === 'ko' ? `현재 연습 결과 ${results.length}개가 저장되어 있어요.` : `Saat ini ada ${results.length} hasil latihan tersimpan.`}</p>
      <button className="button button-primary" type="button" onClick={() => navigate('quiz')}>{tFn('utbk.practice')}<ArrowRight size={16} /></button>
    </section> : <>
      <div className="utbk-top-cards">
        <article className="insight-card strength"><span className="insight-icon"><Trophy size={19} /></span><span className="mini-eyebrow">{tFn('utbk.strength')}</span><strong>{strongest ? localizedSubject(strongest.name, locale) : tFn('utbk.noMeasuredSubtests')}</strong><small>{strongest ? `${strongest.score}% ${tFn('utbk.accuracy')}` : tFn('utbk.noData')}</small><button type="button" onClick={() => navigate('quiz')}>{tFn('utbk.practice')}<ArrowRight size={14} /></button></article>
        <article className="insight-card improve"><span className="insight-icon"><Target size={19} /></span><span className="mini-eyebrow">{tFn('utbk.improve')}</span><strong>{weakest ? localizedSubject(weakest.name, locale) : tFn('utbk.noMeasuredSubtests')}</strong><small>{weakest ? `${weakest.score}% ${tFn('utbk.accuracy')}` : tFn('utbk.noData')}</small><button type="button" onClick={() => navigate('quiz')}>{tFn('utbk.practice')}<ArrowRight size={14} /></button></article>
        <article className="target-score-card"><span className="mini-eyebrow">{tFn('utbk.target')}</span><div className="target-number-row"><strong>{savedTargetValue}</strong><span>/ 1000</span></div><div className="target-progress"><i style={{ width: `${targetProgress}%` }} /></div><small className="target-progress-caption">{averageScore * 10} / 1000 {tFn('utbk.averageScore')}</small><div className="target-edit"><input type="number" value={target} min="100" max="1000" aria-label={tFn('utbk.target')} onChange={(event) => { setTarget(event.target.value); setSavedTarget(false); setTargetError(''); }} /><button className="text-button" type="button" onClick={saveTarget}>{savedTarget ? <Check size={14} /> : tFn('utbk.setTarget')}</button></div>{targetError && <p className="form-error" role="alert">{targetError}</p>}</article>
      </div>
      <div className="utbk-chart-grid">
        <section className="utbk-line-card card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{tFn('utbk.scoreHistoryTitle')}</span><h2>{tFn('utbk.scoreOverTime')}</h2></div><span className="chart-legend"><i />{tFn('utbk.practiceScore')}</span></div>
          <div className="utbk-line-graph"><svg viewBox="0 0 600 190" role="img" aria-label={tFn('utbk.scoreHistoryTitle')}>
            <defs><linearGradient id="lineFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#9072c9" stopOpacity=".23" /><stop offset="1" stopColor="#9072c9" stopOpacity="0" /></linearGradient></defs>
            {[25, 62, 99, 136, 173].map((y) => <line key={y} x1="20" y1={y} x2="580" y2={y} stroke="#eee8f5" strokeWidth="1" />)}
            {chartArea && <path d={chartArea} fill="url(#lineFill)" />}
            {chartPoints.length > 1 && <polyline points={linePoints} fill="none" stroke="#8d70c4" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
            {chartPoints.map((point) => <circle key={point.id} cx={point.x} cy={point.y} r="5" fill="#fff" stroke="#8d70c4" strokeWidth="3"><title>{`${point.score}% · ${chartDate(point.date, 0)}`}</title></circle>)}
          </svg></div>
          <div className="graph-x-labels">{chartPoints.map((point, index) => <span key={point.id}>{chartDate(point.date, index)}</span>)}</div>
        </section>
        <section className="utbk-radar-card card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{tFn('utbk.skillMap')}</span><h2>{tFn('utbk.subtestRadar')}</h2></div></div>
          {measuredStats.length >= 3 ? <div className="radar-graphic"><svg viewBox="0 0 220 220" role="img" aria-label={tFn('utbk.subtestRadar')}>
            {[28, 54, 82].map((radius) => <circle key={radius} cx="110" cy="110" r={radius} fill="none" stroke="#e8e0f3" strokeWidth="1.5" />)}
            {radarPoints.map((point, index) => { const angle = (-90 + index * 360 / radarPoints.length) * Math.PI / 180; return <line key={`${point.label}-${index}`} x1="110" y1="110" x2={110 + Math.cos(angle) * 82} y2={110 + Math.sin(angle) * 82} stroke="#e8e0f3" />; })}
            <polygon points={radarPolygon} fill="#a98cde" fillOpacity=".28" stroke="#8d70c4" strokeWidth="2.5" />
            {radarPoints.map((point, index) => <circle key={`${point.label}-point-${index}`} cx={point.x} cy={point.y} r="3.5" fill="#8d70c4"><title>{`${point.label}: ${point.score}%`}</title></circle>)}
          </svg></div> : <div className="radar-empty"><CircleHelp size={22} /><p>{tFn('utbk.needSubtests')}</p></div>}
          <div className="radar-subtest-legend">{measuredStats.map((stat) => <span key={stat.name}>{localizedSubject(stat.name, locale)} · {stat.score}%</span>)}</div>
          <p className="radar-note">{tFn('utbk.radarExplanation')}</p>
        </section>
      </div>
      <section className="subtest-table card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{tFn('utbk.details')}</span><h2>{tFn('utbk.accuracy')} · {tFn('utbk.averageTime')}</h2></div></div>
        {measuredStats.length ? measuredStats.map((stat) => <div className="subtest-row" key={stat.name}><span>{localizedSubject(stat.name, locale)}</span><div className="subtest-bar"><i style={{ width: `${stat.score}%` }} /></div><strong>{stat.score}%</strong><small><Clock3 size={13} />{stat.time} {tFn('common.minutes')}</small></div>) : <p className="empty-subtest-note">{tFn('utbk.noMeasuredSubtests')}</p>}
      </section>
    </>}
  </div>;
}
function createExamplePdf() {
  const strings = [
    'LEARNYBEE - SAMPLE PRACTICE QUESTIONS',
    'Original illustrative practice set: General Reasoning',
    'These questions are not official exam questions.',
    '',
    ...quizQuestions.map((item, index) => `${index + 1}. ${item.question}`),
    '',
    'For more practice, visit the LearnyBee learning workspace.',
  ];
  const ascii = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '?').replace(/[()\\]/g, '\\$&');
  let content = 'BT\n/F1 10 Tf\n48 760 Td\n';
  strings.forEach((line, index) => { if (index) content += '0 -16 Td\n'; content += `(${ascii(line)}) Tj\n`; });
  content += 'ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n'; const offsets = [0];
  objects.forEach((object, index) => { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const xrefOffset = pdf.length; pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}

export function TryoutView({ locale, tFn, user, onComplete, navigate }) {
  const [stage, setStage] = useState('intro'); const [index, setIndex] = useState(0); const [answers, setAnswers] = useState({}); const [seconds, setSeconds] = useState(1200); const [result, setResult] = useState(null); const [resultSaved, setResultSaved] = useState(null); const [showDiscussion, setShowDiscussion] = useState(true);
  const submissionRef = useRef(false);
  const active = stage === 'test';
  const submit = async (askConfirmation = true) => {
    if (submissionRef.current) return;
    if (askConfirmation && !window.confirm(tFn('tryout.confirm'))) return;
    submissionRef.current = true;
    const correct = quizQuestions.filter((question, qIndex) => answers[qIndex] === question.answer).length;
    const response = { score: Math.round(correct * 10), correct, total: quizQuestions.length, blank: quizQuestions.length - Object.keys(answers).length, wrong: Object.keys(answers).filter((key) => answers[key] !== quizQuestions[Number(key)].answer).length, topic: 'Penalaran Umum', subtest: 'Penalaran Umum', level: 'UTBK', isUtbk: true, seconds: 1200 - seconds, date: new Date().toISOString() };
    setResult(response); setResultSaved(null); setStage('submitting');
    try { setResultSaved(await onComplete(response) === true); } catch { setResultSaved(false); }
    setStage('result');
  };
  useEffect(() => { if (!active) return; const timer = setInterval(() => setSeconds((value) => { if (value <= 1) { clearInterval(timer); return 0; } return value - 1; }), 1000); return () => clearInterval(timer); }, [active]);
  useEffect(() => { if (active && seconds === 0) void submit(false); }, [seconds, active]);
  const download = () => { const url = URL.createObjectURL(createExamplePdf()); const link = document.createElement('a'); link.href = url; link.download = 'learnybee-contoh-soal-penalaran-umum.pdf'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); };
  if (stage === 'intro') return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE PRACTICE" title={tFn('tryout.title')} subtitle={locale === 'en' ? 'A low-pressure practice set to help you get familiar with the format.' : locale === 'ja' ? '形式に慣れるための、気軽な練習セットです。' : locale === 'ar' ? 'تدريب بسيط للتعرّف على صيغة الاختبار.' : locale === 'ko' ? '형식에 익숙해지기 위한 부담 없는 연습입니다.' : 'Paket latihan ringan untuk mengenal format pengerjaan.'} /><div className="package-grid">{['SD', 'SMP', 'SMA'].map((level) => <article className="package-card coming card-surface" key={level}><span className="package-icon"><GraduationCap size={21} /></span><span className="small-pill">{level}</span><h2>{tFn('tryout.coming')}</h2><p>{locale === 'en' ? 'Practice packages for this level will be added later.' : locale === 'ja' ? 'この学年の練習パックは後日追加されます。' : locale === 'ar' ? 'ستُضاف حزم التدريب لهذه المرحلة لاحقًا.' : locale === 'ko' ? '이 단계의 연습 세트는 추후 추가됩니다.' : 'Paket latihan jenjang ini akan ditambahkan nanti.'}</p></article>)}<article className="package-card active-package card-surface"><span className="package-icon"><Brain size={21} /></span><span className="small-pill">{tFn('learn.utbkPrep')}</span><h2>{locale === 'en' ? 'General Reasoning · Sample Set' : locale === 'ja' ? '一般推理・サンプル' : locale === 'ar' ? 'الاستدلال العام · مجموعة نموذجية' : locale === 'ko' ? '일반 추론 · 예시 세트' : 'Penalaran Umum · Paket Contoh'}</h2><p>{tFn('tryout.questions')}: 10 · {tFn('tryout.duration')}: 20 {tFn('common.minutes')}</p><div className="package-actions"><button className="button button-primary" type="button" onClick={() => { submissionRef.current = false; setIndex(0); setResult(null); setResultSaved(null); setStage('test'); setSeconds(1200); setAnswers({}); }}>{tFn('tryout.start')}<ArrowRight size={16} /></button><button className="button button-ghost" type="button" onClick={download}><Download size={15} />{tFn('tryout.download')}</button></div></article></div><div className="tryout-disclaimer"><ShieldCheck size={16} />{tFn('tryout.disclaimer')}</div></div>;
  if (stage === 'submitting') return <div className="auth-loading-screen" role="status"><span className="small-spinner" />{tFn('common.saving')}</div>;
  if (stage === 'test') { const question = quizQuestions[index]; const mins = String(Math.floor(seconds / 60)).padStart(2, '0'); const secs = String(seconds % 60).padStart(2, '0'); return <div className="page-shell"><div className="tryout-test-header"><div><span className="mini-eyebrow">PENALARAN UMUM · {tFn('common.example')}</span><h1>{tFn('tryout.title')}</h1></div><span className="timer-chip warning"><Clock3 size={16} />{mins}:{secs}</span></div><div className="tryout-test-layout"><section className="tryout-question-card card-surface"><div className="quiz-progress-row"><span>{tFn('quiz.question')} {index + 1} / 10</span><div className="quiz-progress-track"><i style={{ width: `${((index + 1) / 10) * 100}%` }} /></div><button className="button button-primary button-small" type="button" onClick={submit}>{tFn('quiz.submit')}<Check size={14} /></button></div><h2>{question.question}</h2><div className="quiz-options">{question.options.map((option, optionIndex) => <button key={option} type="button" className={`quiz-option ${answers[index] === optionIndex ? 'chosen' : ''}`} onClick={() => setAnswers({ ...answers, [index]: optionIndex })}><span>{String.fromCharCode(65 + optionIndex)}</span>{option}{answers[index] === optionIndex && <Check size={17} />}</button>)}</div><div className="tryout-test-footer"><button className="button button-ghost" type="button" disabled={index === 0} onClick={() => setIndex((value) => value - 1)}><ArrowLeft size={15} />{tFn('common.back')}</button><button className="button button-primary" type="button" onClick={() => index < 9 ? setIndex((value) => value + 1) : submit()}>{index < 9 ? tFn('common.next') : tFn('quiz.submit')}<ArrowRight size={15} /></button></div></section><aside className="tryout-nav-card card-surface"><span className="mini-eyebrow">{tFn('tryout.questions')}</span><div className="question-nav-grid">{quizQuestions.map((_, qIndex) => <button type="button" key={qIndex} className={`${index === qIndex ? 'current' : ''} ${answers[qIndex] !== undefined ? 'answered' : ''}`} onClick={() => setIndex(qIndex)}>{qIndex + 1}</button>)}</div><div className="answered-count"><span className="answered-dot" />{Object.keys(answers).length} / 10 {locale === 'en' ? 'answered' : locale === 'ja' ? '回答済み' : locale === 'ar' ? 'تمت الإجابة' : locale === 'ko' ? '응답 완료' : 'terjawab'}</div><button className="button button-outline-purple button-wide" type="button" onClick={submit}>{tFn('quiz.submit')}<Check size={15} /></button></aside></div></div>; }
  return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE PRACTICE" title={tFn('tryout.title')} subtitle={locale === 'en' ? 'Your practice result and step-by-step explanations.' : locale === 'ja' ? '練習結果と解説です。' : locale === 'ar' ? 'نتيجة التدريب والشرح خطوة بخطوة.' : locale === 'ko' ? '연습 결과와 단계별 해설입니다.' : 'Hasil latihan dan pembahasan singkat tiap soal.'} /><section className="tryout-result-overview card-surface"><div className="score-disc"><strong>{result?.score || 0}</strong><small>/ 100</small></div><div className="result-overview-copy"><SampleBadge>{tFn('common.example')}</SampleBadge><h2>{result?.correct || 0} {tFn('quiz.correct')} · {result?.wrong || 0} {tFn('quiz.wrong')} · {result?.blank || 0} {tFn('tryout.blank')}</h2><p className={resultSaved ? 'form-success' : 'form-error'} role="status">{resultSaved ? tFn('tryout.savedToHistory') : tFn('auth.saveFailed')}</p><button className="button button-primary" type="button" onClick={() => navigate('tutor')}><MessageCircle size={15} />{tFn('learn.askBee')}</button></div></section><div className="section-heading discussion-heading"><div><span className="mini-eyebrow">{tFn('tryout.discussion')}</span><h2>{locale === 'en' ? 'Review each question' : locale === 'ja' ? '問題ごとの振り返り' : locale === 'ar' ? 'راجع كل سؤال' : locale === 'ko' ? '문제별로 복습하기' : 'Tinjau setiap soal'}</h2></div><button className="text-button" type="button" onClick={() => setShowDiscussion((value) => !value)}>{showDiscussion ? (locale === 'en' ? 'Hide' : locale === 'ja' ? '閉じる' : locale === 'ar' ? 'إخفاء' : locale === 'ko' ? '숨기기' : 'Sembunyikan') : tFn('common.viewAll')}<ChevronDown size={15} /></button></div>{showDiscussion && <div className="answer-review-grid">{quizQuestions.map((question, qIndex) => <article className="answer-review card-surface" key={question.question}><div className="review-question"><span>{qIndex + 1}</span><strong>{question.question}</strong></div><p className={answers[qIndex] === question.answer ? 'answer-correct' : 'answer-wrong'}>{answers[qIndex] === question.answer ? tFn('quiz.correct') : answers[qIndex] === undefined ? tFn('tryout.blank') : tFn('quiz.wrong')}: {question.options[question.answer]}</p><small>{question.explanation}</small></article>)}</div>}<div className="tryout-disclaimer"><ShieldCheck size={16} />{tFn('tryout.disclaimer')}</div><button className="button button-primary" type="button" onClick={() => setStage('intro')}>{tFn('games.playAgain')}<RotateCcw size={15} /></button></div>;
}

export function BookkeepingView({ user, updateUser, locale, tFn, notify }) {
  const [name, setName] = useState(''); const [amount, setAmount] = useState(''); const [type, setType] = useState('income'); const [date, setDate] = useState(localDateKey()); const [showForm, setShowForm] = useState(false); const [editingId, setEditingId] = useState(null);
  const actual = Array.isArray(user.transactions) ? user.transactions : []; const isSample = !actual.length; const entries = isSample ? sampleTransactions : actual;
  const income = entries.filter((item) => item.type === 'income').reduce((sum, item) => sum + Number(item.amount), 0); const expense = entries.filter((item) => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount), 0); const maxFlow = Math.max(income, expense, 1);
  const resetForm = () => { setName(''); setAmount(''); setType('income'); setDate(localDateKey()); setEditingId(null); setShowForm(false); };
  const add = async (event) => {
    event.preventDefault();
    const numericAmount = Number(amount);
    if (!name.trim() || name.trim().length > 140 || !Number.isFinite(numericAmount) || numericAmount <= 0 || !['income', 'expense'].includes(type)) return;
    const id = editingId || `tx-${globalThis.crypto?.randomUUID?.() || Date.now()}`;
    const transaction = { id, name: name.trim(), amount: numericAmount, type, date };
    const saved = await updateUser((profile) => {
      const transactions = Array.isArray(profile.transactions) ? profile.transactions : [];
      return { transactions: editingId ? transactions.map((item) => item.id === editingId ? transaction : item) : [...transactions, transaction] };
    });
    if (!saved) return;
    notify(tFn(editingId ? 'business.transactionUpdated' : 'business.transactionSaved'));
    resetForm();
  };
  const edit = (entry) => { setEditingId(entry.id); setName(entry.name); setAmount(String(entry.amount)); setType(entry.type); setDate(entry.date || localDateKey()); setShowForm(true); };
  const remove = (id) => updateUser((profile) => ({ transactions: (profile.transactions || []).filter((item) => item.id !== id) }));
  return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE BUSINESS SPACE" title={tFn('nav.bookkeeping')} subtitle={locale === 'en' ? 'A simple picture of money coming in and going out.' : locale === 'ja' ? 'お金の出入りをシンプルに記録します。' : locale === 'ar' ? 'سجل بسيط للأموال الداخلة والخارجة.' : locale === 'ko' ? '들어오고 나가는 돈을 간단히 기록하세요.' : 'Catat pemasukan dan pengeluaran usaha dengan sederhana.'} actions={<button className="button button-primary" type="button" onClick={() => { if (showForm) resetForm(); else setShowForm(true); }}><Plus size={16} />{tFn('business.addTransaction')}</button>} /><div className="business-metrics"><MetricCard icon={TrendingUp} label={tFn('business.income')} value={formatMoney(income, locale)} tone="mint" /><MetricCard icon={DollarSign} label={tFn('business.expense')} value={formatMoney(expense, locale)} tone="peach" /><MetricCard icon={PieChart} label={tFn('business.profit')} value={formatMoney(income - expense, locale)} detail={isSample ? tFn('common.example') : tFn('business.actualData')} tone="lavender" /></div>{showForm && <form className="transaction-form card-surface" onSubmit={add}><div className="form-row"><label className="field-label">{tFn('business.transactionName')}<input required maxLength={140} value={name} onChange={(event) => setName(event.target.value)} placeholder={locale === 'en' ? 'Product sale' : locale === 'ja' ? '商品の販売' : locale === 'ar' ? 'بيع منتج' : locale === 'ko' ? '제품 판매' : 'Penjualan produk'} /></label><label className="field-label">{tFn('business.amount')}<input required type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} /></label><label className="field-label">{tFn('business.type')}<select value={type} onChange={(event) => setType(event.target.value)}><option value="income">{tFn('business.income')}</option><option value="expense">{tFn('business.expense')}</option></select></label><label className="field-label">{tFn('planner.date')}<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label></div><div className="form-actions"><button className="button button-ghost" type="button" onClick={resetForm}>{tFn('common.cancel')}</button><button className="button button-primary" type="submit">{editingId ? tFn('common.edit') : tFn('common.save')}<Check size={15} /></button></div></form>}<div className="bookkeeping-layout"><section className="transactions-card card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{tFn('dashboard.recent')}</span><h2>{locale === 'en' ? 'Transactions' : locale === 'ja' ? '取引履歴' : locale === 'ar' ? 'المعاملات' : locale === 'ko' ? '거래 내역' : 'Daftar transaksi'}</h2></div>{isSample && <SampleBadge>{tFn('common.example')}</SampleBadge>}</div><div className="transaction-list">{entries.length ? entries.slice().reverse().map((entry) => <article className="transaction-row" key={entry.id}><span className={`transaction-icon ${entry.type}`}><DollarSign size={16} /></span><span className="transaction-copy"><strong>{entry.name}</strong><small>{entry.date}</small></span><strong className={entry.type === 'income' ? 'money-plus' : 'money-minus'}>{entry.type === 'income' ? '+' : '−'}{formatMoney(entry.amount, locale)}</strong>{!isSample && <div className="transaction-actions"><button type="button" className="icon-only-button" onClick={() => edit(entry)} aria-label={tFn('common.edit')}><Pencil size={14} /></button><button type="button" className="icon-only-button" onClick={() => remove(entry.id)} aria-label={tFn('common.delete')}><X size={14} /></button></div>}</article>) : <div className="empty-state"><span><FileText size={23} /></span><p>{locale === 'en' ? 'Add your first transaction to start the record.' : locale === 'ja' ? '最初の取引を追加しましょう。' : locale === 'ar' ? 'أضف أول معاملة لبدء السجل.' : locale === 'ko' ? '첫 거래를 추가해 기록을 시작하세요.' : 'Tambahkan transaksi pertamamu untuk mulai mencatat.'}</p></div>}</div></section><section className="cashflow-card card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{tFn('business.dashboard')}</span><h2>{locale === 'en' ? 'Cash flow' : locale === 'ja' ? 'キャッシュフロー' : locale === 'ar' ? 'التدفق النقدي' : locale === 'ko' ? '현금 흐름' : 'Arus kas'}</h2></div><BarChart3 size={20} /></div><div className="cashflow-bars"><div><span className="cashflow-label">{tFn('business.income')}</span><div className="cashflow-track"><i className="income-bar" style={{ width: `${Math.round((income / maxFlow) * 100)}%` }} /></div><strong>{formatMoney(income, locale)}</strong></div><div><span className="cashflow-label">{tFn('business.expense')}</span><div className="cashflow-track"><i className="expense-bar" style={{ width: `${Math.round((expense / maxFlow) * 100)}%` }} /></div><strong>{formatMoney(expense, locale)}</strong></div></div><p className="note-line"><CircleHelp size={14} />{locale === 'en' ? 'Simple illustration only; this is not accounting advice.' : locale === 'ja' ? '簡易的な例です。会計上の助言ではありません。' : locale === 'ar' ? 'مثال مبسط فقط، وليس نصيحة محاسبية.' : locale === 'ko' ? '간단한 예시이며 회계 조언이 아닙니다.' : 'Ilustrasi sederhana, bukan saran akuntansi.'}</p></section></div></div>;
}

export function HppView({ locale, tFn, preset }) {
  const [items, setItems] = useState(preset?.items?.length ? preset.items : [{ name: '', cost: 0 }]); const [labor, setLabor] = useState(preset?.labor || 0); const [other, setOther] = useState(preset?.other || 0); const [quantity, setQuantity] = useState(preset?.quantity || 1); const [margin, setMargin] = useState(preset?.margin || 30);
  useEffect(() => { if (preset?.items?.length) { setItems(preset.items); setLabor(preset.labor || 0); setOther(preset.other || 0); setQuantity(preset.quantity || 1); setMargin(preset.margin || 30); } }, [preset]);
  const rawTotal = items.reduce((sum, item) => sum + Number(item.cost || 0), 0); const totalCost = rawTotal + Number(labor || 0) + Number(other || 0); const unitCost = totalCost / Math.max(1, Number(quantity || 1)); const suggested = Math.ceil(unitCost * (1 + Number(margin || 0) / 100));
  const updateItem = (index, field, value) => setItems((previous) => previous.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: field === 'cost' ? Number(value) : value } : item));
  return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE BUSINESS SPACE" title={tFn('nav.hpp')} subtitle={locale === 'en' ? 'Estimate a simple cost per product before choosing a price.' : locale === 'ja' ? '価格を決める前に、製品1個あたりの費用を見積もります。' : locale === 'ar' ? 'قدّر تكلفة المنتج قبل اختيار السعر.' : locale === 'ko' ? '가격을 정하기 전에 제품당 비용을 계산해 보세요.' : 'Perkirakan biaya per produk sebelum menentukan harga.'} /><div className="hpp-layout"><section className="hpp-form card-surface"><div className="section-heading"><div><span className="mini-eyebrow">INPUT USAHA</span><h2>{locale === 'en' ? 'Production costs' : locale === 'ja' ? '製造コスト' : locale === 'ar' ? 'تكاليف الإنتاج' : locale === 'ko' ? '생산 비용' : 'Biaya produksi'}</h2></div><Calculator size={21} /></div><div className="ingredient-header"><strong>{tFn('business.raw')}</strong><strong>{tFn('business.amount')}</strong></div>{items.map((item, index) => <div className="ingredient-row" key={index}><input aria-label={tFn('business.raw')} value={item.name} onChange={(event) => updateItem(index, 'name', event.target.value)} placeholder={locale === 'en' ? `Material ${index + 1}` : locale === 'ja' ? `材料 ${index + 1}` : locale === 'ar' ? `المادة ${index + 1}` : locale === 'ko' ? `재료 ${index + 1}` : `Bahan ${index + 1}`} /><input aria-label={tFn('business.amount')} type="number" min="0" value={item.cost} onChange={(event) => updateItem(index, 'cost', event.target.value)} /><button className="icon-only-button" type="button" aria-label={tFn('common.delete')} onClick={() => setItems(items.length > 1 ? items.filter((_, itemIndex) => itemIndex !== index) : [{ name: '', cost: 0 }])}><X size={14} /></button></div>)}<button className="text-button add-ingredient" type="button" onClick={() => setItems([...items, { name: '', cost: 0 }])}><Plus size={15} />{locale === 'en' ? 'Add material' : locale === 'ja' ? '材料を追加' : locale === 'ar' ? 'إضافة مادة' : locale === 'ko' ? '재료 추가' : 'Tambah bahan'}</button><div className="form-row"><label className="field-label">{tFn('business.labor')}<input type="number" min="0" value={labor} onChange={(event) => setLabor(Number(event.target.value))} /></label><label className="field-label">{tFn('business.other')}<input type="number" min="0" value={other} onChange={(event) => setOther(Number(event.target.value))} /></label></div><div className="form-row"><label className="field-label">{tFn('business.quantity')}<input type="number" min="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label><label className="field-label">{tFn('business.margin')}<input type="number" min="0" value={margin} onChange={(event) => setMargin(event.target.value)} /></label></div></section><aside className="hpp-result-card"><div className="hpp-result-top"><span className="hpp-result-icon"><Calculator size={20} /></span><span>{tFn('common.example')}</span></div><div className="hpp-result-line"><span>{tFn('business.totalRaw')}</span><strong>{formatMoney(rawTotal, locale)}</strong></div><div className="hpp-result-line"><span>{tFn('business.totalCost')}</span><strong>{formatMoney(totalCost, locale)}</strong></div><div className="hpp-main-result"><small>{tFn('business.hppUnit')}</small><strong>{formatMoney(unitCost, locale)}</strong><span>÷ {Math.max(1, Number(quantity || 1))} {locale === 'en' ? 'products' : locale === 'ja' ? '個' : locale === 'ar' ? 'منتج' : locale === 'ko' ? '개 제품' : 'produk'}</span></div><div className="hpp-price-recommend"><span>{tFn('business.suggestedPrice')}</span><strong>{formatMoney(suggested, locale)}</strong><small>+{margin}% {tFn('business.margin')}</small></div><div className="hpp-formula"><span>{tFn('business.formula')}</span><p>({tFn('business.raw')} + {tFn('business.labor')} + {tFn('business.other')}) ÷ {tFn('business.quantity')} × (1 + {tFn('business.margin')}/100)</p></div></aside></div><p className="business-data-note"><CircleHelp size={14} />{tFn('common.demoData')}</p></div>;
}

const localBusinessName = (name, locale) => localizeData(name, locale);
const IDEA_COPY = {
  id: {
    plan: 'Rencana usaha awal', costs: 'Contoh biaya langsung', steps: 'Cara menjalankan', starting: 'Langkah memulai', tips: 'Tips praktis',
    noIdeasTitle: 'Tidak ada ide pada rentang modal ini', noIdeasMessage: 'Ubah rentang modal atau pilih Semua untuk melihat contoh ide yang tersedia.',
  },
  en: {
    plan: 'Starter business outline', costs: 'Example direct costs', steps: 'How it works', starting: 'First steps', tips: 'Practical tips',
    noIdeasTitle: 'No ideas in this capital range', noIdeasMessage: 'Change the capital range or choose All to see the available examples.',
  },
  ja: {
    plan: '事業の始め方', costs: '直接費用の例', steps: '進め方', starting: '最初のステップ', tips: '実践のヒント',
    noIdeasTitle: 'この資本金の範囲にアイデアはありません', noIdeasMessage: '範囲を変更するか、「すべて」を選んで利用可能な例を表示してください。',
  },
  ar: {
    plan: 'خطة أولية للمشروع', costs: 'أمثلة على التكاليف المباشرة', steps: 'طريقة العمل', starting: 'الخطوات الأولى', tips: 'نصائح عملية',
    noIdeasTitle: 'لا توجد أفكار ضمن هذا النطاق المالي', noIdeasMessage: 'غيّر النطاق أو اختر «الكل» لعرض الأمثلة المتاحة.',
  },
  ms: {
    plan: 'Rangka awal perniagaan', costs: 'Contoh kos langsung', steps: 'Cara menjalankan', starting: 'Langkah pertama', tips: 'Tip praktikal',
    noIdeasTitle: 'Tiada idea dalam julat modal ini', noIdeasMessage: 'Ubah julat modal atau pilih Semua untuk melihat contoh yang tersedia.',
  },
  ko: {
    plan: '사업 시작 개요', costs: '직접 비용 예시', steps: '진행 방법', starting: '첫 단계', tips: '실용적인 팁',
    noIdeasTitle: '이 자본 범위에 해당하는 아이디어가 없습니다', noIdeasMessage: '자본 범위를 바꾸거나 전체를 선택해 이용 가능한 예시를 확인하세요.',
  },
};

function LegacyIdeasView({ user, updateUser, locale, tFn, onUseHpp, onRecord }) {
  const [step, setStep] = useState(0);
  const [category, setCategory] = useState(user.lastBusinessType || '');
  const [subcategory, setSubcategory] = useState('');
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [capitalFilter, setCapitalFilter] = useState('all');
  const copy = IDEA_COPY[locale] || IDEA_COPY.id;

  const goBack = () => {
    if (step === 3) { setStep(2); setSelectedIdea(null); }
    else if (step === 2) { setStep(1); setSubcategory(''); }
    else if (step === 1) { setStep(0); setCategory(''); }
  };
  const chooseCategory = async (item) => {
    if (!await updateUser({ lastBusinessType: item.name })) return;
    setCategory(item.name);
    setSubcategory('');
    setSelectedIdea(null);
    setCapitalFilter('all');
    setStep(1);
  };
  const ideas = businessIdeas.filter((idea) => idea.category === category && idea.sub === subcategory);
  const filtered = ideas.filter((idea) => capitalFilter === 'all'
    || capitalFilter === 'low' && idea.capital < 500000
    || capitalFilter === 'mid' && idea.capital >= 500000 && idea.capital <= 1000000
    || capitalFilter === 'high' && idea.capital > 1000000);
  const saved = user.favorites || [];
  const toggleFavorite = (idea) => updateUser((profile) => {
    const favorites = Array.isArray(profile.favorites) ? profile.favorites : [];
    return { favorites: favorites.includes(idea.name) ? favorites.filter((name) => name !== idea.name) : [...favorites, idea.name] };
  });
  const breadcrumbItems = [
    tFn('nav.ideas'), category && localBusinessName(category, locale),
    subcategory && localBusinessName(subcategory, locale), selectedIdea && localBusinessName(selectedIdea.name, locale),
  ];

  if (step === 0) return <div className="page-shell">
    <PageHeading eyebrow="LEARNYBEE BUSINESS SPACE" title={tFn('business.ideas')} subtitle={locale === 'en' ? 'Browse business paths by the kind of work you enjoy.' : locale === 'ja' ? '興味のある分野からビジネスのアイデアを探します。' : locale === 'ar' ? 'استكشف الأفكار حسب نوع العمل الذي تفضّله.' : locale === 'ko' ? '관심 있는 분야별로 사업 아이디어를 살펴보세요.' : 'Jelajahi peluang usaha berdasarkan jenis yang kamu minati.'} />
    <div className="idea-category-grid">{businessCategories.map((item) => <button className="idea-category-card card-surface" key={item.name} type="button" onClick={() => chooseCategory(item)}><span>{item.icon}</span><strong>{localBusinessName(item.name, locale)}</strong><small>{item.subs.length} {locale === 'en' ? 'categories' : locale === 'ja' ? 'カテゴリ' : locale === 'ar' ? 'فئات' : locale === 'ko' ? '개 카테고리' : 'subkategori'}</small><ArrowRight size={16} /></button>)}</div>
    <p className="business-data-note"><CircleHelp size={14} />{tFn('business.ideaNote')}</p>
  </div>;

  if (step === 1) {
    const chosen = businessCategories.find((item) => item.name === category);
    return <div className="page-shell">
      <Breadcrumb items={breadcrumbItems.slice(0, 2)} onBack={goBack} tFn={tFn} />
      <PageHeading eyebrow="LEARNYBEE BUSINESS SPACE" title={localBusinessName(category, locale)} subtitle={locale === 'en' ? 'Choose a subcategory to explore.' : locale === 'ja' ? 'サブカテゴリを選んでください。' : locale === 'ar' ? 'اختر فئة فرعية للاستكشاف.' : locale === 'ko' ? '살펴볼 하위 카테고리를 선택하세요.' : 'Pilih subkategori untuk dijelajahi.'} />
      <div className="subcategory-grid">{chosen?.subs.map((sub, index) => <button type="button" className="subcategory-card card-surface" key={sub} onClick={() => { setSubcategory(sub); setCapitalFilter('all'); setStep(2); }}><span className={`subcat-symbol tone-${index % 5}`}>{chosen.icon}</span><strong>{localBusinessName(sub, locale)}</strong><ChevronRight size={16} /></button>)}</div>
    </div>;
  }

  if (step === 2) return <div className="page-shell">
    <Breadcrumb items={breadcrumbItems.slice(0, 3)} onBack={goBack} tFn={tFn} />
    <PageHeading eyebrow="LEARNYBEE BUSINESS SPACE" title={localBusinessName(subcategory, locale)} subtitle={locale === 'en' ? 'Practical example ideas with estimated capital and difficulty.' : locale === 'ja' ? '必要資金と難易度の目安を示す実践的なアイデア例です。' : locale === 'ar' ? 'أفكار عملية توضيحية مع رأس مال وصعوبة تقديريين.' : locale === 'ko' ? '예상 자본과 난이도가 표시된 실용적인 아이디어 예시입니다.' : 'Contoh ide praktis dengan perkiraan modal dan tingkat kesulitan.'} />
    <div className="capital-filter"><span>{tFn('business.ideaFilter')}</span>{[['all', tFn('business.filterAll')], ['low', tFn('business.filterLow')], ['mid', tFn('business.filterMid')], ['high', tFn('business.filterHigh')]].map(([key, label]) => <button type="button" className={capitalFilter === key ? 'active' : ''} key={key} onClick={() => setCapitalFilter(key)}>{label}</button>)}</div>
    {filtered.length ? <div className="business-idea-grid">{filtered.map((idea) => <article className="business-idea-card card-surface" key={idea.name}>
      <div className="idea-card-top"><span className="idea-emoji">{idea.icon}</span><button className={`favorite-button ${saved.includes(idea.name) ? 'saved' : ''}`} type="button" aria-label={tFn('business.saveIdea')} onClick={() => toggleFavorite(idea)}><Heart size={17} fill={saved.includes(idea.name) ? 'currentColor' : 'none'} /></button></div>
      <h2>{localBusinessName(idea.name, locale)}</h2><p>{idea.desc}</p>
      <div className="idea-facts"><span><small>{tFn('business.capital')}</small><strong>{formatMoney(idea.capital, locale)}</strong></span><span><small>{tFn('business.marginRange')}</small><strong>{idea.margin}</strong></span></div>
      <div className="idea-card-bottom"><span className="difficulty-chip">{idea.difficulty === 'Pemula' ? tFn('business.beginner') : idea.difficulty === 'Menengah' ? tFn('business.intermediate') : tFn('business.advanced')}</span><button type="button" className="text-button" onClick={() => { setSelectedIdea(idea); setStep(3); }}>{tFn('business.details')}<ArrowRight size={14} /></button></div>
    </article>)}</div> : <div className="idea-empty-state card-surface"><span className="idea-empty-icon"><CircleHelp size={22} /></span><h2>{copy.noIdeasTitle}</h2><p>{copy.noIdeasMessage}</p><button type="button" className="button button-ghost button-small" onClick={() => setCapitalFilter('all')}>{tFn('business.filterAll')}</button></div>}
    <p className="business-data-note"><CircleHelp size={14} />{tFn('business.ideaNote')}</p>
  </div>;

  if (step === 3 && selectedIdea) {
    const idea = selectedIdea;
    return <div className="page-shell">
      <Breadcrumb items={breadcrumbItems} onBack={goBack} tFn={tFn} />
      <PageHeading eyebrow="LEARNYBEE BUSINESS SPACE" title={localBusinessName(idea.name, locale)} subtitle={idea.desc} actions={<button className={`button ${saved.includes(idea.name) ? 'button-primary' : 'button-ghost'} button-small`} type="button" onClick={() => toggleFavorite(idea)}><Heart size={15} fill={saved.includes(idea.name) ? 'currentColor' : 'none'} />{saved.includes(idea.name) ? tFn('business.saved') : tFn('business.saveIdea')}</button>} />
      <div className="idea-detail-layout"><div className="idea-detail-main"><section className="idea-recipe-card card-surface">
        <div className="idea-detail-heading"><span className="idea-emoji big">{idea.icon}</span><div><span className="mini-eyebrow">{localBusinessName(category, locale)} · {localBusinessName(subcategory, locale)}</span><h2>{copy.plan}</h2></div></div>
        <h3>{copy.costs}</h3><ul className="ingredient-list">{idea.costItems.map((item) => <li key={item.name}><span>{item.name}</span><strong>{formatMoney(item.cost, locale)}</strong></li>)}</ul>
        <h3>{copy.steps}</h3><ol className="recipe-steps">{idea.steps.map((stepText) => <li key={stepText}>{stepText}</li>)}</ol>
        <h3>{copy.starting}</h3><ul className="lesson-recap">{idea.starting.map((item) => <li key={item}>{item}</li>)}</ul>
        <h3>{copy.tips}</h3><ul className="lesson-recap">{idea.tips.map((item) => <li key={item}>{item}</li>)}</ul>
      </section></div><aside className="idea-detail-aside"><div className="idea-budget-card"><span className="mini-eyebrow">{tFn('common.example')}</span><h3>{tFn('business.capital')}</h3><strong>{formatMoney(idea.capital, locale)}</strong><div className="idea-budget-meta"><span>{tFn('business.marginRange')}<b>{idea.margin}</b></span><span>{tFn('business.difficulty')}<b>{idea.difficulty === 'Pemula' ? tFn('business.beginner') : idea.difficulty === 'Menantang' ? tFn('business.advanced') : tFn('business.intermediate')}</b></span></div><button className="button button-white button-wide" type="button" onClick={() => onUseHpp({ items: idea.costItems, labor: 50000, other: 25000, quantity: idea.costQuantity || 20, margin: 30 })}><Calculator size={16} />{tFn('business.calculate')}</button><button className="button button-translucent button-wide" type="button" onClick={() => onRecord({ name: `${locale === 'en' ? 'Sample startup capital' : locale === 'ja' ? '開業資金の例' : locale === 'ar' ? 'رأس مال بدء توضيحي' : locale === 'ko' ? '예시 초기 자본' : 'Modal awal contoh'} · ${idea.name}`, amount: idea.capital })}><FileText size={16} />{tFn('business.record')}</button></div><div className="idea-disclaimer"><ShieldCheck size={16} />{tFn('business.ideaNote')}</div></aside></div>
    </div>;
  }
  return null;
}

export function MarketingView({ user, locale, tFn, navigate }) {
  const [tab, setTab] = useState('digital');
  const contextIdea = businessIdeas.find((idea) => idea.id === user?.lastBusinessIdea);
  const tabs = [['digital', tFn('business.marketing')], ['promotion', locale === 'en' ? 'Promotion strategy' : locale === 'ja' ? '販促戦略' : locale === 'ar' ? 'استراتيجية الترويج' : locale === 'ko' ? '홍보 전략' : 'Strategi promosi'], ['growth', locale === 'en' ? 'Business growth' : locale === 'ja' ? '事業の成長' : locale === 'ar' ? 'تطوير الأعمال' : locale === 'ko' ? '사업 성장' : 'Pengembangan usaha']];
  const content = {
    digital: [locale === 'en' ? 'Build a useful, consistent social presence' : locale === 'ja' ? '役立つ情報を継続的に発信する' : locale === 'ar' ? 'أنشئ حضورًا مفيدًا ومتسقًا على الشبكات' : locale === 'ko' ? '유용하고 꾸준한 소셜 콘텐츠 만들기' : 'Bangun konten sosial yang bermanfaat dan konsisten', locale === 'en' ? 'Use customer questions as content ideas' : locale === 'ja' ? 'お客様の質問をコンテンツのヒントにする' : locale === 'ar' ? 'استخدم أسئلة العملاء كأفكار للمحتوى' : locale === 'ko' ? '고객 질문을 콘텐츠 아이디어로 활용하기' : 'Gunakan pertanyaan pelanggan sebagai ide konten', locale === 'en' ? 'Track simple metrics like saves and enquiries' : locale === 'ja' ? '保存数や問い合わせなどの指標を確認する' : locale === 'ar' ? 'تابع مؤشرات بسيطة مثل الحفظ والاستفسارات' : locale === 'ko' ? '저장 수와 문의 같은 간단한 지표 확인하기' : 'Pantau metrik sederhana seperti simpan dan pertanyaan'],
    promotion: [locale === 'en' ? 'Make the offer and price easy to understand' : locale === 'ja' ? '特典と価格を分かりやすく伝える' : locale === 'ar' ? 'اجعل العرض والسعر واضحين' : locale === 'ko' ? '혜택과 가격을 이해하기 쉽게 안내하기' : 'Buat penawaran dan harga mudah dipahami', locale === 'en' ? 'Invite feedback without buying fake reviews' : locale === 'ja' ? '偽のレビューを買わず、感想をお願いする' : locale === 'ar' ? 'اطلب الملاحظات دون شراء تقييمات مزيفة' : locale === 'ko' ? '가짜 리뷰를 구매하지 말고 의견을 요청하기' : 'Minta masukan tanpa membeli ulasan palsu', locale === 'en' ? 'Try a small campaign and review the result' : locale === 'ja' ? '小さな企画を試し、結果を振り返る' : locale === 'ar' ? 'جرّب حملة صغيرة وراجع نتيجتها' : locale === 'ko' ? '작은 캠페인을 시험하고 결과를 검토하기' : 'Uji promosi kecil dan tinjau hasilnya'],
    growth: [locale === 'en' ? 'Know your repeat customers and their needs' : locale === 'ja' ? 'リピーターとニーズを知る' : locale === 'ar' ? 'تعرّف على العملاء المتكررين واحتياجاتهم' : locale === 'ko' ? '재구매 고객과 필요를 파악하기' : 'Kenali pelanggan berulang dan kebutuhannya', locale === 'en' ? 'Improve one process before adding more products' : locale === 'ja' ? '商品を増やす前に一つの工程を改善する' : locale === 'ar' ? 'حسّن عملية واحدة قبل إضافة منتجات أخرى' : locale === 'ko' ? '상품을 늘리기 전에 한 가지 과정을 개선하기' : 'Perbaiki satu proses sebelum menambah produk', locale === 'en' ? 'Review cash flow and unit costs regularly' : locale === 'ja' ? '資金繰りと単位原価を定期的に確認する' : locale === 'ar' ? 'راجع التدفق النقدي وتكلفة الوحدة بانتظام' : locale === 'ko' ? '현금 흐름과 단위 원가를 정기적으로 확인하기' : 'Tinjau arus kas dan biaya satuan secara berkala'],
  };
  return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE BUSINESS SPACE" title={tFn('nav.marketing')} subtitle={locale === 'en' ? 'Practical ideas for thoughtful, honest marketing.' : locale === 'ja' ? '誠実で実践的なマーケティングのヒント。' : locale === 'ar' ? 'أفكار عملية لتسويق مسؤول وصادق.' : locale === 'ko' ? '정직하고 실용적인 마케팅 아이디어입니다.' : 'Ide praktis untuk pemasaran yang jujur dan terarah.'} />{contextIdea && <section className="marketing-idea-context card-surface"><span className="mini-eyebrow">{locale === 'en' ? 'STRATEGY CONTEXT' : 'KONTEKS STRATEGI'}</span><h2>{localizeData(contextIdea.name, locale)}</h2><p><strong>{locale === 'en' ? 'Target' : 'Target'}:</strong> {contextIdea.targetMarket}</p><p><strong>{locale === 'en' ? 'Need' : 'Kebutuhan'}:</strong> {contextIdea.consumerProblem}</p><button type="button" className="text-button" onClick={() => navigate('ideas')}>{tFn('nav.ideas')}<ArrowRight size={14} /></button></section>}<div className="marketing-tabs">{tabs.map(([id, title]) => <button type="button" key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{title}</button>)}</div><div className="marketing-grid">{content[tab].map((item, index) => <article className="marketing-card card-surface" key={item}><span className={`marketing-number tone-${index}`}>0{index + 1}</span><span className="marketing-icon">{index === 0 ? <Lightbulb size={21} /> : index === 1 ? <Users size={21} /> : <TrendingUp size={21} />}</span><h2>{item}</h2><p>{locale === 'en' ? 'Start with a small, measurable experiment that fits your customers and resources.' : locale === 'ja' ? 'お客様と利用できる資源に合った、小さく測定可能な試みから始めましょう。' : locale === 'ar' ? 'ابدأ بتجربة صغيرة قابلة للقياس تناسب عملاءك ومواردك.' : locale === 'ko' ? '고객과 자원에 맞는 작고 측정 가능한 실험부터 시작하세요.' : 'Mulai dari percobaan kecil yang terukur dan sesuai pelanggan serta sumber dayamu.'}</p><span className="marketing-footer">{tFn('common.example')}</span></article>)}</div><div className="marketing-action card-surface"><div><span className="mini-eyebrow">NEXT STEP</span><h2>{locale === 'en' ? 'Turn your idea into a cost estimate.' : locale === 'ja' ? 'アイデアを原価の見積もりに。' : locale === 'ar' ? 'حوّل فكرتك إلى تقدير للتكلفة.' : locale === 'ko' ? '아이디어를 원가 예상으로 바꿔보세요.' : 'Ubah ide menjadi perkiraan biaya.'}</h2></div><button className="button button-primary" type="button" onClick={() => navigate('hpp')}>{tFn('nav.hpp')}<ArrowRight size={16} /></button></div></div>;
}

const localMajor = (name, locale) => localizeData(name, locale);
const caseTitle = (index, locale) => ACADEMY_TITLES[locale]?.[index] || ACADEMY_TITLES.id[index];

function LegacyAcademyView({ user, updateUser, locale, tFn, selection, setSelection, navigate }) {
  const [tab, setTab] = useState('case'); const [translated, setTranslated] = useState(false); const [saveMessage, setSaveMessage] = useState(''); const [saving, setSaving] = useState(false); const [studentNote, setStudentNote] = useState('');
  const isBusiness = user.mode === 'umkm'; const tabLabel = isBusiness ? tFn('academy.apply') : tFn('academy.learn');
  const chapterIndex = selection === null || selection === undefined ? null : Number(selection);
  const academyData = user.academyData && typeof user.academyData === 'object' && !Array.isArray(user.academyData) ? user.academyData : {};
  const modeData = academyData[user.mode] && typeof academyData[user.mode] === 'object' && !Array.isArray(academyData[user.mode]) ? academyData[user.mode] : {};
  const chapterData = chapterIndex === null ? {} : modeData[String(chapterIndex)] || {};
  useEffect(() => { setTab('case'); setTranslated(false); setSaveMessage(''); setStudentNote(String(chapterData.note || '')); }, [selection, locale, user.mode]);
  useEffect(() => {
    if (chapterIndex !== null && !academyChapters[chapterIndex]) setSelection(null);
  }, [chapterIndex, setSelection]);
  const saveChapterData = async (patch) => {
    if (chapterIndex === null || !academyChapters[chapterIndex]) return false;
    setSaveMessage('');
    setSaving(true);
    try {
      const saved = await updateUser((profile) => {
        const currentData = profile.academyData && typeof profile.academyData === 'object' && !Array.isArray(profile.academyData) ? profile.academyData : {};
        const mode = profile.mode === 'umkm' ? 'umkm' : 'student';
        const currentModeData = currentData[mode] && typeof currentData[mode] === 'object' && !Array.isArray(currentData[mode]) ? currentData[mode] : {};
        const currentChapter = currentModeData[String(chapterIndex)] && typeof currentModeData[String(chapterIndex)] === 'object' ? currentModeData[String(chapterIndex)] : {};
        return { academyData: { ...currentData, [mode]: { ...currentModeData, [String(chapterIndex)]: { ...currentChapter, ...patch } } } };
      });
      setSaveMessage(saved ? tFn('account.savedCloud') : tFn('auth.saveFailed'));
      return saved;
    } catch {
      setSaveMessage(tFn('auth.saveFailed'));
      return false;
    } finally {
      setSaving(false);
    }
  };
  if (selection === null || selection === undefined) return <div className="page-shell"><PageHeading eyebrow="LEARNYBEE BUSINESS ACADEMY" title={tFn('academy.title')} subtitle={tFn('academy.subtitle')} /><div className="academy-intro card-surface"><div className="academy-intro-icon"><BriefcaseBusiness size={23} /></div><p>{locale === 'en' ? 'Explore each chapter through an illustrative LearnyBee case study and a mode-specific activity.' : locale === 'ja' ? 'LearnyBeeの事例と、モードに合わせた活動を通して各章を学びます。' : locale === 'ar' ? 'استكشف كل فصل من خلال حالة توضيحية ونشاط يناسب وضعك.' : locale === 'ko' ? 'LearnyBee 사례와 모드별 활동을 통해 각 장을 살펴보세요.' : 'Jelajahi setiap bab melalui studi kasus ilustratif dan aktivitas sesuai mode.'}<SampleBadge>{tFn('academy.caseLabel')}</SampleBadge></p></div><div className="academy-grid">{academyChapters.map((chapter, index) => <button type="button" className="academy-card card-surface" key={chapter.week} onClick={() => { setSelection(index); setTab('case'); }}><span className="academy-chapter-label">BAB {String(chapter.week).padStart(2, '0')}<i>{tFn('academy.rps')} {chapter.week}</i></span><span className="academy-card-icon">{index < 6 ? <BookOpen size={20} /> : <BriefcaseBusiness size={20} />}</span><strong>{caseTitle(index, locale)}</strong><span className="academy-card-bottom"><small>{tFn('academy.case')}</small><ArrowRight size={15} /></span></button>)}</div></div>;
  const chapter = chapterIndex === null ? null : academyChapters[chapterIndex];
  if (!chapter) return null;
  const back = () => { setSelection(null); setTab('case'); };
  const translationKey = tab === 'case' ? 'case' : isBusiness ? 'apply' : 'learn';
  const pageContent = translated ? LONG_SAMPLE[locale]?.[translationKey] || LONG_SAMPLE.en[translationKey] : tab === 'case' ? chapter.case : isBusiness ? chapter.apply : chapter.learn;
  return <div className="page-shell"><div className="academy-detail-top"><button className="back-link" type="button" onClick={back}><ArrowLeft size={16} className="directional-icon" />{tFn('common.back')}</button><span className="rps-badge">{tFn('academy.rps')} {chapter.week}</span></div><PageHeading eyebrow={`BUSINESS ACADEMY · BAB ${String(chapter.week).padStart(2, '0')}`} title={caseTitle(chapterIndex, locale)} subtitle={tFn('academy.caseLabel')} actions={<TranslationButton translated={translated} onChange={setTranslated} tFn={tFn} />} />{translated && <p className="translation-local-note">{tFn('language.demo')}</p>}<div className="academy-tabs"><button type="button" className={tab === 'case' ? 'active' : ''} onClick={() => { setTab('case'); setTranslated(false); }}><BriefcaseBusiness size={16} />{tFn('academy.case')}</button><button type="button" className={tab === 'activity' ? 'active' : ''} onClick={() => { setTab('activity'); setTranslated(false); }}><Lightbulb size={16} />{tabLabel}</button></div><div className="academy-detail-grid"><div className="academy-content card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{tab === 'case' ? tFn('academy.case') : tabLabel}</span><h2>{tab === 'case' ? (locale === 'en' ? 'Illustrative case study' : locale === 'ja' ? 'ケーススタディ例' : locale === 'ar' ? 'دراسة حالة توضيحية' : locale === 'ko' ? '사례 연구 예시' : 'Studi kasus ilustratif') : tabLabel}</h2></div><span className="week-number">{String(chapter.week).padStart(2, '0')}</span></div><p className="academy-copy">{pageContent}</p>{translated && <div className="translation-label"><Languages size={14} />{locale === 'en' ? 'Local translated preview' : locale === 'ja' ? 'ローカル翻訳プレビュー' : locale === 'ar' ? 'معاينة ترجمة محلية' : locale === 'ko' ? '로컬 번역 미리보기' : 'Pratinjau terjemahan lokal'}</div>}{tab === 'activity' && !isBusiness && <div className="academy-student-activity"><h3>{locale === 'en' ? 'Try it yourself' : locale === 'ja' ? '自分で試す' : locale === 'ar' ? 'جرّب بنفسك' : locale === 'ko' ? '직접 해보기' : 'Coba kerjakan'}</h3><p>{locale === 'en' ? 'Write one sentence that connects this concept to an everyday decision.' : locale === 'ja' ? 'この概念を日常の判断につなげる一文を書きましょう。' : locale === 'ar' ? 'اكتب جملة تربط المفهوم بقرار يومي.' : locale === 'ko' ? '이 개념을 일상적인 결정과 연결하는 문장을 적어보세요.' : 'Tulis satu kalimat yang menghubungkan konsep ini dengan keputusan sehari-hari.'}</p><textarea rows="3" value={studentNote} onChange={(event) => setStudentNote(event.target.value)} placeholder={locale === 'en' ? 'Your own example…' : locale === 'ja' ? '自分の例…' : locale === 'ar' ? 'مثالك…' : locale === 'ko' ? '나만의 예시…' : 'Contoh versimu…'} /><div className="academy-save-control"><button className="button button-primary button-small" type="button" disabled={saving} onClick={() => saveChapterData({ note: studentNote })}>{saving ? tFn('common.saving') : tFn('common.save')}<Check size={14} /></button>{saveMessage && <p className={saveMessage === tFn('account.savedCloud') ? 'form-success' : 'form-error'} role="status">{saveMessage}</p>}</div><MiniAcademyQuiz locale={locale} chapter={chapterIndex} tFn={tFn} initialAnswers={chapterData.quizAnswers || {}} initialChecked={Boolean(chapterData.quizCompleted)} onSubmit={(answers) => saveChapterData({ quizAnswers: answers, quizCompleted: true })} /></div>}{tab === 'activity' && isBusiness && <AcademyBusinessTool key={`${user.mode}-${chapterIndex}`} chapterIndex={chapterIndex} locale={locale} tFn={tFn} navigate={navigate} initialValues={chapterData.values || {}} onSave={(values) => saveChapterData({ values })} saving={saving} saveMessage={saveMessage} />}</div><aside className="academy-summary-card"><span className="summary-bulb"><Sparkles size={20} /></span><span className="mini-eyebrow">{tFn('academy.summary')}</span><h3>{caseTitle(chapterIndex, locale)}</h3><ul>{chapter.summary.map((point, index) => <li key={index}><span>{index + 1}</span>{translated ? LONG_SAMPLE[locale]?.learn || point : point}</li>)}</ul><div className="summary-rps"><span>{tFn('academy.rps')}</span><strong>{chapter.week}</strong></div></aside></div></div>;
}

function MiniAcademyQuiz({ locale, chapter, tFn, initialAnswers = {}, initialChecked = false, onSubmit }) {
  const [answers, setAnswers] = useState(() => ({ ...initialAnswers })); const [checked, setChecked] = useState(initialChecked); const [saving, setSaving] = useState(false);
  const prompts = locale === 'en' ? ['Which choice best applies the main idea?', 'What should be checked before acting?', 'Why is this concept useful?'] : locale === 'ja' ? ['中心となる考えを最もよく活用する選択は？', '実行する前に何を確認しますか？', 'この概念はなぜ役立ちますか？'] : locale === 'ar' ? ['أي خيار يطبّق الفكرة الأساسية؟', 'ما الذي ينبغي التحقق منه قبل التنفيذ؟', 'لماذا يفيد هذا المفهوم؟'] : locale === 'ko' ? ['핵심 개념을 가장 잘 적용한 선택은?', '실행 전에 무엇을 확인해야 하나요?', '이 개념은 왜 유용한가요?'] : ['Pilihan mana yang paling sesuai menerapkan ide utama?', 'Apa yang sebaiknya diperiksa sebelum bertindak?', 'Mengapa konsep ini berguna?'];
  const options = locale === 'en' ? ['Use evidence and context', 'Make a guess only', 'Ignore the result'] : locale === 'ja' ? ['根拠と状況を使う', '推測だけで決める', '結果を無視する'] : locale === 'ar' ? ['استخدم الأدلة والسياق', 'اعتمد على التخمين فقط', 'تجاهل النتيجة'] : locale === 'ko' ? ['근거와 상황을 함께 보기', '추측만으로 결정하기', '결과 무시하기'] : ['Gunakan bukti dan konteks', 'Tebak saja', 'Abaikan hasilnya'];
  const submit = async () => {
    if (checked || saving || Object.keys(answers).length < prompts.length) return;
    setSaving(true);
    try { if (await onSubmit(answers)) setChecked(true); }
    finally { setSaving(false); }
  };
  return <div className="academy-mini-quiz"><div className="section-heading"><h3>{tFn('academy.quiz')} · 3</h3><span className="small-pill">BAB {chapter + 1}</span></div>{prompts.map((prompt, index) => <div className="academy-quiz-question" key={prompt}><strong>{index + 1}. {prompt}</strong><div>{options.map((option) => <button type="button" key={option} className={answers[index] === option ? 'chosen' : ''} onClick={() => setAnswers((previous) => ({ ...previous, [index]: option }))}>{option}</button>)}</div></div>)}<button className="button button-primary button-small" type="button" onClick={submit} disabled={checked || saving || Object.keys(answers).length < prompts.length}>{saving ? tFn('common.saving') : checked ? tFn('common.finish') : tFn('quiz.submit')}<Check size={14} /></button>{checked && <p className="mini-feedback">{locale === 'en' ? 'Nice practice. Review the three key points above and try explaining them in your own words.' : locale === 'ja' ? 'よく練習できました。上の要点を見直し、自分の言葉で説明してみましょう。' : locale === 'ar' ? 'تدريب جيد. راجع النقاط الثلاث وحاول شرحها بكلماتك.' : locale === 'ko' ? '잘 연습했어요. 위의 핵심 내용을 복습하고 자신의 말로 설명해 보세요.' : 'Latihan yang baik. Tinjau tiga poin di atas dan coba jelaskan dengan bahasamu sendiri.'}</p>}</div>;
}

function AcademyBusinessTool({ chapterIndex, locale, tFn, navigate, initialValues, onSave, saving, saveMessage }) {
  const [values, setValues] = useState(() => ({ ...initialValues }));
  const [showResult, setShowResult] = useState(false);
  const label = (id, fallback) => values[id] || fallback;
  const update = (id, value) => setValues((current) => ({ ...current, [id]: value }));
  const save = async () => {
    if (saving) return;
    setShowResult(false);
    if (await onSave(values)) setShowResult(true);
  };
  const saveControl = <div className="academy-save-control">
    <button type="button" className="button button-primary button-small" onClick={save} disabled={saving}>
      {saving ? tFn('common.saving') : tFn('common.save')}<Check size={14} />
    </button>
    {saveMessage && <p className={saveMessage === tFn('account.savedCloud') ? 'form-success' : 'form-error'} role="status">{saveMessage}</p>}
  </div>;

  if (chapterIndex === 0) return <div className="academy-tool"><h3>Profil Usahaku</h3><div className="form-row">
    <label className="field-label">Nama usaha<input value={values.name || ''} onChange={(event) => update('name', event.target.value)} placeholder="Contoh: Dapur Nesa" /></label>
    <label className="field-label">Produk<input value={values.product || ''} onChange={(event) => update('product', event.target.value)} placeholder="Produk atau jasa" /></label>
  </div><label className="field-label">Tujuan<textarea rows="2" value={values.goal || ''} onChange={(event) => update('goal', event.target.value)} /></label>
    <label className="field-label">Keunggulan<input value={values.edge || ''} onChange={(event) => update('edge', event.target.value)} /></label>{saveControl}
    {showResult && <p className="mini-feedback">{label('name', 'Usahaku')} · {label('product', 'Produk')}</p>}
  </div>;

  if (chapterIndex === 1) return <div className="academy-tool"><h3>SWOT interaktif</h3><div className="swot-grid">
    {[['S', 'Strengths', 'Kekuatan'], ['W', 'Weaknesses', 'Kelemahan'], ['O', 'Opportunities', 'Peluang'], ['T', 'Threats', 'Ancaman']].map(([key, en, id]) => <label className={`swot-cell swot-${key}`} key={key}><strong>{key} · {locale === 'en' ? en : id}</strong><textarea rows="2" placeholder={locale === 'en' ? `One ${en.toLowerCase()}…` : `Tulis ${id.toLowerCase()}…`} value={values[key] || ''} onChange={(event) => update(key, event.target.value)} /></label>)}
  </div>{saveControl}</div>;

  if (chapterIndex === 2) return <div className="academy-tool"><h3>{locale === 'en' ? 'Choose a business form' : locale === 'ja' ? '事業形態を選ぶ' : locale === 'ar' ? 'اختر شكل المنشأة' : locale === 'ko' ? '사업 형태 선택' : 'Simulator Pilih Bentuk Usaha'}</h3>
    {['Berapa orang pendiri?', 'Perlu memisahkan aset pribadi?', 'Apakah membutuhkan investor?', 'Seberapa formal tata kelola yang diinginkan?'].map((question, index) => <label className="field-label" key={question}>{question}<select value={values[`q${index}`] || ''} onChange={(event) => update(`q${index}`, event.target.value)}><option value="">Pilih jawaban</option><option>1 orang</option><option>2–5 orang</option><option>Ya</option><option>Belum pasti</option></select></label>)}
    {saveControl}{showResult && <p className="mini-feedback">Rekomendasi awal: pertimbangkan struktur yang sesuai dengan jumlah pendiri, risiko, dan aturan setempat. Ini bukan nasihat hukum.</p>}
  </div>;

  if (chapterIndex === 3) return <div className="academy-tool"><h3>Mulai dengan alat sederhana</h3><p>Catat transaksi dan perkirakan biaya per produk sebelum mengembangkan usaha.</p><div className="button-row"><button className="button button-outline-purple" type="button" onClick={() => navigate('hpp')}><Calculator size={15} />{tFn('nav.hpp')}</button><button className="button button-primary" type="button" onClick={() => navigate('bookkeeping')}><FileText size={15} />{tFn('nav.bookkeeping')}</button></div></div>;

  if (chapterIndex === 4) return <div className="academy-tool"><h3>Kalau harga jualku naik</h3><label className="field-label">Harga jual<input type="range" min="5000" max="50000" step="1000" value={values.price || 18000} onChange={(event) => update('price', event.target.value)} /></label><div className="price-sim-card"><span>Rp {Number(values.price || 18000).toLocaleString('id-ID')}</span><strong>{Math.max(5, 100 - Math.round((Number(values.price || 18000) - 18000) / 750))} {locale === 'en' ? 'estimated orders' : 'perkiraan pesanan'}</strong></div><small>Angka ini hanya simulasi ilustratif, bukan ramalan permintaan.</small>{saveControl}</div>;

  if (chapterIndex === 5) return <div className="academy-tool"><h3>Strategi saat harga bahan naik</h3>{['Periksa pemasok alternatif', 'Hitung ulang biaya dan ukuran porsi', 'Komunikasikan perubahan harga dengan jujur', 'Kurangi pemborosan tanpa menurunkan mutu'].map((item, index) => <label className="checklist-line" key={item}><input type="checkbox" checked={Boolean(values[`strategy-${index}`])} onChange={(event) => update(`strategy-${index}`, event.target.checked)} />{item}</label>)}{saveControl}<button className="button button-outline-purple button-small" type="button" onClick={() => navigate('ideas')}>{tFn('nav.ideas')}<ArrowRight size={14} /></button></div>;

  if (chapterIndex === 6) return <div className="academy-tool"><h3>Template POAC sederhana</h3>{[['Planning', 'Apa tujuan minggu ini?'], ['Organizing', 'Siapa melakukan apa?'], ['Actuating', 'Bagaimana rencana dijalankan?'], ['Controlling', 'Bagaimana hasil diukur?']].map(([labelText, prompt]) => <label className="field-label" key={labelText}>{labelText}<input value={values[labelText] || ''} onChange={(event) => update(labelText, event.target.value)} placeholder={prompt} /></label>)}{saveControl}</div>;

  if (chapterIndex === 7) return <div className="academy-tool"><h3>Lengkapkan 4P produkku</h3><div className="form-row">{[['Product', 'Produk'], ['Price', 'Harga'], ['Place', 'Tempat jual'], ['Promotion', 'Promosi']].map(([key, placeholder]) => <label className="field-label" key={key}>{key}<input value={values[key] || ''} onChange={(event) => update(key, event.target.value)} placeholder={placeholder} /></label>)}</div>{saveControl}<button className="button button-outline-purple button-small" type="button" onClick={() => navigate('marketing')}>{tFn('nav.marketing')}<ArrowRight size={14} /></button></div>;

  if (chapterIndex === 8) return <div className="academy-tool"><h3>Alur produksi usahaku</h3><div className="process-flow"><span>Bahan</span><ArrowRight size={13} /><span>Proses</span><ArrowRight size={13} /><span>Periksa mutu</span><ArrowRight size={13} /><span>Pelanggan</span></div><label className="checklist-line"><input type="checkbox" checked={Boolean(values.qualityChecked)} onChange={(event) => update('qualityChecked', event.target.checked)} />Saya memeriksa kebersihan dan kualitas sebelum produk dikirim.</label><label className="field-label">Catatan mutu<textarea rows="2" value={values.note || ''} onChange={(event) => update('note', event.target.value)} /></label>{saveControl}</div>;

  if (chapterIndex === 9) return <div className="academy-tool"><h3>Contoh lowongan karyawan pertama</h3><label className="field-label">Posisi<input value={values.position || ''} onChange={(event) => update('position', event.target.value)} placeholder="Contoh: Admin pesanan paruh waktu" /></label><label className="field-label">Perkiraan gaji per bulan (Rp)<input type="number" min="0" value={values.salary || ''} onChange={(event) => update('salary', event.target.value)} /></label><small>Sesuaikan gaji dengan lokasi, tugas, jam kerja dan peraturan yang berlaku.</small>{saveControl}{showResult && <p className="mini-feedback">Draf tersimpan pada profil akun.</p>}</div>;

  const checklist = ['Harga dan syarat jual jelas', 'Informasi produk dan bahan akurat', 'Sisa bahan dikelola dengan baik', 'Data pelanggan dijaga', 'Keluhan ditanggapi dengan sopan'];
  return <div className="academy-tool"><h3>Checklist usaha ramah lingkungan dan jujur</h3>{checklist.map((item, index) => <label className="checklist-line" key={item}><input type="checkbox" checked={Boolean(values[`ethics-${index}`])} onChange={(event) => update(`ethics-${index}`, event.target.checked)} />{item}</label>)}{saveControl}</div>;
}

export { BusinessIdeasView as IdeasView, BusinessPlansView } from './BusinessViews.jsx';
export { ExpandedAcademyView as AcademyView } from './ExpandedAcademy.jsx';
