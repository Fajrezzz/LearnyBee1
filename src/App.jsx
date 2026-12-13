import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, BriefcaseBusiness, Check, ChevronDown, ChevronRight,
  CircleHelp, Flame, Globe2, GraduationCap, Languages, LogOut, Menu, Settings, Sparkles,
  UserRound, X, Heart, Users, ShieldCheck, Lightbulb, Compass, ArrowUpRight
} from 'lucide-react';
import { LOCALES, t, ACADEMY_TITLES } from './i18n.js';
import { founders, faqs } from './data.js';
import {
  DashboardView, SummaryView, QuizView, PlannerView, FocusView, TutorView, LearnView,
  GamesView, UtbkView, TryoutView, BookkeepingView, HppView, IdeasView, MarketingView,
  AcademyView
} from './Views.jsx';

const PUBLIC_PAGES = ['company', 'founders', 'privacy', 'faq', 'contact', 'copyright'];
const STUDENT_NAV = [
  ['dashboard', 'nav.dashboard', 'House'], ['summary', 'nav.summary', 'Notebook'], ['quiz', 'nav.quiz', 'Sparkles'],
  ['planner', 'nav.planner', 'Calendar'], ['focus', 'nav.focus', 'Timer'], ['tutor', 'nav.tutor', 'Message'],
  ['learn', 'nav.learn', 'Book'], ['games', 'nav.games', 'Game'], ['utbk', 'nav.utbk', 'Chart'],
  ['tryout', 'nav.tryout', 'Clipboard'], ['academy', 'nav.academy', 'Briefcase']
];
const BUSINESS_NAV = [
  ['dashboard', 'nav.dashboard', 'House'], ['bookkeeping', 'nav.bookkeeping', 'Wallet'], ['hpp', 'nav.hpp', 'Calculator'],
  ['ideas', 'nav.ideas', 'Lightbulb'], ['marketing', 'nav.marketing', 'Trending'], ['academy', 'nav.academy', 'Briefcase']
];
const NAV_ICON = {
  House: Compass, Notebook: BookOpen, Sparkles, Calendar: BookOpen, Timer: BookOpen, Message: CircleHelp,
  Book: BookOpen, Game: Sparkles, Chart: Sparkles, Clipboard: BookOpen, Briefcase: BriefcaseBusiness,
  Wallet: BriefcaseBusiness, Calculator: BriefcaseBusiness, Lightbulb, Trending: ArrowUpRight,
};
const readLocal = (key, fallback) => {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
};
const dateStamp = (date = new Date()) => date.toISOString().slice(0, 10);
const defaultProfile = ({ name, email, language }) => ({
  name, email, language, mode: null, lastLevel: '', lastMajor: '', lastSemester: 1, lastBusinessType: '',
  streak: 0, longestStreak: 0, lastActiveDate: '', activityDates: [], xp: 0, weeklySessions: 0,
  weeklyGoal: 5, tasks: [], transactions: [], favorites: [], quizResults: [], utbkResults: [],
  completedLessons: 0, gameRounds: 0, utbkTarget: 650, hppPreset: null,
});
const removeCredential = (profile) => {
  if (!profile) return null;
  const { passwordHash, ...safe } = profile;
  return safe;
};
async function hashPassword(input) {
  if (globalThis.crypto?.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  return `demo-${btoa(unescape(encodeURIComponent(input)))}`;
}

function LanguagePicker({ locale, onChange, tFn }) {
  const [open, setOpen] = useState(false);
  const current = LOCALES.find((item) => item.code === locale) ?? LOCALES[0];
  return <div className="language-picker">
    <button className="language-trigger" type="button" aria-label={tFn('aria.language')} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      <Globe2 size={17} strokeWidth={1.8} /><span>{current.native}</span><ChevronDown size={14} className={open ? 'rotate-icon' : ''} />
    </button>
    {open && <div className="language-menu popover-panel">
      <div className="language-menu-title">{tFn('account.language')}</div>
      {LOCALES.map((item) => <button className={`language-option ${locale === item.code ? 'selected' : ''}`} key={item.code} type="button" onClick={() => { onChange(item.code); setOpen(false); }}>
        <span>{item.native}</span>{locale === item.code && <Check size={15} />}
      </button>)}
      <p className="language-note">{tFn('language.note')}</p>
    </div>}
  </div>;
}

function Brand({ onClick, compact = false }) {
  return <button className={`brand ${compact ? 'brand-compact' : ''}`} type="button" onClick={onClick} aria-label="LearnyBee home">
    <img src="/assets/learnybee-logo.jpg" alt="LearnyBee" />
  </button>;
}

function GuestHeader({ locale, onLanguage, tFn, onSignIn, onAbout, onHome }) {
  return <header className="site-header guest-header">
    <Brand onClick={onHome} />
    <div className="guest-actions">
      <button className="nav-about" type="button" onClick={onAbout}>{tFn('public.about')}</button>
      <LanguagePicker locale={locale} onChange={onLanguage} tFn={tFn} />
      <button className="button button-ghost button-small" type="button" onClick={onSignIn}>{tFn('auth.signIn')}</button>
      <button className="button button-primary button-small" type="button" onClick={() => onSignIn('signup')}>{tFn('auth.signUp')}</button>
    </div>
  </header>;
}

function AuthLanding({ locale, onLanguage, tFn, onSubmit, onAbout, onPublic, initialTab, toast }) {
  const [tab, setTab] = useState(initialTab || 'signin');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (initialTab) setTab(initialTab); }, [initialTab]);
  const handleSubmit = async (event) => {
    event.preventDefault(); setError('');
    if (!form.email.trim() || !form.password.trim() || (tab === 'signup' && !form.name.trim())) { setError(tFn('auth.required')); return; }
    setBusy(true);
    try { await onSubmit({ ...form, type: tab }); }
    catch (err) { setError(err?.message || tFn('auth.invalid')); }
    finally { setBusy(false); }
  };
  return <>
    <GuestHeader locale={locale} onLanguage={onLanguage} tFn={tFn} onSignIn={(nextTab) => setTab(nextTab || 'signin')} onAbout={onAbout} onHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
    <section className="landing-hero">
      <div className="landing-copy">
        <div className="eyebrow"><span className="eyebrow-dot" />{tFn('landing.kicker')}</div>
        <h1>{tFn('landing.title')}</h1>
        <p className="landing-description">{tFn('landing.body')}</p>
        <div className="tagline-lockup"><span className="tagline-line" />{tFn('app.tagline')}</div>
        <div className="landing-trust"><span className="trust-icon"><ShieldCheck size={16} /></span><span>{tFn('landing.note')}</span></div>
        <div className="landing-about-link"><button type="button" onClick={onAbout}>{tFn('public.company')} <ArrowRight size={15} className="directional-icon" /></button></div>
        <img className="landing-bloom bloom-one" src="/assets/bee-mascot.jpg" alt="" aria-hidden="true" />
      </div>
      <div className="landing-side">
        <div className="mascot-stage">
          <div className="mascot-orbit orbit-a" /><div className="mascot-orbit orbit-b" />
          <span className="sparkle-mark sparkle-a">✦</span><span className="sparkle-mark sparkle-b">✦</span>
          <img className="landing-mascot" src="/assets/bee-mascot.jpg" alt="LearnyBee, teman belajar" />
          <div className="mascot-caption"><span className="bee-dot" /><span>{tFn('app.demo')}</span></div>
        </div>
        <section className="auth-card" aria-label={tab === 'signin' ? tFn('auth.signIn') : tFn('auth.signUp')}>
          <div className="auth-card-top"><div><div className="mini-eyebrow">LEARNYBEE</div><h2>{tab === 'signin' ? tFn('auth.signIn') : tFn('auth.signUp')}</h2></div><span className="auth-card-icon"><Sparkles size={20} /></span></div>
          <div className="auth-tabs"><button type="button" className={tab === 'signin' ? 'active' : ''} onClick={() => { setTab('signin'); setError(''); }}>{tFn('auth.signIn')}</button><button type="button" className={tab === 'signup' ? 'active' : ''} onClick={() => { setTab('signup'); setError(''); }}>{tFn('auth.signUp')}</button></div>
          <form onSubmit={handleSubmit} className="auth-form">
            {tab === 'signup' && <label>{tFn('auth.name')}<input autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Salsabilla Nesha Arifin" /></label>}
            <label>{tFn('auth.email')}<input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nama@email.com" /></label>
            <label>{tFn('auth.password')}<input type="password" autoComplete={tab === 'signin' ? 'current-password' : 'new-password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            {toast && <p className="form-success">{toast}</p>}
            <button className="button button-primary button-wide auth-submit" type="submit" disabled={busy}>{busy ? tFn('common.loading') : tab === 'signin' ? tFn('auth.enter') : tFn('auth.create')}<ArrowRight size={17} className="directional-icon" /></button>
          </form>
          <p className="auth-switch">{tab === 'signin' ? tFn('auth.noAccount') : tFn('auth.haveAccount')} <button type="button" onClick={() => { setTab(tab === 'signin' ? 'signup' : 'signin'); setError(''); }}>{tab === 'signin' ? tFn('auth.switchSignUp') : tFn('auth.switchSignIn')}</button></p>
          <p className="auth-demo-note">{tFn('auth.demoHint')}</p>
        </section>
      </div>
    </section>
  </>;
}

function AppHeader({ user, page, locale, onLanguage, tFn, onNavigate, onOpenSettings, onOpenFounders, onLogout }) {
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navItems = user.mode === 'umkm' ? BUSINESS_NAV : STUDENT_NAV;
  return <header className="app-header">
    <div className="app-header-main">
      <Brand compact onClick={() => onNavigate('dashboard')} />
      <div className="header-right">
        {user.mode === 'student' && <div className="streak-pill"><Flame size={17} fill="currentColor" /><strong>{user.streakDisplay ?? 0}</strong><span>{tFn('streak.title')}</span></div>}
        <LanguagePicker locale={locale} onChange={onLanguage} tFn={tFn} />
        <div className="account-area">
          <button className="account-trigger" type="button" aria-label={tFn('aria.profile')} aria-expanded={accountOpen} onClick={() => setAccountOpen((value) => !value)}>
            <span className="avatar">{user.name?.trim()?.[0]?.toUpperCase() || 'B'}</span><span className="account-name">{user.name?.split(' ')[0]}</span><ChevronDown size={15} />
          </button>
          {accountOpen && <div className="account-menu popover-panel">
            <div className="account-menu-summary"><span className="avatar avatar-large">{user.name?.trim()?.[0]?.toUpperCase() || 'B'}</span><div><strong>{user.name}</strong><small>{user.email}</small></div></div>
            <button type="button" onClick={() => { setAccountOpen(false); onOpenSettings(); }}><Settings size={16} />{tFn('account.settings')}</button>
            <button type="button" onClick={() => { setAccountOpen(false); onOpenFounders(); }}><Users size={16} />{tFn('account.founder')}</button>
            <div className="account-menu-divider" />
            <button className="logout-option" type="button" onClick={() => { setAccountOpen(false); onLogout(); }}><LogOut size={16} />{tFn('account.logout')}</button>
          </div>}
        </div>
        <button className="mobile-menu-toggle" type="button" aria-label="Menu" onClick={() => setMobileOpen((value) => !value)}><Menu size={19} /></button>
      </div>
    </div>
    <nav className={`app-nav ${mobileOpen ? 'is-open' : ''}`} aria-label="Main navigation">
      {navItems.map(([id, key, iconName]) => {
        const Icon = NAV_ICON[iconName] || BookOpen;
        return <button key={id} type="button" className={`app-nav-link ${page === id ? 'active' : ''}`} onClick={() => { onNavigate(id); setMobileOpen(false); }}><Icon size={15} /><span>{tFn(key)}</span></button>;
      })}
    </nav>
  </header>;
}

function SiteFooter({ locale, tFn, onPublic }) {
  return <footer className="site-footer">
    <div className="footer-top"><div className="footer-brand"><img src="/assets/learnybee-logo.jpg" alt="LearnyBee" /><span>{tFn('footer.tagline')}</span></div>
      <nav className="footer-links" aria-label="Footer"><button type="button" onClick={() => onPublic('privacy')}>{tFn('footer.privacy')}</button><button type="button" onClick={() => onPublic('faq')}>{tFn('footer.faq')}</button><button type="button" onClick={() => onPublic('contact')}>{tFn('footer.contact')}</button><button type="button" onClick={() => onPublic('copyright')}>{tFn('footer.copyright')}</button><button type="button" onClick={() => onPublic('founders')}>{tFn('footer.founder')}</button><button type="button" onClick={() => onPublic('company')}>{tFn('public.company')}</button></nav>
    </div><div className="footer-bottom"><span>{tFn('public.copyrightLine')} · {tFn('footer.rights')}</span><span className="footer-academic">{tFn('app.demo')}</span></div>
  </footer>;
}

function ModeChooser({ tFn, onChoose, user }) {
  const [selected, setSelected] = useState('student');
  return <section className="mode-chooser content-wrap">
    <div className="section-kicker"><span className="eyebrow-dot" />{tFn('app.demo')}</div>
    <h1>{tFn('mode.chooseTitle')}</h1><p className="muted-copy">{tFn('mode.chooseBody')}</p>
    <div className="mode-cards">
      <button type="button" className={`mode-card ${selected === 'student' ? 'selected' : ''}`} onClick={() => setSelected('student')}>
        <span className="mode-icon student-icon"><GraduationCap size={28} /></span><span className="mode-card-copy"><strong>{tFn('mode.student')}</strong><small>{tFn('mode.studentDesc')}</small></span><span className="radio-dot">{selected === 'student' && <span />}</span>
      </button>
      <button type="button" className={`mode-card ${selected === 'umkm' ? 'selected' : ''}`} onClick={() => setSelected('umkm')}>
        <span className="mode-icon business-icon"><BriefcaseBusiness size={25} /></span><span className="mode-card-copy"><strong>{tFn('mode.umkm')}</strong><small>{tFn('mode.umkmDesc')}</small></span><span className="radio-dot">{selected === 'umkm' && <span />}</span>
      </button>
    </div>
    <button className="button button-primary mode-continue" type="button" onClick={() => onChoose(selected)}>{tFn('mode.continue')}<ArrowRight size={17} className="directional-icon" /></button>
    <p className="small-note">{user?.name ? `${tFn('common.hello')}, ${user.name}` : ''}</p>
  </section>;
}

function OnboardingHeader({ user, locale, onLanguage, tFn, onLogout }) {
  return <header className="app-header onboarding-header"><div className="app-header-main"><Brand compact onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} /><div className="header-right"><span className="onboarding-user"><span className="avatar">{user.name?.[0]?.toUpperCase() || 'B'}</span><span>{user.name?.split(' ')[0]}</span></span><LanguagePicker locale={locale} onChange={onLanguage} tFn={tFn} /><button className="button button-ghost button-small" type="button" onClick={onLogout}><LogOut size={14} />{tFn('account.logout')}</button></div></div></header>;
}

