import { createClient } from '@/lib/supabase/server';
import { FootballInterestForm } from '@/components/events/FootballInterestForm';
import { FootballTournamentInfo } from '@/components/events/FootballTournamentInfo';
import { getFootballTournamentContent } from '@/lib/events/footballContent';
import type { EventInterest, Profile } from '@/types/database';

const EVENT_KEY = 'football-2026';

export default async function EventPage() {
  const supabase = await createClient();
  const content = await getFootballTournamentContent();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: Pick<Profile, 'id' | 'is_verified'> | null = null;
  let existingInterest: Pick<EventInterest, 'interest_type' | 'team_name' | 'estimated_player_count' | 'note'> | null = null;

  if (user) {
    const [{ data: profileData }, { data: interestData }] = await Promise.all([
      supabase.from('profiles').select('id, is_verified').eq('id', user.id).maybeSingle(),
      supabase
        .from('event_interests')
        .select('interest_type, team_name, estimated_player_count, note')
        .eq('event_key', EVENT_KEY)
        .eq('user_id', user.id)
        .maybeSingle(),
    ]);

    profile = profileData as Pick<Profile, 'id' | 'is_verified'> | null;
    existingInterest = interestData as Pick<EventInterest, 'interest_type' | 'team_name' | 'estimated_player_count' | 'note'> | null;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-8 pt-4 fade-in lg:pt-2">
      <FootballTournamentInfo content={content} />
      <FootballInterestForm
        isAuthenticated={Boolean(user)}
        isVerified={Boolean(profile?.is_verified)}
        existingInterest={existingInterest}
        content={content.cta}
      />
    </div>
  );
}
