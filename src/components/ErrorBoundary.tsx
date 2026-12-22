import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { parseFirestoreErrorMessage } from '../lib/firebase';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: parseFirestoreErrorMessage(error) };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-lg p-6 text-center space-y-4">
            <div className="mx-auto w-11 h-11 rounded-md bg-red-50 text-[#DC2626] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h1 className="text-lg font-bold text-[#0F172A]">حدث خطأ غير متوقع / Unexpected Error</h1>
            <p className="text-sm text-[#475569] break-words leading-relaxed">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0F5C4D] hover:bg-[#0B463B] text-white text-sm font-medium rounded-md transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة التحميل / Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