const LEGAL_COPY = {
  id: ['LearnyBee menyimpan nama, email, pilihan mode, dan progres belajar pada demo ini. Data digunakan untuk menampilkan akun, menyimpan preferensi, serta membantu pengguna melihat aktivitasnya.', 'Data tidak dijual. Dalam prototipe ini, data akun tersimpan di penyimpanan lokal pada perangkat dan tidak dikirim ke server. Jangan masukkan informasi sensitif.', 'Jika digunakan oleh anak, orang tua atau pendamping perlu membantu memastikan penggunaan yang aman. Fitur AI (bila kelak tersedia) dapat memberi jawaban keliru; gunakan untuk belajar, bukan menyontek.', 'Pengguna dapat menghapus data akun dari perangkat dengan keluar lalu menghapus data situs pada browser.'],
  en: ['This demo stores a name, email, selected mode, and learning progress. The data is used to show the account, remember preferences, and help users review activity.', 'Data is not sold. In this prototype, account data stays in this device’s local storage and is not sent to a server. Do not enter sensitive information.', 'For children, a parent or guardian should help ensure safe use. AI features (if connected later) can be wrong; use them to learn, not to cheat.', 'Users can remove account data from this device by clearing this site’s browser storage.'],
  ja: ['このデモでは氏名、メールアドレス、選択したモード、学習の進捗を保存します。アカウント表示、設定の保存、活動の確認に使用します。', 'データは販売しません。このプロトタイプではデータは端末内に保存され、サーバーへ送信されません。機密情報を入力しないでください。', '子どもが使用する場合、保護者のサポートをおすすめします。AI機能（将来接続される場合）は誤ることがあります。学習に使い、カンニングには使わないでください。', 'ブラウザーのサイトデータを削除すると、この端末のアカウントデータを消去できます。'],
  ar: ['تحفظ هذه النسخة التجريبية الاسم والبريد الإلكتروني والوضع المختار وتقدّم التعلّم. تُستخدم لعرض الحساب وتذكّر التفضيلات ومراجعة النشاط.', 'لا تُباع البيانات. في هذا النموذج الأوّلي تبقى بيانات الحساب في تخزين الجهاز ولا تُرسل إلى خادم. لا تُدخل معلومات حساسة.', 'ينبغي أن يساعد وليّ الأمر الأطفال على الاستخدام الآمن. قد تخطئ ميزات الذكاء الاصطناعي (إذا تم ربطها لاحقًا)؛ استخدمها للتعلّم لا للغش.', 'يمكن حذف بيانات الحساب من الجهاز بمسح بيانات الموقع من المتصفح.'],
  ms: ['Demo ini menyimpan nama, e-mel, mod pilihan dan kemajuan pembelajaran. Data digunakan untuk memaparkan akaun, mengingati pilihan serta menyemak aktiviti.', 'Data tidak dijual. Dalam prototaip ini, data akaun kekal dalam storan setempat peranti dan tidak dihantar ke pelayan. Jangan masukkan maklumat sensitif.', 'Bagi kanak-kanak, ibu bapa atau penjaga disaran membantu memastikan penggunaan yang selamat. Ciri AI (jika disambungkan kemudian) mungkin tersilap; gunakannya untuk belajar, bukan meniru.', 'Pengguna boleh memadam data akaun daripada peranti dengan mengosongkan data laman ini dalam pelayar.'],
  ko: ['이 데모는 이름, 이메일, 선택한 모드와 학습 진행 상황을 저장합니다. 계정 표시, 설정 기억, 활동 확인을 위해 사용됩니다.', '데이터를 판매하지 않습니다. 이 프로토타입의 계정 데이터는 기기 내 저장소에만 보관되며 서버로 전송되지 않습니다. 민감한 정보를 입력하지 마세요.', '어린이는 보호자의 도움을 받아 안전하게 사용해야 합니다. AI 기능(추후 연결 시)은 틀릴 수 있으므로 부정행위가 아닌 학습에 활용하세요.', '브라우저에서 이 사이트의 데이터를 삭제하면 기기의 계정 데이터를 지울 수 있습니다.'],
};
const FAQ_COPY = {
  id: faqs,
  en: [
    ['How do I sign up?', 'Choose Create account and enter your name, email, and password. This demo stores the account on this device.'], ['How do I change modes?', 'Open the account menu, choose Settings, then Switch mode and confirm.'], ['What is the difference between Student and Business modes?', 'Student mode contains learning and practice tools. Business mode contains basic bookkeeping and business planning tools.'], ['How does Study Summary work?', 'Choose a source and submit text for a sample summary. AI processing is not connected in this demo.'], ['Is LearnyBee free?', 'This is an academic prototype. No real purchases or payments are available.'], ['Is my data safe?', 'Demo data stays in local storage on this device and is not sent to a server. Avoid sensitive information.'], ['How can I contact the team?', 'Use the Contact form. The email and social links shown there are examples.'], ['What are the limits of AI features?', 'AI is not connected. Sample answers can be wrong; use them to learn, not to cheat.']
  ],
  ms: [
    ['Bagaimana cara mendaftar?', 'Pilih Daftar dan isi nama, e-mel serta kata laluan. Demo ini menyimpan akaun pada peranti ini.'], ['Bagaimana menukar mod?', 'Buka menu akaun, pilih Tetapan, kemudian Tukar mod dan sahkan.'], ['Apakah perbezaan mod Pelajar dan Perniagaan?', 'Mod Pelajar menyediakan alat pembelajaran dan latihan. Mod Perniagaan menyediakan pembukuan serta perancangan asas.'], ['Bagaimana Ringkasan Nota berfungsi?', 'Pilih sumber dan hantar teks untuk contoh ringkasan. Pemprosesan AI belum disambungkan dalam demo ini.'], ['Adakah LearnyBee percuma?', 'Ini prototaip akademik. Pembelian atau bayaran sebenar tidak disediakan.'], ['Adakah data saya selamat?', 'Data demo kekal dalam storan setempat peranti dan tidak dihantar ke pelayan. Elakkan maklumat sensitif.'], ['Bagaimana menghubungi pasukan?', 'Gunakan borang Hubungi. E-mel dan pautan media sosial yang dipaparkan hanyalah contoh.'], ['Apakah batasan ciri AI?', 'AI belum disambungkan. Jawapan contoh mungkin salah; gunakannya untuk belajar, bukan meniru.']
  ],
  ja: [
    ['登録方法を教えてください。', '「新規登録」を選び、氏名、メールアドレス、パスワードを入力してください。このデモではアカウントは端末内に保存されます。'], ['モードを変更するには？', 'アカウントメニューから設定を開き、「モードを変更」を選んで確認してください。'], ['学生モードと事業者モードの違いは？', '学生モードには学習と練習のツールがあり、事業者モードには基本的な帳簿と事業計画のツールがあります。'], ['学習要約はどのように使いますか？', '資料を選んでテキストを送信すると、サンプル要約が表示されます。このデモではAI処理に接続されていません。'], ['LearnyBeeは無料ですか？', 'これは学術プロトタイプです。実際の購入や支払いはありません。'], ['データは安全ですか？', 'デモデータは端末のローカル保存領域にのみ保存され、サーバーには送信されません。機密情報は入力しないでください。'], ['チームに連絡するには？', 'お問い合わせフォームをご利用ください。表示されるメールやSNSリンクは例です。'], ['AI機能の制限は？', 'AIは接続されていません。サンプル回答は誤る可能性があるため、学習に使い、カンニングには使わないでください。']
  ],
  ar: [
    ['كيف أنشئ حسابًا؟', 'اختر إنشاء حساب وأدخل اسمك وبريدك الإلكتروني وكلمة المرور. تحفظ هذه النسخة الحساب على هذا الجهاز فقط.'], ['كيف أغيّر الوضع؟', 'افتح قائمة الحساب، ثم الإعدادات، واختر تغيير الوضع وأكّد اختيارك.'], ['ما الفرق بين وضع الطالب ووضع الأعمال؟', 'يوفر وضع الطالب أدوات التعلّم والتدريب، بينما يوفر وضع الأعمال أدوات أساسية للدفاتر وتخطيط المشروع.'], ['كيف يعمل تلخيص المواد؟', 'اختر مصدرًا وأرسل نصًا لعرض ملخص نموذجي. معالجة الذكاء الاصطناعي غير متصلة في هذه النسخة.'], ['هل LearnyBee مجاني؟', 'هذا نموذج أكاديمي أولي ولا يتضمن مشتريات أو مدفوعات فعلية.'], ['هل بياناتي آمنة؟', 'تبقى بيانات النسخة التجريبية في التخزين المحلي على هذا الجهاز ولا تُرسل إلى خادم. تجنّب المعلومات الحساسة.'], ['كيف أتواصل مع الفريق؟', 'استخدم نموذج الاتصال. البريد وروابط الشبكات المعروضة أمثلة فقط.'], ['ما حدود ميزات الذكاء الاصطناعي؟', 'الذكاء الاصطناعي غير متصل. قد تكون الإجابات النموذجية خاطئة؛ استخدمها للتعلّم لا للغش.']
  ],
  ko: [
    ['회원가입은 어떻게 하나요?', '회원가입을 선택하고 이름, 이메일, 비밀번호를 입력하세요. 데모 계정은 이 기기에만 저장됩니다.'], ['모드를 어떻게 바꾸나요?', '계정 메뉴에서 설정을 열고 모드 변경을 선택한 뒤 확인하세요.'], ['학생 모드와 사업 모드의 차이는 무엇인가요?', '학생 모드에는 학습과 연습 도구가 있고, 사업 모드에는 기본 장부와 사업 계획 도구가 있습니다.'], ['학습 요약은 어떻게 작동하나요?', '자료를 선택하고 텍스트를 제출하면 예시 요약이 표시됩니다. 이 데모에는 AI 처리가 연결되어 있지 않습니다.'], ['LearnyBee는 무료인가요?', '학업용 프로토타입이며 실제 구매나 결제는 제공하지 않습니다.'], ['내 데이터는 안전한가요?', '데모 데이터는 이 기기의 로컬 저장소에만 보관되며 서버로 전송되지 않습니다. 민감한 정보는 입력하지 마세요.'], ['팀에 어떻게 연락하나요?', '문의 양식을 이용하세요. 표시된 이메일과 소셜 링크는 예시입니다.'], ['AI 기능의 한계는 무엇인가요?', 'AI가 연결되어 있지 않습니다. 예시 답변은 틀릴 수 있으니 부정행위가 아닌 학습에 활용하세요.']
  ],
};

