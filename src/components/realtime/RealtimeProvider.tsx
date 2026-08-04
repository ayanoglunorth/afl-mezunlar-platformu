'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { Profile } from '@/types/database';
import { createClient } from '@/lib/supabase/client';

type Toast = { id: string; title: string; message: string; href: string };
type RealtimeProfile = Pick<Profile, 'id' | 'full_name' | 'nickname' | 'role'> & { is_admin?: boolean };
type PresencePayload = Partial<RealtimeProfile> & {
  user_id?: string;
};
type RealtimeContextValue = {
  profile: RealtimeProfile | null;
  loading: boolean;
  isPlatformAdmin: boolean;
  onlineIds: Set<string>;
  onlineUsers: RealtimeProfile[];
  unreadMessages: number;
  pendingMatches: number;
  unreadNotifications: number;
  toast: Toast | null;
  dismissToast: () => void;
  refreshInbox: () => Promise<void>;
};

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

function isMessageRoute(pathname: string) {
  return pathname === '/mesajlar' || pathname.startsWith('/mesajlar/');
}

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const supabase = useMemo(() => createClient(), []);
  const [profile, setProfile] = useState<RealtimeProfile | null>(null);
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set());
  const [onlineUsers, setOnlineUsers] = useState<RealtimeProfile[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [pendingMatches, setPendingMatches] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | null>(null);
  const seenEventIds = useRef(new Set<string>());

  const dismissToast = useCallback(() => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = null;
    setToast(null);
  }, []);

  const showToast = useCallback((next: Omit<Toast, 'id'>) => {
    if (isMessageRoute(pathname)) return;
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ ...next, id: crypto.randomUUID() });
    toastTimer.current = window.setTimeout(() => setToast(null), 10000);
  }, [pathname]);

  const refreshInbox = useCallback(async () => {
    if (!profile) return;
    const [{ data: socialRooms }, { data: mentorRooms }, { count: socialRequests }, { count: mentorshipRequests }] = await Promise.all([
      supabase.from('chat_rooms').select('id').or(`user_a.eq.${profile.id},user_b.eq.${profile.id}`).eq('is_expired', false),
      supabase.from('mentorship_conversations').select('id').or(`student_id.eq.${profile.id},mentor_id.eq.${profile.id}`),
      supabase.from('matches').select('id', { count: 'exact', head: true }).or(`user_a.eq.${profile.id},user_b.eq.${profile.id}`).eq('status', 'pending').neq('requested_by', profile.id),
      supabase.from('mentorship_requests').select('id', { count: 'exact', head: true }).eq('mentor_id', profile.id).eq('status', 'pending'),
    ]);
    const socialIds = (socialRooms || []).map((item: { id: string }) => item.id);
    const mentorIds = (mentorRooms || []).map((item: { id: string }) => item.id);
    const [{ count: socialUnread }, { count: mentorUnread }, { count: forumUnread }] = await Promise.all([
      socialIds.length ? supabase.from('messages').select('id', { count: 'exact', head: true }).in('room_id', socialIds).eq('is_read', false).neq('sender_id', profile.id) : Promise.resolve({ count: 0 }),
      mentorIds.length ? supabase.from('mentorship_messages').select('id', { count: 'exact', head: true }).in('conversation_id', mentorIds).eq('is_read', false).neq('sender_id', profile.id) : Promise.resolve({ count: 0 }),
      supabase.from('forum_notifications').select('id', { count: 'exact', head: true }).eq('recipient_id', profile.id).eq('is_read', false),
    ]);
    const socialRequestCount = socialRequests || 0;
    setUnreadMessages((socialUnread || 0) + (mentorUnread || 0) + socialRequestCount);
    setPendingMatches(socialRequestCount + (mentorshipRequests || 0));
    setUnreadNotifications(forumUnread || 0);
  }, [profile, supabase]);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        if (active) {
          setProfile(null);
          setIsPlatformAdmin(false);
          setOnlineIds(new Set());
          setOnlineUsers([]);
          setUnreadMessages(0);
          setPendingMatches(0);
          setUnreadNotifications(0);
          setLoading(false);
        }
        return;
      }
      const [{ data }, { data: adminAccess }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, nickname, role').eq('id', user.id).maybeSingle(),
        supabase.rpc('is_platform_admin', { p_user_id: user.id }),
      ]);
      if (active) {
        const nextProfile = data as RealtimeProfile | null;
        setProfile(nextProfile);
        setIsPlatformAdmin(Boolean(adminAccess) || nextProfile?.role === 'admin');
        setLoading(false);
      }
    }
    void load();
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      if (active) setLoading(true);
      void load();
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, [supabase]);

  useEffect(() => {
    const timer = window.setTimeout(() => void refreshInbox(), 0);
    return () => window.clearTimeout(timer);
  }, [refreshInbox]);

  useEffect(() => {
    if (!profile || !pathname.startsWith('/topluluk')) return;
    void supabase
      .from('forum_notifications')
      .update({ is_read: true })
      .eq('recipient_id', profile.id)
      .eq('is_read', false)
      .then(() => void refreshInbox());
  }, [pathname, profile, refreshInbox, supabase]);

  useEffect(() => {
    if (!profile) return;
    const channel = supabase.channel('platform-presence', { config: { presence: { key: profile.id } } });
    
    const sync = () => {
      const state = channel.presenceState();
      console.log('[Realtime] Presence sync state:', state);
      
      // Extract unique user profiles from the presence state
      const uniqueUsers = new Map<string, RealtimeProfile>();
      
      Object.values(state).forEach((presences) => {
        (presences as PresencePayload[]).forEach((presence) => {
          const id = presence.id || presence.user_id;
          if (id && !uniqueUsers.has(id)) {
            uniqueUsers.set(id, {
              id: id,
              full_name: presence.full_name || 'Bilinmeyen KullanÄ±cÄ±',
              role: presence.role || 'student',
              nickname: presence.nickname || '',
              is_admin: presence.is_admin || false
            });
          }
        });
      });
      
      console.log('[Realtime] Extracted online users:', Array.from(uniqueUsers.values()));
      setOnlineIds(new Set(Object.keys(state)));
      setOnlineUsers(Array.from(uniqueUsers.values()));
    };

    channel.on('presence', { event: 'sync' }, sync)
           .on('presence', { event: 'join' }, (params: unknown) => { console.log('[Realtime] Join:', params); sync(); })
           .on('presence', { event: 'leave' }, (params: unknown) => { console.log('[Realtime] Leave:', params); sync(); })
           .subscribe(async (status: string, err?: unknown) => { 
             console.log('[Realtime] Channel status:', status, err);
             if (status === 'SUBSCRIBED') {
               // Update last_seen_at in DB
               void supabase.rpc('update_last_seen').then();
               
               const res = await channel.track({ 
                 id: profile.id,
                 full_name: profile.full_name,
                 nickname: profile.nickname,
                 role: profile.role,
                 is_admin: isPlatformAdmin
               });
               console.log('[Realtime] Track response:', res);
             }
           });
           
    // Periodically update last_seen_at every 5 minutes
    const interval = setInterval(() => {
      void supabase.rpc('update_last_seen');
    }, 5 * 60 * 1000);
           
    return () => { 
      clearInterval(interval);
      void channel.untrack(); 
      void supabase.removeChannel(channel); 
    };
  }, [profile, isPlatformAdmin, supabase]);

  useEffect(() => {
    if (!profile) return;
    const handleEvent = (id: string, callback: () => void) => {
      if (seenEventIds.current.has(id)) return;
      seenEventIds.current.add(id);
      if (seenEventIds.current.size > 300) seenEventIds.current.clear();
      callback();
      window.setTimeout(() => void refreshInbox(), 150);
    };
    const channel = supabase.channel(`inbox-events:${profile.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async (payload: { new: { id: string; room_id: string; sender_id: string; content?: string } }) => {
        const message = payload.new;
        if (message.sender_id !== profile.id) {
          const { data: sender } = await supabase.from('profiles').select('full_name').eq('id', message.sender_id).single();
          const title = sender?.full_name ? `${sender.full_name}'den yeni mesaj` : 'Yeni mesaj';
          handleEvent(`social:${message.id}`, () => showToast({ title, message: message.content || 'Sana yeni bir mesaj geldi.', href: `/sohbet/genel/${message.room_id}` }));
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mentorship_messages' }, async (payload: { new: { id: string; conversation_id: string; sender_id: string; content?: string } }) => {
        const message = payload.new;
        if (message.sender_id !== profile.id) {
          const { data: sender } = await supabase.from('profiles').select('full_name').eq('id', message.sender_id).single();
          const title = sender?.full_name ? `${sender.full_name}'den mentorluk mesajÄ±` : 'Yeni mentorluk mesajÄ±';
          handleEvent(`mentor:${message.id}`, () => showToast({ title, message: message.content || 'Sana yeni bir mentorluk mesajÄ± geldi.', href: `/sohbet/${message.conversation_id}` }));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => void refreshInbox())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'mentorship_requests' }, () => void refreshInbox())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_rooms' }, () => void refreshInbox())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'mentorship_conversations' }, () => void refreshInbox())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'forum_notifications', filter: `recipient_id=eq.${profile.id}` }, async (payload: { new: { id: string; thread_id: string; post_id?: string | null; actor_id: string } }) => {
        const [{ data: thread }, { data: targetPost }] = await Promise.all([
          supabase.from('forum_threads_public').select('title').eq('id', payload.new.thread_id).maybeSingle(),
          payload.new.post_id ? supabase.from('forum_posts_public').select('is_anonymous').eq('id', payload.new.post_id).maybeSingle() : Promise.resolve({ data: null }),
        ]);
        const { data: targetThread } = await supabase.from('forum_threads_public').select('is_anonymous').eq('id', payload.new.thread_id).maybeSingle();
        const anonymous = Boolean(targetPost?.is_anonymous || targetThread?.is_anonymous);
        handleEvent(`forum:${payload.new.id}`, () => showToast({ title: anonymous ? 'Anonim kullanıcı seni etiketledi' : 'Yeni topluluk bildirimi', message: thread?.title || 'Bir topluluk konusunda etiketlendin.', href: `/topluluk/konu/${payload.new.thread_id}` }));
      })
      .subscribe((status: string) => { if (status === 'SUBSCRIBED') void refreshInbox(); });
    const catchUp = () => { if (document.visibilityState === 'visible') void refreshInbox(); };
    document.addEventListener('visibilitychange', catchUp);
    window.addEventListener('focus', catchUp);
    window.addEventListener('message-read-state-changed', catchUp);
    return () => { document.removeEventListener('visibilitychange', catchUp); window.removeEventListener('focus', catchUp); window.removeEventListener('message-read-state-changed', catchUp); void supabase.removeChannel(channel); };
  }, [profile, refreshInbox, showToast, supabase]);

  useEffect(() => () => { if (toastTimer.current) window.clearTimeout(toastTimer.current); }, []);

  return <RealtimeContext.Provider value={{ profile, loading, isPlatformAdmin, onlineIds, onlineUsers, unreadMessages, pendingMatches, unreadNotifications, toast, dismissToast, refreshInbox }}>{children}</RealtimeContext.Provider>;
}

export function useRealtime() {
  const context = useContext(RealtimeContext);
  if (!context) throw new Error('useRealtime must be used inside RealtimeProvider');
  return context;
}

