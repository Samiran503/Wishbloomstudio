import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'Something went wrong while loading this view.';
    if (error.message && !error.message.startsWith('{')) {
      friendly = error.message;
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('WishBloom ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-svh flex items-center justify-center bg-cream p-6 text-ink">
          <div className="max-w-md w-full rounded-[var(--radius-xl)] border border-line bg-surface p-7 text-center shadow-[var(--shadow-soft)] flex flex-col items-center gap-4">
            <h1 className="font-display text-2xl font-semibold text-ink">
              Let&apos;s refresh WishBloom
            </h1>
            <p className="font-sans text-sm text-ink-muted leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[#1f1b18] px-5 py-2.5 font-sans text-sm font-medium text-[#fffbf6] cursor-pointer hover:bg-[#332c26]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Try Again</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
