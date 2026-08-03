'use client';

import { useState } from 'react';
import { ChatCircleText } from '@phosphor-icons/react';
import { createForumPost } from '@/app/(main)/topluluk/actions';
import { ForumComposer } from '@/components/forum/ForumComposer';

type ForumReplyFormProps = {
  threadId: string;
  parentPostId?: string;
  compact?: boolean;
};

export function ForumReplyForm({ threadId, parentPostId, compact = false }: ForumReplyFormProps) {
  const [open, setOpen] = useState(!compact);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50"
      >
        <ChatCircleText className="h-3.5 w-3.5" weight="bold" />
        Yanıtla
      </button>
    );
  }

  return (
    <form
      action={async (formData) => {
        await createForumPost(formData);
        setOpen(!compact);
      }}
      className={compact ? 'mt-3 space-y-3 rounded-xl border border-surface-200 bg-surface-50 p-3' : 'card space-y-4'}
    >
      <input type="hidden" name="threadId" value={threadId} />
      {parentPostId && <input type="hidden" name="parentPostId" value={parentPostId} />}
      {!compact && <h3 className="text-sm font-bold text-surface-900">Yanıt yaz</h3>}
      <ForumComposer rows={compact ? 3 : 4} placeholder="Düşünceni paylaş. @ ile birini etiketleyebilirsin." />
      <div className="flex justify-end gap-2">
        {compact && (
          <button type="button" onClick={() => setOpen(false)} className="btn-ghost px-3 py-2 text-xs">
            Vazgeç
          </button>
        )}
        <button type="submit" className="btn-primary px-4 py-2 text-xs">
          Gönder
        </button>
      </div>
    </form>
  );
}
