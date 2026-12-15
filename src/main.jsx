import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import AppErrorBoundary from './AppErrorBoundary.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(<AppErrorBoundary><App /></AppErrorBoundary>);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const registerOfflineFallback = () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' })
      .catch((error) => console.warn('LearnyBee offline fallback could not be registered:', error));
  };
  if (document.readyState === 'complete') registerOfflineFallback();
  else window.addEventListener('load', registerOfflineFallback, { once: true });
}
