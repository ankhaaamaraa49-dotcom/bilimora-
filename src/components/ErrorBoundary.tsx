import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { isDynamicImportError } from '../utils/lazyWithRetry.ts';
import type { Language } from '../i18n/translations.ts';

function getStoredLanguage(): Language {
  try {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('app_language') : null;
    if (saved === 'mn' || saved === 'en' || saved === 'ru') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'ru';
}

const ERROR_BOUNDARY_COPY: Record<
  Language,
  {
    chunkError: string;
    unexpectedError: string;
    defaultTitle: string;
    reloadAndRetry: string;
    retryRender: string;
  }
> = {
  ru: {
    chunkError: 'Модуль интерфейса обновился на сервере. Нажмите кнопку ниже, чтобы загрузить актуальную версию.',
    unexpectedError: 'Произошла непредвиденная ошибка интерфейса.',
    defaultTitle: 'Не удалось отобразить блок',
    reloadAndRetry: 'Обновить и повторить',
    retryRender: 'Повторить отображение',
  },
  mn: {
    chunkError: 'Интерфэйсийн модуль сервер дээр шинэчлэгдлээ. Сүүлийн хувилбарыг ачаалахын тулд доорх товчийг дарна уу.',
    unexpectedError: 'Интерфэйст гэнэтийн алдаа гарлаа.',
    defaultTitle: 'Хэсгийг харуулж чадсангүй',
    reloadAndRetry: 'Шинэчилж дахин оролдох',
    retryRender: 'Дахин харуулах',
  },
  en: {
    chunkError: 'The interface module was updated on the server. Click below to load the latest version.',
    unexpectedError: 'An unexpected interface error occurred.',
    defaultTitle: 'Unable to display section',
    reloadAndRetry: 'Reload and retry',
    retryRender: 'Retry rendering',
  },
};

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string | Record<Language, string>;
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
    const copy = ERROR_BOUNDARY_COPY[getStoredLanguage()];
    return {
      hasError: true,
      isChunkError: chunkErr,
      errorMessage: chunkErr ? copy.chunkError : error?.message || copy.unexpectedError,
    };
  }

  componentDidCatch(error: Error): void {
    console.error('[UI ErrorBoundary]', error);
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
      const lang = getStoredLanguage();
      const copy = ERROR_BOUNDARY_COPY[lang];
      const title =
        typeof this.props.fallbackTitle === 'object'
          ? this.props.fallbackTitle[lang] || this.props.fallbackTitle.ru
          : this.props.fallbackTitle || copy.defaultTitle;
      return (
        <div className="my-6 mx-auto max-w-xl rounded-xl border border-[#DC2626]/30 bg-white dark:bg-[#121418] p-6 text-center space-y-4">
          <div className="mx-auto w-10 h-10 rounded-full bg-[#DC2626]/10 text-[#DC2626] dark:text-[#F87171] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              {title}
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
            <span>{this.state.isChunkError ? copy.reloadAndRetry : copy.retryRender}</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
