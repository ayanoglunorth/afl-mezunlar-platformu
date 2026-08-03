'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { ForumReactionTargetType, ForumReactionType, ForumReportReason, Profile } from '@/types/database';

type VerifiedForumUser = Pick<Profile, 'id' | 'full_name' | 'role' | 'is_verified'>;

const VALID_REACTIONS: ForumReactionType[] = ['like', 'heart', 'insightful', 'celebrate', 'thanks'];
const VALID_REPORT_REASONS: ForumReportReason[] = ['spam', 'abuse', 'privacy', 'off_topic', 'other'];

function readString(formData: FormData, key: string, maxLength: number) {
  const value = String(formData.get(key) || '').trim();
  return value.slice(0, maxLength);
}

function readIds(formData: FormData, key: string) {
  const values = formData.getAll(key).flatMap((entry) => String(entry).split(','));
  return Array.from(
    new Set(
      values
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );
}

async function requireVerifiedForumUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Topluluk için giriş yapmalısın.');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, role, is_verified')
    .eq('id', user.id)
    .single();

  if (!profile?.is_verified) {
    throw new Error('Topluluk yalnızca doğrulanmış platform kullanıcılarına açıktır.');
  }

  return { supabase, user: profile as VerifiedForumUser };
}

async function isPlatformAdmin(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data } = await supabase.rpc('is_platform_admin', { p_user_id: userId });
  return Boolean(data);
}

export async function createForumThread(formData: FormData) {
  const { supabase, user } = await requireVerifiedForumUser();
  const title = readString(formData, 'title', 140);
  const content = readString(formData, 'content', 8000);
  const categoryId = readString(formData, 'categoryId', 64);
  const tagIds = readIds(formData, 'tagIds').slice(0, 5);
  const mentionIds = readIds(formData, 'mentionIds').slice(0, 12);

  if (title.length < 6 || content.length < 10 || !categoryId) {
    throw new Error('Başlık, kategori ve içerik alanlarını doldurmalısın.');
  }

  const { data: category } = await supabase
    .from('forum_categories')
    .select('id, slug')
    .eq('id', categoryId)
    .eq('is_active', true)
    .single();

  if (!category) {
    throw new Error('Geçerli bir kategori seçmelisin.');
  }

  const { data: thread, error } = await supabase
    .from('forum_threads')
    .insert({
      category_id: category.id,
      author_id: user.id,
      title,
      content,
      status: 'open',
      is_pinned: false,
      is_locked: false,
      is_hidden: false,
    })
    .select('id')
    .single();

  if (error || !thread) {
    throw new Error(error?.message || 'Konu oluşturulamadı.');
  }

  if (tagIds.length > 0) {
    const { error: tagError } = await supabase.from('forum_thread_tags').insert(
      tagIds.map((tagId) => ({
        thread_id: thread.id,
        tag_id: tagId,
      })),
    );
    if (tagError) throw new Error('Etiketler kaydedilemedi.');
  }

  if (mentionIds.length > 0) {
    const { error: mentionError } = await supabase.from('forum_mentions').insert(
      mentionIds.map((mentionedUserId) => ({
        thread_id: thread.id,
        post_id: null,
        mentioned_user_id: mentionedUserId,
        mentioned_by: user.id,
      })),
    );
    if (mentionError) throw new Error('Etiketlenen kişiler bildirilemedi.');
  }

  revalidatePath('/topluluk');
  revalidatePath(`/topluluk/${category.slug}`);
  redirect(`/topluluk/konu/${thread.id}`);
}

