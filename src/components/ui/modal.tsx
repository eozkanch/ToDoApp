import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { Button } from './button';

const layouts = {
  center:
    'left-1/2 top-[12vh] w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl max-h-[76vh]',
  // Bottom sheet on phones, right side panel on larger screens.
  panel:
    'inset-x-0 bottom-0 max-h-[85dvh] rounded-t-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[26rem] sm:rounded-none',
};

export function Modal({
  open,
  onClose,
  title,
  layout = 'center',
  hideHeader,
  children,
  ...content
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  layout?: keyof typeof layouts;
  hideHeader?: boolean;
  children: ReactNode;
} & Pick<ComponentProps<typeof Dialog.Content>, 'onCloseAutoFocus'>) {
  const { t } = useTranslation();
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[#0b0e2a]/55 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            'glass glass-strong fixed z-50 flex flex-col overflow-y-auto p-5',
            layouts[layout],
          )}
          {...content}
        >
          <div className={cn('mb-4 flex items-center justify-between', hideHeader && 'sr-only')}>
            <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
            {!hideHeader && (
              <Button variant="ghost" onClick={onClose} aria-label={t('close')}>
                <X size={18} />
              </Button>
            )}
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Confirm({
  open,
  onClose,
  onConfirm,
  title,
  text,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  text: string;
}) {
  const { t } = useTranslation();
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="mb-5 text-sm text-muted">{text}</p>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>{t('cancel')}</Button>
        <Button
          variant="danger"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {title}
        </Button>
      </div>
    </Modal>
  );
}
