'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Profile, MatchSuggestion, Match } from '@/types/database';
import { getInitials, ROLE_LABELS } from '@/lib/utils';

export default function MatchingPage() {
  const [suggestions, setSuggestions] = useState<(MatchSuggestion & { suggested_profile: Profile })[]>([]);
  const [pendingMatches, setPendingMatches] = useState<(Match & { requester_profile: Profile })[]>([]);
  const [acceptedMatches, setAcceptedMatches] = useState<(Match & { other_profile: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string>('');
  const supabase = createClient();

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    // Load suggestions
    const { data: suggestionsData } = await supabase
      .from('match_suggestions')
      .select('*')
      .eq('for_user', user.id)
      .eq('is_dismissed', false)
      .order('score', { ascending: false });

    if (suggestionsData) {
      const enriched = await Promise.all(
        suggestionsData.map(async (s) => {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', s.suggested_user)
            .single();
          return { ...s, suggested_profile: profile as Profile };
        })
      );
      setSuggestions(enriched.filter(s => s.suggested_profile));
    }

    // Load pending match requests (where the user needs to respond)
    const { data: pendingData } = await supabase
      .from('matches')
      .select('*')
      .eq('status', 'pending')
      .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
      .neq('requested_by', user.id);

    if (pendingData) {
      const enriched = await Promise.all(
        pendingData.map(async (m) => {
          const otherUserId = m.requested_by!;
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', otherUserId)
            .single();
          return { ...m, requester_profile: profile as Profile };
        })
      );
      setPendingMatches(enriched.filter(m => m.requester_profile));
    }

    // Load accepted matches
    const { data: acceptedData } = await supabase
      .from('matches')
      .select('*')
      .eq('status', 'accepted')
      .or(`user_a.eq.${user.id},user_b.eq.${user.id}`);

    if (acceptedData) {
      const enriched = await Promise.all(
        acceptedData.map(async (m) => {
          const otherUserId = m.user_a === user.id ? m.user_b : m.user_a;
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', otherUserId)
            .single();
          return { ...m, other_profile: profile as Profile };
        })
      );
      setAcceptedMatches(enriched.filter(m => m.other_profile));
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => { loadData(); }, [loadData]);

  async function sendMatchRequest(suggestedUserId: string, suggestionId: string) {
    const userA = userId < suggestedUserId ? userId : suggestedUserId;
    const userB = userId < suggestedUserId ? suggestedUserId : userId;

    await supabase.from('matches').insert({
      user_a: userA,
      user_b: userB,
      status: 'pending',
      requested_by: userId,
    });

    // Remove suggestion
    await supabase
      .from('match_suggestions')
      .update({ is_dismissed: true })
      .eq('id', suggestionId);

    loadData();
  }

  async function dismissSuggestion(suggestionId: string) {
    await supabase
      .from('match_suggestions')
      .update({ is_dismissed: true })
      .eq('id', suggestionId);

    setSuggestions(prev => prev.filter(s => s.id !== suggestionId));
  }

  async function respondToMatch(matchId: string, accept: boolean) {
    await supabase
      .from('matches')
      .update({
        status: accept ? 'accepted' : 'rejected',
        responded_at: new Date().toISOString(),
      })
      .eq('id', matchId);

    loadData();
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton h-48" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-surface-900">Eşleşmeler</h1>
        <p className="text-surface-500 mt-1">İlgi alanlarına göre önerilen kişilerle bağlantı kur</p>
      </div>

      {/* Pending Requests */}
      {pendingMatches.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-surface-900 mb-4">
            Bekleyen İstekler
            <span className="ml-2 badge badge-brand">{pendingMatches.length}</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingMatches.map((match) => (
              <div key={match.id} className="card border-brand-500/30 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-brand-500/10 flex items-center justify-center">
                    <span className="text-sm font-bold text-brand-400">
                      {getInitials(match.requester_profile.full_name)}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-surface-900">{match.requester_profile.full_name}</h3>
                    <span className={`badge text-xs ${match.requester_profile.role === 'student' ? 'badge-student' : 'badge-alumni'}`}>
                      {ROLE_LABELS[match.requester_profile.role]}
                    </span>
                  </div>
                </div>
                {match.requester_profile.university && (
                  <p className="text-xs text-surface-500">
                    {match.requester_profile.university} — {match.requester_profile.department}
                  </p>
                )}
                <div className="flex gap-2">
                  <button onClick={() => respondToMatch(match.id, true)} className="btn-primary flex-1 text-sm py-2">
                    Kabul Et
                  </button>
                  <button onClick={() => respondToMatch(match.id, false)} className="btn-secondary flex-1 text-sm py-2">
                    Reddet
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Accepted Matches */}
      {acceptedMatches.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-surface-900 mb-4">Bağlantıların</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {acceptedMatches.map((match) => (
              <div key={match.id} className="card-hover flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-brand-500/10 flex items-center justify-center">
                  <span className="text-sm font-bold text-brand-400">
                    {getInitials(match.other_profile.full_name)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-surface-900 truncate">{match.other_profile.full_name}</h3>
                  <p className="text-xs text-surface-500 truncate">
                    {match.other_profile.university || 'Üniversite belirtilmemiş'}
                  </p>
                </div>
                <a href={`/panel/mesajlar`} className="btn-ghost text-xs py-1.5 px-3">
                  Mesaj
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Suggestions */}
      <div>
        <h2 className="text-base font-semibold text-surface-900 mb-4">Öneriler</h2>
        {suggestions.length === 0 ? (
          <div className="card text-center py-12">
            <div className="w-14 h-14 rounded-2xl bg-surface-100 flex items-center justify-center mx-auto">
              <svg className="w-7 h-7 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-surface-900 mt-4">Henüz öneri yok</h3>
            <p className="text-sm text-surface-500 mt-1.5 max-w-sm mx-auto">
              Profilini tamamla ve ilgi alanlarını ekle, böylece sana uygun eşleşme önerileri sunabilelim.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {suggestions.map((suggestion) => (
              <div key={suggestion.id} className="card space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-brand-500/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-brand-400">
                        {getInitials(suggestion.suggested_profile.full_name)}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-surface-900">{suggestion.suggested_profile.full_name}</h3>
                      <span className={`badge text-xs ${suggestion.suggested_profile.role === 'student' ? 'badge-student' : 'badge-alumni'}`}>
                        {ROLE_LABELS[suggestion.suggested_profile.role]}
                      </span>
                    </div>
                  </div>
                  <div className="badge badge-brand text-xs">
                    %{Math.round(suggestion.score)}
                  </div>
                </div>

                {suggestion.suggested_profile.university && (
                  <p className="text-xs text-surface-500">
                    {suggestion.suggested_profile.university} — {suggestion.suggested_profile.department}
                  </p>
                )}

                {suggestion.reasons.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {suggestion.reasons.map((reason, i) => (
                      <span key={i} className="badge badge-neutral text-xs">{reason}</span>
                    ))}
                  </div>
                )}

                {suggestion.suggested_profile.interests.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {suggestion.suggested_profile.interests.slice(0, 4).map((interest) => (
                      <span key={interest} className="text-xs px-2 py-0.5 rounded-md bg-surface-100 text-surface-500">
                        {interest}
                      </span>
                    ))}
                    {suggestion.suggested_profile.interests.length > 4 && (
                      <span className="text-xs text-surface-500">
                        +{suggestion.suggested_profile.interests.length - 4}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => sendMatchRequest(suggestion.suggested_user, suggestion.id)}
                    className="btn-primary flex-1 text-sm py-2"
                  >
                    Bağlantı İste
                  </button>
                  <button
                    onClick={() => dismissSuggestion(suggestion.id)}
                    className="btn-ghost text-sm py-2 px-3"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
