'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChatCircleText } from '@phosphor-icons/react';
import { createClient } from '@/lib/supabase/client';
import type { MentorshipConversation, MentorshipMessage, MentorshipRequest, Profile } from '@/types/database';
import { getInitials, timeAgo } from '@/lib/utils';

type ConversationListItem = MentorshipConversation & {
  other_profile: Profile;
  request: MentorshipRequest;
  last_message?: MentorshipMessage;
  unread_count: number;
};

export default function MessagesPage() {
  const supabase = useMemo(() => createClient(), []);
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadConversations = useCallback(async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data: roomsData } = await supabase
      .from('mentorship_conversations')
      .select('*')
      .or(`student_id.eq.${user.id},mentor_id.eq.${user.id}`)
      .order('last_message_at', { ascending: false });

    const conversations = (roomsData || []) as MentorshipConversation[];
    const conversationIds = conversations.map((conversation) => conversation.id);
    const requestIds = conversations.map((conversation) => conversation.request_id);
    const otherProfileIds = conversations.map((conversation) =>
      conversation.student_id === user.id ? conversation.mentor_id : conversation.student_id
    );

    if (conversations.length === 0) {
      setConversations([]);
      setLoading(false);
      return;
    }

    const [{ data: profilesData }, { data: requestsData }, { data: messagesData }, { data: unreadData }] = await Promise.all([
      supabase.from('profiles').select('*').in('id', otherProfileIds),
      supabase.from('mentorship_requests').select('*').in('id', requestIds),
      supabase
        .from('mentorship_messages')
        .select('*')
        .in('conversation_id', conversationIds)
        .order('created_at', { ascending: false })
        .limit(Math.max(conversationIds.length * 3, 20)),
      supabase
        .from('mentorship_messages')
        .select('conversation_id')
        .in('conversation_id', conversationIds)
        .eq('is_read', false)
        .neq('sender_id', user.id),
    ]);

    const profileById = new Map(((profilesData || []) as Profile[]).map((profile) => [profile.id, profile]));
    const requestById = new Map(((requestsData || []) as MentorshipRequest[]).map((request) => [request.id, request]));
    const lastMessageByConversation = new Map<string, MentorshipMessage>();
    ((messagesData || []) as MentorshipMessage[]).forEach((message) => {
      if (!lastMessageByConversation.has(message.conversation_id)) {
        lastMessageByConversation.set(message.conversation_id, message);
      }
    });

    const unreadByConversation = new Map<string, number>();
    ((unreadData || []) as Pick<MentorshipMessage, 'conversation_id'>[]).forEach((message) => {
      unreadByConversation.set(message.conversation_id, (unreadByConversation.get(message.conversation_id) || 0) + 1);
    });

    const enriched = conversations.map((conversation) => {
      const otherId = conversation.student_id === user.id ? conversation.mentor_id : conversation.student_id;

      return {
        ...conversation,
        other_profile: profileById.get(otherId) as Profile,
        request: requestById.get(conversation.request_id) as MentorshipRequest,
        last_message: lastMessageByConversation.get(conversation.id),
        unread_count: unreadByConversation.get(conversation.id) || 0,
      };
    });

    setConversations(enriched.filter((item) => item.other_profile && item.request));
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadConversations();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [loadConversations]);

  const totalUnread = conversations.reduce((total, conversation) => total + conversation.unread_count, 0);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48" />
        {[1, 2, 3].map((item) => <div key={item} className="skeleton h-24" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">Mentorluk Sohbetleri</h1>
        </div>
        {totalUnread > 0 && (
          <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-brand-500/15 bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700">
            <span className="flex h-2.5 w-2.5 rounded-full bg-brand-500" />
            {totalUnread} okunmamış mesaj
          </div>
        )}
      </div>

      {conversations.length === 0 ? (
        <div className="card text-center py-12">
          <div className="w-14 h-14 rounded-2xl bg-surface-100 flex items-center justify-center mx-auto">
            <svg className="w-7 h-7 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h3 className="text-base font-semibold text-surface-900 mt-4">Henüz sohbet yok</h3>
          <p className="text-sm text-surface-500 mt-1.5">Bir istek kabul edildiğinde platform içi sohbet otomatik açılır.</p>
          <Link href="/eslesmeler" className="btn-primary inline-flex mt-4">
            Tercih mentorluğuna git
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {conversations.map((conversation) => {
            const hasUnread = conversation.unread_count > 0;
            const profileLine = [
              conversation.other_profile.university,
              conversation.other_profile.department || conversation.other_profile.field_of_study,
            ].filter(Boolean).join(' · ');

            return (
              <Link
                key={conversation.id}
                href={`/sohbet/${conversation.id}`}
                className={`group flex items-center gap-4 rounded-2xl border p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                  hasUnread
                    ? 'border-brand-500/25 bg-brand-50/60 shadow-brand-500/5'
                    : 'border-surface-200 bg-white shadow-surface-900/[0.03] hover:border-surface-300'
                }`}
              >
                <div className="relative flex-shrink-0">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
                    hasUnread
                      ? 'border-brand-500/25 bg-white text-brand-600'
                      : 'border-surface-200 bg-surface-50 text-surface-700'
                  }`}>
                    <span className="text-sm font-bold">
                      {getInitials(conversation.other_profile.full_name)}
                    </span>
                  </div>
                  {hasUnread && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 rounded-full border-2 border-white bg-brand-500" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className={`truncate text-sm text-surface-900 ${hasUnread ? 'font-bold' : 'font-semibold'}`}>
                        {conversation.other_profile.full_name}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-surface-500">
                        {profileLine || 'AFL tercih mentoru'}
                      </p>
                    </div>
                    <div className="flex flex-shrink-0 items-center gap-2">
                      {hasUnread && (
                        <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-brand-500 px-2 py-0.5 text-xs font-bold text-white">
                          {conversation.unread_count}
                        </span>
                      )}
                      <span className={conversation.request.status === 'completed' ? 'badge bg-emerald-500/10 text-emerald-600' : 'badge badge-brand'}>
                        {conversation.request.status === 'completed' ? 'Tamamlandı' : 'Aktif'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <ChatCircleText size={16} weight={hasUnread ? 'fill' : 'regular'} className={hasUnread ? 'text-brand-600' : 'text-surface-400'} />
                    <p className={`min-w-0 flex-1 truncate text-sm ${hasUnread ? 'font-semibold text-surface-900' : 'text-surface-500'}`}>
                      {conversation.last_message?.content || 'Henüz mesaj yok'}
                    </p>
                    <p className="flex-shrink-0 text-[11px] font-medium text-surface-400">
                      {conversation.last_message ? timeAgo(conversation.last_message.created_at) : timeAgo(conversation.created_at)}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
