import { MotionConfig } from 'motion/react';
import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { BrowserRouter, Route, Routes } from 'react-router';
import { Toaster } from 'sonner';
import { SkyBackdrop } from '@/features/sky/SkyBackdrop';
import { ViewPage } from '@/features/tasks/ViewPage';
import { DataContext, useLiveData } from './data';
import { Layout } from './Layout';

const SettingsPage = lazy(() =>
  import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

export function App() {
  const data = useLiveData();
  const { t } = useTranslation();

  if (!data) {
    return (
      <div aria-busy="true" className="mx-auto max-w-2xl space-y-3 p-6 pt-16">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-xl bg-line" />
        ))}
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <DataContext.Provider value={data}>
        <SkyBackdrop />
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<ViewPage type="inbox" />} />
              <Route path="today" element={<ViewPage type="today" />} />
              <Route path="upcoming" element={<ViewPage type="upcoming" />} />
              <Route path="completed" element={<ViewPage type="completed" />} />
              <Route path="day/:id" element={<ViewPage type="day" />} />
              <Route path="search" element={<ViewPage type="search" />} />
              <Route path="project/:id" element={<ViewPage type="project" />} />
              <Route path="tag/:id" element={<ViewPage type="tag" />} />
              <Route
                path="settings"
                element={
                  <Suspense>
                    <SettingsPage />
                  </Suspense>
                }
              />
              <Route path="*" element={<p className="on-sky">{t('notFound')}</p>} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: 'rgb(22 24 62 / 0.85)',
              color: '#fff',
              border: '1px solid rgb(255 255 255 / 0.2)',
              backdropFilter: 'blur(20px)',
            },
          }}
        />
      </DataContext.Provider>
    </MotionConfig>
  );
}
