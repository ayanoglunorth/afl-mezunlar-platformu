'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import type { MentorshipConversation, MentorshipMessage, MentorshipRequest, Profile } from '@/types/database';
import { getInitials, timeAgo } from '@/lib/utils';
import { getTestAcceptedRequest, getTestConversation, getTestLastMessage, getTestRole, isAuthBypassEnabled, testProfiles } from '@/lib/test-auth';

type ConversationListItem = MentorshipConversation & {
  other_profile: Profile;
  request: MentorshipRequest;
  last_message?: MentorshipMessage;
};

export default function MessagesPage() {
  const supabase = useMemo(() => createClient(), []);
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadConversations = useCallback(async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user && isAuthBypassEnabled) {
      const role = getTestRole();
      const profile = testProfiles[role];
      const otherProfile = role === 'alumni' ? testProfiles.student : testProfiles.alumni;
      const conversation = getTestConversation();
      const request = getTestAcceptedRequest();
      const lastMessage = getTestLastMessage(conversation.id);
      setConversations([
        {
          ...conversation,
          other_profile: otherProfile,
          request: {
            id: 'test-request-accepted',
            student_id: testProfiles.student.id,
            mentor_id: testProfiles.alumni.id,
            request_message: 'Test mentorluk isteği',
            status: request.status,
            match_reasons: ['Hedef bölümünle uyumlu'],
            match_score: 90,
            created_at: new Date().toISOString(),
            responded_at: request.responded_at,
            completed_at: request.completed_at,
          },
          last_message: lastMessage || {
            id: 'test-message-last',
            conversation_id: conversation.id,
            sender_id: profile.id,
            content: 'Test sohbeti hazır.',
            is_read: false,
            created_at: conversation.last_message_at,
          },
        },
      ]);
      setLoading(false);
      return;
    }
    if (!user) {
      setLoading(false);
      return;
    }

    const { data: roomsData } = await supabase
      .from('mentorship_conversations')
      .select('*')
      .or(`student_id.eq.${user.id},mentor_id.eq.${user.id}`)
      .order('last_message_at', { ascending: false });

    const enriched = await Promise.all(((roomsData || []) as MentorshipConversation[]).map(async (conversation) => {
      const otherId = conversation.student_id === user.id ? conversation.mentor_id : conversation.student_id;
      const [{ data: profile }, { data: request }, { data: lastMessage }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', otherId).single(),
        supabase.from('mentorship_requests').select('*').eq('id', conversation.request_id).single(),
        supabase
          .from('mentorship_messages')
          .select('*')
          .eq('conversation_id', conversation.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      return {
        ...conversation,
        other_profile: profile as Profile,
        request: request as MentorshipRequest,
        last_message: lastMessage as MentorshipMessage | undefined,
      };
    }));

    setConversations(enriched.filter((item) => item.other_profile && item.request));
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadConversations();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [loadConversations]);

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
      <div>
        <h1 className="text-2xl font-bold text-surface-900">Mentorluk Sohbetleri</h1>
        <p className="text-surface-500 mt-1">Kabul edilmiş tercih mentorluğu görüşmeleri burada listelenir. Süre sınırı yoktur.</p>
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
          {conversations.map((conversation) => (
            <Link
              key={conversation.id}
              href={`/sohbet/${conversation.id}`}
              className="card-hover flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-brand-500/10 flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold text-brand-500">
                  {getInitials(conversation.other_profile.full_name)}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-surface-900 truncate">{conversation.other_profile.full_name}</h3>
                  <span className={conversation.request.status === 'completed' ? 'badge bg-emerald-500/10 text-emerald-600' : 'badge badge-brand'}>
                    {conversation.request.status === 'completed' ? 'Tamamlandı' : 'Aktif'}
                  </span>
                </div>
                <p className="text-xs text-surface-500 truncate mt-0.5">
                  {conversation.last_message?.content || 'Henüz mesaj yok'}
                </p>
                <p className="text-[11px] text-surface-400 mt-1">
                  {conversation.last_message ? timeAgo(conversation.last_message.created_at) : timeAgo(conversation.created_at)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
