import { registerSW } from 'virtual:pwa-register';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { purgeDeleted } from '@/db/repo';
import { registerSeed } from '@/db/seed';
import '@/features/settings/install';
import i18n from '@/i18n';
import { followPointer } from '@/lib/spotlight';
import { watchSystemTheme } from '@/lib/theme';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import './styles.css';

registerSeed(() => [i18n.t('seed1'), i18n.t('seed2'), i18n.t('seed3')]);
purgeDeleted().catch(() => {});
watchSystemTheme();
followPointer();
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
