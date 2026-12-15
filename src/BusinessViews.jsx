import React, { useMemo, useState } from 'react';
import './business-expansion.css';
import {
  ArrowLeft, ArrowRight, Bookmark, BriefcaseBusiness, Calculator, Check, CheckCircle2,
  CircleHelp, FileText, Heart, Lightbulb, Search, ShieldCheck, Sparkles, TrendingUp,
  Users, X,
} from 'lucide-react';
import { businessCategories, businessIdeas } from './data.js';
import { buildBusinessPlan } from './businessExpansion.js';
import { localizeData } from './i18n.js';

const money = (amount, locale = 'id') => new Intl.NumberFormat(
  locale === 'en' ? 'en-ID' : locale === 'ja' ? 'ja-JP' : locale === 'ar' ? 'ar' : locale === 'ko' ? 'ko-KR' : locale === 'ms' ? 'ms-MY' : 'id-ID',
  { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 },
).format(Number(amount || 0));

const TEXT = {
  id: {
    eyebrow: 'LEARNYBEE BUSINESS SPACE', title: 'Ide Usaha', subtitle: 'Jelajahi contoh yang dapat diuji dalam skala kecil. Angka dan peluang di bawah adalah ilustrasi, bukan jaminan hasil.',
    search: 'Cari ide, kebutuhan, atau bahan', searchPlaceholder: 'Contoh: hampers, pelanggan kos, sayur…', category: 'Kategori', allCategories: 'Semua kategori', difficulty: 'Tingkat kesulitan', allDifficulties: 'Semua tingkat', capital: 'Perkiraan modal', favorites: 'Tampilkan favorit saja', clear: 'Hapus filter', categoryHeading: 'Jelajahi 15 kategori', results: 'Ide yang cocok', resultCount: 'ide ditemukan', showMore: 'Tampilkan ide lainnya', showLess: 'Tampilkan lebih sedikit', favorite: 'Simpan ide', unFavorite: 'Hapus dari favorit', favoriteSaved: 'Ide ditambahkan ke favorit.', favoriteRemoved: 'Ide dihapus dari favorit.', compare: 'Bandingkan', compared: 'Dipilih', open: 'Lihat detail', noResults: 'Belum ada ide yang cocok', noResultsHint: 'Coba kata kunci atau filter modal yang berbeda.', compareTitle: 'Perbandingan ide', compareLimit: 'Pilih hingga tiga ide untuk dibandingkan.', removeCompare: 'Hapus dari perbandingan', closeCompare: 'Tutup perbandingan', back: 'Kembali ke katalog', detail: 'Rencana contoh usaha', opportunity: 'Peluang', target: 'Target pelanggan', problem: 'Masalah pelanggan', edge: 'Pembeda yang ditawarkan', capitalLabel: 'Perkiraan modal awal', difficultyLabel: 'Kesulitan', costs: 'Biaya produksi contoh', materials: 'Bahan', equipment: 'Alat/perlengkapan', steps: 'Langkah menjalankan', unitHpp: 'HPP per unit', price: 'Harga jual simulasi', grossUnit: 'Selisih kotor per unit', simulation: 'Simulasi bulanan ilustratif', units: 'unit terjual (asumsi)', revenue: 'Omzet simulasi', overhead: 'Biaya operasional bulanan (asumsi)', profit: 'Laba simulasi sebelum pajak dan biaya tak terduga', marketing: 'Pemasaran', branding: 'Arah merek', risks: 'Risiko dan mitigasi', calculate: 'Hitung HPP', createPlan: 'Buat rencana usaha', marketingPlan: 'Buka strategi pemasaran', record: 'Catat modal contoh', costNote: 'Angka ini hanya estimasi edukatif. HPP dari biaya langsung yang ditampilkan; belum tentu mencakup upah pemilik, pajak, biaya platform, ongkir, izin, atau perubahan harga. Validasi biaya dan keamanan sesuai aturan setempat.', planSaved: 'Rencana tersimpan di profil akun.', compareAdded: 'Tambahkan pilihan lain untuk membandingkan.', beginner: 'Pemula', intermediate: 'Menengah', advanced: 'Menantang', budgetLow: 'Di bawah Rp500 ribu', budgetMid: 'Rp500 ribu–Rp1 juta', budgetHigh: 'Di atas Rp1 juta',
    plansTitle: 'Rencana Usaha', plansSubtitle: 'Simpan dan perbarui ringkasan rencana usaha milikmu. Data tersimpan di profil akun.', plansEmpty: 'Belum ada rencana usaha tersimpan.', createFromIdeas: 'Pilih ide untuk memulai', savePlan: 'Simpan perubahan', deletePlan: 'Hapus rencana', updated: 'Perubahan tersimpan.', planTitle: 'Nama rencana', targetMarket: 'Target pelanggan', customerProblem: 'Masalah yang dibantu', value: 'Nilai/pembeda', priceField: 'Harga jual target (Rp)', startupBudget: 'Batas modal awal (Rp)', monthlyTarget: 'Target unit per bulan', channel: 'Kanal pemasaran', nextStep: 'Langkah berikutnya', notes: 'Catatan tambahan', planEstimate: 'Simulasi dari target (ilustratif)',
  },
  en: {
    eyebrow: 'LEARNYBEE BUSINESS SPACE', title: 'Business Ideas', subtitle: 'Explore examples you can test at a small scale. The opportunities and figures below are illustrative, not guaranteed outcomes.',
    search: 'Search ideas, needs, or materials', searchPlaceholder: 'For example: gift box, dorm residents, greens…', category: 'Category', allCategories: 'All categories', difficulty: 'Difficulty', allDifficulties: 'All levels', capital: 'Estimated capital', favorites: 'Show favorites only', clear: 'Clear filters', categoryHeading: 'Explore 15 categories', results: 'Matching ideas', resultCount: 'ideas found', showMore: 'Show more ideas', showLess: 'Show fewer ideas', favorite: 'Save idea', unFavorite: 'Remove favorite', favoriteSaved: 'Idea added to favorites.', favoriteRemoved: 'Idea removed from favorites.', compare: 'Compare', compared: 'Selected', open: 'View details', noResults: 'No matching ideas yet', noResultsHint: 'Try a different keyword or capital range.', compareTitle: 'Idea comparison', compareLimit: 'Choose up to three ideas to compare.', removeCompare: 'Remove from comparison', closeCompare: 'Close comparison', back: 'Back to catalog', detail: 'Illustrative business outline', opportunity: 'Opportunity', target: 'Target customers', problem: 'Customer problem', edge: 'Differentiator', capitalLabel: 'Estimated startup capital', difficultyLabel: 'Difficulty', costs: 'Example production costs', materials: 'Materials', equipment: 'Tools/equipment', steps: 'Operating steps', unitHpp: 'Unit cost (HPP)', price: 'Illustrative selling price', grossUnit: 'Gross difference per unit', simulation: 'Illustrative monthly scenario', units: 'units sold (assumption)', revenue: 'Scenario revenue', overhead: 'Monthly operating costs (assumption)', profit: 'Scenario profit before tax and unexpected costs', marketing: 'Marketing', branding: 'Brand direction', risks: 'Risks and mitigation', calculate: 'Calculate HPP', createPlan: 'Create business plan', marketingPlan: 'Open marketing strategy', record: 'Record sample startup cost', costNote: 'These are educational estimates only. HPP uses the displayed direct costs and may exclude owner labor, taxes, platform fees, delivery, permits, and price changes. Validate costs and local safety requirements.', planSaved: 'Plan saved to your account profile.', compareAdded: 'Select another idea to compare.', beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced', budgetLow: 'Under IDR 500k', budgetMid: 'IDR 500k–1m', budgetHigh: 'Over IDR 1m',
    plansTitle: 'Business Plans', plansSubtitle: 'Save and update your business-plan outlines. Data is stored in your account profile.', plansEmpty: 'No saved business plans yet.', createFromIdeas: 'Choose an idea to start', savePlan: 'Save changes', deletePlan: 'Delete plan', updated: 'Changes saved.', planTitle: 'Plan name', targetMarket: 'Target customers', customerProblem: 'Customer problem', value: 'Value/differentiator', priceField: 'Target selling price (IDR)', startupBudget: 'Startup budget cap (IDR)', monthlyTarget: 'Monthly unit target', channel: 'Marketing channel', nextStep: 'Next step', notes: 'Additional notes', planEstimate: 'Illustrative target scenario',
  },
  ms: {
    eyebrow: 'LEARNYBEE BUSINESS SPACE', title: 'Idea Perniagaan', subtitle: 'Terokai contoh yang boleh diuji secara kecil-kecilan. Peluang dan angka di bawah ialah ilustrasi, bukan jaminan hasil.',
    search: 'Cari idea, keperluan atau bahan', searchPlaceholder: 'Contoh: hamper, penghuni kolej, sayur…', category: 'Kategori', allCategories: 'Semua kategori', difficulty: 'Tahap kesukaran', allDifficulties: 'Semua tahap', capital: 'Anggaran modal', favorites: 'Tunjukkan kegemaran sahaja', clear: 'Kosongkan penapis', categoryHeading: 'Terokai 15 kategori', results: 'Idea sepadan', resultCount: 'idea ditemui', showMore: 'Tunjukkan lebih banyak', showLess: 'Tunjukkan lebih sedikit', favorite: 'Simpan idea', unFavorite: 'Buang kegemaran', favoriteSaved: 'Idea ditambah ke kegemaran.', favoriteRemoved: 'Idea dibuang daripada kegemaran.', compare: 'Bandingkan', compared: 'Dipilih', open: 'Lihat butiran', noResults: 'Tiada idea sepadan', noResultsHint: 'Cuba kata kunci atau julat modal lain.', compareTitle: 'Perbandingan idea', compareLimit: 'Pilih sehingga tiga idea untuk dibandingkan.', removeCompare: 'Buang daripada perbandingan', closeCompare: 'Tutup perbandingan', back: 'Kembali ke katalog', detail: 'Rangka perniagaan ilustrasi', opportunity: 'Peluang', target: 'Pelanggan sasaran', problem: 'Masalah pelanggan', edge: 'Kelainan', capitalLabel: 'Anggaran modal permulaan', difficultyLabel: 'Kesukaran', costs: 'Contoh kos pengeluaran', materials: 'Bahan', equipment: 'Alat/peralatan', steps: 'Langkah operasi', unitHpp: 'Kos seunit (HPP)', price: 'Harga jualan ilustrasi', grossUnit: 'Perbezaan kasar seunit', simulation: 'Senario bulanan ilustrasi', units: 'unit terjual (andaian)', revenue: 'Hasil simulasi', overhead: 'Kos operasi bulanan (andaian)', profit: 'Untung simulasi sebelum cukai dan kos luar jangka', marketing: 'Pemasaran', branding: 'Arah jenama', risks: 'Risiko dan mitigasi', calculate: 'Kira HPP', createPlan: 'Bina rancangan perniagaan', marketingPlan: 'Buka strategi pemasaran', record: 'Catat modal contoh', costNote: 'Angka ini hanya anggaran pendidikan. HPP menggunakan kos langsung yang dipaparkan dan mungkin tidak termasuk upah pemilik, cukai, yuran platform, penghantaran, permit atau perubahan harga.', planSaved: 'Rancangan disimpan dalam profil akaun.', compareAdded: 'Pilih idea lain untuk dibandingkan.', beginner: 'Pemula', intermediate: 'Pertengahan', advanced: 'Mencabar', budgetLow: 'Di bawah Rp500 ribu', budgetMid: 'Rp500 ribu–Rp1 juta', budgetHigh: 'Lebih Rp1 juta',
    plansTitle: 'Rancangan Perniagaan', plansSubtitle: 'Simpan dan kemas kini rangka rancangan perniagaan. Data disimpan dalam profil akaun.', plansEmpty: 'Belum ada rancangan perniagaan yang disimpan.', createFromIdeas: 'Pilih idea untuk bermula', savePlan: 'Simpan perubahan', deletePlan: 'Padam rancangan', updated: 'Perubahan disimpan.', planTitle: 'Nama rancangan', targetMarket: 'Pelanggan sasaran', customerProblem: 'Masalah pelanggan', value: 'Nilai/kelainan', priceField: 'Harga jualan sasaran (Rp)', startupBudget: 'Had modal permulaan (Rp)', monthlyTarget: 'Sasaran unit bulanan', channel: 'Saluran pemasaran', nextStep: 'Langkah seterusnya', notes: 'Catatan tambahan', planEstimate: 'Senario sasaran ilustrasi',
  },
};