function PublicPage({ page, locale, tFn, onBack, notify }) {
  const [openFaq, setOpenFaq] = useState(0);
  const [contact, setContact] = useState({ name: '', email: '', message: '' });
  const [sent, setSent] = useState(false);
  const title = ({ company: 'public.company', founders: 'public.founderTitle', privacy: 'public.privacy', faq: 'public.faqTitle', contact: 'public.contactTitle', copyright: 'public.copyright' })[page] || 'public.company';
  const faqItems = FAQ_COPY[locale] || FAQ_COPY.en;
  const legal = LEGAL_COPY[locale] || LEGAL_COPY.en;
  return <section className="public-page content-wrap">
    <button className="back-link" type="button" onClick={onBack}><ArrowLeft size={16} className="directional-icon" />{tFn('common.back')}</button>
    <div className="public-page-heading"><div className="eyebrow"><span className="eyebrow-dot" />LEARNYBEE</div><h1>{tFn(title)}</h1></div>
    {page === 'company' && <div className="company-profile card-surface">
      <div className="company-mark"><img src="/assets/learnybee-logo.jpg" alt="LearnyBee" /></div>
      <div className="company-copy"><span className="soft-badge"><Sparkles size={14} />{tFn('app.tagline')}</span><h2>{tFn('landing.title')}</h2><p>{tFn('landing.body')}</p><p className="muted-copy">{tFn('common.demoData')}. {locale === 'en' ? 'LearnyBee is a concept for a digital learning platform that helps students and small-business owners learn with direction and turn knowledge into action.' : locale === 'ja' ? 'LearnyBeeは、学生と小規模事業者が計画的に学び、知識を行動に変えることを支援するデジタル学習プラットフォームの構想です。' : locale === 'ar' ? 'LearnyBee فكرة لمنصة تعلّم رقمية تساعد الطلاب وأصحاب المشاريع الصغيرة على التعلّم المنظّم وتحويل المعرفة إلى عمل.' : locale === 'ko' ? 'LearnyBee는 학생과 소상공인이 체계적으로 배우고 지식을 행동으로 옮기도록 돕는 디지털 학습 플랫폼 구상입니다.' : locale === 'ms' ? 'LearnyBee ialah konsep platform pembelajaran digital untuk membantu pelajar dan pengusaha kecil belajar dengan terarah serta mengubah pengetahuan menjadi tindakan.' : 'LearnyBee adalah konsep platform pembelajaran digital untuk membantu pelajar, mahasiswa, dan pemilik usaha kecil belajar lebih terarah serta mengubah pengetahuan menjadi tindakan.'}</p><div className="company-values"><span><BookOpen size={17} />{locale === 'en' ? 'Learn with clarity' : locale === 'ja' ? 'わかりやすく学ぶ' : locale === 'ar' ? 'تعلّم بوضوح' : locale === 'ko' ? '명확하게 배우기' : 'Belajar dengan jelas'}</span><span><Lightbulb size={17} />{locale === 'en' ? 'Practice with purpose' : locale === 'ja' ? '目的をもって実践' : locale === 'ar' ? 'تطبيق هادف' : locale === 'ko' ? '목적 있게 실천하기' : 'Praktik dengan tujuan'}</span></div></div>
    </div>}
    {page === 'founders' && <>
      <p className="muted-copy founder-intro">{tFn('common.demoData')}</p>
      <div className="founder-grid">{founders.map((person, index) => <article className="founder-card card-surface" key={person.nameKey}>
        <div className="founder-photo-wrap"><img src={person.image} alt={tFn(person.nameKey)} /><span className="founder-number">0{index + 1}</span></div>
        <div className="founder-info"><span className="founder-role">{tFn(person.roleKey)}</span><h2>{tFn(person.nameKey)}</h2><p>{tFn(person.descKey)}</p></div>
      </article>)}</div>
      <section className="org-chart card-surface"><div className="section-heading"><div><span className="mini-eyebrow">LEARNYBEE TEAM</span><h2>{tFn('public.org')}</h2></div><Users size={24} /></div><div className="org-tree"><div className="org-node org-ceo"><strong>{tFn('public.nameOne')}</strong><span>{tFn('public.ceoRole')}</span></div><div className="org-branch" /><div className="org-children">{founders.slice(1).map((person) => <div className="org-node" key={person.nameKey}><strong>{tFn(person.nameKey)}</strong><span>{tFn(person.roleKey)}</span></div>)}</div></div></section>
    </>}
    {page === 'privacy' && <div className="legal-grid">{legal.map((paragraph, index) => <article className="legal-card card-surface" key={paragraph}><span className="legal-index">0{index + 1}</span><p>{paragraph}</p></article>)}<p className="legal-delete-note">{locale === 'id' ? 'Hak pengguna: menghapus akun dan data.' : locale === 'ja' ? '利用者にはアカウントとデータを削除する権利があります。' : locale === 'ar' ? 'يحق للمستخدم حذف الحساب والبيانات.' : locale === 'ko' ? '사용자는 계정과 데이터를 삭제할 수 있습니다.' : 'Pengguna berhak memadamkan akaun dan data.'}</p></div>}
    {page === 'faq' && <div className="faq-list">{faqItems.map(([question, answer], index) => <article className={`faq-item card-surface ${openFaq === index ? 'open' : ''}`} key={question}><button type="button" onClick={() => setOpenFaq(openFaq === index ? -1 : index)} aria-expanded={openFaq === index}><span className="faq-num">0{index + 1}</span><strong>{question}</strong><ChevronDown size={18} /></button>{openFaq === index && <p>{answer}</p>}</article>)}</div>}
    {page === 'contact' && <div className="contact-layout"><div className="contact-copy card-surface"><span className="contact-icon"><Heart size={22} /></span><h2>{locale === 'en' ? 'We would love to hear from you.' : locale === 'ja' ? 'お気軽にご連絡ください。' : locale === 'ar' ? 'يسعدنا أن نسمع منك.' : locale === 'ko' ? '여러분의 의견을 기다립니다.' : 'Kami senang mendengar kabar darimu.'}</h2><p className="muted-copy">{tFn('common.demoData')}</p><div className="contact-detail"><span>Email contoh</span><strong>hello@learnybee.example</strong></div><div className="contact-detail"><span>Alamat contoh</span><strong>Bandar Lampung, Indonesia</strong></div><div className="social-links"><a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram ↗</a><a href="https://linkedin.com" target="_blank" rel="noreferrer">LinkedIn ↗</a></div></div><form className="contact-form card-surface" onSubmit={(event) => { event.preventDefault(); setSent(true); setContact({ name: '', email: '', message: '' }); }}><label>{tFn('auth.name')}<input required value={contact.name} onChange={(event) => setContact({ ...contact, name: event.target.value })} /></label><label>{tFn('auth.email')}<input type="email" required value={contact.email} onChange={(event) => setContact({ ...contact, email: event.target.value })} /></label><label>{tFn('public.message')}<textarea rows="5" required value={contact.message} onChange={(event) => setContact({ ...contact, message: event.target.value })} /></label>{sent && <p className="form-success">{locale === 'en' ? 'Thank you. This demo form does not send messages yet.' : locale === 'ja' ? 'ありがとうございます。このデモフォームはまだ送信されません。' : locale === 'ar' ? 'شكرًا لك. لا يرسل هذا النموذج التجريبي الرسائل بعد.' : locale === 'ko' ? '감사합니다. 데모 양식은 아직 메시지를 전송하지 않습니다.' : 'Terima kasih. Formulir demo ini belum mengirim pesan.'}</p>}<button className="button button-primary" type="submit">{tFn('public.send')}<ArrowRight size={16} className="directional-icon" /></button></form></div>}
    {page === 'copyright' && <article className="copyright-panel card-surface"><div className="copyright-icon"><ShieldCheck size={26} /></div><h2>{tFn('public.copyrightLine')}</h2><p>{locale === 'en' ? 'The LearnyBee name, logo, Bee mascot, design, and content are original works of the project team. This academic project does not claim that the work has been officially registered.' : locale === 'ja' ? 'LearnyBeeの名称、ロゴ、Beeマスコット、デザイン、コンテンツは開発チームのオリジナル作品です。本学術プロジェクトは、正式に登録済みであると主張するものではありません。' : locale === 'ar' ? 'اسم LearnyBee والشعار وشخصية Bee والتصميم والمحتوى أعمال أصلية لفريق المشروع. لا يدّعي هذا المشروع الأكاديمي تسجيلها رسميًا.' : locale === 'ko' ? 'LearnyBee 이름, 로고, Bee 마스코트, 디자인 및 콘텐츠는 개발팀의 창작물입니다. 이 학업 프로젝트는 공식 등록을 주장하지 않습니다.' : 'Nama LearnyBee, logo, maskot Bee, desain, dan konten ialah karya orisinal tim pengembang. Proyek akademik ini tidak menyatakan bahwa karya telah terdaftar resmi.'}</p><p className="muted-copy">{locale === 'en' ? 'The contents do not intentionally copy third-party assets. Images on the Founder Profile page were supplied for this project.' : locale === 'ja' ? 'コンテンツは第三者の素材を意図的に複製していません。創業者ページの写真は本プロジェクト向けに提供されたものです。' : locale === 'ar' ? 'لا يتعمّد المحتوى نسخ أصول الغير. الصور في صفحة المؤسسين قُدّمت لهذا المشروع.' : locale === 'ko' ? '콘텐츠는 타인의 자산을 의도적으로 복제하지 않습니다. 창립자 페이지의 사진은 이 프로젝트를 위해 제공되었습니다.' : 'Konten tidak sengaja menyalin aset pihak lain. Foto pada halaman Profil Pendiri disediakan untuk project ini.'}</p></article>}
  </section>;
}

