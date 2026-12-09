import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Copy, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';

interface State {
  error: Error | null;
  info?: string;
  copied?: boolean;
}

/** Per-page error boundary with a friendly fallback and a "copy error details" button. */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State {
    return { error };
  }
  componentDidCatch(_error: Error, info: ErrorInfo) {
    this.setState({ info: info.componentStack ?? undefined });
  }
  componentDidUpdate(prev: { resetKey?: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    const { error, info, copied } = this.state;
    if (!error) return this.props.children;
    const details = `${error.name}: ${error.message}\n${error.stack ?? ''}\n${info ?? ''}\nUA: ${navigator.userAgent}`;
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-6 py-20 text-center" role="alert">
        <div className="text-5xl" aria-hidden>🥀</div>
        <h2 className="font-display text-xl font-semibold">This page wilted a little</h2>
        <p className="text-sm text-fg-muted">Something went wrong while showing this page. Your data is safe — it lives on your device and nothing was lost.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={() => this.setState({ error: null })}>
            <RefreshCw /> Try again
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              void navigator.clipboard?.writeText(details).then(() => this.setState({ copied: true }));
            }}
          >
            <Copy /> {copied ? 'Copied!' : 'Copy error details'}
          </Button>
        </div>
        <pre className="mt-2 max-h-40 w-full overflow-auto rounded-md bg-surface-2 p-3 text-left text-xs text-fg-muted">{error.message}</pre>
      </div>
    );
  }
}
