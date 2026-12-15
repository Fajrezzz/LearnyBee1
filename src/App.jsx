import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, BriefcaseBusiness, Check, ChevronDown, ChevronRight,
  CircleHelp, Flame, Globe2, GraduationCap, Languages, LogOut, Menu, Settings, Sparkles,
  UserRound, X, Heart, Users, ShieldCheck, Lightbulb, Compass, ArrowUpRight, WifiOff
} from 'lucide-react';
import { LOCALES, t, ACADEMY_TITLES } from './i18n.js';
import { founders, faqs } from './data.js';
import { backendConfigured, supabase } from './lib/supabase.js';
import { PROFILE_FIELDS, loadOrCreateProfile, persistProfilePatch } from './lib/profile.js';
import { addLocalDays, getStreakState, localDateKey } from './lib/dates.js';
import TutorErrorBoundary from './TutorErrorBoundary.jsx';
const DashboardView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.DashboardView })));
const SummaryView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.SummaryView })));
const QuizView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.QuizView })));
const PlannerView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.PlannerView })));
const FocusView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.FocusView })));
const TutorView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.TutorView })));
const LearnView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.LearnView })));
const GamesView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.GamesView })));
const UtbkView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.UtbkView })));
const TryoutView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.TryoutView })));
const BookkeepingView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.BookkeepingView })));
const HppView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.HppView })));
const IdeasView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.IdeasView })));
const BusinessPlansView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.BusinessPlansView })));
const MarketingView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.MarketingView })));
const AcademyView = lazy(() => import('./Views.jsx').then((views) => ({ default: views.AcademyView })));

