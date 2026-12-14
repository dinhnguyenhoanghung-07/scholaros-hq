import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ViewErrorBoundaryProps {
  viewName: string;
  onResetToToday?: () => void;
  children: React.ReactNode;
}

interface ViewErrorBoundaryState {
  error: Error | null;
}

export class ViewErrorBoundary extends React.Component<
  ViewErrorBoundaryProps,
  ViewErrorBoundaryState
> {
  state: ViewErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ViewErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(`[ViewErrorBoundary:${this.props.viewName}]`, error);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="max-w-2xl mx-auto my-8 p-5 rounded-2xl border border-rose-300 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/25 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-rose-900 dark:text-rose-200">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Mục “{this.props.viewName}” vừa gặp sự cố tạm thời</span>
          </div>
          <p className="font-mono text-[11px] text-rose-800/90 dark:text-rose-300 break-words">
            {this.state.error.message}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Thử tải lại mục này</span>
            </button>
            {this.props.onResetToToday && (
              <button
                type="button"
                onClick={() => {
                  this.setState({ error: null });
                  this.props.onResetToToday?.();
                }}
                className="px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-medium cursor-pointer"
              >
                Quay về Hôm nay
              </button>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
