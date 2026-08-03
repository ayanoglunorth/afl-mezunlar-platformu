'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Confetti, HandsClapping, Heart, Lightbulb, ThumbsUp } from '@phosphor-icons/react';
import { getForumReactionPeople, toggleForumReaction } from '@/app/(main)/topluluk/actions';
import { getInitials, cn } from '@/lib/utils';
import type { ForumReactionTargetType, ForumReactionType, Profile } from '@/types/database';

const REACTIONS: { type: ForumReactionType; label: string; Icon: typeof ThumbsUp }[] = [
  { type: 'like', label: 'Beğen', Icon: ThumbsUp },
  { type: 'heart', label: 'Kalp', Icon: Heart },
  { type: 'insightful', label: 'Faydalı', Icon: Lightbulb },
  { type: 'celebrate', label: 'Kutla', Icon: Confetti },
  { type: 'thanks', label: 'Teşekkür', Icon: HandsClapping },
];

type Props = { targetType: ForumReactionTargetType; targetId: string; counts: Partial<Record<ForumReactionType, number>>; activeReactions: ForumReactionType[]; compact?: boolean };
type ReactionPerson = Pick<Profile, 'id' | 'full_name' | 'role'>;

export function ForumReactionBar({ targetType, targetId, counts, activeReactions, compact = false }: Props) {
  const [localCounts, setLocalCounts] = useState(counts);
  const [active, setActive] = useState(new Set(activeReactions));
  const [selected, setSelected] = useState<ForumReactionType | null>(null);
  const [people, setPeople] = useState<ReactionPerson[]>([]);
  const [peopleError, setPeopleError] = useState('');
  const [isPending, startTransition] = useTransition();
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) setSelected(null);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  function toggle(type: ForumReactionType) {
    const wasActive = active.has(type);
      setActive((current) => { const next = new Set(current); if (wasActive) next.delete(type); else next.add(type); return next; });
    setLocalCounts((current) => ({ ...current, [type]: Math.max((current[type] || 0) + (wasActive ? -1 : 1), 0) }));
    startTransition(async () => {
      try { await toggleForumReaction({ targetType, targetId, reactionType: type }); }
      catch {
        setActive((current) => { const next = new Set(current); if (wasActive) next.add(type); else next.delete(type); return next; });
        setLocalCounts((current) => ({ ...current, [type]: Math.max((current[type] || 0) + (wasActive ? 1 : -1), 0) }));
      }
    });
  }

  function showPeople(type: ForumReactionType) {
    if (!localCounts[type]) return;
    setSelected(type);
    setPeopleError('');
    startTransition(async () => {
      try { setPeople((await getForumReactionPeople({ targetType, targetId, reactionType: type })) as ReactionPerson[]); }
      catch (reason) { setPeople([]); setPeopleError(reason instanceof Error ? reason.message : 'Liste alınamadı.'); }
    });
  }

  return (
    <div ref={popoverRef} className="flex flex-wrap gap-2">
      {REACTIONS.map(({ type, label, Icon }) => {
        const isActive = active.has(type);
        const count = localCounts[type] || 0;
        return (
          <div key={type} className="relative inline-flex">
            <button type="button" onClick={() => toggle(type)} disabled={isPending} aria-pressed={isActive} className={cn('inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-[background-color,border-color,color,transform] active:scale-[0.98] disabled:opacity-60', isActive ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-surface-200 bg-white text-surface-600 hover:border-surface-300 hover:bg-surface-100 hover:text-surface-900', compact && 'px-2 py-1')}>
              <Icon className="h-3.5 w-3.5" weight={isActive ? 'fill' : 'bold'} />
              <span>{label}</span>
            </button>
            {count > 0 && <button type="button" onClick={() => showPeople(type)} aria-expanded={selected === type} aria-label={`${label} ifadesini bırakanları gör`} className="-ml-1 rounded-r-lg border border-l-0 border-surface-200 bg-surface-50 px-1.5 text-xs font-bold tabular-nums text-surface-500 hover:bg-surface-100">{count}</button>}
            {selected === type && (
              <div className="absolute left-0 top-full z-[60] mt-2 w-56 rounded-xl border border-surface-200 bg-white p-3 text-left shadow-[0_20px_42px_-28px_rgba(17,17,17,0.35)]" role="dialog" aria-label={`${label} ifadesini bırakanlar`}>
                <p className="text-xs font-bold text-surface-900">{label} bırakanlar</p>
                {isPending && <p className="mt-2 text-xs text-surface-500">Yükleniyor…</p>}
                {!isPending && peopleError && <p role="alert" className="mt-2 text-xs text-red-700">{peopleError}</p>}
                {!isPending && !peopleError && people.length === 0 && <p className="mt-2 text-xs text-surface-500">Liste boş.</p>}
                {!isPending && people.length > 0 && <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">{people.map((person) => <div key={person.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5"><span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-50 text-[10px] font-bold text-brand-700">{getInitials(person.full_name)}</span><span className="truncate text-xs font-semibold text-surface-700">{person.full_name}</span></div>)}</div>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
