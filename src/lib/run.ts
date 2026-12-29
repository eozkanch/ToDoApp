import { toast } from 'sonner';
import i18n from '@/i18n';

/** Runs a storage write and tells the user if it fails. */
export async function run<T>(write: () => Promise<T>): Promise<T | undefined> {
  try {
    return await write();
  } catch (error) {
    console.error(error);
    toast.error(i18n.t('saveError'));
  }
}
