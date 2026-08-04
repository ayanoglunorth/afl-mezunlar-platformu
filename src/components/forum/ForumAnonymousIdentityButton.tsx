'use client';

import { useState, useTransition } from 'react';
import { Eye, UserCircle } from '@phosphor-icons/react';
import { revealForumAnonymousIdentity } from '@/app/(main)/topluluk/actions';

export function ForumAnonymousIdentityButton({ targetType, targetId }: { targetType: 'thread' | 'post'; targetId: string }) {
  const [open, setOpen] = useState(false);
  const [identity, setIdentity] = useState<{ full_name: string; nickname: string | null; role: string } | null>(null);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function reveal() {
    setError('');
    const formData = new FormData();
    formData.set('targetType', targetType);
    formData.set('targetId', targetId);
    startTransition(async () => {
      try {
        const result = await revealForumAnonymousIdentity(formData);
        setIdentity(result);
        setOpen(true);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Kimlik görüntülenemedi.');
      }
    });
  }

  return (
    <div className="relative">
      <button type="button" onClick={identity ? () => setOpen((value) => !value) : reveal} disabled={isPending} className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-60">
        <Eye className="h-3.5 w-3.5" weight="bold" />
        {isPending ? 'Sorgulanıyor...' : identity ? 'Kimliği göster' : 'Kimliği görüntüle'}
      </button>
      {open && identity && (
        <div className="absolute right-0 top-full z-[75] mt-2 w-64 rounded-xl border border-amber-200 bg-white p-4 text-left shadow-[0_22px_48px_-28px_rgba(17,17,17,0.36)]">
          <div className="flex items-center gap-2 text-sm font-bold text-surface-900"><UserCircle className="h-4 w-4 text-amber-600" weight="bold" />Anonim içerik sahibi</div>
          <p className="mt-3 text-sm font-bold text-surface-900">{identity.full_name}</p>
          {identity.nickname && <p className="mt-1 text-xs text-surface-500">@{identity.nickname}</p>}
          <p className="mt-1 text-xs text-surface-500">{identity.role}</p>
          <p className="mt-3 text-[11px] leading-4 text-surface-400">Bu sorgu yöneticiler için audit kaydına işlendi.</p>
        </div>
      )}
      {error && <p role="alert" className="absolute right-0 top-full z-[75] mt-2 w-64 rounded-xl border border-red-100 bg-white p-3 text-xs font-semibold text-red-700 shadow-lg">{error}</p>}
    </div>
  );
}
