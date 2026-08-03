'use client';

import { useState, useTransition } from 'react';
import { Confetti, HandsClapping, Heart, Lightbulb, ThumbsUp } from '@phosphor-icons/react';
import { toggleForumReaction } from '@/app/(main)/topluluk/actions';
import { cn } from '@/lib/utils';
import type { ForumReactionTargetType, ForumReactionType } from '@/types/database';

const REACTIONS: {
  type: ForumReactionType;
  label: string;
  Icon: typeof ThumbsUp;
}[] = [
  { type: 'like', label: 'Beğen', Icon: ThumbsUp },
  { type: 'heart', label: 'Kalp', Icon: Heart },
  { type: 'insightful', label: 'Faydalı', Icon: Lightbulb },
  { type: 'celebrate', label: 'Kutla', Icon: Confetti },
  { type: 'thanks', label: 'Teşekkür', Icon: HandsClapping },
];

type ForumReactionBarProps = {
  targetType: ForumReactionTargetType;
  targetId: string;
  counts: Partial<Record<ForumReactionType, number>>;
  activeReactions: ForumReactionType[];
  compact?: boolean;
};

export function ForumReactionBar({
  targetType,
  targetId,
  counts,
  activeReactions,
  compact = false,
}: ForumReactionBarProps) {
  const [localCounts, setLocalCounts] = useState(counts);
  const [active, setActive] = useState(new Set(activeReactions));
  const [isPending, startTransition] = useTransition();

  function toggle(reactionType: ForumReactionType) {
    const wasActive = active.has(reactionType);
    setActive((current) => {
      const next = new Set(current);
      if (wasActive) next.delete(reactionType);
      else next.add(reactionType);
      return next;
    });
    setLocalCounts((current) => ({
      ...current,
      [reactionType]: Math.max((current[reactionType] || 0) + (wasActive ? -1 : 1), 0),
    }));

    startTransition(async () => {
      try {
        await toggleForumReaction({ targetType, targetId, reactionType });
      } catch {
        setActive((current) => {
          const next = new Set(current);
          if (wasActive) next.add(reactionType);
          else next.delete(reactionType);
          return next;
        });
        setLocalCounts((current) => ({
          ...current,
          [reactionType]: Math.max((current[reactionType] || 0) + (wasActive ? 1 : -1), 0),
        }));
      }
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {REACTIONS.map(({ type, label, Icon }) => {
        const isActive = active.has(type);
        const count = localCounts[type] || 0;

        return (
          <button
            key={type}
            type="button"
            onClick={() => toggle(type)}
            disabled={isPending}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-[background-color,border-color,color,transform] active:scale-[0.98] disabled:opacity-60',
              isActive
                ? 'border-brand-200 bg-brand-50 text-brand-700'
                : 'border-surface-200 bg-white text-surface-600 hover:border-surface-300 hover:bg-surface-100 hover:text-surface-900',
              compact && 'px-2 py-1',
            )}
            aria-pressed={isActive}
          >
            <Icon className="h-3.5 w-3.5" weight={isActive ? 'fill' : 'bold'} />
            <span>{label}</span>
            {count > 0 && <span className="text-surface-500">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