const textFor = (locale) => TEXT[locale] || TEXT.id;
const titleCase = (value) => value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
const displayName = (name, locale) => localizeData(name, locale);
const estimatedMarginPercent = (idea) => Math.round((Number(idea.targetMargin) || 0) * 100);

function PageHeading({ eyebrow, title, subtitle, actions }) {
  return <div className="page-heading-row"><div className="page-heading-copy"><div className="section-kicker"><span className="eyebrow-dot" />{eyebrow}</div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{actions && <div className="page-heading-actions">{actions}</div>}</div>;
}

function IdeaCard({ idea, locale, copy, isFavorite, compared, onToggleFavorite, onToggleCompare, onOpen }) {
  const difficulty = idea.difficulty === 'Pemula' ? copy.beginner : idea.difficulty === 'Menantang' ? copy.advanced : copy.intermediate;
  return <article className="business-idea-card card-surface">
    <div className="idea-card-top"><span className="idea-emoji">{idea.icon || '✨'}</span><button className={`favorite-button ${isFavorite ? 'saved' : ''}`} type="button" aria-label={isFavorite ? copy.unFavorite : copy.favorite} aria-pressed={isFavorite} onClick={() => onToggleFavorite(idea)}><Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} /></button></div>
    <span className="mini-eyebrow">{displayName(idea.category, locale)} · {displayName(idea.sub, locale)}</span>
    <h2>{displayName(idea.name, locale)}</h2><p>{idea.description || idea.desc}</p>
    <div className="idea-facts"><span><small>{copy.capitalLabel}</small><strong>{money(idea.capital, locale)}</strong></span><span><small>{copy.unitHpp}</small><strong>{money(idea.unitHpp, locale)}</strong></span></div>
    <div className="idea-card-bottom"><span className="difficulty-chip">{difficulty}</span><div className="idea-card-actions"><button type="button" className={`text-button compare-toggle ${compared ? 'active' : ''}`} aria-pressed={compared} onClick={() => onToggleCompare(idea)}>{compared ? <Check size={14} /> : <Bookmark size={14} />}{copy.compare}</button><button type="button" className="text-button" onClick={() => onOpen(idea)}>{copy.open}<ArrowRight size={14} /></button></div></div>
  </article>;
}

