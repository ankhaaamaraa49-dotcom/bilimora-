import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { LanguageProvider } from './i18n/LanguageContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { isDynamicImportError, tryRecoverStaleChunks } from './utils/lazyWithRetry.ts';
import 'katex/dist/katex.min.css';
import './index.css';

window.addEventListener('vite:preloadError', () => {
  tryRecoverStaleChunks();
});
window.addEventListener('error', (event) => {
  if (isDynamicImportError(event?.error || event?.message)) {
    tryRecoverStaleChunks();
  }
});
window.addEventListener('unhandledrejection', (event) => {
  if (isDynamicImportError(event?.reason)) {
    event.preventDefault();
    tryRecoverStaleChunks();
  }
});

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    createRoot(rootEl).render(
      <ErrorBoundary fallbackTitle="Ошибка загрузки платформы Bilimora">
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </ErrorBoundary>
    );
    window.dispatchEvent(new Event('bilimora:mounted'));
    (window as Window & { __bilimoraBooted?: boolean }).__bilimoraBooted = true;
  } catch (err) {
    console.error('[Bilimora Boot Error]', err);
    (window as Window & { __bilimoraBootFailed?: () => void }).__bilimoraBootFailed?.();
  }
}