function SettingsModal({ user, locale, tFn, onClose, onSave, onChangeMode, onLanguage, onDelete }) {
  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [saved, setSaved] = useState(false);
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="modal-card settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
    <button className="modal-close" type="button" onClick={onClose} aria-label={tFn('aria.close')}><X size={19} /></button>
    <div className="modal-icon"><Settings size={22} /></div><span className="mini-eyebrow">LEARNYBEE</span><h2 id="settings-title">{tFn('account.settings')}</h2>
    <label>{tFn('account.name')}<input value={name} onChange={(event) => { setName(event.target.value); setSaved(false); }} /></label>
    <label>{tFn('auth.email')}<input type="email" value={email} onChange={(event) => { setEmail(event.target.value); setSaved(false); }} /></label>
    <div className="settings-meta"><span>{tFn('account.mode')}</span><strong>{user.mode === 'umkm' ? tFn('mode.umkm') : tFn('mode.student')}</strong><button className="text-button" type="button" onClick={onChangeMode}>{tFn('account.changeMode')}</button></div>
    <label>{tFn('account.language')}<select value={locale} onChange={(event) => onLanguage(event.target.value)}>{LOCALES.map((item) => <option key={item.code} value={item.code}>{item.native}</option>)}</select></label>
    {saved && <p className="form-success">{locale === 'en' ? 'Changes saved on this device.' : locale === 'ja' ? 'この端末に変更を保存しました。' : locale === 'ar' ? 'تم حفظ التغييرات على هذا الجهاز.' : locale === 'ko' ? '변경 사항을 이 기기에 저장했습니다.' : 'Perubahan disimpan pada perangkat ini.'}</p>}
    <button className="danger-link" type="button" onClick={onDelete}>{tFn('account.deleteAccount')}</button>
    <div className="modal-actions"><button className="button button-ghost" type="button" onClick={onClose}>{tFn('common.cancel')}</button><button className="button button-primary" type="button" onClick={() => { onSave({ name: name.trim(), email: email.trim().toLowerCase() }); setSaved(true); }}>{tFn('account.save')}</button></div>
  </section></div>;
}

