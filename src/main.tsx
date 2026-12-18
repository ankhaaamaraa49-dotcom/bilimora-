import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { LanguageProvider } from './i18n/LanguageContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import 'katex/dist/katex.min.css';
import './index.css';

function attemptStaleModuleReload(): void {
  try {
    const key = 'bilimora_preload_reload_ts';
    const last = Number(sessionStorage.getItem(key) || '0');
    if (Date.now() - last > 15000) {
      sessionStorage.setItem(key, String(Date.now()));
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
}

window.addEventListener('vite:preloadError', attemptStaleModuleReload);
window.addEventListener('error', (event) => {
  const msg = String(event?.message || '');
  if (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Outdated Optimize Dep')
  ) {
    attemptStaleModuleReload();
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

