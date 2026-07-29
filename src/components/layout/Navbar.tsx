'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useState, useEffect, useMemo, useRef, useCallback, type MouseEvent as ReactMouseEvent } from 'react';
import { Gear } from '@phosphor-icons/react/dist/ssr';
import { BellRinging, ChatCircleText } from '@phosphor-icons/react';
import { createClient } from '@/lib/supabase/client';
import { getInitials } from '@/lib/utils';
import { SiteNotice } from '@/components/ui/SiteNotice';
import { useRealtime } from '@/components/realtime/RealtimeProvider';

type NavItem = {
  label: string;
  href: string;
  disabled: boolean;
  disabledMessage?: string;
};

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Forum',
    href: '/forum',
    disabled: true,
    disabledMessage:
      'Öğrencilerimizin ve mezunlarımızın özgürce paylaşım yapabileceği, tavsiyeler ve kariyer fırsatları paylaşabileceği forum yakında.',
  },
  { label: 'Eşleşmeler', href: '/eslesmeler', disabled: false },
  { label: 'Mesajlar', href: '/mesajlar', disabled: false },
];

const disabledFeatureMessage =
  'Bu özellik tercih süreci başladığında erişime açılacaktır.';

type NavbarProfile = {
  id: string;
  full_name: string;
  nickname: string | null;
  role: 'student' | 'alumni' | 'teacher' | 'admin';
};

type MessageToast = {
  id: string;
  title: string;
  message: string;
  href: string;
};