function ModeChangeModal({ currentMode, tFn, onClose, onConfirm }) {
  const [mode, setMode] = useState(currentMode);
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="modal-card mode-modal" role="dialog" aria-modal="true" aria-labelledby="mode-dialog-title">
    <button className="modal-close" type="button" onClick={onClose} aria-label={tFn('aria.close')}><X size={19} /></button><div className="modal-icon"><BriefcaseBusiness size={22} /></div><h2 id="mode-dialog-title">{tFn('mode.confirmTitle')}</h2><p className="muted-copy">{tFn('mode.confirmBody')}</p>
    <div className="mode-modal-options">{['student', 'umkm'].map((choice) => <button type="button" key={choice} className={`mode-mini-option ${mode === choice ? 'selected' : ''}`} onClick={() => setMode(choice)}><span>{choice === 'student' ? <GraduationCap size={19} /> : <BriefcaseBusiness size={19} />}</span><strong>{tFn(choice === 'student' ? 'mode.student' : 'mode.umkm')}</strong><span className="radio-dot">{mode === choice && <span />}</span></button>)}</div>
    <div className="modal-actions"><button className="button button-ghost" type="button" onClick={onClose}>{tFn('common.cancel')}</button><button className="button button-primary" type="button" onClick={() => onConfirm(mode)}>{tFn('account.changeMode')}</button></div>
  </section></div>;
}

