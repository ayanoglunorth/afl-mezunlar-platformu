'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useParams } from 'next/navigation';
import type { Message, ChatRoom, Profile } from '@/types/database';
import { getInitials, formatTimeRemaining, timeAgo } from '@/lib/utils';
import Link from 'next/link';

export default function ChatRoomPage() {
  const params = useParams();
  const roomId = params.roomId as string;
  const [messages, setMessages] = useState<Message[]>([]);
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [otherProfile, setOtherProfile] = useState<Profile | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const supabase = createClient();

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    async function loadRoom() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);

      const { data: roomData } = await supabase
        .from('chat_rooms')
        .select('*')
        .eq('id', roomId)
        .single();

      if (roomData) {
        setRoom(roomData);
        const otherId = roomData.user_a === user.id ? roomData.user_b : roomData.user_a;
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', otherId)
          .single();
        setOtherProfile(profile);
      }

      const { data: messagesData } = await supabase
        .from('messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true });

      if (messagesData) {
        setMessages(messagesData);
      }

      setLoading(false);
      setTimeout(scrollToBottom, 100);
    }

    loadRoom();
  }, [roomId, supabase, scrollToBottom]);

  // Real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel(`room-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages(prev => {
            if (prev.find(m => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });
          setTimeout(scrollToBottom, 100);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, supabase, scrollToBottom]);

  // Timer update
  useEffect(() => {
    if (!room) return;
    const interval = setInterval(() => {
      setTimeRemaining(formatTimeRemaining(room.expires_at));
    }, 1000);
    setTimeRemaining(formatTimeRemaining(room.expires_at));
    return () => clearInterval(interval);
  }, [room]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!newMessage.trim() || sending || room?.is_expired) return;

    setSending(true);
    const { error } = await supabase.from('messages').insert({
      room_id: roomId,
      sender_id: userId,
      content: newMessage.trim(),
      is_read: false,
    });

    if (!error) {
      setNewMessage('');
    }
    setSending(false);
  }

  if (loading) {
    return (
      <div className="flex flex-col h-[calc(100dvh-8rem)] lg:h-[calc(100dvh-4rem)]">
        <div className="skeleton h-16 rounded-2xl" />
        <div className="flex-1 space-y-3 py-4">
          {[1, 2, 3].map(i => (
            <div key={i} className={`skeleton h-12 ${i % 2 === 0 ? 'ml-auto w-2/3' : 'w-2/3'}`} />
          ))}
        </div>
      </div>
    );
  }

  if (!room || !otherProfile) {
    return (
      <div className="card text-center py-12">
        <h3 className="text-base font-semibold text-surface-900">Sohbet bulunamadı</h3>
        <Link href="/panel/mesajlar" className="btn-primary inline-flex mt-4">Mesajlara Dön</Link>
      </div>
    );
  }

  const isExpired = room.is_expired || new Date(room.expires_at) < new Date();

  return (
    <div className="flex flex-col h-[calc(100dvh-8rem)] lg:h-[calc(100dvh-4rem)]">
      {/* Chat Header */}
      <div className="card flex items-center gap-4 rounded-b-none border-b-0">
        <Link href="/panel/mesajlar" className="btn-ghost p-1.5 rounded-lg lg:hidden">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center">
          <span className="text-sm font-bold text-brand-400">{getInitials(otherProfile.full_name)}</span>
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-semibold text-surface-900 truncate">{otherProfile.full_name}</h2>
          <p className="text-xs text-surface-500">
            {otherProfile.university || otherProfile.field_of_study || 'AFL Üyesi'}
          </p>
        </div>
        <div className={`badge text-xs ${isExpired ? 'bg-red-500/10 text-red-400' : 'badge-brand'}`}>
          {isExpired ? 'Süresi Doldu' : timeRemaining}
        </div>
      </div>

      {/* Expired Banner */}
      {isExpired && (
        <div className="bg-red-500/10 border-x border-surface-200 px-4 py-2.5 text-center">
          <p className="text-xs text-red-400 font-medium">
            Bu sohbetin süresi dolmuştur. Mesajlar salt okunurdur.
          </p>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto border-x border-surface-200 bg-surface-0 px-4 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center py-8">
            <p className="text-sm text-surface-500">Henüz mesaj yok. İlk mesajı gönder!</p>
          </div>
        )}
        {messages.map((msg) => {
          const isOwn = msg.sender_id === userId;
          return (
            <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                isOwn
                  ? 'bg-brand-500 text-white rounded-br-md'
                  : 'bg-surface-100 text-surface-900 rounded-bl-md'
              }`}>
                <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                <p className={`text-[10px] mt-1 ${isOwn ? 'text-white/60' : 'text-surface-500'}`}>
                  {timeAgo(msg.created_at)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <form onSubmit={handleSend} className="card rounded-t-none border-t flex items-center gap-3">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder={isExpired ? 'Sohbet süresi doldu' : 'Mesaj yaz...'}
          disabled={isExpired}
          className="input flex-1"
        />
        <button
          type="submit"
          disabled={isExpired || sending || !newMessage.trim()}
          className="btn-primary py-3 px-4"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
          </svg>
        </button>
      </form>
    </div>
  );
}
