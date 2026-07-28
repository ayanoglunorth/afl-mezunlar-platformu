import type { SupabaseClient } from '@supabase/supabase-js';

type PresenceProfile = {
  id: string;
  full_name: string;
};

type PresenceListener = (onlineIds: Set<string>) => void;

const PRESENCE_TOPIC = 'dashboard-social-presence';
const HEARTBEAT_INTERVAL_MS = 25_000;

let channel: ReturnType<SupabaseClient['channel']> | null = null;
let activeProfileId: string | null = null;
let heartbeatId: number | null = null;
let onlineIds = new Set<string>();
const listeners = new Set<PresenceListener>();

function emitPresenceState() {
  listeners.forEach((listener) => listener(new Set(onlineIds)));
}

export function subscribeSocialPresence(listener: PresenceListener) {
  listeners.add(listener);
  listener(new Set(onlineIds));

  return () => {
    listeners.delete(listener);
  };
}

export function startSocialPresence(supabase: SupabaseClient, profile: PresenceProfile) {
  if (channel && activeProfileId === profile.id) {
    return;
  }

  if (channel) {
    if (heartbeatId) window.clearInterval(heartbeatId);
    void channel.untrack();
    void supabase.removeChannel(channel);
    channel = null;
    heartbeatId = null;
    onlineIds = new Set();
    emitPresenceState();
  }

  activeProfileId = profile.id;
  channel = supabase.channel(PRESENCE_TOPIC, {
    config: { presence: { key: profile.id } },
  });

  const trackPresence = () => {
    void channel?.track({
      user_id: profile.id,
      name: profile.full_name,
      seen_at: new Date().toISOString(),
    });
  };

  channel
    .on('presence', { event: 'sync' }, () => {
      onlineIds = new Set(Object.keys(channel?.presenceState() || {}));
      emitPresenceState();
    })
    .subscribe((status: string) => {
      if (status !== 'SUBSCRIBED') return;

      trackPresence();
      if (heartbeatId) window.clearInterval(heartbeatId);
      heartbeatId = window.setInterval(trackPresence, HEARTBEAT_INTERVAL_MS);
    });
}

