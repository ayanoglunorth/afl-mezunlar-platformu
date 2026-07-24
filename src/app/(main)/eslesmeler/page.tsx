'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import type { MentorshipConversation, MentorshipRequest, Profile } from '@/types/database';
import { generateMentorshipRecommendations, type MentorshipRecommendation } from '@/lib/matching-engine';
import { getInitials, timeAgo } from '@/lib/utils';
import universitiesData from '@/data/universities.json';
import { MultiSearchableSelect } from '@/components/forms/MultiSearchableSelect';
import { getTestRole, isAuthBypassEnabled, testMentors, testProfiles } from '@/lib/test-auth';

const allUniversities = Object.keys(universitiesData);
const allDepartments = Array.from(new Set(
  Object.values(universitiesData).flatMap((faculties) =>
    Object.values(faculties).flatMap((deps) => deps)
  )
)).sort((a, b) => a.localeCompare(b, 'tr-TR'));

const EXPECTATIONS = [
  'Meslek ve Bölüm Seçimi',
  'YKS Çalışma Düzeni ve Motivasyon',
  'Üniversite, Staj ve Yurt Dışı',
  'Girişimcilik ve Projeler',
  'Sınav Stresi Yönetimi',
  'Genel Fikir Alışverişi',
];

const TARGET_FIELDS = ['Sayısal', 'Eşit Ağırlık', 'Sözel', 'Dil'];

type RequestWithProfiles = MentorshipRequest & {
  student_profile?: Profile;
  mentor_profile?: Profile;
  conversation_id?: string;
};

function statusLabel(status: MentorshipRequest['status']) {
  const labels = {
    pending: 'İstek gönderildi',
    accepted: 'Kabul edildi',
    rejected: 'Reddedildi',
    cancelled: 'İptal edildi',
    completed: 'Tamamlandı',
  };
  return labels[status];
}

function statusClass(status: MentorshipRequest['status']) {
  if (status === 'accepted') return 'badge-brand';
  if (status === 'pending') return 'bg-amber-500/10 text-amber-600';
  if (status === 'completed') return 'bg-emerald-500/10 text-emerald-600';
  return 'badge-neutral';
}

