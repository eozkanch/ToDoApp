import { Download, Upload } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Confirm, Modal } from '@/components/ui/modal';
import { clearAll } from '@/db/repo';
import { downloadBackup, restoreBackup } from '@/features/backup/backup';
import { type Backup, MAX_BACKUP_BYTES, parseBackup } from '@/features/backup/schema';
import { SKY_MODES, type SkyMode, setSkyMode, useSkyMode } from '@/features/sky/skyTime';
import { setLanguage } from '@/i18n';
import { run } from '@/lib/run';
import { getTheme, setTheme, type Theme } from '@/lib/theme';
import { useInstallPrompt } from './install';

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const [theme, setThemeState] = useState<Theme>(getTheme);
  const [persisted, setPersisted] = useState<boolean>();
  const [pending, setPending] = useState<Backup>();
  const [confirming, setConfirming] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const install = useInstallPrompt();
  const sky = useSkyMode();

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted);
  }, []);

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    try {
      if (chosen.size > MAX_BACKUP_BYTES) throw new Error('Backup is too large');
      setPending(parseBackup(await chosen.text()));
    } catch {
      toast.error(t('badBackup'));
    }
  }

  async function restore(mode: 'merge' | 'replace') {
    const backup = pending!;
    setPending(undefined);
    await run(async () => {
      if (mode === 'replace') await downloadBackup();
      await restoreBackup(backup, mode);
      toast.success(t('restored'));
    });
  }

  return (
    <div className="space-y-8">
      <h1 className="on-sky font-display text-4xl font-bold tracking-tight sm:text-5xl">
        {t('settings')}
      </h1>

      <section className="glass space-y-3 rounded-3xl p-5">
        <h2 className="font-semibold">{t('sky')}</h2>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(SKY_MODES) as SkyMode[]).map((mode) => (
            <Button
              key={mode}
              aria-pressed={sky === mode}
              variant={sky === mode ? 'primary' : 'outline'}
              onClick={() => setSkyMode(mode)}
            >
              {t(`sky_${mode}`)}
            </Button>
          ))}
        </div>
      </section>

      <section className="glass space-y-3 rounded-3xl p-5">
        <h2 className="font-semibold">{t('theme')}</h2>
        <div className="flex gap-2">
          {(['light', 'dark', 'system'] as Theme[]).map((value) => (
            <Button
              key={value}
              aria-pressed={theme === value}
              variant={theme === value ? 'primary' : 'outline'}
              onClick={() => {
                setTheme(value);
                setThemeState(value);
              }}
            >
              {t(`theme_${value}`)}
            </Button>
          ))}
        </div>
      </section>

      <section className="glass space-y-3 rounded-3xl p-5">
        <h2 className="font-semibold">{t('language')}</h2>
        <div className="flex gap-2">
          {(['tr', 'en'] as const).map((lang) => (
            <Button
              key={lang}
              lang={lang}
              aria-pressed={i18n.language === lang}
              variant={i18n.language === lang ? 'primary' : 'outline'}
              onClick={() => setLanguage(lang)}
            >
              {lang === 'tr' ? 'Türkçe' : 'English'}
            </Button>
          ))}
        </div>
      </section>

      <section className="glass space-y-3 rounded-3xl p-5">
        <h2 className="font-semibold">{t('data')}</h2>
        <p className="text-sm text-muted">{t('privacy')}</p>
        {persisted !== undefined && (
          <p className="text-sm text-muted">{t(persisted ? 'persisted' : 'notPersisted')}</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => void run(downloadBackup)}>
            <Download size={16} />
            {t('downloadBackup')}
          </Button>
          <Button onClick={() => file.current?.click()}>
            <Upload size={16} />
            {t('restoreBackup')}
          </Button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={pick} />
          {persisted === false && (
            <Button onClick={() => navigator.storage.persist().then(setPersisted)}>
              {t('requestPersist')}
            </Button>
          )}
          <Button variant="danger" onClick={() => setConfirming(true)}>
            {t('clearAll')}
          </Button>
        </div>
      </section>

      <section className="glass space-y-3 rounded-3xl p-5">
        <h2 className="font-semibold">{t('install')}</h2>
        {install && <Button onClick={install}>{t('install')}</Button>}
        <p className="text-sm text-muted">{t('installHint')}</p>
      </section>

      <Modal
        open={Boolean(pending)}
        onClose={() => setPending(undefined)}
        title={t('restoreTitle')}
      >
        <p className="mb-5 text-sm text-muted">
          {t('restoreText', { count: pending?.tasks.length ?? 0 })}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={() => setPending(undefined)}>{t('cancel')}</Button>
          <Button variant="danger" onClick={() => void restore('replace')}>
            {t('replace')}
          </Button>
          <Button variant="primary" onClick={() => void restore('merge')}>
            {t('merge')}
          </Button>
        </div>
      </Modal>

      <Confirm
        open={confirming}
        onClose={() => setConfirming(false)}
        title={t('clearAll')}
        text={t('clearAllText')}
        onConfirm={() =>
          void run(async () => {
            await clearAll();
            toast.success(t('cleared'));
          })
        }
      />
    </div>
  );
}