export function BusinessIdeasView({ user, updateUser, locale = 'id', tFn, onUseHpp, onRecord, onOpenMarketing, navigate }) {
  const copy = textFor(locale);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [capitalFilter, setCapitalFilter] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [comparisonIds, setComparisonIds] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const savedFavorites = Array.isArray(user.favorites) ? user.favorites : [];
  const allIdeas = businessIdeas;
  const hasFilters = Boolean(query.trim() || categoryFilter !== 'all' || difficultyFilter !== 'all' || capitalFilter !== 'all' || favoritesOnly);
  const filteredIdeas = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase(locale);
    return allIdeas.filter((idea) => {
      const haystack = [idea.name, idea.description, idea.desc, idea.opportunity, idea.targetMarket, idea.consumerProblem, idea.category, idea.sub, ...(idea.materials || [])].join(' ').toLocaleLowerCase(locale);
      const matchesQuery = !normalizedQuery || haystack.includes(normalizedQuery);
      const matchesCategory = categoryFilter === 'all' || idea.category === categoryFilter;
      const matchesDifficulty = difficultyFilter === 'all' || idea.difficulty === difficultyFilter;
      const capital = Number(idea.capital || 0);
      const matchesCapital = capitalFilter === 'all'
        || capitalFilter === 'low' && capital < 500000
        || capitalFilter === 'mid' && capital >= 500000 && capital <= 1000000
        || capitalFilter === 'high' && capital > 1000000;
      const matchesFavorite = !favoritesOnly || savedFavorites.includes(idea.name) || savedFavorites.includes(idea.id);
      return matchesQuery && matchesCategory && matchesDifficulty && matchesCapital && matchesFavorite;
    });
  }, [allIdeas, query, locale, categoryFilter, difficultyFilter, capitalFilter, favoritesOnly, savedFavorites]);
  const comparisonIdeas = comparisonIds.map((id) => allIdeas.find((idea) => idea.id === id)).filter(Boolean);
  const favorite = (idea) => savedFavorites.includes(idea.name) || savedFavorites.includes(idea.id);
  const toggleFavorite = async (idea) => {
    setSaveMessage('');
    const saved = await updateUser((profile) => {
      const favorites = Array.isArray(profile.favorites) ? profile.favorites : [];
      const hasFavorite = favorites.includes(idea.name) || favorites.includes(idea.id);
      return { favorites: hasFavorite ? favorites.filter((item) => item !== idea.name && item !== idea.id) : [...favorites, idea.name] };
    });
    if (saved) setSaveMessage(favorite(idea) ? copy.favoriteRemoved : copy.favoriteSaved);
  };
  const toggleCompare = (idea) => {
    setComparisonIds((current) => {
      if (current.includes(idea.id)) return current.filter((id) => id !== idea.id);
      if (current.length >= 3) return current;
      return [...current, idea.id];
    });
  };
  const resetFilters = () => { setQuery(''); setCategoryFilter('all'); setDifficultyFilter('all'); setCapitalFilter('all'); setFavoritesOnly(false); setShowAll(false); };
  const pageTitle = selectedIdea ? displayName(selectedIdea.name, locale) : copy.title;
  const categoryTitle = (name) => displayName(name, locale);
  const visibleIdeas = showAll || hasFilters ? filteredIdeas : filteredIdeas.slice(0, 12);
  const openHpp = (idea) => {
    const targetMargin = Math.max(0.05, Math.min(0.7, Number(idea.targetMargin || 0.3)));
    const markup = Math.round((targetMargin / (1 - targetMargin)) * 100);
    onUseHpp({ items: idea.costItems, labor: 0, other: 0, quantity: idea.costQuantity || 1, margin: markup, sourceIdea: idea.name });
  };
  const createPlan = async (idea) => {
    setSaveMessage('');
    const existing = (Array.isArray(user.businessPlans) ? user.businessPlans : []).find((item) => item.ideaId === idea.id);
    const plan = buildBusinessPlan(idea, existing || {});
    const saved = await updateUser((profile) => {
      const plans = Array.isArray(profile.businessPlans) ? profile.businessPlans : [];
      return { businessPlans: [plan, ...plans.filter((item) => item.ideaId !== idea.id)].slice(0, 100) };
    });
    if (saved) {
      setSaveMessage(copy.planSaved);
      navigate('business-plans');
    }
  };
  const openMarketing = async (idea) => {
    if (onOpenMarketing) await onOpenMarketing(idea);
    else navigate('marketing');
  };

  if (selectedIdea) {
    const idea = selectedIdea;
    const targetMargin = estimatedMarginPercent(idea);
    const grossUnit = Number(idea.suggestedPrice) - Number(idea.unitHpp);
    const detailSections = [
      [copy.opportunity, idea.opportunity], [copy.target, idea.targetMarket],
      [copy.problem, idea.consumerProblem], [copy.edge, idea.advantage],
    ];
    return <div className="page-shell business-ideas-page">
      <div className="idea-detail-top"><button type="button" className="back-link" onClick={() => setSelectedIdea(null)}><ArrowLeft size={16} />{copy.back}</button><span className="small-pill">{displayName(idea.category, locale)} · {displayName(idea.sub, locale)}</span></div>
      <PageHeading eyebrow={copy.eyebrow} title={pageTitle} subtitle={idea.description || idea.desc} actions={<button type="button" className={`button ${favorite(idea) ? 'button-primary' : 'button-ghost'} button-small`} onClick={() => toggleFavorite(idea)}><Heart size={15} fill={favorite(idea) ? 'currentColor' : 'none'} />{favorite(idea) ? copy.unFavorite : copy.favorite}</button>} />
      <div className="idea-detail-layout expanded-idea-detail">
        <main className="idea-detail-main">
          <section className="idea-recipe-card card-surface">
            <div className="idea-detail-heading"><span className="idea-emoji big">{idea.icon || '✨'}</span><div><span className="mini-eyebrow">{copy.detail}</span><h2>{copy.opportunity} &amp; {copy.target}</h2></div></div>
            <div className="idea-opportunity-grid">{detailSections.map(([label, value]) => <article key={label}><span className="mini-eyebrow">{label}</span><p>{value}</p></article>)}</div>
            <h3>{copy.costs}</h3><ul className="ingredient-list">{idea.costItems.map((item) => <li key={item.name}><span>{item.name}</span><strong>{money(item.cost, locale)}</strong></li>)}</ul>
            <div className="idea-resource-grid"><section><h3>{copy.materials}</h3><ul className="lesson-recap">{idea.materials.map((item) => <li key={item}>{item}</li>)}</ul></section><section><h3>{copy.equipment}</h3><ul className="lesson-recap">{idea.equipment.map((item) => <li key={item}>{item}</li>)}</ul></section></div>
            <h3>{copy.steps}</h3><ol className="recipe-steps">{idea.steps.map((step) => <li key={step}>{step}</li>)}</ol>
            <div className="idea-resource-grid"><section><h3>{copy.marketing}</h3><ul className="lesson-recap">{idea.marketing.map((item) => <li key={item}>{item}</li>)}</ul></section><section><h3>{copy.branding}</h3><ul className="lesson-recap">{idea.branding.map((item) => <li key={item}>{item}</li>)}</ul></section></div>
            <h3>{copy.risks}</h3><ul className="idea-risk-list">{idea.risks.map(({ risk, solution }) => <li key={risk}><strong>{risk}</strong><span>{solution}</span></li>)}</ul>
          </section>
        </main>
        <aside className="idea-detail-aside">
          <section className="idea-budget-card expanded-idea-budget"><span className="mini-eyebrow">{copy.capitalLabel}</span><h2>{money(idea.capital, locale)}</h2><div className="idea-budget-meta"><span>{copy.difficultyLabel}<b>{idea.difficulty === 'Pemula' ? copy.beginner : idea.difficulty === 'Menantang' ? copy.advanced : copy.intermediate}</b></span><span>{copy.unitHpp}<b>{money(idea.unitHpp, locale)}</b></span></div>
            <div className="idea-simulation"><span className="mini-eyebrow">{copy.simulation}</span><div><small>{copy.price}</small><strong>{money(idea.suggestedPrice, locale)}</strong></div><div><small>{copy.grossUnit}</small><strong>{money(grossUnit, locale)} · {targetMargin}% {locale === 'en' ? 'target margin' : locale === 'ms' ? 'margin sasaran' : 'margin sasaran'}</strong></div><div><small>{idea.monthlyUnits} {copy.units}</small><strong>{copy.revenue}: {money(idea.scenarioRevenue, locale)}</strong></div><div><small>{copy.overhead}</small><strong>{money(idea.monthlyOverhead, locale)}</strong></div><div className="idea-scenario-profit"><small>{copy.profit}</small><strong>{money(idea.scenarioProfit, locale)}</strong></div></div>
            <p className="idea-data-note"><CircleHelp size={14} />{copy.costNote}</p>
            <button className="button button-white button-wide" type="button" onClick={() => openHpp(idea)}><Calculator size={16} />{copy.calculate}</button>
            <button className="button button-translucent button-wide" type="button" onClick={() => createPlan(idea)}><FileText size={16} />{copy.createPlan}</button>
            <button className="button button-translucent button-wide" type="button" onClick={() => openMarketing(idea)}><TrendingUp size={16} />{copy.marketingPlan}</button>
            <button className="button button-translucent button-wide" type="button" onClick={() => onRecord?.({ name: `${locale === 'en' ? 'Illustrative startup capital' : 'Modal awal contoh'} · ${idea.name}`, amount: idea.capital })}><Bookmark size={16} />{copy.record}</button>
          </section>
        </aside>
      </div>
    </div>;
  }

  const limit = 12;
  return <div className="page-shell business-ideas-page">
    <PageHeading eyebrow={copy.eyebrow} title={copy.title} subtitle={copy.subtitle} actions={<span className="small-pill"><Lightbulb size={14} />{allIdeas.length} {copy.resultCount}</span>} />
    <section className="idea-catalog-toolbar card-surface" aria-label={copy.search}>
      <label className="idea-search-field"><Search size={18} /><span className="sr-only">{copy.search}</span><input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setShowAll(false); }} placeholder={copy.searchPlaceholder} /></label>
      <div className="idea-filter-row">
        <label><span>{copy.category}</span><select value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setShowAll(false); }}><option value="all">{copy.allCategories}</option>{businessCategories.map((item) => <option key={item.name} value={item.name}>{categoryTitle(item.name)}</option>)}</select></label>
        <label><span>{copy.difficulty}</span><select value={difficultyFilter} onChange={(event) => setDifficultyFilter(event.target.value)}><option value="all">{copy.allDifficulties}</option><option value="Pemula">{copy.beginner}</option><option value="Menengah">{copy.intermediate}</option><option value="Menantang">{copy.advanced}</option></select></label>
        <label><span>{copy.capital}</span><select value={capitalFilter} onChange={(event) => setCapitalFilter(event.target.value)}><option value="all">{tFn('business.filterAll')}</option><option value="low">{copy.budgetLow}</option><option value="mid">{copy.budgetMid}</option><option value="high">{copy.budgetHigh}</option></select></label>
      </div>
      <div className="idea-toolbar-actions"><label className="idea-favorites-filter"><input type="checkbox" checked={favoritesOnly} onChange={(event) => setFavoritesOnly(event.target.checked)} /><Heart size={15} />{copy.favorites}</label>{hasFilters && <button className="text-button" type="button" onClick={resetFilters}>{copy.clear}</button>}</div>
    </section>
    <section className="idea-category-section"><div className="section-heading"><div><span className="mini-eyebrow">{copy.eyebrow}</span><h2>{copy.categoryHeading}</h2></div><button type="button" className={`small-pill ${categoryFilter === 'all' ? 'active' : ''}`} onClick={() => setCategoryFilter('all')}>{copy.allCategories}</button></div><div className="idea-category-grid">{businessCategories.map((item) => <button className={`idea-category-card card-surface ${categoryFilter === item.name ? 'active' : ''}`} key={item.name} type="button" aria-pressed={categoryFilter === item.name} onClick={() => { setCategoryFilter(categoryFilter === item.name ? 'all' : item.name); setShowAll(false); }}><span>{item.icon}</span><strong>{categoryTitle(item.name)}</strong><small>{businessIdeas.filter((idea) => idea.category === item.name).length} {locale === 'en' ? 'ideas' : locale === 'ms' ? 'idea' : 'ide'}</small><ArrowRight size={16} /></button>)}</div></section>
    <section className="idea-results-section"><div className="section-heading"><div><span className="mini-eyebrow">{copy.results}</span><h2>{filteredIdeas.length} {copy.resultCount}</h2></div>{comparisonIdeas.length > 0 && <span className="small-pill"><CheckCircle2 size={14} />{comparisonIdeas.length} {copy.compared}</span>}</div>
      {filteredIdeas.length ? <div className="business-idea-grid">{visibleIdeas.map((idea) => <IdeaCard key={idea.id} idea={idea} locale={locale} copy={copy} isFavorite={favorite(idea)} compared={comparisonIds.includes(idea.id)} onToggleFavorite={toggleFavorite} onToggleCompare={toggleCompare} onOpen={setSelectedIdea} />)}</div> : <div className="idea-empty-state card-surface"><span className="idea-empty-icon"><Search size={22} /></span><h2>{copy.noResults}</h2><p>{copy.noResultsHint}</p><button className="button button-ghost button-small" type="button" onClick={resetFilters}>{copy.clear}</button></div>}
      {!hasFilters && filteredIdeas.length > limit && <div className="idea-pagination"><button type="button" className="button button-ghost button-small" onClick={() => setShowAll((value) => !value)}>{showAll ? copy.showLess : copy.showMore}<ArrowRight size={14} /></button></div>}
    </section>
    {comparisonIdeas.length > 0 && <section className="idea-compare-panel card-surface"><div className="section-heading"><div><span className="mini-eyebrow">{copy.compareTitle}</span><h2>{copy.compareLimit}</h2></div><button className="icon-only-button" type="button" aria-label={copy.closeCompare} onClick={() => setComparisonIds([])}><X size={17} /></button></div><div className="idea-compare-grid">{comparisonIdeas.map((idea) => <article key={idea.id}><div><span>{idea.icon}</span><strong>{displayName(idea.name, locale)}</strong></div><p><small>{copy.capitalLabel}</small><b>{money(idea.capital, locale)}</b></p><p><small>{copy.unitHpp}</small><b>{money(idea.unitHpp, locale)}</b></p><p><small>{copy.price}</small><b>{money(idea.suggestedPrice, locale)}</b></p><p><small>{copy.difficultyLabel}</small><b>{idea.difficulty}</b></p><button className="text-button" type="button" onClick={() => toggleCompare(idea)}><X size={14} />{copy.removeCompare}</button></article>)}</div></section>}
    {saveMessage && <p className="form-success" role="status">{saveMessage}</p>}
    <p className="business-data-note"><ShieldCheck size={14} />{copy.costNote}</p>
  </div>;
}

