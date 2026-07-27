'use client';

import { useMemo, useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useParams } from 'next/navigation';
import type { ForumThread, ForumComment, Profile, ForumCategory } from '@/types/database';
import { getInitials, timeAgo, ROLE_LABELS } from '@/lib/utils';
import Link from 'next/link';

export default function ThreadPage() {
  const params = useParams();
  const threadId = params.threadId as string;
  const [thread, setThread] = useState<ForumThread & { author: Profile; category: ForumCategory } | null>(null);
  const [comments, setComments] = useState<(ForumComment & { author: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [commenting, setCommenting] = useState(false);
  const [userId, setUserId] = useState('');
  const [userUpvotedThread, setUserUpvotedThread] = useState(false);
  const [userUpvotedComments, setUserUpvotedComments] = useState<Set<string>>(new Set());
  const supabase = useMemo(() => createClient(), []);

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    // Load thread
    const { data: threadData } = await supabase
      .from('forum_threads')
      .select('*')
      .eq('id', threadId)
      .single();

    if (threadData) {
      const [{ data: author }, { data: category }] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .eq('id', threadData.author_id)
          .single(),
        supabase
          .from('forum_categories')
          .select('*')
          .eq('id', threadData.category_id)
          .single(),
      ]);

      setThread({ ...threadData, author: author as Profile, category: category as ForumCategory });
    }

    // Load comments
    const { data: commentsData } = await supabase
      .from('forum_comments')
      .select('*')
      .eq('thread_id', threadId)
      .order('created_at', { ascending: true });

    const commentsList = (commentsData ?? []) as ForumComment[];

    if (commentsList.length > 0) {
      const authorIds = Array.from(new Set(commentsList.map((comment) => comment.author_id)));
      const { data: authorsData } = await supabase
        .from('profiles')
        .select('*')
        .in('id', authorIds);
      const authorById = new Map(
        ((authorsData || []) as Profile[]).map((author) => [author.id, author])
      );
      const enriched = commentsList.map((comment) => ({
        ...comment,
        author: authorById.get(comment.author_id) as Profile,
      }));
      setComments(enriched.filter(c => c.author));
    } else {
      setComments([]);
    }

    // Check user upvotes
    const { data: threadUpvote } = await supabase
      .from('upvotes')
      .select('id')
      .eq('user_id', user.id)
      .eq('thread_id', threadId)
      .single();

    setUserUpvotedThread(!!threadUpvote);

    const commentIds = commentsList.map((comment) => comment.id);
    const { data: commentUpvotes } = commentIds.length > 0
      ? await supabase
        .from('upvotes')
        .select('comment_id')
        .eq('user_id', user.id)
        .in('comment_id', commentIds)
      : { data: [] };

    setUserUpvotedComments(new Set(((commentUpvotes ?? []) as { comment_id: string | null }[]).map(u => u.comment_id!)));

    setLoading(false);
  }, [threadId, supabase]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadData(); }, [loadData]);

  async function toggleThreadUpvote() {
    if (userUpvotedThread) {
      await supabase
        .from('upvotes')
        .delete()
        .eq('user_id', userId)
        .eq('thread_id', threadId);
      setUserUpvotedThread(false);
      setThread(prev => prev ? { ...prev, upvote_count: prev.upvote_count - 1 } : prev);
    } else {
      await supabase.from('upvotes').insert({
        user_id: userId,
        thread_id: threadId,
      });
      setUserUpvotedThread(true);
      setThread(prev => prev ? { ...prev, upvote_count: prev.upvote_count + 1 } : prev);
    }
  }

  async function toggleCommentUpvote(commentId: string) {
    if (userUpvotedComments.has(commentId)) {
      await supabase
        .from('upvotes')
        .delete()
        .eq('user_id', userId)
        .eq('comment_id', commentId);
      setUserUpvotedComments(prev => {
        const next = new Set(prev);
        next.delete(commentId);
        return next;
      });
      setComments(prev =>
        prev.map(c => c.id === commentId ? { ...c, upvote_count: c.upvote_count - 1 } : c)
      );
    } else {
      await supabase.from('upvotes').insert({
        user_id: userId,
        comment_id: commentId,
      });
      setUserUpvotedComments(prev => new Set(prev).add(commentId));
      setComments(prev =>
        prev.map(c => c.id === commentId ? { ...c, upvote_count: c.upvote_count + 1 } : c)
      );
    }
  }

  async function handleComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim()) return;
    setCommenting(true);

    const { error } = await supabase.from('forum_comments').insert({
      thread_id: threadId,
      author_id: userId,
      content: newComment.trim(),
    });

    if (!error) {
      setNewComment('');
      loadData();
    }
    setCommenting(false);
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-48" />
        <div className="skeleton h-32" />
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="card text-center py-12">
        <h3 className="text-base font-semibold text-surface-900">Konu bulunamadı</h3>
        <Link href="/forum" className="btn-primary inline-flex mt-4">Foruma Dön</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <Link href="/forum" className="text-surface-500 hover:text-surface-900 transition-colors">Forum</Link>
        <svg className="w-3 h-3 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
        <Link href={`/forum/${thread.category.slug}`} className="text-surface-500 hover:text-surface-900 transition-colors">
          {thread.category.name}
        </Link>
      </div>

      {/* Thread */}
      <div className="card space-y-4">
        <div className="flex items-start gap-4">
          {/* Upvote */}
          <button
            onClick={toggleThreadUpvote}
            className={`flex flex-col items-center gap-0.5 pt-1 transition-colors ${
              userUpvotedThread ? 'text-brand-400' : 'text-surface-400 hover:text-brand-400'
            }`}
          >
            <svg className="w-5 h-5" fill={userUpvotedThread ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
            </svg>
            <span className="text-sm font-bold">{thread.upvote_count}</span>
          </button>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-surface-900">{thread.title}</h1>
            <div className="flex items-center gap-3 mt-2">
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 rounded-lg bg-brand-500/10 flex items-center justify-center">
                  <span className="text-[10px] font-bold text-brand-400">
                    {getInitials(thread.author.full_name)}
                  </span>
                </div>
                <span className="text-xs font-medium text-surface-700">{thread.author.full_name}</span>
              </div>
              <span className={`badge text-xs ${thread.author.role === 'student' ? 'badge-student' : 'badge-alumni'}`}>
                {ROLE_LABELS[thread.author.role]}
              </span>
              <span className="text-xs text-surface-500">{timeAgo(thread.created_at)}</span>
            </div>
            <div className="divider my-4" />
            <div className="text-sm text-surface-700 leading-relaxed whitespace-pre-wrap">
              {thread.content}
            </div>
          </div>
        </div>
      </div>

      {/* Comments */}
      <div>
        <h2 className="text-base font-semibold text-surface-900 mb-4">
          Yorumlar <span className="text-surface-500 font-normal">({comments.length})</span>
        </h2>

        {comments.length === 0 && (
          <div className="card text-center py-8">
            <p className="text-sm text-surface-500">Henüz yorum yok. İlk yorumu sen yaz!</p>
          </div>
        )}

        <div className="space-y-3">
          {comments.map((comment) => (
            <div key={comment.id} className="card space-y-3">
              <div className="flex items-start gap-3">
                <button
                  onClick={() => toggleCommentUpvote(comment.id)}
                  className={`flex flex-col items-center gap-0.5 pt-0.5 transition-colors ${
                    userUpvotedComments.has(comment.id) ? 'text-brand-400' : 'text-surface-400 hover:text-brand-400'
                  }`}
                >
                  <svg className="w-4 h-4" fill={userUpvotedComments.has(comment.id) ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                  </svg>
                  <span className="text-xs font-bold">{comment.upvote_count}</span>
                </button>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-md bg-brand-500/10 flex items-center justify-center">
                      <span className="text-[8px] font-bold text-brand-400">
                        {getInitials(comment.author.full_name)}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-surface-700">{comment.author.full_name}</span>
                    <span className="text-xs text-surface-500">{timeAgo(comment.created_at)}</span>
                  </div>
                  <p className="text-sm text-surface-700 mt-2 leading-relaxed whitespace-pre-wrap">
                    {comment.content}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* New Comment */}
      {!thread.is_locked && (
        <form onSubmit={handleComment} className="card space-y-4">
          <h3 className="text-sm font-semibold text-surface-900">Yorum Yaz</h3>
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Düşüncelerini paylaş..."
            rows={3}
            required
            className="input resize-none"
          />
          <div className="flex justify-end">
            <button type="submit" disabled={commenting} className="btn-primary">
              {commenting ? 'Gönderiliyor...' : 'Yorum Yap'}
            </button>
          </div>
        </form>
      )}

      {thread.is_locked && (
        <div className="card text-center py-6 bg-surface-100">
          <p className="text-sm text-surface-500">Bu konu kilitlenmiştir. Yeni yorum yapılamaz.</p>
        </div>
      )}
    </div>
  );
}
