import { Component, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import i18n from '@/i18n';

/** Shown when storage cannot be read (blocked, private mode, newer schema). */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-md space-y-4 p-8 text-center">
        <p>{i18n.t('storageError')}</p>
        <Button variant="primary" onClick={() => location.reload()}>
          {i18n.t('retry')}
        </Button>
      </div>
    );
  }
}
