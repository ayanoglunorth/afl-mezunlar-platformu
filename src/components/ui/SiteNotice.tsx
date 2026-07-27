'use client';

import { CheckCircle, WarningCircle, X } from '@phosphor-icons/react';

export type SiteNoticeType = 'success' | 'error' | 'info' | 'warning';

const styles: Record<SiteNoticeType, string> = {
  success: 'border-brand-100 bg-brand-50 text-brand-800',
  error: 'border-red-200 bg-red-50 text-red-700',
  info: 'border-blue-100 bg-blue-50 text-blue-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
};

export function SiteNotice({
  type = 'info',
  message,
  onDismiss,
  className = '',
}: {
  type?: SiteNoticeType;
  message: string;
  onDismiss?: () => void;
  className?: string;
}) {
  const Icon = type === 'success' ? CheckCircle : WarningCircle;

  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm ${styles[type]} ${className}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" weight="fill" />
      <span className="min-w-0 flex-1 leading-5">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-md p-0.5 opacity-70 transition hover:bg-white/50 hover:opacity-100"
          aria-label="Bildirimi kapat"
        >
          <X className="h-4 w-4" weight="bold" />
        </button>
      )}
    </div>
  );
}