function Toast({ message, onDismiss }) {
  useEffect(() => { if (!message) return; const timer = setTimeout(onDismiss, 3400); return () => clearTimeout(timer); }, [message, onDismiss]);
  if (!message) return null;
  return <div className="toast-message"><span className="toast-check"><Check size={14} /></span>{message}<button type="button" aria-label="Close" onClick={onDismiss}><X size={14} /></button></div>;
}

export default function App() {
  const [profiles, setProfiles] = useState(() => readLocal('learnybee-profiles', {}));
  const [user, setUser] = useState(() => removeCredential(readLocal('learnybee-session', null)));
  const [locale, setLocale] = useState(() => readLocal('learnybee-language', readLocal('learnybee-session', null)?.language || 'id'));
  const [page, setPage] = useState(() => user?.mode ? 'dashboard' : user ? 'mode-select' : 'landing');
  const [authTab, setAuthTab] = useState('signin');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [modeChangeOpen, setModeChangeOpen] = useState(false);
  const [publicReturn, setPublicReturn] = useState('dashboard');
  const [toast, setToast] = useState('');
  const [learningFlow, setLearningFlow] = useState({ step: 0, level: '', subject: '', major: '', semester: 1, course: '', chapter: '' });
  const [academySelection, setAcademySelection] = useState(null);
  const [hppPreset, setHppPreset] = useState(null);
  const toastTimerRef = useRef(null);
  const isPublic = PUBLIC_PAGES.includes(page);
  const isRTL = locale === 'ar';
  const tFn = useMemo(() => (key, values) => t(locale, key, values), [locale]);

  useEffect(() => { localStorage.setItem('learnybee-profiles', JSON.stringify(profiles)); }, [profiles]);
  useEffect(() => { if (user) localStorage.setItem('learnybee-session', JSON.stringify(user)); else localStorage.removeItem('learnybee-session'); }, [user]);
  useEffect(() => { localStorage.setItem('learnybee-language', JSON.stringify(locale)); document.documentElement.lang = locale; document.documentElement.dir = isRTL ? 'rtl' : 'ltr'; }, [locale, isRTL]);

  const notify = (message) => { setToast(message); if (toastTimerRef.current) clearTimeout(toastTimerRef.current); toastTimerRef.current = setTimeout(() => setToast(''), 3600); };
  const changeLanguage = (code) => { setLocale(code); localStorage.setItem('learnybee-language', JSON.stringify(code)); if (user) updateProfile({ language: code }); };
  const updateProfile = (patch) => {
    if (!user) return;
    const changes = typeof patch === 'function' ? patch(user) : patch;
    const oldEmail = user.email;
    const next = { ...user, ...changes };
    setUser(next);
    setProfiles((previous) => {
      const nextProfiles = { ...previous };
      const credential = previous[oldEmail]?.passwordHash;
      if (oldEmail !== next.email) delete nextProfiles[oldEmail];
      nextProfiles[next.email] = { ...previous[oldEmail], ...next, ...(credential ? { passwordHash: credential } : {}) };
      return nextProfiles;
    });
  };
  const goToPublic = (target) => { setPublicReturn(page === 'landing' ? 'landing' : (isPublic ? publicReturn : page)); setPage(target); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const navigate = (target) => { if (!user && target !== 'landing' && !PUBLIC_PAGES.includes(target)) return; if (target === 'learn') setLearningFlow({ step: 0, level: '', subject: '', major: '', semester: user?.lastSemester || 1, course: '', chapter: '' }); if (target === 'academy') setAcademySelection(null); setPage(target); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const openAuth = (tab = 'signin') => { setAuthTab(tab); setPage('landing'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const handleAuth = async ({ type, name, email, password }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await hashPassword(password);
    if (type === 'signup') {
      if (profiles[normalizedEmail]) throw new Error(locale === 'en' ? 'An account with this email already exists.' : locale === 'ja' ? 'このメールアドレスはすでに登録されています。' : locale === 'ar' ? 'يوجد حساب بهذا البريد الإلكتروني بالفعل.' : locale === 'ko' ? '이미 이 이메일로 등록된 계정이 있습니다.' : 'Email ini sudah terdaftar. Silakan masuk.');
      const created = defaultProfile({ name: name.trim(), email: normalizedEmail, language: locale });
      setProfiles((previous) => ({ ...previous, [normalizedEmail]: { ...created, passwordHash } }));
      setUser(created); setPage('mode-select'); setToast('');
    } else {
      const existing = profiles[normalizedEmail];
      if (!existing || existing.passwordHash !== passwordHash) throw new Error(tFn('auth.invalid'));
      const safe = removeCredential(existing);
      setUser(safe); setLocale(safe.language || locale); setPage(safe.mode ? 'dashboard' : 'mode-select'); setToast('');
    }
  };
  const chooseMode = (mode) => { updateProfile({ mode }); setPage('dashboard'); notify(locale === 'en' ? 'Your learning space is ready.' : locale === 'ja' ? '学習スペースの準備ができました。' : locale === 'ar' ? 'مساحة التعلّم جاهزة.' : locale === 'ko' ? '학습 공간이 준비되었습니다.' : 'Ruang belajarmu siap digunakan.'); };
  const confirmMode = (mode) => { updateProfile({ mode }); setModeChangeOpen(false); setSettingsOpen(false); setPage('dashboard'); notify(locale === 'en' ? 'Mode updated.' : locale === 'ja' ? 'モードを更新しました。' : locale === 'ar' ? 'تم تحديث الوضع.' : locale === 'ko' ? '모드가 변경되었습니다.' : 'Mode berhasil diganti.'); };
  const saveSettings = (fields) => {
    if (!fields.name || !fields.email || !fields.email.includes('@')) { notify(locale === 'en' ? 'Enter a valid name and email.' : locale === 'ja' ? '有効な氏名とメールアドレスを入力してください。' : locale === 'ar' ? 'أدخل اسمًا وبريدًا إلكترونيًا صالحين.' : locale === 'ko' ? '올바른 이름과 이메일을 입력하세요.' : 'Masukkan nama dan email yang valid.'); return; }
    if (fields.email !== user.email && profiles[fields.email]) { notify(locale === 'en' ? 'That email is already in use.' : locale === 'ja' ? 'そのメールアドレスはすでに使用されています。' : locale === 'ar' ? 'هذا البريد مستخدم بالفعل.' : locale === 'ko' ? '이미 사용 중인 이메일입니다.' : 'Email tersebut sudah digunakan.'); return; }
    updateProfile(fields);
  };
  const deleteAccount = () => {
    if (!user || !window.confirm(tFn('account.deleteConfirm'))) return;
    setProfiles((previous) => { const next = { ...previous }; delete next[user.email]; return next; });
    setUser(null); setPage('landing'); setAuthTab('signin'); setSettingsOpen(false);
    notify(locale === 'en' ? 'Your local account data has been deleted.' : locale === 'ja' ? 'この端末のアカウントデータを削除しました。' : locale === 'ar' ? 'تم حذف بيانات الحساب المحلية.' : locale === 'ko' ? '로컬 계정 데이터를 삭제했습니다.' : locale === 'ms' ? 'Data akaun setempat anda telah dipadam.' : 'Data akun lokal berhasil dihapus.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const signOut = () => { setUser(null); setPage('landing'); setAuthTab('signin'); setSettingsOpen(false); notify(''); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const markActivity = (kind, extra = {}) => {
    if (!user) return;
    const today = dateStamp();
    const yesterday = dateStamp(new Date(Date.now() - 86400000));
    const alreadyActive = user.lastActiveDate === today;
    const nextStreak = alreadyActive ? (user.streak || 1) : user.lastActiveDate === yesterday ? (user.streak || 0) + 1 : 1;
    const nextDates = Array.from(new Set([...(user.activityDates || []), today])).slice(-60);
    const nextResult = extra.result ? [...(user.quizResults || []), extra.result] : user.quizResults;
    const utbkResults = extra.result?.isUtbk ? [...(user.utbkResults || []), extra.result] : user.utbkResults;
    updateProfile({
      streak: nextStreak, longestStreak: Math.max(user.longestStreak || 0, nextStreak), lastActiveDate: today,
      activityDates: nextDates, xp: (user.xp || 0) + (extra.xp || 20), weeklySessions: (user.weeklySessions || 0) + (alreadyActive ? 0 : 1),
      gameRounds: kind === 'game' ? (user.gameRounds || 0) + 1 : user.gameRounds,
      completedLessons: kind === 'lesson' ? (user.completedLessons || 0) + 1 : user.completedLessons,
      quizResults: nextResult || [], utbkResults: utbkResults || [],
    });
  };
  const currentStreak = user?.lastActiveDate && [dateStamp(), dateStamp(new Date(Date.now() - 86400000))].includes(user.lastActiveDate) ? (user.streak || 0) : 0;
  const currentUser = user ? { ...user, streakDisplay: currentStreak } : null;

  return <div className={`app-root ${isRTL ? 'rtl-app' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
    {user && page !== 'landing' && page !== 'mode-select' ? <AppHeader user={currentUser} page={page} locale={locale} onLanguage={changeLanguage} tFn={tFn} onNavigate={navigate} onOpenSettings={() => setSettingsOpen(true)} onOpenFounders={() => goToPublic('founders')} onLogout={signOut} /> : null}
    {user && page === 'mode-select' && <OnboardingHeader user={user} locale={locale} onLanguage={changeLanguage} tFn={tFn} onLogout={signOut} />}
    {!user && page !== 'landing' && <GuestHeader locale={locale} onLanguage={changeLanguage} tFn={tFn} onSignIn={(tab) => openAuth(tab || 'signin')} onAbout={() => goToPublic('company')} onHome={() => setPage('landing')} />}
    <main className={`main-content ${isPublic ? 'public-main' : ''}`}>
      {page === 'landing' && <AuthLanding key={authTab} locale={locale} onLanguage={changeLanguage} tFn={tFn} onSubmit={handleAuth} onAbout={() => goToPublic('company')} onPublic={goToPublic} initialTab={authTab} toast={toast} />}
      {page === 'mode-select' && user && <ModeChooser tFn={tFn} user={user} onChoose={chooseMode} />}
      {isPublic && <PublicPage page={page} locale={locale} tFn={tFn} onBack={() => setPage(publicReturn === 'landing' && user ? 'dashboard' : publicReturn)} notify={notify} />}
      {user?.mode && !isPublic && page !== 'landing' && page !== 'mode-select' && <>
        {page === 'dashboard' && <DashboardView user={currentUser} locale={locale} tFn={tFn} navigate={navigate} />}
        {page === 'summary' && <SummaryView locale={locale} tFn={tFn} onComplete={(result) => { markActivity('material', { xp: 20 }); notify(result); }} />}
        {page === 'quiz' && <QuizView locale={locale} tFn={tFn} user={currentUser} onComplete={(result) => { markActivity('quiz', { result, xp: 25 }); notify(locale === 'en' ? 'Quiz result saved to your learning history.' : locale === 'ja' ? 'クイズ結果を学習履歴に保存しました。' : locale === 'ar' ? 'تم حفظ نتيجة الاختبار في سجل التعلّم.' : locale === 'ko' ? '퀴즈 결과를 학습 기록에 저장했습니다.' : 'Hasil quiz tersimpan di riwayat belajarmu.'); }} />}
        {page === 'planner' && user.mode === 'student' && <PlannerView user={currentUser} updateUser={updateProfile} locale={locale} tFn={tFn} onComplete={() => markActivity('plan', { xp: 10 })} />}
        {page === 'focus' && user.mode === 'student' && <FocusView locale={locale} tFn={tFn} onComplete={() => { markActivity('focus', { xp: 20 }); notify(tFn('focus.complete')); }} />}
        {page === 'tutor' && user.mode === 'student' && <TutorView locale={locale} tFn={tFn} />}
        {page === 'learn' && user.mode === 'student' && <LearnView flow={learningFlow} setFlow={setLearningFlow} user={currentUser} updateUser={updateProfile} locale={locale} tFn={tFn} onComplete={() => { markActivity('lesson', { xp: 20 }); notify(locale === 'en' ? 'Lesson progress saved.' : locale === 'ja' ? 'レッスンの進捗を保存しました。' : locale === 'ar' ? 'تم حفظ تقدّم الدرس.' : locale === 'ko' ? '학습 진행 상황을 저장했습니다.' : 'Progres materi berhasil disimpan.'); }} navigate={navigate} />}
        {page === 'games' && user.mode === 'student' && <GamesView locale={locale} tFn={tFn} user={currentUser} onComplete={(xp) => { markActivity('game', { xp }); notify(locale === 'en' ? `You earned ${xp} Honey points!` : locale === 'ja' ? `Honeyを${xp}ポイント獲得しました！` : locale === 'ar' ? `حصلت على ${xp} من نقاط Honey!` : locale === 'ko' ? `Honey ${xp}점을 획득했어요!` : `Kamu mendapat ${xp} Honey!`); }} navigate={navigate} />}
        {page === 'utbk' && user.mode === 'student' && <UtbkView user={currentUser} updateUser={updateProfile} locale={locale} tFn={tFn} navigate={navigate} />}
        {page === 'tryout' && user.mode === 'student' && <TryoutView locale={locale} tFn={tFn} user={currentUser} onComplete={(result) => { markActivity('tryout', { result, xp: 35 }); notify(locale === 'en' ? 'Mock test saved to your history.' : locale === 'ja' ? '模擬テストを履歴に保存しました。' : locale === 'ar' ? 'تم حفظ الاختبار في السجل.' : locale === 'ko' ? '모의고사 결과를 기록했습니다.' : 'Hasil TO tersimpan di riwayat.'); }} navigate={navigate} />}
        {page === 'bookkeeping' && user.mode === 'umkm' && <BookkeepingView user={currentUser} updateUser={updateProfile} locale={locale} tFn={tFn} notify={notify} />}
        {page === 'hpp' && user.mode === 'umkm' && <HppView locale={locale} tFn={tFn} preset={hppPreset || user.hppPreset} />}
        {page === 'ideas' && user.mode === 'umkm' && <IdeasView user={currentUser} updateUser={updateProfile} locale={locale} tFn={tFn} onUseHpp={(preset) => { setHppPreset(preset); updateProfile({ hppPreset: preset }); setPage('hpp'); }} onRecord={(record) => { updateProfile({ transactions: [...(user.transactions || []), { ...record, id: `idea-${Date.now()}`, type: 'expense', date: dateStamp() }] }); setPage('bookkeeping'); notify(locale === 'en' ? 'Sample cost added to bookkeeping.' : locale === 'ja' ? 'サンプル費用を帳簿に追加しました。' : locale === 'ar' ? 'تمت إضافة التكلفة النموذجية إلى الدفاتر.' : locale === 'ko' ? '예시 비용을 장부에 추가했습니다.' : 'Biaya contoh ditambahkan ke pembukuan.'); }} />}
        {page === 'marketing' && user.mode === 'umkm' && <MarketingView locale={locale} tFn={tFn} navigate={navigate} />}
        {page === 'academy' && <AcademyView user={currentUser} locale={locale} tFn={tFn} selection={academySelection} setSelection={setAcademySelection} navigate={navigate} />}
      </>}
    </main>
    <SiteFooter locale={locale} tFn={tFn} onPublic={goToPublic} />
    {settingsOpen && user && <SettingsModal user={user} locale={locale} tFn={tFn} onClose={() => setSettingsOpen(false)} onSave={saveSettings} onChangeMode={() => { setSettingsOpen(false); setModeChangeOpen(true); }} onLanguage={changeLanguage} onDelete={deleteAccount} />}
    {modeChangeOpen && user && <ModeChangeModal currentMode={user.mode} tFn={tFn} onClose={() => setModeChangeOpen(false)} onConfirm={confirmMode} />}
    <Toast message={toast} onDismiss={() => setToast('')} />
  </div>;
}