export function Navbar() {
  const pathname = usePathname();
  const supabase = useMemo(() => createClient(), []);
  const { unreadMessages: sharedUnreadMessages } = useRealtime();
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const generalRoomIdsRef = useRef<Set<string>>(new Set());
  const mentorshipConversationIdsRef = useRef<Set<string>>(new Set());

  const [profile, setProfile] = useState<NavbarProfile | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [notice, setNotice] = useState('');
  const [messageToast, setMessageToast] = useState<MessageToast | null>(null);

  useEffect(() => {
    setUnreadMessages(sharedUnreadMessages);
  }, [sharedUnreadMessages]);

  const showMessageToast = useCallback((toast: Omit<MessageToast, 'id'>) => {
    if (pathname.startsWith('/mesajlar')) return;

    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }

    setMessageToast({ ...toast, id: crypto.randomUUID() });
    toastTimeoutRef.current = window.setTimeout(() => {
      setMessageToast(null);
      toastTimeoutRef.current = null;
    }, 4500);
  }, [pathname]);

  const refreshUnreadMessages = useCallback(async (currentUserId: string) => {
    const [{ data: generalRooms }, { data: mentorshipConversations }, { count: socialRequestCount }] = await Promise.all([
      supabase
        .from('chat_rooms')
        .select('id')
        .or(`user_a.eq.${currentUserId},user_b.eq.${currentUserId}`)
        .eq('is_expired', false),
      supabase
        .from('mentorship_conversations')
        .select('id')
        .or(`student_id.eq.${currentUserId},mentor_id.eq.${currentUserId}`),
      supabase
        .from('matches')
        .select('id', { count: 'exact', head: true })
        .or(`user_a.eq.${currentUserId},user_b.eq.${currentUserId}`)
        .eq('status', 'pending')
        .neq('requested_by', currentUserId),
    ]);

    const generalRoomIds = ((generalRooms || []) as { id: string }[]).map((room) => room.id);
    const mentorshipConversationIds = ((mentorshipConversations || []) as { id: string }[]).map((conversation) => conversation.id);

    generalRoomIdsRef.current = new Set(generalRoomIds);
    mentorshipConversationIdsRef.current = new Set(mentorshipConversationIds);

    const [{ count: generalUnread }, { count: mentorshipUnread }] = await Promise.all([
      generalRoomIds.length > 0
        ? supabase
          .from('messages')
          .select('id', { count: 'exact', head: true })
          .in('room_id', generalRoomIds)
          .eq('is_read', false)
          .neq('sender_id', currentUserId)
        : Promise.resolve({ count: 0 }),
      mentorshipConversationIds.length > 0
        ? supabase
          .from('mentorship_messages')
          .select('id', { count: 'exact', head: true })
          .in('conversation_id', mentorshipConversationIds)
          .eq('is_read', false)
          .neq('sender_id', currentUserId)
        : Promise.resolve({ count: 0 }),
    ]);

    setUnreadMessages((generalUnread || 0) + (mentorshipUnread || 0) + (socialRequestCount || 0));
  }, [supabase]);

  useEffect(() => {
    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('id, full_name, nickname, role')
          .eq('id', user.id)
          .single();
        setProfile(data as NavbarProfile | null);
        setIsPlatformAdmin(data?.role === 'admin');

        if (data?.role !== 'admin') {
          const { data: adminPrivilege } = await supabase
            .from('admin_privileges')
            .select('user_id')
            .eq('user_id', user.id)
            .maybeSingle();
          setIsPlatformAdmin(Boolean(adminPrivilege));
        }

        await refreshUnreadMessages(user.id);
      }

      setLoading(false);
    }

    void loadUser();
  }, [refreshUnreadMessages, supabase]);

  useEffect(() => {
    // Inbox events now live in RealtimeProvider so every page shares one
    // subscription and one canonical unread refresh.
    const legacyNavbarSubscriptionDisabled = true;
    if (!profile || legacyNavbarSubscriptionDisabled) return;

    const refresh = () => {
      void refreshUnreadMessages(profile.id);
    };

    const channel = supabase
      .channel(`nav-message-events:${profile.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload: { new: { id: string; room_id: string; sender_id: string; content?: string } }) => {
          const message = payload.new;
          if (message.sender_id === profile.id) return;

          setUnreadMessages((current) => current + 1);
          showMessageToast({
            title: 'Yeni mesaj',
            message: message.content || 'Sana yeni bir mesaj geldi.',
            href: `/sohbet/genel/${message.room_id}`,
          });
          window.setTimeout(refresh, 300);
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages' },
        refresh,
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'mentorship_messages' },
        (payload: { new: { id: string; conversation_id: string; sender_id: string; content?: string } }) => {
          const message = payload.new;
          if (message.sender_id === profile.id) return;

          setUnreadMessages((current) => current + 1);
          showMessageToast({
            title: 'Yeni mentorluk mesajı',
            message: message.content || 'Sana yeni bir mentorluk mesajı geldi.',
            href: `/sohbet/${message.conversation_id}`,
          });
          window.setTimeout(refresh, 300);
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'mentorship_messages' },
        refresh,
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_rooms' },
        refresh,
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'mentorship_conversations' },
        refresh,
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'matches' },
        (payload: { new: { id: string; user_a: string; user_b: string; requested_by: string | null; status: string } }) => {
          const match = payload.new;
          const isRecipient = match.status === 'pending'
            && match.requested_by !== profile.id
            && (match.user_a === profile.id || match.user_b === profile.id);

          if (!isRecipient) return;

          showMessageToast({
            title: 'Yeni mesaj isteği',
            message: 'Sana yeni bir mesaj isteği geldi.',
            href: '/mesajlar',
          });
          window.setTimeout(refresh, 300);
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'matches' },
        refresh,
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'mentorship_requests' },
        (payload: { new: { id: string; student_id: string; mentor_id: string; status: string } }) => {
          const mentorshipRequest = payload.new;
          if (mentorshipRequest.status !== 'pending' || mentorshipRequest.mentor_id !== profile.id) return;

          showMessageToast({
            title: 'Yeni mentorluk isteği',
            message: 'Sana yeni bir mentorluk isteği geldi.',
            href: '/eslesmeler',
          });
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'mentorship_requests' },
        refresh,
      )
      .subscribe();

    const handleLocalReadChange = () => refresh();
    window.addEventListener('message-read-state-changed', handleLocalReadChange);

    return () => {
      window.removeEventListener('message-read-state-changed', handleLocalReadChange);
      void supabase.removeChannel(channel);
    };
  }, [profile, refreshUnreadMessages, showMessageToast, supabase]);

  useEffect(() => {
    function handleOutsideClick(event: globalThis.MouseEvent) {
      if (!profileMenuRef.current?.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    setProfileMenuOpen(false);
    const { error } = await supabase.auth.signOut();
    if (error) {
      setSigningOut(false);
      return;
    }
    setProfile(null);
    setIsPlatformAdmin(false);
    setSigningOut(false);
    setMobileMenuOpen(false);
    window.location.assign('/');
  }

  function handleDisabledItem(event: ReactMouseEvent<HTMLAnchorElement>, message = disabledFeatureMessage) {
    event.preventDefault();
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3500);
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-surface-200/80 bg-white/94 shadow-[0_1px_0_rgba(17,17,17,0.025)] backdrop-blur-sm">
      {notice && (
        <div className="fixed right-4 top-20 z-[60] w-[min(24rem,calc(100vw-2rem))]">
          <SiteNotice type="info" message={notice} onDismiss={() => setNotice('')} />
        </div>
      )}
      {messageToast && (
        <Link
          key={messageToast.id}
          href={messageToast.href}
          onClick={() => setMessageToast(null)}
          className="message-toast fixed right-4 top-20 z-[65] flex w-[min(24rem,calc(100vw-2rem))] items-start gap-3 rounded-xl border border-brand-500/15 bg-white px-4 py-3 text-left shadow-[0_22px_55px_-28px_rgba(17,17,17,0.5)] outline-none transition hover:border-brand-500/30 focus-visible:ring-2 focus-visible:ring-brand-500/30"
        >
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            {messageToast.title.includes('isteği') ? <BellRinging className="h-5 w-5" weight="bold" /> : <ChatCircleText className="h-5 w-5" weight="bold" />}
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-surface-900">{messageToast.title}</span>
            <span className="mt-0.5 block truncate text-xs leading-5 text-surface-500">{messageToast.message}</span>
          </span>
        </Link>
      )}
      <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-2 sm:gap-3 rounded-xl py-2 pr-2 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-500/30"
          aria-label="AFL Mezun Platformu ana sayfa"
        >
          <Image
            src="/afl-logo.svg"
            alt="AFL Logo"
            width={841}
            height={493}
            className="h-10 sm:h-11 md:h-12 w-auto shrink-0 transition-transform duration-200 group-hover:scale-[0.97]"
          />
          <span className="flex min-w-0 flex-col justify-center leading-none">
            <span className="text-[8px] sm:text-[10px] font-semibold uppercase tracking-[0.18em] text-surface-500">Akhisar Fen Lisesi</span>
            <span className="truncate text-[13px] sm:text-[15px] md:text-base font-semibold tracking-[-0.015em] text-surface-900">
              Mezunlar Platformu
            </span>
          </span>
        </Link>

        <div className="hidden min-w-0 flex-1 items-center justify-end gap-4 lg:flex">
          {profile && !loading && (
            <div className="flex items-center gap-1 rounded-xl border border-transparent bg-transparent p-1">
              {NAV_ITEMS.map((item) => {
                const isActive = !item.disabled && pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.disabled ? '#' : item.href}
                    onClick={item.disabled ? (event) => handleDisabledItem(event, item.disabledMessage) : undefined}
                    aria-disabled={item.disabled}
                    className={`group relative inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium outline-none transition-[background-color,color,border-color] duration-200 focus-visible:ring-2 focus-visible:ring-brand-500/30 ${
                      item.disabled
                        ? 'cursor-help text-surface-400'
                        : isActive
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-surface-600 hover:bg-surface-100 hover:text-surface-900'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span>{item.label}</span>
                      {item.disabled && (
                        <span className="inline-flex h-5 items-center self-center rounded-md border border-surface-200 bg-surface-50 px-1.5 text-[10px] font-semibold uppercase leading-none tracking-[0.08em] text-surface-500">
                          Yakında
                        </span>
                      )}
                    </span>
                    {item.href === '/mesajlar' && unreadMessages > 0 && (
                      <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand-500 px-1.5 text-[10px] font-bold leading-5 text-white">
                        {unreadMessages}
                      </span>
                    )}
                    {item.disabled && (
                      <span className="pointer-events-none absolute left-0 top-full z-50 mt-2 hidden w-[17rem] rounded-xl border border-surface-200 bg-white px-3 py-2 text-left text-xs leading-5 text-surface-600 shadow-[0_16px_32px_-24px_rgba(17,17,17,0.45)] group-hover:block group-focus-visible:block">
                        {item.disabledMessage || disabledFeatureMessage}
                      </span>
                    )}
                  </Link>
                );
              })}

              {isPlatformAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-amber-600 outline-none transition-colors duration-200 hover:bg-amber-50 hover:text-amber-700 focus-visible:ring-2 focus-visible:ring-amber-500/30"
                >
                  Yönetim Paneli
                </Link>
              )}
            </div>
          )}

          {!loading && (
            <div className="flex items-center">
              {profile ? (
                <div ref={profileMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((current) => !current)}
                    className="group inline-flex h-10 cursor-pointer items-center gap-3 rounded-xl border border-transparent px-2.5 pr-3 outline-none transition-colors duration-200 hover:bg-surface-100 focus-visible:ring-2 focus-visible:ring-brand-500/30"
                    aria-label="Profil menüsü"
                    aria-expanded={profileMenuOpen}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-500/20 bg-brand-50 transition-colors duration-200 group-hover:border-brand-500/40">
                      <span className="text-xs font-bold text-brand-600">{getInitials(profile.full_name)}</span>
                    </span>
                    <span className="hidden max-w-40 truncate text-sm font-medium text-surface-700 xl:inline">
                      {profile.full_name}
                    </span>
                    <svg
                      className={`h-4 w-4 text-surface-500 transition-transform duration-200 ${profileMenuOpen ? 'rotate-180' : ''}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {profileMenuOpen && (
                    <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-surface-200 bg-white p-2 shadow-[0_24px_48px_-24px_rgba(17,17,17,0.28)]">
                      <Link
                        href="/profil"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-medium text-surface-700 outline-none transition-colors duration-200 hover:bg-surface-100 hover:text-surface-900 focus-visible:ring-2 focus-visible:ring-brand-500/30"
                      >
                        <svg className="h-4 w-4 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4a4 4 0 110 8 4 4 0 010-8zm0 10c-3.314 0-6 2.239-6 5v1h12v-1c0-2.761-2.686-5-6-5z" />
                        </svg>
                        <span>Profil</span>
                      </Link>

                      <Link
                        href="/ayarlar"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-medium text-surface-700 outline-none transition-colors duration-200 hover:bg-surface-100 hover:text-surface-900 focus-visible:ring-2 focus-visible:ring-brand-500/30"
                      >
                        <Gear className="h-4 w-4 text-surface-500" weight="bold" aria-hidden="true" />
                        <span>Ayarlar</span>
                      </Link>

                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-medium text-red-600 outline-none transition-[background-color,color,transform] duration-200 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-500/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {signingOut ? (
                          <>
                            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <span>Çıkış yapılıyor...</span>
                          </>
                        ) : (
                          <>
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            <span>Çıkış Yap</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    href="/giris"
                    className="inline-flex h-10 items-center rounded-lg px-3 text-sm font-medium text-surface-600 outline-none transition-colors duration-200 hover:bg-surface-100 hover:text-surface-900 focus-visible:ring-2 focus-visible:ring-brand-500/30"
                  >
                    Giriş Yap
                  </Link>
                  <Link href="/kayit" className="btn-primary h-10 px-4 text-sm">
                    Kayıt Ol
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-surface-600 outline-none transition-colors duration-200 hover:bg-surface-100 hover:text-surface-900 focus-visible:ring-2 focus-visible:ring-brand-500/30 lg:hidden"
          aria-label={mobileMenuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="absolute top-[72px] left-0 right-0 border-b border-surface-200 bg-white shadow-[0_14px_30px_-26px_rgba(17,17,17,0.45)] lg:hidden">
          <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:px-6">
            {profile && (
              <div className="space-y-2 border-b border-surface-200 pb-4">
                {NAV_ITEMS.map((item) => {
                  const isActive = !item.disabled && pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.disabled ? '#' : item.href}
                      onClick={(event) => {
                        if (item.disabled) {
                          handleDisabledItem(event, item.disabledMessage);
                        } else {
                          setMobileMenuOpen(false);
                        }
                      }}
                      aria-disabled={item.disabled}
                      className={`group relative flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 text-sm font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-500/30 ${
                        item.disabled
                          ? 'cursor-help text-surface-400'
                          : isActive
                            ? 'bg-brand-50 text-brand-700'
                            : 'text-surface-700 hover:bg-surface-100 hover:text-surface-900'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span>{item.label}</span>
                        {item.disabled && (
                          <span className="inline-flex h-5 shrink-0 items-center self-center rounded-md border border-surface-200 bg-surface-50 px-1.5 text-[10px] font-semibold uppercase leading-none tracking-[0.08em] text-surface-500">
                            Yakında
                          </span>
                        )}
                      </span>
                      {item.href === '/mesajlar' && unreadMessages > 0 && (
                        <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-brand-500 px-1.5 text-[10px] font-bold leading-5 text-white">
                          {unreadMessages}
                        </span>
                      )}
                    </Link>
                  );
                })}

                {isPlatformAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-amber-600 outline-none transition-colors duration-200 hover:bg-amber-50 hover:text-amber-700 focus-visible:ring-2 focus-visible:ring-amber-500/30"
                  >
                    Yönetim Paneli
                  </Link>
                )}
              </div>
            )}

            <div className="space-y-3">
              {profile ? (
                <div className="rounded-xl border border-surface-200 bg-surface-50 p-2">
                  <div className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm font-medium text-surface-800">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-500/20 bg-brand-50">
                      <span className="text-xs font-bold text-brand-600">{getInitials(profile.full_name)}</span>
                    </span>
                    <span className="truncate">{profile.full_name}</span>
                  </div>
                  <Link
                    href="/profil"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium text-surface-700 outline-none transition-colors duration-200 hover:bg-surface-100 hover:text-surface-900 focus-visible:ring-2 focus-visible:ring-brand-500/30"
                  >
                    <svg className="h-4 w-4 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4a4 4 0 110 8 4 4 0 010-8zm0 10c-3.314 0-6 2.239-6 5v1h12v-1c0-2.761-2.686-5-6-5z" />
                    </svg>
                    <span>Profil</span>
                  </Link>
                  <Link
                    href="/ayarlar"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium text-surface-700 outline-none transition-colors duration-200 hover:bg-surface-100 hover:text-surface-900 focus-visible:ring-2 focus-visible:ring-brand-500/30"
                  >
                    <Gear className="h-4 w-4 text-surface-500" weight="bold" aria-hidden="true" />
                    <span>Ayarlar</span>
                  </Link>
                  <button
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="mt-2 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium text-red-600 outline-none transition-[background-color,color,transform] duration-200 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-500/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {signingOut ? (
                      <>
                        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>Çıkış yapılıyor...</span>
                      </>
                    ) : (
                      <>
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        <span>Çıkış Yap</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="grid gap-2">
                  <Link
                    href="/giris"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-11 items-center justify-center rounded-lg px-3 text-sm font-medium text-surface-700 outline-none transition-colors duration-200 hover:bg-surface-100 hover:text-surface-900 focus-visible:ring-2 focus-visible:ring-brand-500/30"
                  >
                    Giriş Yap
                  </Link>
                  <Link href="/kayit" onClick={() => setMobileMenuOpen(false)} className="btn-primary min-h-11 px-4 text-sm">
                    Kayıt Ol
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
