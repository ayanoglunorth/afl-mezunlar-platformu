'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { MentorshipConversation, MentorshipMessage, MentorshipRequest, MentorshipReview, Profile } from '@/types/database';
import { getInitials, timeAgo } from '@/lib/utils';
import { addTestMessage, getTestAcceptedRequest, getTestConversation, getTestMessages, getTestRole, isAuthBypassEnabled, saveTestAcceptedRequest, testProfiles } from '@/lib/test-auth';

const CONTACT_PATTERN = /(\b[\w.%+-]+@[\w.-]+\.[A-Za-z]{2,}\b)|(\+?\d[\d\s().-]{7,}\d)|(https?:\/\/|www\.)/i;

export default function ChatRoomPage() {
  const params = useParams();
  const conversationId = params.conversationId as string;
  const supabase = useMemo(() => createClient(), []);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<MentorshipMessage[]>([]);
  const [conversation, setConversation] = useState<MentorshipConversation | null>(null);
  const [request, setRequest] = useState<MentorshipRequest | null>(null);
  const [otherProfile, setOtherProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [review, setReview] = useState<MentorshipReview | null>(null);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [sendingReview, setSendingReview] = useState(false);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const loadConversation = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user && isAuthBypassEnabled) {
      const role = getTestRole();
      const currentProfile = testProfiles[role];
      const otherProfile = role === 'alumni' ? testProfiles.student : testProfiles.alumni;
      const testConversation = { ...getTestConversation(), id: conversationId };
      const testRequest = getTestAcceptedRequest();
      setUserId(currentProfile.id);
      setConversation({
        id: conversationId,
        request_id: 'test-request-accepted',
        student_id: testProfiles.student.id,
        mentor_id: testProfiles.alumni.id,
        created_at: new Date().toISOString(),
        last_message_at: new Date().toISOString(),
      });
      setOtherProfile(otherProfile);
      setRequest({
        id: 'test-request-accepted',
        student_id: testProfiles.student.id,
        mentor_id: testProfiles.alumni.id,
        request_message: 'Test mentorluk isteği',
        status: 'accepted',
        match_reasons: ['Hedef bölümünle uyumlu'],
        match_score: 90,
        created_at: new Date().toISOString(),
        responded_at: new Date().toISOString(),
        completed_at: null,
      });
      setConversation(testConversation);
      setRequest(testRequest);
      setMessages([
        {
          id: 'test-message-1',
          conversation_id: conversationId,
          sender_id: otherProfile.id,
          content: 'Merhaba, tercih listen için bölüm ve üniversite farklarını konuşabiliriz.',
          is_read: true,
          created_at: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
        },
      ]);
      setMessages(getTestMessages(conversationId));
      setLoading(false);
      setTimeout(scrollToBottom, 100);
      return;
    }
    if (!user) {
      setLoading(false);
      return;
    }
    setUserId(user.id);

    const { data: conversationData } = await supabase
      .from('mentorship_conversations')
      .select('*')
      .eq('id', conversationId)
      .single();

    if (!conversationData) {
      setLoading(false);
      return;
    }

    const currentConversation = conversationData as MentorshipConversation;
    setConversation(currentConversation);
    const otherId = currentConversation.student_id === user.id ? currentConversation.mentor_id : currentConversation.student_id;

    const [{ data: profile }, { data: requestData }, { data: messagesData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', otherId).single(),
      supabase.from('mentorship_requests').select('*').eq('id', currentConversation.request_id).single(),
      supabase
        .from('mentorship_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true }),
    ]);

    setOtherProfile(profile as Profile);
    const currentRequest = requestData as MentorshipRequest;
    setRequest(currentRequest);
    setMessages((messagesData || []) as MentorshipMessage[]);

    if (currentConversation.student_id === user.id) {
      const { data: reviewData } = await supabase
        .from('mentorship_reviews')
        .select('*')
        .eq('request_id', currentConversation.request_id)
        .maybeSingle();
      setReview(reviewData as MentorshipReview | null);
    }

    setLoading(false);
    setTimeout(scrollToBottom, 100);
  }, [conversationId, scrollToBottom, supabase]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadConversation();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [loadConversation]);

  useEffect(() => {
    if (isAuthBypassEnabled) return;

    const channel = supabase
      .channel(`mentorship-conversation-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'mentorship_messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const message = payload.new as MentorshipMessage;
          setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
          setTimeout(scrollToBottom, 100);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, scrollToBottom, supabase]);

  async function handleSend(event: React.FormEvent) {
    event.preventDefault();
    if (!newMessage.trim() || sending || request?.status !== 'accepted') return;
    if (isAuthBypassEnabled) {
      const message: MentorshipMessage = {
        id: `test-message-${Date.now()}`,
        conversation_id: conversationId,
        sender_id: userId,
        content: newMessage.trim(),
        is_read: false,
        created_at: new Date().toISOString(),
      };
      addTestMessage(message);
      setMessages((current) => [...current, message]);
      setNewMessage('');
      setTimeout(scrollToBottom, 100);
      return;
    }

    setSending(true);
    const { error } = await supabase.from('mentorship_messages').insert({
      conversation_id: conversationId,
      sender_id: userId,
      content: newMessage.trim(),
      is_read: false,
    });

    if (!error) setNewMessage('');
    else alert(error.message);
    setSending(false);
  }

  async function markCompleted() {
    if (!request) return;
    if (isAuthBypassEnabled) {
      const completedRequest: MentorshipRequest = { ...request, status: 'completed', completed_at: new Date().toISOString() };
      saveTestAcceptedRequest(completedRequest);
      setRequest(completedRequest);
      return;
    }
    setCompleting(true);
    const { error } = await supabase
      .from('mentorship_requests')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', request.id);

    if (!error) setRequest({ ...request, status: 'completed', completed_at: new Date().toISOString() });
    else alert(error.message);
    setCompleting(false);
  }

  async function submitReview() {
    if (!request || !conversation || conversation.student_id !== userId) return;
    if (isAuthBypassEnabled) {
      setReview({
        id: 'test-review',
        request_id: request.id,
        student_id: conversation.student_id,
        mentor_id: conversation.mentor_id,
        rating,
        feedback: feedback.trim() || null,
        created_at: new Date().toISOString(),
      });
      setFeedback('');
      return;
    }
    setSendingReview(true);
    const { error } = await supabase.from('mentorship_reviews').insert({
      request_id: request.id,
      student_id: conversation.student_id,
      mentor_id: conversation.mentor_id,
      rating,
      feedback: feedback.trim() || null,
    });

    if (!error) {
      setReview({
        id: 'local',
        request_id: request.id,
        student_id: conversation.student_id,
        mentor_id: conversation.mentor_id,
        rating,
        feedback: feedback.trim() || null,
        created_at: new Date().toISOString(),
      });
      setFeedback('');
    } else {
      alert(error.message);
    }
    setSendingReview(false);
  }

  if (loading) {
    return (
      <div className="flex flex-col h-[calc(100dvh-8rem)] lg:h-[calc(100dvh-4rem)]">
        <div className="skeleton h-16 rounded-xl" />
        <div className="flex-1 space-y-3 py-4">
          {[1, 2, 3].map((item) => (
            <div key={item} className={`skeleton h-12 ${item % 2 === 0 ? 'ml-auto w-2/3' : 'w-2/3'}`} />
          ))}
        </div>
      </div>
    );
  }

  if (!conversation || !otherProfile || !request) {
    return (
      <div className="card text-center py-12">
        <h3 className="text-base font-semibold text-surface-900">Sohbet bulunamadı</h3>
        <Link href="/mesajlar" className="btn-primary inline-flex mt-4">Mesajlara dön</Link>
      </div>
    );
  }

  const hasContactWarning = CONTACT_PATTERN.test(newMessage);
  const isCompleted = request.status === 'completed';

  return (
    <div className="flex flex-col h-[calc(100dvh-8rem)] lg:h-[calc(100dvh-4rem)]">
      <div className="card flex items-center gap-4 rounded-b-none border-b-0">
        <Link href="/mesajlar" className="btn-ghost p-1.5 rounded-lg lg:hidden">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center">
          <span className="text-sm font-bold text-brand-500">{getInitials(otherProfile.full_name)}</span>
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-semibold text-surface-900 truncate">{otherProfile.full_name}</h2>
          <p className="text-xs text-surface-500 truncate">
            {otherProfile.university || otherProfile.field_of_study || 'AFL tercih mentoru'}
          </p>
        </div>
        {isCompleted ? (
          <span className="badge bg-emerald-500/10 text-emerald-600">Tamamlandı</span>
        ) : (
          <button onClick={markCompleted} disabled={completing} className="btn-secondary text-xs px-3 py-2">
            {completing ? 'İşaretleniyor...' : 'Tamamlandı'}
          </button>
        )}
      </div>

      {hasContactWarning && (
        <div className="bg-amber-500/10 border-x border-surface-200 px-4 py-2.5">
          <p className="text-xs text-amber-700 font-medium">
            Dikkat: Telefon, e-posta veya link paylaşımı platform dışına çıkmana neden olabilir. Kişisel bilgileri paylaşmadan önce iki kez düşün.
          </p>
        </div>
      )}

      {isCompleted && (
        <div className="bg-emerald-500/10 border-x border-surface-200 px-4 py-2.5">
          <p className="text-xs text-emerald-700 font-medium">
            Bu mentorluk tamamlandı olarak işaretlendi. Sohbet geçmişi iki taraf için görünür kalır.
          </p>
        </div>
      )}

      {conversation.student_id === userId && ['accepted', 'completed'].includes(request.status) && (
        <div className="border-x border-surface-200 bg-surface-50 px-4 py-3">
          {review ? (
            <p className="text-xs text-surface-500">Değerlendirmen admin tarafında görünür. Herkese açık yıldız puanına dönüşmez.</p>
          ) : (
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <select value={rating} onChange={(event) => setRating(parseInt(event.target.value, 10))} className="input md:w-32 bg-white">
                {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value}/5</option>)}
              </select>
              <input
                value={feedback}
                onChange={(event) => setFeedback(event.target.value)}
                className="input flex-1 bg-white"
                placeholder="Mentorluk değerlendirmesi (opsiyonel)"
              />
              <button onClick={submitReview} disabled={sendingReview} className="btn-secondary">
                {sendingReview ? 'Gönderiliyor...' : 'Değerlendir'}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto border-x border-surface-200 bg-surface-0 px-4 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center py-8">
            <p className="text-sm text-surface-500">Henüz mesaj yok. İlk mesajı gönder!</p>
          </div>
        )}
        {messages.map((message) => {
          const isOwn = message.sender_id === userId;
          return (
            <div key={message.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                isOwn
                  ? 'bg-brand-500 text-white rounded-br-md'
                  : 'bg-surface-100 text-surface-900 rounded-bl-md'
              }`}>
                <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                <p className={`text-[10px] mt-1 ${isOwn ? 'text-white/70' : 'text-surface-500'}`}>
                  {timeAgo(message.created_at)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="card rounded-t-none border-t flex items-center gap-3">
        <input
          type="text"
          value={newMessage}
          onChange={(event) => setNewMessage(event.target.value)}
          placeholder={isCompleted ? 'Tamamlanmış mentorluk' : 'Mesaj yaz...'}
          disabled={isCompleted}
          className="input flex-1"
        />
        <button
          type="submit"
          disabled={isCompleted || sending || !newMessage.trim()}
          className="btn-primary py-3 px-4"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
          </svg>
        </button>
      </form>
    </div>
  );
}
