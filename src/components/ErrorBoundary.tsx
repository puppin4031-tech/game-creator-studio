import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Wrench, Home } from 'lucide-react';
import { detectInitialLanguage, translate } from '@/i18n/LanguageContext';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary caught error]', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleRetry = () => {
    if (this.props.onReset) {
      this.props.onReset();
    }
    this.setState({ hasError: false, error: null, errorInfo: null });
    // If state reset doesn't clear it, allow page reload
    try {
      window.location.reload();
    } catch {
      // ignore
    }
  };

  private handleSafeReset = () => {
    const lang = detectInitialLanguage();
    if (!window.confirm(translate(lang, 'error.safeResetConfirm'))) {
      return;
    }
    try {
      // Backup any salvageable keys
      const keysToBackup = [
        'survival-world-v1',
        'survival-gps-world-v1',
        'survival-world-v1_backup',
        'survival-gps-world-v1_backup',
      ];
      const timestamp = Date.now();
      keysToBackup.forEach(k => {
        const val = localStorage.getItem(k);
        if (val) {
          localStorage.setItem(`corrupted_${k}_${timestamp}`, val);
          localStorage.removeItem(k);
        }
      });
      // Clear legacy cache
      localStorage.removeItem('colonion_sprite_cache_v1');
    } catch (e) {
      console.error('Failed to clean corrupted save', e);
    }
    window.location.href = '/play/survival';
  };

  public render() {
    if (this.state.hasError) {
      const lang = detectInitialLanguage();
      const t = (k: Parameters<typeof translate>[1]) => translate(lang, k);
      return (
        <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#1c1917] p-4 text-[#e7e5e4] select-none font-sans">
          <div className="w-full max-w-md rounded-xl border-4 border-[#44403c] bg-[#292524] p-6 shadow-2xl drop-shadow-[0_8px_16px_rgba(0,0,0,0.8)]">
            <div className="flex items-center gap-3 border-b-2 border-[#44403c] pb-3 text-amber-400">
              <AlertTriangle className="h-7 w-7 flex-shrink-0 animate-pulse text-amber-400" />
              <div className="min-w-0">
                <h2 className="text-base font-extrabold tracking-wide leading-tight">
                  {this.props.fallbackTitle || t('error.title')}
                </h2>
                <p className="text-[11px] text-[#a8a29e]">{t('error.subtitle')}</p>
              </div>
            </div>

            <div className="my-4 rounded-lg border border-[#44403c] bg-[#1c1917] p-3 text-xs">
              <p className="font-semibold text-rose-400 mb-1">
                {this.state.error?.name || t('error.fallbackName')}: {this.state.error?.message || t('error.fallbackMsg')}
              </p>
              <p className="text-[10px] text-[#78716c] line-clamp-3 overflow-hidden font-mono">
                {this.state.error?.stack || this.state.errorInfo?.componentStack || 'No component stack'}
              </p>
            </div>

            <p className="text-xs text-[#d6d3d1] leading-relaxed mb-5">
              {t('error.desc')}
            </p>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={this.handleRetry}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow transition-transform active:scale-95 hover:bg-emerald-600"
              >
                <RefreshCw className="h-4 w-4 shrink-0" /> {t('error.retry')}
              </button>

              <button
                type="button"
                onClick={this.handleSafeReset}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-amber-800 px-4 py-2.5 text-xs font-bold text-white shadow transition-transform active:scale-95 hover:bg-amber-700"
              >
                <Wrench className="h-4 w-4 shrink-0" /> {t('error.safeReset')}
              </button>

              <button
                type="button"
                onClick={() => { window.location.href = '/'; }}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#44403c] bg-stone-800 px-3 py-2 text-xs text-[#a8a29e] transition hover:bg-stone-700"
              >
                <Home className="h-3.5 w-3.5 shrink-0" /> {t('error.goHome')}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