export default function MatchingPage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [recommendations, setRecommendations] = useState<MentorshipRecommendation[]>([]);
  const [requests, setRequests] = useState<RequestWithProfiles[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingTargets, setSavingTargets] = useState(false);
  const [selectedMentor, setSelectedMentor] = useState<MentorshipRecommendation | null>(null);
  const [requestMessage, setRequestMessage] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [targetField, setTargetField] = useState('');
  const [targetDepartments, setTargetDepartments] = useState<string[]>([]);
  const [targetUniversities, setTargetUniversities] = useState<string[]>([]);
  const [expectations, setExpectations] = useState<string[]>([]);

  const requestByMentor = useMemo(() => {
    return new Map(requests.map((request) => [request.mentor_id, request]));
  }, [requests]);

  const loadData = useCallback(async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user && isAuthBypassEnabled) {
      const currentProfile = testProfiles[getTestRole()];
      setProfile(currentProfile);
      setTargetField(currentProfile.target_field || currentProfile.field_of_study || '');
      setTargetDepartments(currentProfile.target_departments || []);
      setTargetUniversities(currentProfile.target_universities || []);
      setExpectations(currentProfile.mentorship_expectations || []);

      if (currentProfile.role === 'student') {
        setRecommendations(generateMentorshipRecommendations(currentProfile, testMentors, new Map([[testMentors[0].id, 2]])));
        setRequests([]);
      } else {
        setRequests([
          {
            id: 'test-request-1',
            student_id: testProfiles.student.id,
            mentor_id: currentProfile.id,
            request_message: 'Tercih döneminde bilgisayar mühendisliği ve okul seçimi konusunda deneyimlerinizi dinlemek isterim.',
            status: 'pending',
            match_reasons: ['Hedef bölümünle uyumlu', 'Tercih ve bölüm seçimi konusunda destek verebilir'],
            match_score: 88,
            created_at: new Date().toISOString(),
            responded_at: null,
            completed_at: null,
            student_profile: testProfiles.student,
          },
        ]);
      }

      setLoading(false);
      return;
    }
    if (!user) {
      setLoading(false);
      return;
    }

    const { data: profileData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (!profileData) {
      setLoading(false);
      return;
    }

    const currentProfile = profileData as Profile;
    setProfile(currentProfile);
    setTargetField(currentProfile.target_field || currentProfile.field_of_study || '');
    setTargetDepartments(currentProfile.target_departments || []);
    setTargetUniversities(currentProfile.target_universities || []);
    setExpectations(currentProfile.mentorship_expectations || []);

    if (currentProfile.role === 'student') {
      const [{ data: mentorsData }, { data: requestData }, { data: activeData }, { data: conversationsData }] = await Promise.all([
        supabase.from('profiles').select('*').eq('role', 'alumni'),
        supabase.from('mentorship_requests').select('*').eq('student_id', user.id).order('created_at', { ascending: false }),
        supabase.from('mentorship_requests').select('mentor_id').eq('status', 'accepted'),
        supabase.from('mentorship_conversations').select('*').eq('student_id', user.id),
      ]);

      const activeCounts = new Map<string, number>();
      (activeData || []).forEach((row: { mentor_id: string }) => {
        activeCounts.set(row.mentor_id, (activeCounts.get(row.mentor_id) || 0) + 1);
      });

      const conversationByRequest = new Map(
        ((conversationsData || []) as MentorshipConversation[]).map((conversation) => [conversation.request_id, conversation.id])
      );

      setRecommendations(generateMentorshipRecommendations(currentProfile, (mentorsData || []) as Profile[], activeCounts));
      setRequests(((requestData || []) as MentorshipRequest[]).map((request) => ({
        ...request,
        conversation_id: conversationByRequest.get(request.id),
      })));
    } else if (currentProfile.role === 'alumni') {
      const [{ data: requestData }, { data: conversationsData }] = await Promise.all([
        supabase
          .from('mentorship_requests')
          .select('*')
          .eq('mentor_id', user.id)
          .in('status', ['pending', 'accepted'])
          .order('created_at', { ascending: false }),
        supabase.from('mentorship_conversations').select('*').eq('mentor_id', user.id),
      ]);

      const students = await Promise.all(((requestData || []) as MentorshipRequest[]).map(async (request) => {
        const { data } = await supabase.from('profiles').select('*').eq('id', request.student_id).single();
        return [request.student_id, data as Profile] as const;
      }));
      const studentById = new Map(students);
      const conversationByRequest = new Map(
        ((conversationsData || []) as MentorshipConversation[]).map((conversation) => [conversation.request_id, conversation.id])
      );

      setRequests(((requestData || []) as MentorshipRequest[]).map((request) => ({
        ...request,
        student_profile: studentById.get(request.student_id),
        conversation_id: conversationByRequest.get(request.id),
      })));
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [loadData]);

  async function saveTargets() {
    if (!profile) return;
    if (isAuthBypassEnabled) {
      const updatedProfile = {
        ...profile,
        target_field: targetField,
        field_of_study: targetField,
        target_departments: targetDepartments,
        target_universities: targetUniversities,
        mentorship_expectations: expectations,
      };
      setProfile(updatedProfile);
      setRecommendations(generateMentorshipRecommendations(updatedProfile, testMentors, new Map([[testMentors[0].id, 2]])));
      return;
    }
    setSavingTargets(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        target_field: targetField || null,
        field_of_study: targetField || null,
        target_departments: targetDepartments,
        target_universities: targetUniversities,
        mentorship_expectations: expectations,
      })
      .eq('id', profile.id);

    if (!error) await loadData();
    else alert(error.message);
    setSavingTargets(false);
  }

  async function sendRequest() {
    if (!profile || !selectedMentor || !requestMessage.trim()) return;
    if (isAuthBypassEnabled) {
      setRequests([
        {
          id: `test-request-${Date.now()}`,
          student_id: profile.id,
          mentor_id: selectedMentor.mentor.id,
          request_message: requestMessage.trim(),
          status: 'pending',
          match_reasons: selectedMentor.reasons,
          match_score: selectedMentor.score,
          created_at: new Date().toISOString(),
          responded_at: null,
          completed_at: null,
        },
        ...requests,
      ]);
      setSelectedMentor(null);
      setRequestMessage('');
      return;
    }
    setSubmittingRequest(true);
    const { error } = await supabase.from('mentorship_requests').insert({
      student_id: profile.id,
      mentor_id: selectedMentor.mentor.id,
      request_message: requestMessage.trim(),
      status: 'pending',
      match_reasons: selectedMentor.reasons,
      match_score: selectedMentor.score,
    });

    if (error) {
      alert(error.message.includes('duplicate') ? 'Bu mentora zaten açık bir isteğin var.' : error.message);
    } else {
      setSelectedMentor(null);
      setRequestMessage('');
      await loadData();
    }
    setSubmittingRequest(false);
  }

  async function respondToRequest(requestId: string, action: 'accepted' | 'rejected' | 'cancelled') {
    if (isAuthBypassEnabled) {
      setRequests((current) => current.map((request) => request.id === requestId ? {
        ...request,
        status: action,
        responded_at: new Date().toISOString(),
        conversation_id: action === 'accepted' ? 'test-conversation' : request.conversation_id,
      } : request));
      return;
    }

    if (action === 'accepted') {
      const { error } = await supabase.rpc('accept_mentorship_request', { request_id: requestId });
      if (error) alert(error.message.includes('capacity') ? 'Aktif öğrenci kapasiten dolu.' : error.message);
    } else {
      const { error } = await supabase
        .from('mentorship_requests')
        .update({ status: action, responded_at: new Date().toISOString() })
        .eq('id', requestId);
      if (error) alert(error.message);
    }
    await loadData();
  }

  async function setAvailability(value: Profile['mentorship_availability']) {
    if (!profile) return;
    if (isAuthBypassEnabled) {
      setProfile({ ...profile, mentorship_availability: value });
      return;
    }
    const { error } = await supabase
      .from('profiles')
      .update({ mentorship_availability: value })
      .eq('id', profile.id);
    if (!error) setProfile({ ...profile, mentorship_availability: value });
    else alert(error.message);
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-56" />
        <div className="skeleton h-56" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((item) => <div key={item} className="skeleton h-48" />)}
        </div>
      </div>
    );
  }

  if (!profile) return null;

  if (profile.role === 'alumni') {
    const activeCount = requests.filter((request) => request.status === 'accepted').length;
    return (
      <div className="space-y-8 fade-in">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-surface-900">Tercih Mentorluğu İstekleri</h1>
            <p className="text-surface-500 mt-1">29 Temmuz-10 Ağustos 2026 YKS tercih döneminde gelen öğrenci isteklerini yönet.</p>
          </div>
          <div className="card py-4">
            <p className="text-xs text-surface-500">Aktif öğrenci</p>
            <p className="text-xl font-bold text-surface-900">{activeCount}/5</p>
          </div>
        </div>

        <div className="card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-surface-900">Uygunluk durumu</h2>
            <p className="text-sm text-surface-500 mt-1">Uygun değilken öğrenciler seni listede görür, ama kartında bu durum açıkça belirtilir.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setAvailability('active')} className={profile.mentorship_availability === 'active' ? 'btn-primary' : 'btn-secondary'}>
              Aktif
            </button>
            <button onClick={() => setAvailability('unavailable')} className={profile.mentorship_availability === 'unavailable' ? 'btn-primary' : 'btn-secondary'}>
              Şu an uygun değilim
            </button>
          </div>
        </div>

        {requests.length === 0 ? (
          <div className="card text-center py-12">
            <h3 className="text-base font-semibold text-surface-900">Henüz gelen istek yok</h3>
            <p className="text-sm text-surface-500 mt-1.5">Öğrenciler hedeflerini güncelledikçe uygun mentor listelerinde görüneceksin.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => (
              <div key={request.id} className="card space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-brand-500/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-brand-500">{getInitials(request.student_profile?.full_name || 'Öğrenci')}</span>
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-surface-900">{request.student_profile?.full_name || 'Öğrenci'}</h2>
                      <p className="text-xs text-surface-500">{request.student_profile?.current_grade || 'Sınıf belirtilmemiş'} · {timeAgo(request.created_at)}</p>
                    </div>
                  </div>
                  <span className={`badge ${statusClass(request.status)}`}>{statusLabel(request.status)}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <Info label="Hedef alan" value={request.student_profile?.target_field || request.student_profile?.field_of_study} />
                  <Info label="Hedef bölümler" value={(request.student_profile?.target_departments || []).join(', ')} />
                  <Info label="Hedef üniversiteler" value={(request.student_profile?.target_universities || []).join(', ')} />
                  <Info label="Beklentiler" value={(request.student_profile?.mentorship_expectations || []).join(', ')} />
                </div>

                <div className="rounded-xl bg-surface-100 border border-surface-200 p-4">
                  <p className="text-xs font-semibold text-surface-500 mb-1">Zorunlu istek mesajı</p>
                  <p className="text-sm text-surface-800 whitespace-pre-wrap">{request.request_message}</p>
                </div>

                {request.status === 'pending' ? (
                  <div className="flex flex-wrap gap-2">
                    <button disabled={activeCount >= 5} onClick={() => respondToRequest(request.id, 'accepted')} className="btn-primary">
                      Kabul et
                    </button>
                    <button onClick={() => respondToRequest(request.id, 'rejected')} className="btn-secondary">
                      Reddet
                    </button>
                    <button onClick={() => respondToRequest(request.id, 'cancelled')} className="btn-ghost">
                      Şu an uygun değilim
                    </button>
                    {activeCount >= 5 && <span className="badge bg-red-500/10 text-red-500">Kapasite dolu</span>}
                  </div>
                ) : request.conversation_id ? (
                  <Link href={`/sohbet/${request.conversation_id}`} className="btn-primary">
                    Sohbete git
                  </Link>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-surface-900">AFL 2026 Tercih Mentorluğu</h1>
        <p className="text-surface-500 mt-1">Hedeflerini güncelle; mentor önerileri her açılışta canlı profil kriterlerine göre yeniden hesaplansın.</p>
      </div>

      <div className="card space-y-5">
        <div>
          <h2 className="text-base font-semibold text-surface-900">Tercih Hedeflerim</h2>
          <p className="text-sm text-surface-500 mt-1">Değişiklikler eski istek ve sohbetlerini korur; yalnızca yeni öneri sıralamasını etkiler.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Hedef alan</label>
            <select value={targetField} onChange={(event) => setTargetField(event.target.value)} className="input bg-white">
              <option value="">Seçiniz</option>
              {TARGET_FIELDS.map((field) => <option key={field} value={field}>{field}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Beklentiler</label>
            <select
              value=""
              onChange={(event) => {
                if (event.target.value && !expectations.includes(event.target.value)) {
                  setExpectations([...expectations, event.target.value]);
                }
              }}
              className="input bg-white"
            >
              <option value="">Beklenti ekle</option>
              {EXPECTATIONS.map((expectation) => <option key={expectation} value={expectation}>{expectation}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label">Hedef bölümler</label>
          <MultiSearchableSelect id="target_departments" options={allDepartments} value={targetDepartments} onChange={setTargetDepartments} placeholder="Bölüm ara..." maxSelections={6} />
        </div>
        <div>
          <label className="label">Hedef üniversiteler</label>
          <MultiSearchableSelect id="target_universities" options={allUniversities} value={targetUniversities} onChange={setTargetUniversities} placeholder="Üniversite ara..." maxSelections={8} />
        </div>
        {expectations.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {expectations.map((expectation) => (
              <button key={expectation} type="button" onClick={() => setExpectations(expectations.filter((item) => item !== expectation))} className="badge badge-brand">
                {expectation} ×
              </button>
            ))}
          </div>
        )}
        <button onClick={saveTargets} disabled={savingTargets} className="btn-primary">
          {savingTargets ? 'Kaydediliyor...' : 'Hedefleri kaydet ve önerileri yenile'}
        </button>
      </div>

      <div>
        <h2 className="text-base font-semibold text-surface-900 mb-4">Canlı mentor önerileri</h2>
        {recommendations.length === 0 ? (
          <div className="card text-center py-12">
            <h3 className="text-base font-semibold text-surface-900">Henüz uygun mentor bulunamadı</h3>
            <p className="text-sm text-surface-500 mt-1.5">Hedef bölüm, üniversite veya beklenti alanlarını genişletmeyi deneyebilirsin.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((recommendation) => {
              const existingRequest = requestByMentor.get(recommendation.mentor.id);
              return (
                <div key={recommendation.mentor.id} className="card space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-brand-500/10 flex items-center justify-center">
                        <span className="text-sm font-bold text-brand-500">{getInitials(recommendation.mentor.full_name)}</span>
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-surface-900">{recommendation.mentor.full_name}</h3>
                        <p className="text-xs text-surface-500">{recommendation.mentor.university || 'Üniversite belirtilmemiş'}</p>
                      </div>
                    </div>
                    {existingRequest && <span className={`badge ${statusClass(existingRequest.status)}`}>{statusLabel(existingRequest.status)}</span>}
                  </div>

                  <p className="text-sm text-surface-600">{recommendation.mentor.department || 'Bölüm belirtilmemiş'}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {recommendation.reasons.map((reason) => <span key={reason} className="badge badge-neutral">{reason}</span>)}
                  </div>
                  {recommendation.mentor.mentorship_topics?.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {recommendation.mentor.mentorship_topics.slice(0, 3).map((topic) => <span key={topic} className="text-xs px-2 py-1 rounded-lg bg-brand-500/10 text-brand-600">{topic}</span>)}
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <span className={recommendation.isAtCapacity ? 'badge bg-red-500/10 text-red-500' : 'badge badge-brand'}>
                      {recommendation.isAtCapacity ? 'Kapasite dolu' : `${5 - recommendation.activeStudentCount} yer uygun`}
                    </span>
                    {existingRequest?.status === 'accepted' && existingRequest.conversation_id ? (
                      <Link href={`/sohbet/${existingRequest.conversation_id}`} className="btn-primary">Sohbete git</Link>
                    ) : (
                      <button
                        disabled={Boolean(existingRequest && ['pending', 'accepted'].includes(existingRequest.status)) || recommendation.isAtCapacity}
                        onClick={() => setSelectedMentor(recommendation)}
                        className="btn-primary"
                      >
                        İstek gönder
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedMentor && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card w-full max-w-lg space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-surface-900">{selectedMentor.mentor.full_name} için istek mesajı</h2>
              <p className="text-sm text-surface-500 mt-1">Boş mesajla istek gönderilemez. Neyi sormak istediğini kısa ve net yaz.</p>
            </div>
            <textarea
              value={requestMessage}
              onChange={(event) => setRequestMessage(event.target.value)}
              className="input min-h-36 resize-none"
              placeholder="Merhaba, tercih döneminde özellikle şu bölüm/üniversite kararım için deneyimlerinizi dinlemek isterim..."
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setSelectedMentor(null)} className="btn-ghost">Vazgeç</button>
              <button onClick={sendRequest} disabled={submittingRequest || !requestMessage.trim()} className="btn-primary">
                {submittingRequest ? 'Gönderiliyor...' : 'İsteği gönder'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="rounded-xl border border-surface-200 bg-surface-50 p-3">
      <p className="text-xs font-semibold text-surface-500">{label}</p>
      <p className="text-sm text-surface-900 mt-1">{value || 'Belirtilmemiş'}</p>
    </div>
  );
}
