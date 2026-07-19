'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ChatRoom, Profile } from '@/types/database';
import { getInitials, formatTimeRemaining } from '@/lib/utils';
import Link from 'next/link';

export default function MessagesPage() {
  const [rooms, setRooms] = useState<(ChatRoom & { other_profile: Profile; last_message?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  const loadRooms = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: roomsData } = await supabase
      .from('chat_rooms')
      .select('*')
      .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
      .order('created_at', { ascending: false });

    if (roomsData) {
      const enriched = await Promise.all(
        roomsData.map(async (room) => {
          const otherId = room.user_a === user.id ? room.user_b : room.user_a;
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', otherId)
            .single();

          // Get last message
          const { data: lastMsg } = await supabase
            .from('messages')
            .select('content')
            .eq('room_id', room.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

          return {
            ...room,
            other_profile: profile as Profile,
            last_message: lastMsg?.content,
          };
        })
      );
      setRooms(enriched.filter(r => r.other_profile));
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => { loadRooms(); }, [loadRooms]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48" />
        {[1, 2, 3].map(i => <div key={i} className="skeleton h-20" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-surface-900">Mesajlar</h1>
        <p className="text-surface-500 mt-1">Eşleştiğin kişilerle sohbet et</p>
      </div>

      {rooms.length === 0 ? (
        <div className="card text-center py-12">
          <div className="w-14 h-14 rounded-2xl bg-surface-100 flex items-center justify-center mx-auto">
            <svg className="w-7 h-7 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h3 className="text-base font-semibold text-surface-900 mt-4">Henüz sohbet yok</h3>
          <p className="text-sm text-surface-500 mt-1.5">
            Eşleşme isteği gönder veya kabul et, sohbet otomatik başlasın.
          </p>
          <Link href="/eslesmeler" className="btn-primary inline-flex mt-4">
            Eşleşmeleri Keşfet
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {rooms.map((room) => (
            <Link
              key={room.id}
              href={`/panel/sohbet/${room.id}`}
              className="card-hover flex items-center gap-4"
            >
              <div className="w-11 h-11 rounded-xl bg-brand-500/10 flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold text-brand-400">
                  {getInitials(room.other_profile.full_name)}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-surface-900 truncate">{room.other_profile.full_name}</h3>
                  {room.is_expired ? (
                    <span className="badge bg-red-500/10 text-red-400 text-xs flex-shrink-0">Süresi Doldu</span>
                  ) : (
                    <span className="text-xs text-surface-500 flex-shrink-0">{formatTimeRemaining(room.expires_at)}</span>
                  )}
                </div>
                <p className="text-xs text-surface-500 truncate mt-0.5">
                  {room.last_message || 'Henüz mesaj yok'}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
