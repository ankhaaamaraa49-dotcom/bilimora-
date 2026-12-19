import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { isDynamicImportError, tryRecoverStaleChunks } from '../utils/lazyWithRetry.ts';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isChunkError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      isChunkError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const chunkErr = isDynamicImportError(error);
    return {
      hasError: true,
      isChunkError: chunkErr,
      errorMessage: chunkErr
        ? 'Модуль интерфейса обновился на сервере. Нажмите кнопку ниже, чтобы загрузить актуальную версию.'
        : error?.message || 'Произошла непредвиденная ошибка интерфейса.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('[UI ErrorBoundary]', error);
    if (isDynamicImportError(error)) {
      fetch('/api/health', { cache: 'no-store' })
        .then((res) => {
          if (res.ok) {
            tryRecoverStaleChunks();
          }
        })
        .catch(() => {});
    }
  }

  handleReset = (): void => {
    if (this.state.isChunkError && typeof window !== 'undefined') {
      window.location.reload();
      return;
    }
    this.setState({ hasError: false, errorMessage: '', isChunkError: false });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="my-6 mx-auto max-w-xl rounded-xl border border-[#DC2626]/30 bg-white dark:bg-[#121418] p-6 text-center space-y-4">
          <div className="mx-auto w-10 h-10 rounded-full bg-[#DC2626]/10 text-[#DC2626] dark:text-[#F87171] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              {this.props.fallbackTitle || 'Не удалось отобразить блок'}
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#B8B3A8]">
              {this.state.errorMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{this.state.isChunkError ? 'Обновить и повторить' : 'Повторить отображение'}</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