const PUBLIC_PAGES = ['company', 'founders', 'privacy', 'faq', 'contact', 'copyright'];
const STUDENT_NAV = [
  ['dashboard', 'nav.dashboard', 'House'], ['summary', 'nav.summary', 'Notebook'], ['quiz', 'nav.quiz', 'Sparkles'],
  ['planner', 'nav.planner', 'Calendar'], ['focus', 'nav.focus', 'Timer'], ['tutor', 'nav.tutor', 'Message'],
  ['learn', 'nav.learn', 'Book'], ['games', 'nav.games', 'Game'], ['utbk', 'nav.utbk', 'Chart'],
  ['tryout', 'nav.tryout', 'Clipboard'], ['academy', 'nav.academy', 'Briefcase']
];
const BUSINESS_NAV = [
  ['dashboard', 'nav.dashboard', 'House'], ['bookkeeping', 'nav.bookkeeping', 'Wallet'], ['hpp', 'nav.hpp', 'Calculator'],
  ['ideas', 'nav.ideas', 'Lightbulb'], ['business-plans', 'nav.businessPlans', 'Briefcase'], ['marketing', 'nav.marketing', 'Trending'], ['academy', 'nav.academy', 'Briefcase']
];
const NAV_ICON = {
  House: Compass, Notebook: BookOpen, Sparkles, Calendar: BookOpen, Timer: BookOpen, Message: CircleHelp,
  Book: BookOpen, Game: Sparkles, Chart: Sparkles, Clipboard: BookOpen, Briefcase: BriefcaseBusiness,
  Wallet: BriefcaseBusiness, Calculator: BriefcaseBusiness, Lightbulb, Trending: ArrowUpRight,
};
const readLocal = (key, fallback) => {
  try {
    if (typeof window === 'undefined') return fallback;
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch { return fallback; }
};
const dateStamp = (date = new Date()) => localDateKey(date);
const studentPages = new Set(['summary', 'quiz', 'planner', 'focus', 'tutor', 'learn', 'games', 'utbk', 'tryout']);
const businessPages = new Set(['bookkeeping', 'hpp', 'ideas', 'business-plans', 'marketing']);
const APP_PAGES = new Set(['landing', 'mode-select', 'dashboard', ...PUBLIC_PAGES, ...STUDENT_NAV.map(([id]) => id), ...BUSINESS_NAV.map(([id]) => id)]);
const HISTORY_ROUTE_KEY = '__learnybeeRoute';
const activityKinds = new Set(['material', 'quiz', 'tryout', 'lesson', 'game', 'focus', 'planner']);

function readHistoryRoute(state = typeof window === 'undefined' ? null : window.history?.state) {
  const route = state && typeof state === 'object' ? state[HISTORY_ROUTE_KEY] : null;
  if (!route || !APP_PAGES.has(route.page)) return null;
  return {
    page: route.page,
    authTab: route.authTab === 'signup' ? 'signup' : 'signin',
    publicReturn: APP_PAGES.has(route.publicReturn) ? route.publicReturn : 'dashboard',
    index: Number.isSafeInteger(route.index) && route.index >= 0 ? route.index : 0,
  };
}

function writeHistoryRoute(page, { replace = false, index, authTab, publicReturn } = {}) {
  if (typeof window === 'undefined' || !window.history?.pushState) return null;
  const current = readHistoryRoute();
  const route = {
    page,
    authTab: authTab === 'signup' || authTab === 'signin' ? authTab : current?.authTab || 'signin',
    publicReturn: APP_PAGES.has(publicReturn) ? publicReturn : current?.publicReturn || 'dashboard',
    index: Number.isSafeInteger(index) && index >= 0 ? index : replace ? current?.index || 0 : (current?.index ?? 0) + 1,
  };
  const state = window.history.state && typeof window.history.state === 'object' ? window.history.state : {};
  try {
    window.history[replace ? 'replaceState' : 'pushState']({ ...state, [HISTORY_ROUTE_KEY]: route }, '', window.location.href);
    return route;
  } catch { return null; }
}

function routeAllowedForSession(target, user, modeConfirmed) {
  if (!APP_PAGES.has(target)) return 'landing';
  if (PUBLIC_PAGES.includes(target)) return target;
  if (target === 'landing') return user ? (modeConfirmed ? 'dashboard' : 'mode-select') : 'landing';
  if (!user) return 'landing';
  if (target === 'mode-select') return 'mode-select';
  if (!modeConfirmed || !user.mode) return 'mode-select';
  if (studentPages.has(target) && user.mode !== 'student') return 'dashboard';
  if (businessPages.has(target) && user.mode !== 'umkm') return 'dashboard';
  return target;
}

function scrollToPageTop() {
  if (typeof window === 'undefined') return;
  try {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  } catch { try { window.scrollTo(0, 0); } catch { /* scrolling is a progressive enhancement */ } }
}

function LanguagePicker({ locale, onChange, tFn }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const current = LOCALES.find((item) => item.code === locale) ?? LOCALES[0];
  useEffect(() => {
    if (!open) return undefined;
    menuRef.current?.querySelector('button')?.focus();
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); setOpen(false); triggerRef.current?.focus(); }
    };
    const closeOutside = (event) => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOutside);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOutside);
    };
  }, [open]);
  const handleMenuKeyDown = (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const options = [...(menuRef.current?.querySelectorAll('button') || [])];
    if (!options.length) return;
    event.preventDefault();
    const currentIndex = options.indexOf(document.activeElement);
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
      : (currentIndex + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
    options[nextIndex].focus();
  };
  return <div ref={rootRef} className="language-picker">
    <button ref={triggerRef} className="language-trigger" type="button" aria-label={tFn('aria.language')} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      <Globe2 size={17} strokeWidth={1.8} /><span>{current.native}</span><ChevronDown size={14} className={open ? 'rotate-icon' : ''} />
    </button>
    {open && <div ref={menuRef} className="language-menu popover-panel" role="menu" onKeyDown={handleMenuKeyDown}>
      <div className="language-menu-title">{tFn('account.language')}</div>
      {LOCALES.map((item) => <button role="menuitemradio" aria-checked={locale === item.code} className={`language-option ${locale === item.code ? 'selected' : ''}`} key={item.code} type="button" onClick={() => { onChange(item.code); setOpen(false); triggerRef.current?.focus(); }}>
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

function AuthLanding({ locale, onLanguage, tFn, onSubmit, onResetPassword, backendReady, onAbout, onPublic, initialTab, toast }) {
  const [tab, setTab] = useState(initialTab || 'signin');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (initialTab) setTab(initialTab); }, [initialTab]);
  const handleSubmit = async (event) => {
    event.preventDefault(); setError('');
    if (!backendReady) { setError(tFn('auth.backendUnavailable')); return; }
    if (!form.email.trim() || !form.password || (tab === 'signup' && !form.name.trim())) { setError(tFn('auth.required')); return; }
    if (tab === 'signup' && form.password.length < 8) { setError(tFn('auth.passwordLength')); return; }
    setBusy(true);
    try {
      const outcome = await onSubmit({ ...form, type: tab });
      if (outcome === 'confirmation-required') setTab('signin');
    } catch (err) { setError(err?.message || tFn('auth.invalid')); }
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
            {tab === 'signup' && <label>{tFn('auth.name')}<input required autoComplete="name" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Salsabilla Nesha Arifin" /></label>}
            <label>{tFn('auth.email')}<input required type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nama@email.com" /></label>
            <label>{tFn('auth.password')}<input required minLength={tab === 'signup' ? 8 : 1} type="password" autoComplete={tab === 'signin' ? 'current-password' : 'new-password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            {toast && <p className="form-success" role="status">{toast}</p>}
            {tab === 'signin' && <button className="text-button auth-reset-link" type="button" disabled={!backendReady || busy} onClick={() => onResetPassword(form.email)}>{tFn('auth.resetPassword')}</button>}
            <button className="button button-primary button-wide auth-submit" type="submit" disabled={busy || !backendReady}>{busy ? tFn('common.loading') : tab === 'signin' ? tFn('auth.enter') : tFn('auth.create')}<ArrowRight size={17} className="directional-icon" /></button>
          </form>
          <p className="auth-switch">{tab === 'signin' ? tFn('auth.noAccount') : tFn('auth.haveAccount')} <button type="button" onClick={() => { setTab(tab === 'signin' ? 'signup' : 'signin'); setError(''); }}>{tab === 'signin' ? tFn('auth.switchSignUp') : tFn('auth.switchSignIn')}</button></p>
          <p className="auth-demo-note">{backendReady ? tFn('auth.cloudHint') : tFn('auth.backendUnavailable')}</p>
        </section>
      </div>
    </section>
  </>;
}

function AppHeader({ user, page, locale, onLanguage, tFn, onNavigate, onOpenSettings, onOpenFounders, onLogout }) {
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleRef = useRef(null);
  const navItems = user.mode === 'umkm' ? BUSINESS_NAV : STUDENT_NAV;
  useEffect(() => {
    if (!mobileOpen && !accountOpen) return undefined;
    if (accountOpen) document.querySelector('.account-menu button')?.focus();
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      if (mobileOpen) { setMobileOpen(false); toggleRef.current?.focus(); }
      if (accountOpen) setAccountOpen(false);
    };
    const closeOutside = (event) => {
      const target = event.target;
      if (!target?.closest?.('.account-area')) setAccountOpen(false);
      if (!target?.closest?.('.app-header')) setMobileOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOutside);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOutside);
    };
  }, [accountOpen, mobileOpen]);
  useEffect(() => { setMobileOpen(false); setAccountOpen(false); }, [page]);
  const handleNavKeyDown = (event) => {
    const currentButton = event.target.closest?.('.app-nav-link');
    if (!currentButton) return;
    const compact = window.matchMedia?.('(max-width: 1399px)').matches ?? false;
    const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
    const vertical = event.key === 'ArrowUp' || event.key === 'ArrowDown';
    if (!horizontal && !(compact && vertical) && event.key !== 'Home' && event.key !== 'End') return;
    const buttons = [...(event.currentTarget.querySelectorAll('.app-nav-link') || [])];
    if (!buttons.length) return;
    const currentIndex = buttons.indexOf(currentButton);
    const rtl = document.documentElement.dir === 'rtl';
    const direction = (event.key === 'ArrowDown' || (event.key === 'ArrowRight' && !rtl) || (event.key === 'ArrowLeft' && rtl)) ? 1 : -1;
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : (currentIndex + direction + buttons.length) % buttons.length;
    event.preventDefault();
    buttons[nextIndex].focus();
  };
  const handleAccountMenuKeyDown = (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const buttons = [...(event.currentTarget.querySelectorAll('[role="menuitem"]') || [])];
    if (!buttons.length) return;
    event.preventDefault();
    const currentIndex = buttons.indexOf(document.activeElement);
    const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : (currentIndex + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[nextIndex].focus();
  };
  return <header className="app-header">
    <div className="app-header-main">
      <Brand compact onClick={() => onNavigate('dashboard')} />
      <div className="header-right">
        {user.mode === 'student' && <div className="streak-pill"><Flame size={17} fill="currentColor" /><strong>{user.streakDisplay ?? 0}</strong><span>{tFn('streak.title')}</span></div>}
        <LanguagePicker locale={locale} onChange={onLanguage} tFn={tFn} />
        <div className="account-area">
          <button className="account-trigger" type="button" aria-label={tFn('aria.profile')} aria-haspopup="menu" aria-expanded={accountOpen} onClick={() => setAccountOpen((value) => !value)}>
            <span className="avatar">{user.name?.trim()?.[0]?.toUpperCase() || 'B'}</span><span className="account-name">{user.name?.split(' ')[0]}</span><ChevronDown size={15} />
          </button>
          {accountOpen && <div className="account-menu popover-panel" role="menu" onKeyDown={handleAccountMenuKeyDown}>
            <div className="account-menu-summary"><span className="avatar avatar-large">{user.name?.trim()?.[0]?.toUpperCase() || 'B'}</span><div><strong>{user.name}</strong><small>{user.email}</small></div></div>
            <button role="menuitem" type="button" onClick={() => { setAccountOpen(false); onOpenSettings(); }}><Settings size={16} />{tFn('account.settings')}</button>
            <button role="menuitem" type="button" onClick={() => { setAccountOpen(false); onOpenFounders(); }}><Users size={16} />{tFn('account.founder')}</button>
            <div className="account-menu-divider" />
            <button role="menuitem" className="logout-option" type="button" onClick={() => { setAccountOpen(false); onLogout(); }}><LogOut size={16} />{tFn('account.logout')}</button>
          </div>}
        </div>
        <button ref={toggleRef} className="mobile-menu-toggle" type="button" aria-label={tFn('aria.menu')} aria-controls="app-primary-nav" aria-expanded={mobileOpen} onClick={() => setMobileOpen((value) => !value)}>{mobileOpen ? <X size={19} /> : <Menu size={19} />}</button>
      </div>
    </div>
    <nav id="app-primary-nav" className={`app-nav ${mobileOpen ? 'is-open' : ''}`} aria-label="Main navigation" onKeyDown={handleNavKeyDown}>
      {navItems.map(([id, key, iconName]) => {
        const Icon = NAV_ICON[iconName] || BookOpen;
        return <button key={id} type="button" aria-current={page === id ? 'page' : undefined} className={`app-nav-link ${page === id ? 'active' : ''}`} onClick={() => { onNavigate(id); setMobileOpen(false); }}><Icon size={15} /><span>{tFn(key)}</span></button>;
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
  const [selected, setSelected] = useState(user?.mode || 'student');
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
  id: [
    'LearnyBee menggunakan Supabase untuk autentikasi serta penyimpanan nama, email, bahasa, mode, dan progres belajar atau usaha yang terkait dengan akun. Sesi login dan preferensi bahasa juga disimpan di browser.',
    'Hindari memasukkan data sensitif. Kebijakan keamanan database membatasi akses aplikasi ke profil milik akun yang sedang login; penyedia hosting dan autentikasi memproses data untuk menjalankan demo ini.',
    'Tutor dan formulir kontak masih demo. Ringkasan memproses teks tempelan, file TXT, dan PDF dengan teks yang dapat dipilih di perangkat ini; materi tidak diunggah. Subtitle YouTube harus ditempel sendiri dan PDF pindai memerlukan OCR.',
    'Gunakan Pengaturan > Hapus Akun untuk meminta penghapusan akun dan profil cloud. Menghapus data browser hanya mengakhiri sesi lokal dan tidak menghapus data cloud.',
  ],
  en: [
    'LearnyBee uses Supabase for sign-in and to store the name, email, language, selected mode, and learning or business progress linked to an account. The browser also keeps the sign-in session and language preference.',
    'Avoid entering sensitive information. Database security policies restrict app access to the signed-in user’s own profile; the hosting and authentication providers process data to run this demo.',
    'Tutor and contact features remain demos. Study summaries process pasted text, TXT files, and PDFs with selectable text on this device; source material is not uploaded. Paste YouTube captions manually; scanned PDFs require OCR.',
    'Use Settings > Delete account to request deletion of the account and cloud profile. Clearing browser data only removes the local session; it does not delete cloud data.',
  ],
  ja: [
    'LearnyBeeはSupabaseを利用してログインを行い、アカウントに関連する氏名、メールアドレス、言語、モード、学習・事業の進捗を保存します。ログインセッションと言語設定はブラウザーにも保存されます。',
    '機密情報は入力しないでください。データベースのセキュリティポリシーにより、アプリからはログイン中の利用者自身のプロフィールのみアクセスできます。ホスティングと認証の提供元はデモ運用のためにデータを処理します。',
    'Tutorとお問い合わせ機能はデモです。学習要約は貼り付けたテキスト、TXT、テキスト選択可能なPDFを端末内で処理し、資料はアップロードされません。動画字幕は手動で貼り付けてください。スキャンPDFにはOCRが必要です。',
    '設定 > アカウント削除からアカウントとクラウドプロフィールの削除を申請できます。ブラウザーのデータを消去するとローカルセッションのみが削除され、クラウドデータは削除されません。',
  ],
  ar: [
    'تستخدم LearnyBee خدمة Supabase لتسجيل الدخول وحفظ الاسم والبريد الإلكتروني واللغة والوضع المختار وتقدّم التعلّم أو الأعمال المرتبط بالحساب. كما يحفظ المتصفح جلسة الدخول وتفضيل اللغة.',
    'تجنّب إدخال معلومات حساسة. تقصر سياسات أمان قاعدة البيانات وصول التطبيق على ملف المستخدم الذي سجّل الدخول؛ وتعالج خدمات الاستضافة والمصادقة البيانات لتشغيل هذا العرض التجريبي.',
    'ما تزال ميزتا Tutor والتواصل تجريبيتين. تتم معالجة النص الملصق وملفات TXT وملفات PDF ذات النص القابل للتحديد محليًا لإنشاء الملخص؛ ولا تُرفع المواد. ألصق تسميات الفيديو يدويًا، وتحتاج ملفات PDF الممسوحة إلى OCR.',
    'استخدم الإعدادات > حذف الحساب لطلب حذف الحساب والملف السحابي. مسح بيانات المتصفح ينهي الجلسة المحلية فقط ولا يحذف البيانات السحابية.',
  ],
  ms: [
    'LearnyBee menggunakan Supabase untuk log masuk dan menyimpan nama, e-mel, bahasa, mod pilihan serta kemajuan pembelajaran atau perniagaan yang dikaitkan dengan akaun. Sesi log masuk dan pilihan bahasa turut disimpan dalam pelayar.',
    'Elakkan memasukkan maklumat sensitif. Dasar keselamatan pangkalan data mengehadkan akses aplikasi kepada profil pemilik akaun yang sedang log masuk; penyedia hos dan pengesahan memproses data untuk menjalankan demo ini.',
    'Tutor dan borang hubungan masih demo. Ringkasan bahan menggunakan pemprosesan setempat untuk teks yang ditampal, fail TXT dan PDF yang teksnya boleh dipilih; bahan tidak dimuat naik. Tampal sari kata video secara manual; PDF imbasan memerlukan OCR.',
    'Gunakan Tetapan > Padam akaun untuk meminta pemadaman akaun dan profil awan. Mengosongkan data pelayar hanya menamatkan sesi setempat dan tidak memadam data awan.',
  ],
  ko: [
    'LearnyBee는 Supabase를 사용해 로그인하고 계정에 연결된 이름, 이메일, 언어, 선택 모드 및 학습·사업 진행 상황을 저장합니다. 로그인 세션과 언어 설정은 브라우저에도 저장됩니다.',
    '민감한 정보는 입력하지 마세요. 데이터베이스 보안 정책은 로그인한 사용자의 프로필에만 앱 접근을 허용하며, 호스팅 및 인증 제공업체는 데모 운영을 위해 데이터를 처리합니다.',
    'Tutor와 문의 기능은 데모입니다. 학습 요약은 붙여넣은 텍스트, TXT 파일 및 텍스트를 선택할 수 있는 PDF를 기기에서 처리하며 자료를 업로드하지 않습니다. 영상 자막은 직접 붙여넣어야 하고 스캔 PDF에는 OCR이 필요합니다.',
    '설정 > 계정 삭제에서 계정과 클라우드 프로필 삭제를 요청할 수 있습니다. 브라우저 데이터를 지우면 로컬 세션만 삭제되며 클라우드 데이터는 삭제되지 않습니다.',
  ],
};
const FAQ_COPY = {
  id: faqs,
  en: [
    ['How do I sign up?', 'Choose Create account and enter your name, email, and password. Confirm your email to finish signing up; your profile and saved progress are linked to your Supabase account.'], ['How do I change modes?', 'Open the account menu, choose Settings, then Switch mode and confirm.'], ['What is the difference between Student and Business modes?', 'Student mode contains learning and practice tools. Business mode contains basic bookkeeping and business planning tools.'], ['How does Study Summary work?', 'Paste text or upload a TXT or searchable PDF. LearnyBee extracts key sentences in your browser and lets you download the notes. Nothing is sent to an AI or uploaded. Paste video captions manually; scanned PDFs need OCR.'], ['Is LearnyBee free?', 'This is an academic prototype. No real purchases or payments are available.'], ['Is my data safe?', 'Your profile and progress are stored in the Supabase database for this project. Row-level security restricts each account to its own profile. Avoid sensitive information; clearing browser data does not delete cloud data.'], ['How can I contact the team?', 'Use the email link on the Contact page. The form and social links are demo-only and do not send messages.'], ['What are the limits of AI features?', 'AI is not connected. Sample answers can be wrong; use them to learn, not to cheat.']
  ],
  ms: [
    ['Bagaimana cara mendaftar?', 'Pilih Daftar dan isi nama, e-mel serta kata laluan. Sahkan e-mel untuk melengkapkan pendaftaran; profil dan kemajuan disimpan bersama akaun Supabase anda.'], ['Bagaimana menukar mod?', 'Buka menu akaun, pilih Tetapan, kemudian Tukar mod dan sahkan.'], ['Apakah perbezaan mod Pelajar dan Perniagaan?', 'Mod Pelajar menyediakan alat pembelajaran dan latihan. Mod Perniagaan menyediakan pembukuan serta perancangan asas.'], ['Bagaimana Ringkasan Nota berfungsi?', 'Tampal teks atau muat naik TXT atau PDF yang teksnya boleh dipilih. LearnyBee mengekstrak ayat penting dalam pelayar dan membolehkan nota dimuat turun; teks tidak dihantar kepada AI atau dimuat naik. Tampal sari kata video sendiri; PDF imbasan memerlukan OCR.'], ['Adakah LearnyBee percuma?', 'Ini prototaip akademik. Pembelian atau bayaran sebenar tidak disediakan.'], ['Adakah data saya selamat?', 'Profil dan kemajuan disimpan dalam pangkalan data Supabase projek ini. Keselamatan peringkat baris mengehadkan setiap akaun kepada profil sendiri. Elakkan maklumat sensitif; mengosongkan data pelayar tidak memadam data awan.'], ['Bagaimana menghubungi pasukan?', 'Gunakan pautan e-mel pada halaman Hubungi. Borang dan pautan media sosial masih demo dan tidak menghantar mesej.'], ['Apakah batasan ciri AI?', 'AI belum disambungkan. Jawapan contoh mungkin salah; gunakannya untuk belajar, bukan meniru.']
  ],
  ja: [
    ['登録方法を教えてください。', '「新規登録」を選び、氏名、メールアドレス、パスワードを入力してください。登録を完了するにはメールを確認します。プロフィールと保存した進捗はSupabaseアカウントに紐づけて保存されます。'], ['モードを変更するには？', 'アカウントメニューから設定を開き、「モードを変更」を選んで確認してください。'], ['学生モードと事業者モードの違いは？', '学生モードには学習と練習のツールがあり、事業者モードには基本的な帳簿と事業計画のツールがあります。'], ['学習要約はどのように使いますか？', 'テキストを貼り付けるか、TXTまたはテキスト選択可能なPDFをアップロードしてください。ブラウザー内で重要な文を抽出し、ノートをダウンロードできます。AIへの送信やアップロードはありません。動画字幕は手動で貼り付け、スキャンPDFにはOCRが必要です。'], ['LearnyBeeは無料ですか？', 'これは学術プロトタイプです。実際の購入や支払いはありません。'], ['データは安全ですか？', 'プロフィールと進捗はプロジェクトのSupabaseデータベースに保存されます。行レベルセキュリティでアカウントごとのアクセスを制限しています。機密情報は入力しないでください。ブラウザーのデータを消去してもクラウドデータは削除されません。'], ['チームに連絡するには？', 'お問い合わせページのメールリンクをご利用ください。フォームとSNSリンクはデモ用で、メッセージは送信されません。'], ['AI機能の制限は？', 'AIは接続されていません。サンプル回答は誤る可能性があるため、学習に使い、カンニングには使わないでください。']
  ],
  ar: [
    ['كيف أنشئ حسابًا؟', 'اختر إنشاء حساب وأدخل اسمك وبريدك الإلكتروني وكلمة المرور. أكّد بريدك الإلكتروني لإكمال التسجيل؛ يُحفظ ملفك الشخصي وتقدّمك في حساب Supabase الخاص بك.'], ['كيف أغيّر الوضع؟', 'افتح قائمة الحساب، ثم الإعدادات، واختر تغيير الوضع وأكّد اختيارك.'], ['ما الفرق بين وضع الطالب ووضع الأعمال؟', 'يوفر وضع الطالب أدوات التعلّم والتدريب، بينما يوفر وضع الأعمال أدوات أساسية للدفاتر وتخطيط المشروع.'], ['كيف يعمل تلخيص المواد؟', 'ألصق النص أو ارفع ملف TXT أو PDF قابلًا لتحديد النص. يستخرج LearnyBee الجمل المهمة داخل المتصفح ويتيح تنزيل الملاحظات؛ ولا يُرسل النص إلى الذكاء الاصطناعي أو يُرفع. ألصق تسميات الفيديو يدويًا؛ وتتطلب ملفات PDF الممسوحة OCR.'], ['هل LearnyBee مجاني؟', 'هذا نموذج أكاديمي أولي ولا يتضمن مشتريات أو مدفوعات فعلية.'], ['هل بياناتي آمنة؟', 'يُحفظ ملفك الشخصي وتقدّمك في قاعدة بيانات Supabase الخاصة بالمشروع. تقصر سياسات أمان الصفوف الوصول على ملف كل حساب. تجنّب المعلومات الحساسة؛ ومسح بيانات المتصفح لا يحذف البيانات السحابية.'], ['كيف أتواصل مع الفريق؟', 'استخدم رابط البريد الإلكتروني في صفحة التواصل. النموذج وروابط الشبكات الاجتماعية للعرض فقط ولا ترسل رسائل.'], ['ما حدود ميزات الذكاء الاصطناعي؟', 'الذكاء الاصطناعي غير متصل. قد تكون الإجابات النموذجية خاطئة؛ استخدمها للتعلّم لا للغش.']
  ],
  ko: [
    ['회원가입은 어떻게 하나요?', '회원가입을 선택하고 이름, 이메일, 비밀번호를 입력하세요. 가입을 마치려면 이메일을 확인해야 합니다. 프로필과 저장된 진행 상황은 Supabase 계정에 연결되어 저장됩니다.'], ['모드를 어떻게 바꾸나요?', '계정 메뉴에서 설정을 열고 모드 변경을 선택한 뒤 확인하세요.'], ['학생 모드와 사업 모드의 차이는 무엇인가요?', '학생 모드에는 학습과 연습 도구가 있고, 사업 모드에는 기본 장부와 사업 계획 도구가 있습니다.'], ['학습 요약은 어떻게 작동하나요?', '텍스트를 붙여넣거나 TXT 또는 텍스트 선택이 가능한 PDF를 업로드하세요. 브라우저에서 핵심 문장을 추출하고 노트를 다운로드할 수 있습니다. AI로 전송하거나 업로드하지 않습니다. 영상 자막은 직접 붙여넣어야 하며 스캔 PDF에는 OCR이 필요합니다.'], ['LearnyBee는 무료인가요?', '학업용 프로토타입이며 실제 구매나 결제는 제공하지 않습니다.'], ['내 데이터는 안전한가요?', '프로필과 진행 상황은 프로젝트의 Supabase 데이터베이스에 저장됩니다. 행 수준 보안으로 계정마다 자신의 프로필에만 접근할 수 있습니다. 민감한 정보는 입력하지 마세요. 브라우저 데이터를 지워도 클라우드 데이터는 삭제되지 않습니다.'], ['팀에 어떻게 연락하나요?', '문의 페이지의 이메일 링크를 이용하세요. 양식과 소셜 링크는 데모용이며 메시지를 전송하지 않습니다.'], ['AI 기능의 한계는 무엇인가요?', 'AI가 연결되어 있지 않습니다. 예시 답변은 틀릴 수 있으니 부정행위가 아닌 학습에 활용하세요.']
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
    {page === 'contact' && <div className="contact-layout"><div className="contact-copy card-surface"><span className="contact-icon"><Heart size={22} /></span><h2>{locale === 'en' ? 'We would love to hear from you.' : locale === 'ja' ? 'お気軽にご連絡ください。' : locale === 'ar' ? 'يسعدنا أن نسمع منك.' : locale === 'ko' ? '여러분의 의견을 기다립니다.' : 'Kami senang mendengar kabar darimu.'}</h2><p className="muted-copy">{tFn('common.demoData')}</p><div className="contact-detail"><span>{tFn('auth.email')}</span><strong><a href="mailto:LearnyBee03@gmail.com">LearnyBee03@gmail.com</a></strong></div><div className="contact-detail"><span>{locale === 'en' ? 'Sample address' : locale === 'ja' ? '住所例' : locale === 'ar' ? 'عنوان نموذجي' : locale === 'ko' ? '예시 주소' : 'Alamat contoh'}</span><strong>Rawamangun, Jakarta Timur, DKI Jakarta, Indonesia</strong></div><div className="social-links"><a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram ↗</a><a href="https://linkedin.com" target="_blank" rel="noreferrer">LinkedIn ↗</a></div></div><form className="contact-form card-surface" onSubmit={(event) => { event.preventDefault(); setSent(true); setContact({ name: '', email: '', message: '' }); }}><label>{tFn('auth.name')}<input required value={contact.name} onChange={(event) => setContact({ ...contact, name: event.target.value })} /></label><label>{tFn('auth.email')}<input type="email" required value={contact.email} onChange={(event) => setContact({ ...contact, email: event.target.value })} /></label><label>{tFn('public.message')}<textarea rows="5" required value={contact.message} onChange={(event) => setContact({ ...contact, message: event.target.value })} /></label>{sent && <p className="form-success">{locale === 'en' ? 'Thank you. This demo form does not send messages yet.' : locale === 'ja' ? 'ありがとうございます。このデモフォームはまだ送信されません。' : locale === 'ar' ? 'شكرًا لك. لا يرسل هذا النموذج التجريبي الرسائل بعد.' : locale === 'ko' ? '감사합니다. 데모 양식은 아직 메시지를 전송하지 않습니다.' : 'Terima kasih. Formulir demo ini belum mengirim pesan.'}</p>}<button className="button button-primary" type="submit">{tFn('public.send')}<ArrowRight size={16} className="directional-icon" /></button></form></div>}
    {page === 'copyright' && <article className="copyright-panel card-surface"><div className="copyright-icon"><ShieldCheck size={26} /></div><h2>{tFn('public.copyrightLine')}</h2><p>{locale === 'en' ? 'The LearnyBee name, logo, Bee mascot, design, and content are original works of the project team. This academic project does not claim that the work has been officially registered.' : locale === 'ja' ? 'LearnyBeeの名称、ロゴ、Beeマスコット、デザイン、コンテンツは開発チームのオリジナル作品です。本学術プロジェクトは、正式に登録済みであると主張するものではありません。' : locale === 'ar' ? 'اسم LearnyBee والشعار وشخصية Bee والتصميم والمحتوى أعمال أصلية لفريق المشروع. لا يدّعي هذا المشروع الأكاديمي تسجيلها رسميًا.' : locale === 'ko' ? 'LearnyBee 이름, 로고, Bee 마스코트, 디자인 및 콘텐츠는 개발팀의 창작물입니다. 이 학업 프로젝트는 공식 등록을 주장하지 않습니다.' : 'Nama LearnyBee, logo, maskot Bee, desain, dan konten ialah karya orisinal tim pengembang. Proyek akademik ini tidak menyatakan bahwa karya telah terdaftar resmi.'}</p><p className="muted-copy">{locale === 'en' ? 'The contents do not intentionally copy third-party assets. Images on the Founder Profile page were supplied for this project.' : locale === 'ja' ? 'コンテンツは第三者の素材を意図的に複製していません。創業者ページの写真は本プロジェクト向けに提供されたものです。' : locale === 'ar' ? 'لا يتعمّد المحتوى نسخ أصول الغير. الصور في صفحة المؤسسين قُدّمت لهذا المشروع.' : locale === 'ko' ? '콘텐츠는 타인의 자산을 의도적으로 복제하지 않습니다. 창립자 페이지의 사진은 이 프로젝트를 위해 제공되었습니다.' : 'Konten tidak sengaja menyalin aset pihak lain. Foto pada halaman Profil Pendiri disediakan untuk project ini.'}</p></article>}
  </section>;
}

function useModalAccessibility(onClose) {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const previousFocus = document.activeElement;
    const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const getFocusable = () => [...dialog.querySelectorAll(focusableSelector)].filter((element) => {
      const style = window.getComputedStyle(element);
      return !element.disabled && !element.closest('[hidden]') && style.display !== 'none' && style.visibility !== 'hidden';
    });
    const initialFocus = getFocusable()[0] || dialog;
    if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
    try { initialFocus.focus({ preventScroll: true }); } catch { initialFocus.focus(); }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      if (!focusable.length) { event.preventDefault(); dialog.focus(); return; }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    dialog.addEventListener('keydown', handleKeyDown);
    return () => {
      dialog.removeEventListener('keydown', handleKeyDown);
      const fallbackFocus = document.querySelector('.account-trigger, .mobile-menu-toggle');
      const restoreFocus = previousFocus?.isConnected && previousFocus !== document.body ? previousFocus : fallbackFocus;
      if (restoreFocus?.isConnected) {
        try { restoreFocus.focus({ preventScroll: true }); } catch { restoreFocus.focus?.(); }
      }
    };
  }, []);
  return dialogRef;
}

function PasswordRecoveryModal({ tFn, onSubmit, onClose }) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 8) { setError(tFn('auth.passwordLength')); return; }
    if (password !== confirmation) { setError(tFn('auth.passwordMismatch')); return; }
    setBusy(true);
    try { await onSubmit(password); }
    catch (err) { setError(err?.message || tFn('auth.serviceError')); }
    finally { setBusy(false); }
  };
  const dialogRef = useModalAccessibility(onClose);
  return <div className="modal-backdrop recovery-backdrop"><section ref={dialogRef} className="modal-card recovery-modal" role="dialog" aria-modal="true" aria-labelledby="recovery-title">
    <button className="modal-close" type="button" onClick={onClose} aria-label={tFn('aria.close')}><X size={19} /></button>
    <div className="modal-icon"><ShieldCheck size={22} /></div><span className="mini-eyebrow">LEARNYBEE</span><h2 id="recovery-title">{tFn('auth.recoveryTitle')}</h2>
    <form className="auth-form" onSubmit={handleSubmit}>
      <label>{tFn('auth.newPassword')}<input autoComplete="new-password" type="password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
      <label>{tFn('auth.confirmPassword')}<input autoComplete="new-password" type="password" minLength={8} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-primary button-wide" type="submit" disabled={busy}>{busy ? tFn('common.saving') : tFn('auth.updatePassword')}</button>
    </form>
  </section></div>;
}

function SettingsModal({ user, locale, tFn, onClose, onSave, onChangeMode, onLanguage, onDelete }) {
  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSaved(false);
    try { setSaved(Boolean(await onSave({ name: name.trim(), email: email.trim().toLowerCase() }))); }
    finally { setSaving(false); }
  };
  const dialogRef = useModalAccessibility(onClose);
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section ref={dialogRef} className="modal-card settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
    <button className="modal-close" type="button" onClick={onClose} aria-label={tFn('aria.close')}><X size={19} /></button>
    <div className="modal-icon"><Settings size={22} /></div><span className="mini-eyebrow">LEARNYBEE</span><h2 id="settings-title">{tFn('account.settings')}</h2>
    <label>{tFn('account.name')}<input value={name} onChange={(event) => { setName(event.target.value); setSaved(false); }} /></label>
    <label>{tFn('auth.email')}<input type="email" value={email} onChange={(event) => { setEmail(event.target.value); setSaved(false); }} /></label>
    <div className="settings-meta"><span>{tFn('account.mode')}</span><strong>{user.mode === 'umkm' ? tFn('mode.umkm') : tFn('mode.student')}</strong><button className="text-button" type="button" onClick={onChangeMode}>{tFn('account.changeMode')}</button></div>
    <label>{tFn('account.language')}<select value={locale} onChange={(event) => onLanguage(event.target.value)}>{LOCALES.map((item) => <option key={item.code} value={item.code}>{item.native}</option>)}</select></label>
    {saved && <p className="form-success" role="status">{tFn('account.savedCloud')}</p>}
    <button className="danger-link" type="button" onClick={onDelete}>{tFn('account.deleteAccount')}</button>
    <div className="modal-actions"><button className="button button-ghost" type="button" onClick={onClose} disabled={saving}>{tFn('common.cancel')}</button><button className="button button-primary" type="button" onClick={handleSave} disabled={saving}>{saving ? tFn('common.saving') : tFn('account.save')}</button></div>
  </section></div>;
}

function ModeChangeModal({ currentMode, tFn, onClose, onConfirm }) {
  const [mode, setMode] = useState(currentMode);
  const dialogRef = useModalAccessibility(onClose);
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section ref={dialogRef} className="modal-card mode-modal" role="dialog" aria-modal="true" aria-labelledby="mode-dialog-title">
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
  const [user, setUserState] = useState(null);
  const userRef = useRef(null);
  const updateQueueRef = useRef(Promise.resolve());
  const setUser = (nextValue) => {
    const nextUser = typeof nextValue === 'function' ? nextValue(userRef.current) : nextValue;
    userRef.current = nextUser;
    setUserState(nextUser);
  };
  const [authReady, setAuthReady] = useState(false);
  const [isOnline, setIsOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine !== false);
  const [modeConfirmed, setModeConfirmed] = useState(false);
  const [initialRoute] = useState(() => readHistoryRoute());
  const [locale, setLocale] = useState(() => {
    const saved = readLocal('learnybee-language', 'id');
    return LOCALES.some((item) => item.code === saved) ? saved : 'id';
  });
  const [page, setPage] = useState(initialRoute?.page || 'landing');
  const [authTab, setAuthTab] = useState(initialRoute?.authTab || 'signin');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [modeChangeOpen, setModeChangeOpen] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [publicReturn, setPublicReturn] = useState(initialRoute?.publicReturn || 'dashboard');
  const [toast, setToast] = useState('');
  const [learningFlow, setLearningFlow] = useState({ step: 0, level: '', subject: '', major: '', semester: 1, course: '', chapter: '' });
  const [academySelection, setAcademySelection] = useState(null);
  const [hppPreset, setHppPreset] = useState(null);
  const toastTimerRef = useRef(null);
  const authHydrationRef = useRef(null);
  const mainRef = useRef(null);
  const routeContextRef = useRef({ user, modeConfirmed });
  const previousPageRef = useRef(page);
  routeContextRef.current = { user, modeConfirmed };
  const isPublic = PUBLIC_PAGES.includes(page);
  const isRTL = locale === 'ar';
  const tFn = useMemo(() => (key, values) => t(locale, key, values), [locale]);

  const commitPage = useCallback((target, options = {}) => {
    if (!APP_PAGES.has(target)) return false;
    const current = readHistoryRoute();
    const nextAuthTab = options.authTab === 'signup' || options.authTab === 'signin'
      ? options.authTab
      : current?.authTab || 'signin';
    const nextPublicReturn = APP_PAGES.has(options.publicReturn)
      ? options.publicReturn
      : current?.publicReturn || 'dashboard';
    const replace = options.replace === true || current?.page === target;
    const needsHistoryUpdate = replace || current?.page !== target || options.authTab !== undefined || options.publicReturn !== undefined;
    if (needsHistoryUpdate) {
      writeHistoryRoute(target, {
        replace,
        index: options.index,
        authTab: nextAuthTab,
        publicReturn: nextPublicReturn,
      });
    }
    if (options.authTab === 'signup' || options.authTab === 'signin') setAuthTab(options.authTab);
    if (APP_PAGES.has(options.publicReturn)) setPublicReturn(options.publicReturn);
    setPage(target);
    if (options.scroll !== false) scrollToPageTop();
    return true;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (!readHistoryRoute()) {
      writeHistoryRoute(page, { replace: true, index: 0, authTab, publicReturn });
    }
    const handlePopState = (event) => {
      const route = readHistoryRoute(event.state);
      if (!route) return; // Leave ordinary browser navigation untouched.
      const context = routeContextRef.current;
      const target = routeAllowedForSession(route.page, context.user, context.modeConfirmed);
      setAuthTab(route.authTab);
      setPublicReturn(route.publicReturn);
      setSettingsOpen(false);
      setModeChangeOpen(false);
      setRecoveryOpen(false);
      if (target !== route.page) {
        writeHistoryRoute(target, {
          replace: true,
          index: route.index,
          authTab: route.authTab,
          publicReturn: route.publicReturn,
        });
      }
      setPage(target);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (previousPageRef.current === page) return;
    previousPageRef.current = page;
    try { mainRef.current?.focus({ preventScroll: true }); }
    catch { mainRef.current?.focus(); }
  }, [page]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try { window.localStorage.setItem('learnybee-language', JSON.stringify(locale)); } catch { /* local preference is optional */ }
    document.documentElement.lang = locale;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
  }, [locale, isRTL]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const updateConnectionState = () => setIsOnline(typeof navigator === 'undefined' || navigator.onLine !== false);
    window.addEventListener('online', updateConnectionState);
    window.addEventListener('offline', updateConnectionState);
    return () => {
      window.removeEventListener('online', updateConnectionState);
      window.removeEventListener('offline', updateConnectionState);
    };
  }, []);

  const notify = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    if (typeof window !== 'undefined') toastTimerRef.current = window.setTimeout(() => setToast(''), 3600);
  }, []);

  const clearLegacyProfile = (email) => {
    const key = String(email || '').trim().toLowerCase();
    if (!key || typeof window === 'undefined') return;
    try {
      const legacyProfiles = readLocal('learnybee-profiles', {});
      if (legacyProfiles[key]) {
        delete legacyProfiles[key];
        if (Object.keys(legacyProfiles).length) window.localStorage.setItem('learnybee-profiles', JSON.stringify(legacyProfiles));
        else window.localStorage.removeItem('learnybee-profiles');
      }
      const legacySession = readLocal('learnybee-session', null);
      if (legacySession?.email?.toLowerCase() === key) window.localStorage.removeItem('learnybee-session');
    } catch { /* legacy data cleanup must not block sign-in */ }
  };

  const loadAuthProfile = (authUser) => {
    if (authHydrationRef.current?.id === authUser.id) return authHydrationRef.current.promise;
    const email = String(authUser.email || '').trim().toLowerCase();
    const legacyProfiles = readLocal('learnybee-profiles', {});
    const candidate = legacyProfiles && typeof legacyProfiles === 'object' && !Array.isArray(legacyProfiles)
      ? legacyProfiles[email]
      : null;
    const legacy = String(candidate?.email || '').trim().toLowerCase() === email ? candidate : null;
    const promise = loadOrCreateProfile(supabase, authUser, readLocal('learnybee-language', 'id'), legacy)
      .then((profile) => {
        if (legacy) clearLegacyProfile(email);
        return profile;
      })
      .catch((error) => {
        if (authHydrationRef.current?.id === authUser.id) authHydrationRef.current = null;
        throw error;
      });
    authHydrationRef.current = { id: authUser.id, promise };
    return promise;
  };

  useEffect(() => {
    if (!backendConfigured || !supabase) {
      setAuthReady(true);
      return undefined;
    }
    let mounted = true;
    const hydrateSession = async (session) => {
      if (!mounted) return;
      if (!session?.user) {
        authHydrationRef.current = null;
        setModeConfirmed(false);
        setUser(null);
        const currentPage = readHistoryRoute()?.page || 'landing';
        commitPage(PUBLIC_PAGES.includes(currentPage) ? currentPage : 'landing', { replace: true });
        setAuthReady(true);
        return;
      }
      const authUser = session.user;
      if (authHydrationRef.current?.id === authUser.id) {
        try { await authHydrationRef.current.promise; } catch { /* the first request reports the error */ }
        return;
      }
      setModeConfirmed(false);
      try {
        const profile = await loadAuthProfile(authUser);
        if (!mounted) return;
        setUser(profile);
        setLocale(profile.language || 'id');
        const currentPage = readHistoryRoute()?.page || 'landing';
        commitPage(PUBLIC_PAGES.includes(currentPage) ? currentPage : 'mode-select', { replace: true });
        setAuthReady(true);
      } catch (error) {
        console.error('Unable to load the signed-in LearnyBee profile:', error);
        authHydrationRef.current = null;
        commitPage('landing', { replace: true });
        setAuthReady(true);
        notify(t(locale, 'auth.profileLoadFailed'));
      }
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        authHydrationRef.current = null;
        setModeConfirmed(false);
        setUser(null);
        const currentPage = readHistoryRoute()?.page || 'landing';
        commitPage(PUBLIC_PAGES.includes(currentPage) ? currentPage : 'landing', { replace: true });
        setAuthReady(true);
        return;
      }
      if (event === 'PASSWORD_RECOVERY') setRecoveryOpen(true);
      if (event === 'USER_UPDATED' && session?.user) {
        setUser((current) => current ? { ...current, email: session.user.email || current.email } : current);
        return;
      }
      if (session) window.setTimeout(() => { void hydrateSession(session); }, 0);
    });
    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        return hydrateSession(data.session);
      })
      .catch((error) => {
        console.error('Unable to restore the LearnyBee session:', error);
        if (mounted) { setAuthReady(true); notify(t(locale, 'auth.profileLoadFailed')); }
      });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  const updateProfile = (patch) => {
    const savePatch = async () => {
      const current = userRef.current;
      if (!current || !supabase) return false;
      const changes = typeof patch === 'function' ? patch(current) : patch;
      if (!changes || typeof changes !== 'object') return false;
      const allowed = new Set(['name', 'mode', 'language', ...PROFILE_FIELDS]);
      const safeChanges = Object.fromEntries(Object.entries(changes).filter(([key]) => allowed.has(key)));
      if (!Object.keys(safeChanges).length) return true;
      if (Object.hasOwn(safeChanges, 'name') && (typeof safeChanges.name !== 'string' || safeChanges.name.trim().length > 100)) {
        notify(tFn('account.invalidProfile'));
        return false;
      }
      if (Object.hasOwn(safeChanges, 'mode') && !['student', 'umkm'].includes(safeChanges.mode)) return false;
      if (Object.hasOwn(safeChanges, 'language') && !LOCALES.some((item) => item.code === safeChanges.language)) return false;
      try {
        await persistProfilePatch(supabase, safeChanges);
        if (userRef.current?.id === current.id) setUser({ ...userRef.current, ...safeChanges });
        return true;
      } catch (error) {
        console.error('Unable to save the LearnyBee profile:', error);
        notify(tFn('auth.saveFailed'));
        return false;
      }
    };
    const pending = updateQueueRef.current.then(savePatch, savePatch);
    updateQueueRef.current = pending.then(() => undefined, () => undefined);
    return pending;
  };

  const changeLanguage = (code) => {
    if (!LOCALES.some((item) => item.code === code)) return;
    setLocale(code);
    if (user) void updateProfile({ language: code });
  };
  const goToPublic = (target) => {
    if (!PUBLIC_PAGES.includes(target)) return;
    const returnTarget = page === 'landing' ? 'landing' : (isPublic ? publicReturn : page);
    commitPage(target, { publicReturn: returnTarget });
  };
  const navigate = (target) => {
    if (PUBLIC_PAGES.includes(target)) { goToPublic(target); return; }
    if (!user) { openAuth(); return; }
    if (!modeConfirmed || !user.mode) { commitPage('mode-select', { replace: true }); return; }
    if (studentPages.has(target) && user.mode !== 'student') {
      commitPage('dashboard', { replace: true });
      notify(tFn('mode.accessDenied'));
      return;
    }
    if (businessPages.has(target) && user.mode !== 'umkm') {
      commitPage('dashboard', { replace: true });
      notify(tFn('mode.accessDenied'));
      return;
    }
    if (target === 'learn') setLearningFlow(user.lastLearningFlow || { step: 0, level: '', subject: '', major: '', semester: user.lastSemester || 1, course: '', chapter: '' });
    if (target === 'academy') setAcademySelection(user.lastAcademySelection || null);
    commitPage(target);
  };
  const openAuth = (tab = 'signin') => {
    commitPage('landing', { authTab: tab, replace: page === 'landing' });
  };
  const goBack = (fallbackTarget = user ? (modeConfirmed ? 'dashboard' : 'mode-select') : 'landing') => {
    const current = readHistoryRoute();
    if (current?.index > 0 && typeof window !== 'undefined') {
      window.history.back();
      return;
    }
    commitPage(routeAllowedForSession(fallbackTarget, user, modeConfirmed), { replace: true });
  };

  const localizeAuthError = (error) => {
    const message = String(error?.message || '').toLowerCase();
    if (message.includes('email not confirmed')) return tFn('auth.emailUnconfirmed');
    if (message.includes('password') && (message.includes('weak') || message.includes('least'))) return tFn('auth.passwordLength');
    if (message.includes('invalid login') || message.includes('invalid credentials')) return tFn('auth.invalid');
    if (message.includes('already registered') || message.includes('already been registered')) return tFn('auth.emailExists');
    console.error('Supabase Auth error:', error);
    return tFn('auth.serviceError');
  };
  const handleAuth = async ({ type, name, email, password }) => {
    if (!supabase) throw new Error(tFn('auth.backendUnavailable'));
    const normalizedEmail = email.trim().toLowerCase();
    if (type === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: { display_name: name.trim(), language: locale },
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) throw new Error(localizeAuthError(error));
      if (!data.user) throw new Error(tFn('auth.serviceError'));
      if (!data.session) {
        commitPage('landing', { replace: true, authTab: 'signin' });
        setToast(tFn('auth.confirmationSent'));
        return 'confirmation-required';
      }
      setModeConfirmed(false);
      const profile = await loadAuthProfile(data.user);
      setUser(profile);
      setLocale(profile.language || locale);
      commitPage('mode-select', { replace: true });
      setToast('');
      return;
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
    if (error) throw new Error(localizeAuthError(error));
    if (!data.user) throw new Error(tFn('auth.invalid'));
    setModeConfirmed(false);
    const profile = await loadAuthProfile(data.user);
    setUser(profile);
    setLocale(profile.language || locale);
    commitPage('mode-select', { replace: true });
    setToast('');
  };
  const resetPassword = async (email) => {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail.includes('@')) { notify(tFn('auth.enterEmailForReset')); return; }
    if (!supabase) { notify(tFn('auth.backendUnavailable')); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo: window.location.origin });
    if (error) { notify(localizeAuthError(error)); return; }
    notify(tFn('auth.resetSent'));
  };
  const submitRecoveredPassword = async (password) => {
    if (!supabase) throw new Error(tFn('auth.backendUnavailable'));
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(localizeAuthError(error));
    setRecoveryOpen(false);
    notify(tFn('auth.recoverySuccess'));
  };
  const chooseMode = async (mode) => {
    if (!['student', 'umkm'].includes(mode)) return;
    if (!await updateProfile({ mode })) return;
    setModeConfirmed(true);
    commitPage('dashboard');
    notify(tFn('mode.ready'));
  };
  const confirmMode = async (mode) => {
    if (!['student', 'umkm'].includes(mode)) return;
    if (!await updateProfile({ mode })) return;
    setModeConfirmed(true);
    setModeChangeOpen(false);
    setSettingsOpen(false);
    commitPage('dashboard', { replace: true });
    notify(tFn('mode.updated'));
  };
  const saveSettings = async (fields) => {
    const name = String(fields.name || '').trim();
    const email = String(fields.email || '').trim().toLowerCase();
    if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      notify(tFn('account.invalidProfile'));
      return false;
    }
    const emailChanged = email !== userRef.current?.email;
    try {
      if (emailChanged) {
        if (!supabase) { notify(tFn('auth.backendUnavailable')); return false; }
        const { error } = await supabase.auth.updateUser({ email });
        if (error) { notify(localizeAuthError(error)); return false; }
      }
      const saved = await updateProfile({ name });
      if (!saved) return false;
      notify(emailChanged ? tFn('account.emailConfirm') : tFn('account.savedCloud'));
      return true;
    } catch (error) {
      console.error('Unable to update account settings:', error);
      notify(tFn('auth.serviceError'));
      return false;
    }
  };
  const deleteAccount = async () => {
    if (!userRef.current || !supabase || !window.confirm(tFn('account.deleteConfirm'))) return;
    try {
      const { error } = await supabase.functions.invoke('delete-account', { body: {} });
      if (error) throw error;
      clearLegacyProfile(userRef.current.email);
      try { await supabase.auth.signOut({ scope: 'local' }); } catch { /* the account was already removed server-side */ }
      authHydrationRef.current = null;
      setModeConfirmed(false);
      setUser(null);
      commitPage('landing', { replace: true, authTab: 'signin' });
      setSettingsOpen(false);
      setModeChangeOpen(false);
      setRecoveryOpen(false);
      notify(tFn('account.deleted'));
    } catch (error) {
      console.error('Account deletion failed:', error);
      notify(tFn('account.deleteFailed'));
    }
  };
  const signOut = async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) { console.error('Sign out failed:', error); notify(tFn('auth.signOutFailed')); return; }
    }
    authHydrationRef.current = null;
    setModeConfirmed(false);
    setUser(null);
    commitPage('landing', { replace: true, authTab: 'signin' });
    setSettingsOpen(false);
    setModeChangeOpen(false);
    setToast('');
  };
  const markActivity = async (kind, extra = {}) => {
    if (!activityKinds.has(kind)) return false;
    const today = dateStamp();
    const yesterday = addLocalDays(today, -1);
    const createId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const lessonKey = extra.lessonKey || '';
    const result = extra.result ? {
      ...extra.result,
      id: extra.result.id || `${kind}-${createId()}`,
      date: extra.result.date || new Date().toISOString(),
    } : null;
    const eventId = result?.id || extra.eventId || `${kind}-${createId()}`;
    const requestedXp = Number(extra.xp ?? 20);
    const xp = Math.min(100, Math.max(0, Math.round(Number.isFinite(requestedXp) ? requestedXp : 0)));
    return updateProfile((profile) => {
      const previousLog = Array.isArray(profile.activityLog) ? profile.activityLog : [];
      const completedLessonKeys = Array.isArray(profile.completedLessonKeys) ? profile.completedLessonKeys : [];
      if (previousLog.some((event) => event?.id === eventId)) return null;
      if (kind === 'lesson' && (!lessonKey || completedLessonKeys.includes(lessonKey))) return null;
      const activeDates = Array.isArray(profile.activityDates) ? profile.activityDates : [];
      const alreadyActive = profile.lastActiveDate === today;
      const nextStreak = alreadyActive ? Math.max(1, Number(profile.streak) || 1) : profile.lastActiveDate === yesterday ? (Number(profile.streak) || 0) + 1 : 1;
      const patch = {
        streak: nextStreak,
        longestStreak: Math.max(Number(profile.longestStreak) || 0, nextStreak),
        lastActiveDate: today,
        activityDates: [...new Set([...activeDates, today])].sort().slice(-365),
        activityLog: [...previousLog, { id: eventId, kind, date: today, xp, resultId: result?.id || null }].slice(-500),
        xp: (Number(profile.xp) || 0) + xp,
        weeklySessions: (Number(profile.weeklySessions) || 0) + (alreadyActive ? 0 : 1),
        gameRounds: kind === 'game' ? (Number(profile.gameRounds) || 0) + 1 : profile.gameRounds,
      };
      if (kind === 'lesson') {
        patch.completedLessons = (Number(profile.completedLessons) || 0) + 1;
        patch.completedLessonKeys = [...completedLessonKeys, lessonKey];
      }
      if (result) patch.quizResults = [...(Array.isArray(profile.quizResults) ? profile.quizResults : []), result].slice(-200);
      if (result?.isUtbk) patch.utbkResults = [...(Array.isArray(profile.utbkResults) ? profile.utbkResults : []), result].slice(-200);
      return patch;
    });
  };
  const completeSummary = async () => {
    const saved = await markActivity('material', { xp: 20 });
    if (saved) notify(tFn('summary.savedToHistory'));
  };
  const completePlannerTask = async () => {
    const saved = await markActivity('planner', { xp: 10 });
    if (saved) notify(tFn('planner.saved'));
    return saved;
  };
  const completeQuiz = async (result) => {
    const saved = await markActivity('quiz', { result, xp: 25 });
    if (saved) notify(tFn('quiz.savedToHistory'));
    return saved;
  };
  const completeTryout = async (result) => {
    const saved = await markActivity('tryout', { result, xp: 35 });
    if (saved) notify(tFn('tryout.savedToHistory'));
    return saved;
  };
  const completeLesson = async (lessonKey) => {
    const saved = await markActivity('lesson', { lessonKey, xp: 20 });
    if (saved) notify(tFn('learn.savedProgress'));
    return saved;
  };
  const completeGame = async (xp) => {
    const saved = await markActivity('game', { xp });
    if (saved) notify(tFn('games.rewardSaved', { xp }));
  };
  const completeFocus = async () => {
    const saved = await markActivity('focus', { xp: 20 });
    if (saved) notify(tFn('focus.complete'));
  };
  const recordIdeaCost = async (record) => {
    const amount = Number(record?.amount);
    if (!Number.isFinite(amount) || amount <= 0) return;
    const transaction = { ...record, amount, id: `idea-${globalThis.crypto?.randomUUID?.() || Date.now()}`, type: 'expense', date: dateStamp() };
    if (!await updateProfile((profile) => ({ transactions: [...(profile.transactions || []), transaction] }))) return;
    commitPage('bookkeeping');
    notify(tFn('business.recorded'));
  };
  const openHppPreset = async (preset) => {
    if (!await updateProfile({ hppPreset: preset })) return;
    setHppPreset(preset);
    commitPage('hpp');
  };
  const openMarketingStrategy = async (idea) => {
    const saved = await updateProfile({ lastBusinessIdea: idea?.id || '' });
    if (saved) commitPage('marketing');
  };
  const saveLearningFlow = (nextFlow) => {
    const resolved = typeof nextFlow === 'function' ? nextFlow(learningFlow) : nextFlow;
    if (!resolved || typeof resolved !== 'object') return;
    setLearningFlow(resolved);
    void updateProfile({
      lastLevel: resolved.level || '',
      lastMajor: resolved.major || '',
      lastSemester: Number(resolved.semester) || 1,
      lastCourse: resolved.course || '',
      lastSubject: resolved.subject || '',
      lastChapter: resolved.chapter || '',
      lastLearningFlow: resolved,
    });
  };
  const updateAcademySelection = (selection) => {
    setAcademySelection(selection);
    void updateProfile({ lastAcademySelection: selection });
  };
  const currentStreak = getStreakState(user?.activityDates || []).current;
  const currentUser = user ? { ...user, streakDisplay: currentStreak } : null;
  const routeMode = studentPages.has(page) ? 'student' : businessPages.has(page) ? 'umkm' : null;

  useEffect(() => {
    if (isPublic || page === 'landing') return;
    if (!user) { commitPage('landing', { replace: true }); return; }
    if (!modeConfirmed || !user.mode) { if (page !== 'mode-select') commitPage('mode-select', { replace: true }); return; }
    if (routeMode && routeMode !== user.mode) commitPage('dashboard', { replace: true });
  }, [commitPage, isPublic, modeConfirmed, page, routeMode, user]);

  if (!authReady) return <div className="auth-loading-screen" role="status"><span className="small-spinner" />{tFn('common.loading')}</div>;
  return <div className={`app-root ${isRTL ? 'rtl-app' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
    {user && page !== 'landing' && page !== 'mode-select' ? <AppHeader user={currentUser} page={page} locale={locale} onLanguage={changeLanguage} tFn={tFn} onNavigate={navigate} onOpenSettings={() => setSettingsOpen(true)} onOpenFounders={() => goToPublic('founders')} onLogout={signOut} /> : null}
    {user && page === 'mode-select' && <OnboardingHeader user={user} locale={locale} onLanguage={changeLanguage} tFn={tFn} onLogout={signOut} />}
    {!user && page !== 'landing' && <GuestHeader locale={locale} onLanguage={changeLanguage} tFn={tFn} onSignIn={(tab) => openAuth(tab || 'signin')} onAbout={() => goToPublic('company')} onHome={() => commitPage('landing')} />}
    {!isOnline && <div className="offline-status" role="status" aria-live="polite"><WifiOff size={17} aria-hidden="true" /><span>{tFn('common.offlineNotice')}</span></div>}
    <main ref={mainRef} id="main-content" tabIndex={-1} className={`main-content ${isPublic ? 'public-main' : ''}`}>
      {page === 'landing' && <AuthLanding key={authTab} locale={locale} onLanguage={changeLanguage} tFn={tFn} onSubmit={handleAuth} onResetPassword={resetPassword} backendReady={backendConfigured} onAbout={() => goToPublic('company')} onPublic={goToPublic} initialTab={authTab} toast={toast} />}
      {page === 'mode-select' && user && <ModeChooser tFn={tFn} user={user} onChoose={chooseMode} />}
      {isPublic && <PublicPage page={page} locale={locale} tFn={tFn} onBack={() => goBack(publicReturn === 'landing' && user ? 'dashboard' : publicReturn)} notify={notify} />}
      <Suspense fallback={<div className="page-loading-state" role="status"><span className="small-spinner" />{tFn('common.loading')}</div>}>
      {modeConfirmed && user?.mode && !isPublic && page !== 'landing' && page !== 'mode-select' && <>
        {page === 'dashboard' && <DashboardView user={currentUser} locale={locale} tFn={tFn} navigate={navigate} />}
        {page === 'summary' && <SummaryView locale={locale} tFn={tFn} onComplete={completeSummary} />}
        {page === 'quiz' && <QuizView locale={locale} tFn={tFn} user={currentUser} onComplete={completeQuiz} />}
        {page === 'planner' && user.mode === 'student' && <PlannerView user={currentUser} updateUser={updateProfile} locale={locale} tFn={tFn} onComplete={completePlannerTask} onSaved={() => notify(tFn('planner.saved'))} />}
        {page === 'focus' && user.mode === 'student' && <FocusView locale={locale} tFn={tFn} onComplete={completeFocus} />}
        {page === 'tutor' && user.mode === 'student' && <TutorErrorBoundary locale={locale}><TutorView key={currentUser.id} user={currentUser} locale={locale} tFn={tFn} /></TutorErrorBoundary>}
        {page === 'learn' && user.mode === 'student' && <LearnView flow={learningFlow} setFlow={saveLearningFlow} user={currentUser} locale={locale} tFn={tFn} onComplete={completeLesson} navigate={navigate} />}
        {page === 'games' && user.mode === 'student' && <GamesView locale={locale} tFn={tFn} user={currentUser} onComplete={completeGame} navigate={navigate} />}
        {page === 'utbk' && user.mode === 'student' && <UtbkView user={currentUser} updateUser={updateProfile} locale={locale} tFn={tFn} navigate={navigate} />}
        {page === 'tryout' && user.mode === 'student' && <TryoutView locale={locale} tFn={tFn} user={currentUser} onComplete={completeTryout} navigate={navigate} />}
        {page === 'bookkeeping' && user.mode === 'umkm' && <BookkeepingView user={currentUser} updateUser={updateProfile} locale={locale} tFn={tFn} notify={notify} />}
        {page === 'hpp' && user.mode === 'umkm' && <HppView locale={locale} tFn={tFn} preset={hppPreset || user.hppPreset} />}
        {page === 'ideas' && user.mode === 'umkm' && <IdeasView user={currentUser} updateUser={updateProfile} locale={locale} tFn={tFn} onUseHpp={openHppPreset} onRecord={recordIdeaCost} onOpenMarketing={openMarketingStrategy} navigate={navigate} />}
        {page === 'business-plans' && user.mode === 'umkm' && <BusinessPlansView user={currentUser} updateUser={updateProfile} locale={locale} tFn={tFn} navigate={navigate} />}
        {page === 'marketing' && user.mode === 'umkm' && <MarketingView user={currentUser} updateUser={updateProfile} locale={locale} tFn={tFn} navigate={navigate} />}
        {page === 'academy' && <AcademyView user={currentUser} updateUser={updateProfile} locale={locale} tFn={tFn} selection={academySelection} setSelection={updateAcademySelection} navigate={navigate} />}
      </>}
      </Suspense>
    </main>
    <SiteFooter locale={locale} tFn={tFn} onPublic={goToPublic} />
    {settingsOpen && user && <SettingsModal user={user} locale={locale} tFn={tFn} onClose={() => setSettingsOpen(false)} onSave={saveSettings} onChangeMode={() => { setSettingsOpen(false); setModeChangeOpen(true); }} onLanguage={changeLanguage} onDelete={deleteAccount} />}
    {modeChangeOpen && user && <ModeChangeModal currentMode={user.mode} tFn={tFn} onClose={() => setModeChangeOpen(false)} onConfirm={confirmMode} />}
    {recoveryOpen && <PasswordRecoveryModal tFn={tFn} onSubmit={submitRecoveredPassword} onClose={() => setRecoveryOpen(false)} />}
    <Toast message={toast} onDismiss={() => setToast('')} />
  </div>;
}
