'use client';

import { useState } from 'react';
import { moderateForumContent } from '@/app/(main)/topluluk/actions';

type AdminModerationButtonProps = {
  targetType: 'thread' | 'post';
  targetId: string;
  action: 'toggle_pin' | 'toggle_lock' | 'hide';
  currentValue?: boolean;
  label: string;
  confirmTitle: string;
  confirmDescription: string;
  tone?: 'neutral' | 'danger';
};

export function AdminModerationButton({
  targetType,
  targetId,
  action,
  currentValue,
  label,
  confirmTitle,
  confirmDescription,
  tone = 'neutral',
}: AdminModerationButtonProps) {
  const [open, setOpen] = useState(false);
  const buttonClassName = tone === 'danger'
    ? 'rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors hover:bg-red-100 focus-visible:ring-2 focus-visible:ring-red-500/25'
    : 'rounded-lg border border-surface-200 bg-white px-3 py-2 text-xs font-bold text-surface-700 transition-colors hover:bg-surface-100 focus-visible:ring-2 focus-visible:ring-brand-500/25';

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((current) => !current)} className={buttonClassName}>
        {label}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-surface-200 bg-white p-4 text-left shadow-[0_22px_48px_-28px_rgba(17,17,17,0.36)]">
          <p className="text-sm font-bold text-surface-900">{confirmTitle}</p>
          <p className="mt-1 text-xs leading-5 text-surface-500">{confirmDescription}</p>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost px-3 py-2 text-xs">
              Vazgeç
            </button>
            <form action={moderateForumContent}>
              <input type="hidden" name="targetType" value={targetType} />
              <input type="hidden" name="targetId" value={targetId} />
              <input type="hidden" name="action" value={action} />
              {typeof currentValue === 'boolean' && <input type="hidden" name="currentValue" value={String(currentValue)} />}
              <button
                type="submit"
                className={tone === 'danger' ? 'btn-primary bg-red-600 px-3 py-2 text-xs hover:bg-red-700' : 'btn-primary px-3 py-2 text-xs'}
              >
                Onayla
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
