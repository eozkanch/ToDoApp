import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data';
import { Button } from '@/components/ui/button';
import { run } from '@/lib/run';
import { downloadBackup } from './backup';

const DAY = 24 * 60 * 60 * 1000;
const age = (key: string) => Date.now() - Number(localStorage.getItem(key) ?? 0);

export function BackupReminder() {
  const { t } = useTranslation();
  const { tasks } = useData();
  const [hidden, setHidden] = useState(false);
  if (hidden || tasks.length < 10 || age('lastBackupAt') < 14 * DAY || age('snoozedAt') < 7 * DAY) {
    return null;
  }
  return (
    <aside className="mb-5 flex flex-wrap items-center gap-2 glass rounded-2xl p-3 text-sm">
      <p className="min-w-40 flex-1">{t('backupReminder')}</p>
      <Button
        variant="primary"
        onClick={() => {
          setHidden(true);
          void run(downloadBackup);
        }}
      >
        {t('downloadBackup')}
      </Button>
      <Button
        variant="ghost"
        onClick={() => {
          localStorage.setItem('snoozedAt', String(Date.now()));
          setHidden(true);
        }}
      >
        {t('later')}
      </Button>
    </aside>
  );
}
