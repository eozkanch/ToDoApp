import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

const variants = {
  primary: 'bg-accent text-on-accent hover:opacity-90',
  outline: 'border border-line bg-surface hover:bg-bg',
  ghost: 'text-muted hover:bg-line/60 hover:text-text',
  danger: 'border border-line text-danger hover:bg-danger/10',
};

export function Button({
  variant = 'outline',
  className,
  ...props
}: ComponentProps<'button'> & { variant?: keyof typeof variants }) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex min-h-9 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition disabled:opacity-50',
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
