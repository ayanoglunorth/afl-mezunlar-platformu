import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

const CATEGORY_ICONS: Record<string, { icon: string; color: string; bg: string }> = {
  'universite-secenekleri': {
    icon: '🎓',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
  },
  'erasmus-secenekleri': {
    icon: '✈️',
    color: 'text-brand-400',
    bg: 'bg-brand-500/10',
  },
  'kulup-ve-etkinlikler': {
    icon: '⚽',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
  },
};

export default async function ForumPage() {
  const supabase = await createClient();

  const { data: categories } = await supabase
    .from('forum_categories')
    .select('*')
    .order('sort_order', { ascending: true });

  const categoryIds = (categories || []).map((category) => category.id);
  const { data: threads } = categoryIds.length > 0
    ? await supabase
      .from('forum_threads')
      .select('category_id, title, created_at')
      .in('category_id', categoryIds)
      .order('created_at', { ascending: false })
    : { data: [] };

  const categoryStats = new Map<string, { threadCount: number; latestThread?: { title: string; created_at: string } }>();
  (threads || []).forEach((thread) => {
    const current = categoryStats.get(thread.category_id) || { threadCount: 0 };
    categoryStats.set(thread.category_id, {
      threadCount: current.threadCount + 1,
      latestThread: current.latestThread || {
        title: thread.title,
        created_at: thread.created_at,
      },
    });
  });

  const categoriesWithCounts = (categories || []).map((category) => ({
    ...category,
    threadCount: categoryStats.get(category.id)?.threadCount || 0,
    latestThread: categoryStats.get(category.id)?.latestThread,
  }));

  return (
    <div className="space-y-6 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-surface-900">Forum</h1>
        <p className="text-surface-500 mt-1">Topluluk tartışmalarına katıl</p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {categoriesWithCounts.map((cat) => {
          const style = CATEGORY_ICONS[cat.slug] || { icon: '💬', color: 'text-surface-400', bg: 'bg-surface-100' };
          return (
            <Link
              key={cat.id}
              href={`/forum/${cat.slug}`}
              className="card-hover group"
            >
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-2xl ${style.bg} flex items-center justify-center flex-shrink-0 text-xl`}>
                  {style.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-surface-900 group-hover:text-brand-400 transition-colors">
                      {cat.name}
                    </h2>
                    <span className="badge badge-neutral">{cat.threadCount} konu</span>
                  </div>
                  <p className="text-sm text-surface-500 mt-1">{cat.description}</p>
                  {cat.latestThread && (
                    <p className="text-xs text-surface-500 mt-2 truncate">
                      Son: {cat.latestThread.title}
                    </p>
                  )}
                </div>
                <svg className="w-5 h-5 text-surface-400 group-hover:text-brand-400 transition-colors flex-shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
