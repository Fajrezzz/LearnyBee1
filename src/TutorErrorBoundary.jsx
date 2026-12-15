import React from 'react';
import { getTutorViewCopy } from './lib/learningViewCopy.js';

export default class TutorErrorBoundary extends React.Component {
  state = { error: null, retryVersion: 0 };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[Tutor Bee] Render failed:', error, info?.componentStack || '');
  }

  retry = () => this.setState((state) => ({ error: null, retryVersion: state.retryVersion + 1 }));

  render() {
    if (this.state.error) {
      const copy = getTutorViewCopy(this.props.locale);
      return <div className="page-shell tutor-error-page">
        <section className="tutor-error-card card-surface" role="alert">
          <span className="setup-icon">!</span>
          <h1>{copy.boundaryTitle}</h1>
          <p>{copy.boundaryBody}</p>
          <button className="button button-primary" type="button" onClick={this.retry}>{copy.boundaryRetry}</button>
        </section>
      </div>;
    }
    return <React.Fragment key={this.state.retryVersion}>{this.props.children}</React.Fragment>;
  }
}
