import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { LanguageProvider } from './i18n/LanguageContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { isDynamicImportError } from './utils/lazyWithRetry.ts';
import 'katex/dist/katex.min.css';
import './index.css';

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
});
window.addEventListener('unhandledrejection', (event) => {
  if (isDynamicImportError(event?.reason)) {
    event.preventDefault();
  }
});

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    createRoot(rootEl).render(
      <ErrorBoundary
        fallbackTitle={{
          ru: 'Ошибка загрузки платформы Bilimora',
          mn: 'Bilimora платформыг ачаалахад алдаа гарлаа',
          en: 'Failed to load Bilimora platform',
        }}
      >
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </ErrorBoundary>
    );
    window.dispatchEvent(new Event('bilimora:mounted'));
    (window as Window & { __bilimoraBooted?: boolean }).__bilimoraBooted = true;
    if (
      'serviceWorker' in navigator &&
      (window.location.protocol === 'https:' || window.location.hostname === 'localhost')
    ) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
      });
    }
  } catch (err) {
    console.error('[Bilimora Boot Error]', err);
    (window as Window & { __bilimoraBootFailed?: () => void }).__bilimoraBootFailed?.();
  }
}

