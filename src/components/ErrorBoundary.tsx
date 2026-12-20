import React from 'react';
import {AlertTriangle, RotateCcw} from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'An unexpected error occurred while loading this view.';
    try {
      const parsed = JSON.parse(error.message) as {error?: string; operationType?: string};
      if (parsed?.error) {
        readable = `Database request failed (${parsed.operationType || 'operation'}). Please try again.`;
      }
    } catch {
      if (error?.message) {
        readable = error.message;
      }
    }
    return {hasError: true, message: readable};
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-2xl px-6 py-24">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 dark:border-red-900/60 dark:bg-red-950/30">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" />
              <div>
                <h2 className="font-display text-lg font-semibold text-red-950 dark:text-red-100">
                  Something went wrong
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-red-900 dark:text-red-200">
                  {this.state.message}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    this.setState({hasError: false, message: ''});
                    window.location.reload();
                  }}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reload Page</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
