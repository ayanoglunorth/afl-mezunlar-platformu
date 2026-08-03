'use client';

import { useState } from 'react';
import { Flag } from '@phosphor-icons/react';
import { reportForumContent } from '@/app/(main)/topluluk/actions';
import type { ForumReactionTargetType } from '@/types/database';

type ForumReportDialogProps = {
  targetType: ForumReactionTargetType;
  targetId: string;
};

export function ForumReportDialog({ targetType, targetId }: ForumReportDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-surface-500 transition-colors hover:bg-surface-100 hover:text-surface-900"
      >
        <Flag className="h-3.5 w-3.5" weight="bold" />
        Raporla
      </button>

      {open && (
        <form
          action={async (formData) => {
            await reportForumContent(formData);
            setOpen(false);
          }}
          className="absolute right-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] space-y-3 rounded-xl border border-surface-200 bg-white p-4 text-left shadow-[0_22px_48px_-28px_rgba(17,17,17,0.36)]"
        >
          <input type="hidden" name="targetType" value={targetType} />
          <input type="hidden" name="targetId" value={targetId} />
          <div>
            <label htmlFor={`report-reason-${targetId}`} className="label">Neden</label>
            <select id={`report-reason-${targetId}`} name="reason" className="input" defaultValue="off_topic">
              <option value="spam">Spam</option>
              <option value="abuse">Kırıcı veya uygunsuz içerik</option>
              <option value="privacy">Gizlilik ihlali</option>
              <option value="off_topic">Konu dışı</option>
              <option value="other">Diğer</option>
            </select>
          </div>
          <div>
            <label htmlFor={`report-note-${targetId}`} className="label">Not</label>
            <textarea id={`report-note-${targetId}`} name="note" rows={3} className="input resize-none" placeholder="Kısa bir açıklama ekleyebilirsin." />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost px-3 py-2 text-xs">Vazgeç</button>
            <button type="submit" className="btn-primary px-3 py-2 text-xs">Gönder</button>
          </div>
        </form>
      )}
    </div>
  );
}
