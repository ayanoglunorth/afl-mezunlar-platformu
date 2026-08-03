'use client';

import { useEffect, useState, useTransition } from 'react';
import { Archive, CheckCircle, Trash } from '@phosphor-icons/react';
import { moderateForumContent } from '@/app/(main)/topluluk/actions';

type ModerationAction = 'toggle_pin' | 'toggle_lock' | 'archive' | 'restore_archive' | 'delete';

type AdminModerationButtonProps = {
  targetType: 'thread' | 'post';
  targetId: string;
  action: ModerationAction;
  currentValue?: boolean;
  label: string;
  confirmTitle: string;
  confirmDescription: string;
  tone?: 'neutral' | 'danger';
  groupId?: string;
};

const GROUP_EVENT = 'forum-moderation-open';

export function AdminModerationButton({
  targetType,
  targetId,
  action,
  currentValue,
  label,
  confirmTitle,
  confirmDescription,
  tone = 'neutral',
  groupId = targetId,
}: AdminModerationButtonProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const closeOther = (event: Event) => {
      const detail = (event as CustomEvent<{ groupId: string; targetId: string }>).detail;
      if (detail.groupId === groupId && detail.targetId !== targetId) setOpen(false);
    };
    window.addEventListener(GROUP_EVENT, closeOther);
    return () => window.removeEventListener(GROUP_EVENT, closeOther);
  }, [groupId, targetId]);

  function toggleOpen() {
    setError('');
    const next = !open;
    setOpen(next);
    if (next) window.dispatchEvent(new CustomEvent(GROUP_EVENT, { detail: { groupId, targetId } }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      try {
        await moderateForumContent(formData);
        setOpen(false);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'İşlem tamamlanamadı.');
      }
    });
  }

  const icon = action === 'delete' ? <Trash className="h-3.5 w-3.5" weight="bold" /> : action.includes('archive') ? <Archive className="h-3.5 w-3.5" weight="bold" /> : <CheckCircle className="h-3.5 w-3.5" weight="bold" />;
  const buttonClassName = tone === 'danger'
    ? 'rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/25'
    : 'rounded-lg border border-surface-200 bg-white px-3 py-2 text-xs font-bold text-surface-700 transition-colors hover:bg-surface-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/25';

  return (
    <div className="relative">
      <button type="button" onClick={toggleOpen} aria-expanded={open} className={buttonClassName}>
        {label}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-[70] mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-surface-200 bg-white p-4 text-left shadow-[0_22px_48px_-28px_rgba(17,17,17,0.36)]">
          <p className="flex items-center gap-2 text-sm font-bold text-surface-900">{icon}{confirmTitle}</p>
          <p className="mt-1 text-xs leading-5 text-surface-500">{confirmDescription}</p>
          {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold leading-5 text-red-700">{error}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost px-3 py-2 text-xs" disabled={isPending}>Vazgeç</button>
            <form onSubmit={submit}>
              <input type="hidden" name="targetType" value={targetType} />
              <input type="hidden" name="targetId" value={targetId} />
              <input type="hidden" name="action" value={action} />
              {typeof currentValue === 'boolean' && <input type="hidden" name="currentValue" value={String(currentValue)} />}
              <button type="submit" disabled={isPending} className={tone === 'danger' ? 'btn-primary bg-red-600 px-3 py-2 text-xs hover:bg-red-700 disabled:opacity-60' : 'btn-primary px-3 py-2 text-xs disabled:opacity-60'}>
                {isPending ? 'Kaydediliyor…' : 'Onayla'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
