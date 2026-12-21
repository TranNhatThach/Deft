import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Icon } from './Icon';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Lỗi hiển thị không xác định.',
    };
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Error details intentionally withheld from global telemetry until opted in.
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12 text-ink"
        >
          <div className="w-full max-w-md rounded-lg border border-hairline bg-surface p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-subtle text-exceeded">
              <Icon name="alert-triangle" size={20} />
            </div>
            <h1 className="text-base font-semibold text-ink">
              Đã xảy ra lỗi giao diện
            </h1>
            <p className="mt-2 text-sm text-ink-secondary">
              DEFT gặp sự cố khi hiển thị màn hình này. Dữ liệu tài chính của bạn trên máy chủ không bị ảnh hưởng.
            </p>
            {this.state.errorMessage && (
              <p className="mt-3 rounded-md border border-hairline bg-subtle px-3 py-2 font-mono text-xs text-ink-muted">
                {this.state.errorMessage}
              </p>
            )}
            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3.5 text-sm font-medium text-white transition-colors hover:bg-brand-hover"
              >
                <Icon name="refresh-cw" size={14} />
                Tải lại trang
              </button>
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex h-9 items-center rounded-md border border-hairline bg-surface px-3.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle"
              >
                Thử lại
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
