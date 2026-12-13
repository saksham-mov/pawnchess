import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0B0D] text-[#F5F5F7] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#131317] border border-[#26262E] rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-display font-semibold text-white">
              Something went wrong
            </h2>
            <p className="text-sm text-[#A1A1AA] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#F97316] text-black hover:bg-[#FB923C] transition-colors cursor-pointer"
            >
              Reload pawnschess
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