export function BusinessPlansView({ user, updateUser, locale = 'id', tFn, navigate }) {
  const copy = textFor(locale);
  const plans = Array.isArray(user.businessPlans) ? user.businessPlans : [];
  const [drafts, setDrafts] = useState(() => Object.fromEntries(plans.map((plan) => [plan.id, { ...plan }])));
  const [savingId, setSavingId] = useState('');
  const [status, setStatus] = useState('');
  const updateDraft = (planId, field, value) => setDrafts((current) => ({ ...current, [planId]: { ...current[planId], [field]: value } }));
  const savePlan = async (plan) => {
    setSavingId(plan.id); setStatus('');
    const draft = drafts[plan.id] || plan;
    const saved = await updateUser((profile) => ({ businessPlans: (profile.businessPlans || []).map((item) => item.id === plan.id ? { ...item, ...draft, price: Number(draft.price || 0), startupBudget: Number(draft.startupBudget || 0), monthlyTarget: Number(draft.monthlyTarget || 0), updatedAt: new Date().toISOString() } : item) }));
    setSavingId('');
    if (saved) setStatus(copy.updated);
  };
  const deletePlan = async (planId) => {
    const saved = await updateUser((profile) => ({ businessPlans: (profile.businessPlans || []).filter((item) => item.id !== planId) }));
    if (saved) {
      setDrafts((current) => { const next = { ...current }; delete next[planId]; return next; });
      setStatus(copy.updated);
    }
  };
  return <div className="page-shell business-plans-page">
    <PageHeading eyebrow={copy.eyebrow} title={copy.plansTitle} subtitle={copy.plansSubtitle} actions={<button className="button button-primary button-small" type="button" onClick={() => navigate('ideas')}><Lightbulb size={15} />{copy.createFromIdeas}</button>} />
    {!plans.length ? <div className="empty-state card-surface"><span><BriefcaseBusiness size={22} /></span><h2>{copy.plansEmpty}</h2><button className="button button-primary button-small" type="button" onClick={() => navigate('ideas')}>{copy.createFromIdeas}<ArrowRight size={14} /></button></div> : <div className="business-plans-list">{plans.map((plan) => {
      const draft = drafts[plan.id] || plan;
      const source = businessIdeas.find((idea) => idea.id === plan.ideaId);
      const scenarioRevenue = Number(draft.price || 0) * Number(draft.monthlyTarget || 0);
      const scenarioProfit = source ? Number(draft.monthlyTarget || 0) * (Number(draft.price || 0) - source.unitHpp) - source.monthlyOverhead : null;
      return <article className="business-plan-card card-surface" key={plan.id}>
        <div className="business-plan-header"><div><span className="mini-eyebrow">{source ? displayName(source.category, locale) : copy.plansTitle}</span><h2>{draft.title}</h2>{source && <p>{copy.planEstimate}: {money(scenarioRevenue, locale)} {scenarioProfit !== null ? `· ${money(scenarioProfit, locale)}` : ''}</p>}</div><button className="icon-only-button" type="button" aria-label={copy.deletePlan} onClick={() => deletePlan(plan.id)}><X size={16} /></button></div>
        <div className="business-plan-fields">
          <label>{copy.planTitle}<input value={draft.title || ''} onChange={(event) => updateDraft(plan.id, 'title', event.target.value)} /></label>
          <label>{copy.targetMarket}<textarea rows="2" value={draft.targetMarket || ''} onChange={(event) => updateDraft(plan.id, 'targetMarket', event.target.value)} /></label>
          <label>{copy.customerProblem}<textarea rows="2" value={draft.problem || ''} onChange={(event) => updateDraft(plan.id, 'problem', event.target.value)} /></label>
          <label>{copy.value}<textarea rows="2" value={draft.value || ''} onChange={(event) => updateDraft(plan.id, 'value', event.target.value)} /></label>
          <label>{copy.priceField}<input type="number" min="0" value={draft.price || 0} onChange={(event) => updateDraft(plan.id, 'price', event.target.value)} /></label>
          <label>{copy.startupBudget}<input type="number" min="0" value={draft.startupBudget || 0} onChange={(event) => updateDraft(plan.id, 'startupBudget', event.target.value)} /></label>
          <label>{copy.monthlyTarget}<input type="number" min="0" value={draft.monthlyTarget || 0} onChange={(event) => updateDraft(plan.id, 'monthlyTarget', event.target.value)} /></label>
          <label>{copy.channel}<input value={draft.channel || ''} onChange={(event) => updateDraft(plan.id, 'channel', event.target.value)} /></label>
          <label>{copy.nextStep}<textarea rows="2" value={draft.nextStep || ''} onChange={(event) => updateDraft(plan.id, 'nextStep', event.target.value)} /></label>
          <label>{copy.notes}<textarea rows="3" value={draft.notes || ''} onChange={(event) => updateDraft(plan.id, 'notes', event.target.value)} /></label>
        </div>
        <div className="business-plan-actions"><button className="button button-primary button-small" type="button" disabled={savingId === plan.id} onClick={() => savePlan(plan)}>{savingId === plan.id ? tFn('common.saving') : copy.savePlan}<Check size={14} /></button><button className="button button-ghost button-small" type="button" onClick={() => navigate('ideas')}>{copy.createFromIdeas}<ArrowRight size={14} /></button></div>
      </article>;
    })}</div>}
    {status && <p className="form-success" role="status">{status}</p>}
    <p className="business-data-note"><CircleHelp size={14} />{tFn('common.demoData')}</p>
  </div>;
}