export async function createForumPost(formData: FormData) {
  const { supabase, user } = await requireVerifiedForumUser();
  const threadId = readString(formData, 'threadId', 64);
  const parentPostId = readString(formData, 'parentPostId', 64) || null;
  const content = readString(formData, 'content', 8000);
  const mentionIds = readIds(formData, 'mentionIds').slice(0, 12);

  if (!threadId || content.length < 2) {
    throw new Error('Yanıt içeriği boş olamaz.');
  }

  const { data: thread } = await supabase
    .from('forum_threads')
    .select('id, is_locked, is_hidden, status')
    .eq('id', threadId)
    .single();

  if (!thread || thread.is_locked || thread.is_hidden || thread.status !== 'open') {
    throw new Error('Bu konuya yanıt yazılamaz.');
  }

  const { data: post, error } = await supabase
    .from('forum_posts')
    .insert({
      thread_id: threadId,
      author_id: user.id,
      content,
      parent_post_id: parentPostId,
      is_hidden: false,
    })
    .select('id')
    .single();

  if (error || !post) {
    throw new Error(error?.message || 'Yanıt gönderilemedi.');
  }

  if (mentionIds.length > 0) {
    const { error: mentionError } = await supabase.from('forum_mentions').insert(
      mentionIds.map((mentionedUserId) => ({
        thread_id: threadId,
        post_id: post.id,
        mentioned_user_id: mentionedUserId,
        mentioned_by: user.id,
      })),
    );
    if (mentionError) throw new Error('Etiketlenen kişiler bildirilemedi.');
  }

  revalidatePath(`/topluluk/konu/${threadId}`);
}

export async function toggleForumReaction(input: {
  targetType: ForumReactionTargetType;
  targetId: string;
  reactionType: ForumReactionType;
}) {
  const { supabase, user } = await requireVerifiedForumUser();

  if (!VALID_REACTIONS.includes(input.reactionType)) {
    throw new Error('Geçersiz reaksiyon.');
  }

  const targetColumn = input.targetType === 'thread' ? 'target_thread_id' : 'target_post_id';
  const { data: existing } = await supabase
    .from('forum_reactions')
    .select('id')
    .eq('user_id', user.id)
    .eq('reaction_type', input.reactionType)
    .eq(targetColumn, input.targetId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from('forum_reactions').delete().eq('id', existing.id);
    if (error) throw new Error('İfade kaldırılamadı.');
  } else {
    const { error } = await supabase.from('forum_reactions').insert({
      user_id: user.id,
      target_type: input.targetType,
      target_thread_id: input.targetType === 'thread' ? input.targetId : null,
      target_post_id: input.targetType === 'post' ? input.targetId : null,
      reaction_type: input.reactionType,
    });
    if (error) throw new Error('İfade bırakılamadı.');
  }

  const { count } = await supabase
    .from('forum_reactions')
    .select('id', { count: 'exact', head: true })
    .eq(targetColumn, input.targetId);

  return {
    reactionCount: count ?? 0,
    active: !existing,
  };
}

export async function reportForumContent(formData: FormData) {
  const { supabase, user } = await requireVerifiedForumUser();
  const targetType = readString(formData, 'targetType', 16) as ForumReactionTargetType;
  const targetId = readString(formData, 'targetId', 64);
  const reason = readString(formData, 'reason', 24) as ForumReportReason;
  const note = readString(formData, 'note', 1000) || null;

  if (!['thread', 'post'].includes(targetType) || !targetId || !VALID_REPORT_REASONS.includes(reason)) {
    throw new Error('Geçerli bir rapor nedeni seçmelisin.');
  }

  const { error } = await supabase.from('forum_reports').insert({
    reporter_id: user.id,
    target_type: targetType,
    target_thread_id: targetType === 'thread' ? targetId : null,
    target_post_id: targetType === 'post' ? targetId : null,
    reason,
    note,
    status: 'open',
  });

  if (error) {
    if (error.message.includes('duplicate') || error.code === '23505') {
      throw new Error('Bu içeriği zaten raporladın.');
    }
    throw new Error('Rapor gönderilemedi.');
  }

  revalidatePath('/admin');
}

