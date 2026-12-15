import React from 'react';
import { t } from './i18n.js';

export default class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[LearnyBee] Page rendering failed:', error, info?.componentStack || '');
  }

  reloadPage = () => {
    if (typeof window !== 'undefined') window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    let locale = 'id';
    try {
      const stored = typeof window === 'undefined' ? 'id' : window.localStorage.getItem('learnybee-language');
      let parsed = stored;
      if (typeof stored === 'string') {
        try { parsed = JSON.parse(stored); } catch { /* older browser preferences may be stored without JSON encoding */ }
      }
      if (['id', 'en', 'ja', 'ar', 'ms', 'ko'].includes(parsed)) locale = parsed;
    } catch {
      // The recovery screen must still render if browser storage is unavailable.
    }
    return <main className="fatal-error-screen" role="alert">
      <section className="fatal-error-card">
        <span className="mini-eyebrow">LEARNYBEE</span>
        <h1>{t(locale, 'appError.title')}</h1>
        <p>{t(locale, 'appError.body')}</p>
        <button className="button button-primary" type="button" onClick={this.reloadPage}>{t(locale, 'appError.reload')}</button>
      </section>
    </main>;
  }
}
