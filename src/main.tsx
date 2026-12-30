import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Register offline-ready PWA service worker silently with auto-update
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

// Smoothly dismiss the branded launch splash once React has painted
if (typeof window !== 'undefined') {
  const dismissSplash = () => {
    const splash = document.getElementById('hv-splash');
    if (!splash) return;
    splash.classList.add('hv-splash-done');
    window.setTimeout(() => {
      splash.remove();
    }, 460);
  };
  const params = new URLSearchParams(window.location.search);
  const delay = params.get('autostart') === '1' ? 80 : 380;
  window.requestAnimationFrame(() => {
    window.setTimeout(dismissSplash, delay);
  });
}
