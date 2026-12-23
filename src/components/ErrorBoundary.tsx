import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { MobileFrame } from './MobileFrame';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'Something went wrong. Please check your connection and try again.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) {
        readable = parsed.error.includes('Quota exceeded')
          ? 'Service is temporarily busy. Please try again in a moment.'
          : 'We could not load your data right now. Please try again.';
      }
    } catch {
      // Keep calm, user-friendly fallback without exposing internal stack/exception strings
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('WorkLK ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <MobileFrame>
          <div className="min-h-full px-6 py-14 flex flex-col items-center justify-center text-center space-y-5">
            <div className="h-14 w-14 rounded-2xl bg-rose-500/12 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-[290px]">
              <h1 className="font-display text-xl font-bold text-white">Something Went Wrong</h1>
              <p className="text-xs text-zinc-400 leading-relaxed">{this.state.message}</p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-luxury btn-luxury-gold min-h-[48px] px-6 rounded-2xl bg-[#E5B869] hover:bg-[#ECC67F] text-sm font-bold text-[#09090B] inline-flex items-center gap-2"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Try Again</span>
            </button>
          </div>
        </MobileFrame>
      );
    }
    return this.props.children;
  }
}
