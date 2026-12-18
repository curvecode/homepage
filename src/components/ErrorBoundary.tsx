import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Đã xảy ra lỗi không mong muốn.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-xl rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-900/60 dark:bg-[#14171B]">
          <h2 className="font-display text-xl font-bold text-[#111315] dark:text-zinc-100">
            Không thể hiển thị nội dung
          </h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-[#111315] px-4 py-2 text-sm font-medium text-white cursor-pointer hover:bg-[#2563EB] dark:bg-zinc-100 dark:text-[#111315] dark:hover:bg-[#60A5FA]"
          >
            Tải lại trang
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
