'use client';

import { useMemo, useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useParams } from 'next/navigation';
import type { ForumCategory, ForumThread, Profile } from '@/types/database';
import { getInitials, timeAgo } from '@/lib/utils';
import Link from 'next/link';

export default function CategoryPage() {
  const params = useParams();
  const slug = params.categorySlug as string;
  const [category, setCategory] = useState<ForumCategory | null>(null);
  const [threads, setThreads] = useState<(ForumThread & { author: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewThread, setShowNewThread] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [creating, setCreating] = useState(false);
  const supabase = useMemo(() => createClient(), []);

  const loadData = useCallback(async () => {
    const { data: cat } = await supabase
      .from('forum_categories')
      .select('*')
      .eq('slug', slug)
      .single();

    if (cat) {
      setCategory(cat);

      const { data: threadsData } = await supabase
        .from('forum_threads')
        .select('*')
        .eq('category_id', cat.id)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false });

      const threadsList = (threadsData ?? []) as ForumThread[];

      if (threadsList.length > 0) {
        const authorIds = Array.from(new Set(threadsList.map((thread) => thread.author_id)));
        const { data: authorsData } = await supabase
          .from('profiles')
          .select('*')
          .in('id', authorIds);
        const authorById = new Map(
          ((authorsData || []) as Profile[]).map((author) => [author.id, author])
        );
        const enriched = threadsList.map((thread) => ({
          ...thread,
          author: authorById.get(thread.author_id) as Profile,
        }));
        setThreads(enriched.filter(t => t.author));
      } else {
        setThreads([]);
      }
    }
    setLoading(false);
  }, [slug, supabase]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadData(); }, [loadData]);

  async function handleCreateThread(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim() || !category) return;
    setCreating(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from('forum_threads').insert({
      category_id: category.id,
      author_id: user.id,
      title: newTitle.trim(),
      content: newContent.trim(),
    });

    if (!error) {
      setNewTitle('');
      setNewContent('');
      setShowNewThread(false);
      loadData();
    }
    setCreating(false);
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-64" />
        {[1, 2, 3].map(i => <div key={i} className="skeleton h-24" />)}
      </div>
    );
  }

  if (!category) {
    return (
      <div className="card text-center py-12">
        <h3 className="text-base font-semibold text-surface-900">Kategori bulunamadı</h3>
        <Link href="/forum" className="btn-primary inline-flex mt-4">Foruma Dön</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/forum" className="text-sm text-surface-500 hover:text-surface-900 transition-colors">
              Forum
            </Link>
            <svg className="w-3 h-3 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
            <span className="text-sm text-surface-900 font-medium">{category.name}</span>
          </div>
          <h1 className="text-2xl font-bold text-surface-900">{category.name}</h1>
          <p className="text-surface-500 mt-1">{category.description}</p>
        </div>
        <button
          onClick={() => setShowNewThread(!showNewThread)}
          className="btn-primary"
        >
          Yeni Konu
        </button>
      </div>

      {/* New Thread Form */}
      {showNewThread && (
        <form onSubmit={handleCreateThread} className="card space-y-4 border-brand-500/30 slide-up">
          <h3 className="text-base font-semibold text-surface-900">Yeni Konu Oluştur</h3>
          <div>
            <label htmlFor="threadTitle" className="label">Başlık</label>
            <input
              id="threadTitle"
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Konu başlığını yaz..."
              required
              className="input"
            />
          </div>
          <div>
            <label htmlFor="threadContent" className="label">İçerik</label>
            <textarea
              id="threadContent"
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Konuyu detaylı olarak anlat..."
              required
              rows={4}
              className="input resize-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowNewThread(false)} className="btn-ghost">
              İptal
            </button>
            <button type="submit" disabled={creating} className="btn-primary">
              {creating ? 'Oluşturuluyor...' : 'Paylaş'}
            </button>
          </div>
        </form>
      )}

      {/* Thread List */}
      {threads.length === 0 ? (
        <div className="card text-center py-12">
          <h3 className="text-base font-semibold text-surface-900">Henüz konu yok</h3>
          <p className="text-sm text-surface-500 mt-1.5">İlk konuyu sen oluştur!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {threads.map((thread) => (
            <Link
              key={thread.id}
              href={`/forum/konu/${thread.id}`}
              className="card-hover block group"
            >
              <div className="flex items-start gap-4">
                {/* Upvotes */}
                <div className="flex flex-col items-center gap-0.5 pt-0.5">
                  <svg className="w-4 h-4 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                  </svg>
                  <span className="text-sm font-semibold text-surface-900">{thread.upvote_count}</span>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {thread.is_pinned && (
                      <span className="badge bg-amber-500/10 text-amber-400 text-xs">Sabitlenmiş</span>
                    )}
                    <h3 className="text-sm font-semibold text-surface-900 group-hover:text-brand-400 transition-colors truncate">
                      {thread.title}
                    </h3>
                  </div>
                  <p className="text-xs text-surface-500 mt-1 line-clamp-2">{thread.content}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-md bg-brand-500/10 flex items-center justify-center">
                        <span className="text-[9px] font-bold text-brand-400">
                          {getInitials(thread.author.full_name)}
                        </span>
                      </div>
                      <span className="text-xs text-surface-500">{thread.author.full_name}</span>
                    </div>
                    <span className="text-xs text-surface-500">{timeAgo(thread.created_at)}</span>
                    <span className="text-xs text-surface-500">{thread.comment_count} yorum</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
