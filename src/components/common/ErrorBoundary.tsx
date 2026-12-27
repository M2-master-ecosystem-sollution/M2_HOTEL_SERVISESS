import React from 'react';
import { AlertTriangle, RotateCcw, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  declare props: ErrorBoundaryProps;
  declare state: ErrorBoundaryState;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('M2 Hotels runtime boundary caught error:', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetAndReload = () => {
    try {
      const keysToClear: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith('m2_')) {
          keysToClear.push(key);
        }
      }
      keysToClear.forEach(k => window.localStorage.removeItem(k));
    } catch {
      // ignore storage access issues
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen w-full bg-[#f8f5f0] dark:bg-[#171e19] text-[#2c332d] dark:text-[#f8f5f0] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] p-8 shadow-2xl text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#c97c5d]/15 text-[#c97c5d] flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-extrabold tracking-tight">Something went wrong</h1>
            <p className="text-xs text-[#6b726c] dark:text-[#a4ada5] leading-relaxed">
              M2 Hotel Services ran into an unexpected error. Your saved records are protected — reload to continue.
            </p>
            <p className="text-[11px] font-mono bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#2d3a30] rounded-xl px-3 py-2 text-[#a04c2d] dark:text-[#f2b8a2] break-words">
              {this.state.message}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              onClick={this.handleReload}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload App</span>
            </button>
            <button
              onClick={this.handleResetAndReload}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#ede8e0] dark:bg-[#2a342c] hover:bg-[#e2ddd4] text-[#2c332d] dark:text-[#ede8e0] text-xs font-bold transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Cache</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