export async function moderateForumContent(formData: FormData) {
  const { supabase, user } = await requireVerifiedForumUser();
  const admin = await isPlatformAdmin(supabase, user.id);
  if (!admin) throw new Error('Bu işlem için admin yetkisi gerekir.');

  const targetType = readString(formData, 'targetType', 16);
  const targetId = readString(formData, 'targetId', 64);
  const action = readString(formData, 'action', 24);
  if (!['thread', 'post'].includes(targetType) || !targetId || !['toggle_pin', 'toggle_lock', 'archive', 'restore_archive', 'delete'].includes(action)) {
    throw new Error('Geçersiz moderasyon işlemi.');
  }
  let threadIdToRevalidate = targetType === 'thread' ? targetId : '';

  if (targetType === 'thread') {
    if (action === 'toggle_pin') {
      const pinned = String(formData.get('currentValue')) !== 'true';
      const { error } = await supabase.from('forum_threads').update({ is_pinned: pinned }).eq('id', targetId);
      if (error) throw new Error('Sabitleme durumu güncellenemedi.');
    }
    if (action === 'toggle_lock') {
      const locked = String(formData.get('currentValue')) !== 'true';
      const { error } = await supabase.from('forum_threads').update({ is_locked: locked }).eq('id', targetId);
      if (error) throw new Error('Kilit durumu güncellenemedi.');
    }
    if (action === 'archive' || action === 'restore_archive') {
      const archived = action === 'archive';
      const { error } = await supabase.from('forum_threads').update({ is_hidden: archived, status: archived ? 'archived' : 'open' }).eq('id', targetId);
      if (error) throw new Error(archived ? 'Konu arşivlenemedi.' : 'Konu arşivden çıkarılamadı.');
    }
    if (action === 'delete') {
      const { error } = await supabase.from('forum_threads').delete().eq('id', targetId);
      if (error) throw new Error('Konu silinemedi.');
    }
  }

  if (targetType === 'post' && (action === 'archive' || action === 'restore_archive')) {
    const { data: post } = await supabase
      .from('forum_posts')
      .select('thread_id')
      .eq('id', targetId)
      .single();
    threadIdToRevalidate = post?.thread_id || '';
    const archived = action === 'archive';
    const { error } = await supabase.from('forum_posts').update({ is_hidden: archived, status: archived ? 'archived' : 'open' }).eq('id', targetId);
    if (error) throw new Error(archived ? 'Yanıt arşivlenemedi.' : 'Yanıt arşivden çıkarılamadı.');
  }

  if (targetType === 'post' && action === 'delete') {
    const { data: post } = await supabase.from('forum_posts').select('thread_id').eq('id', targetId).single();
    threadIdToRevalidate = post?.thread_id || '';
    const { error } = await supabase.from('forum_posts').delete().eq('id', targetId);
    if (error) throw new Error('Yanıt silinemedi.');
  }

  revalidatePath('/topluluk');
  if (threadIdToRevalidate) {
    revalidatePath(`/topluluk/konu/${threadIdToRevalidate}`);
  }
  return { ok: true };
}

export async function getForumReactionPeople(input: {
  targetType: ForumReactionTargetType;
  targetId: string;
  reactionType: ForumReactionType;
}) {
  const { supabase } = await requireVerifiedForumUser();
  const targetColumn = input.targetType === 'thread' ? 'target_thread_id' : 'target_post_id';
  const { data, error } = await supabase
    .from('forum_reactions')
    .select('user_id, profiles:user_id(id, full_name, role)')
    .eq(targetColumn, input.targetId)
    .eq('reaction_type', input.reactionType);
  if (error) throw new Error('İfadeyi bırakan kişiler alınamadı.');
  return (data || []).flatMap((row: { profiles?: { id: string; full_name: string; role: Profile['role'] }[] | null }) => row.profiles || []);
}

export async function reviewForumReport(formData: FormData) {
  const { supabase, user } = await requireVerifiedForumUser();
  const admin = await isPlatformAdmin(supabase, user.id);
  if (!admin) throw new Error('Bu işlem için admin yetkisi gerekir.');

  const reportId = readString(formData, 'reportId', 64);
  const status = readString(formData, 'status', 24);
  if (!['resolved', 'dismissed', 'reviewing'].includes(status)) {
    throw new Error('Geçerli bir rapor durumu seçmelisin.');
  }

  const { error } = await supabase
    .from('forum_reports')
    .update({
      status,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', reportId);
  if (error) throw new Error('Rapor durumu güncellenemedi.');

  revalidatePath('/admin');
}

export async function searchForumMentionUsers(query: string) {
  const { supabase } = await requireVerifiedForumUser();
  const cleanQuery = query.trim();

  if (cleanQuery.length < 2) return [];

  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, role')
    .eq('is_verified', true)
    .ilike('full_name', `%${cleanQuery}%`)
    .order('full_name', { ascending: true })
    .limit(8);

  return (data || []) as Pick<Profile, 'id' | 'full_name' | 'role'>[];
}
