import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && typeof parsed.error === 'string') {
          friendly = `${parsed.error} (${parsed.operationType || 'operation'} on ${parsed.path || 'database'})`;
        }
      } catch {
        // Keep raw message if not JSON
      }

      return (
        <div className="min-h-screen bg-[#08080a] text-[#f4f4f6] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#121216] border border-white/10 rounded-xl p-8">
            <h1 className="font-display text-2xl font-bold text-white mb-2">
              Unable to complete request
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed mb-6 break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#e50914] hover:bg-[#c80812] text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Reload CineFlix
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
