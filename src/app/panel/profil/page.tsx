'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import type { Profile } from '@/types/database';
import { INTEREST_OPTIONS, ROLE_LABELS } from '@/lib/utils';

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [university, setUniversity] = useState('');
  const [department, setDepartment] = useState('');
  const [bio, setBio] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (data) {
        setProfile(data);
        setUniversity(data.university || '');
        setDepartment(data.department || '');
        setBio(data.bio || '');
        setSelectedInterests(data.interests || []);
      }
      setLoading(false);
    }
    loadProfile();
  }, [supabase]);

  function toggleInterest(interest: string) {
    setSelectedInterests(prev =>
      prev.includes(interest)
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    const { error } = await supabase
      .from('profiles')
      .update({
        university,
        department,
        bio,
        interests: selectedInterests,
        is_profile_complete: !!(university && department && selectedInterests.length > 0),
      })
      .eq('id', profile!.id);

    if (!error) {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      router.refresh();
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-64 w-full" />
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="space-y-8 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-surface-900">Profil</h1>
        <p className="text-surface-500 mt-1">Bilgilerini güncelle ve eşleşme önerilerini iyileştir</p>
      </div>

      {/* Profile Info Card */}
      <div className="card space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-500/10 flex items-center justify-center">
            <span className="text-lg font-bold text-brand-400">
              {profile.full_name.split(' ').map(w => w[0]).slice(0, 2).join('')}
            </span>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-surface-900">{profile.full_name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className={`badge ${profile.role === 'student' ? 'badge-student' : profile.role === 'alumni' ? 'badge-alumni' : 'badge-admin'}`}>
                {ROLE_LABELS[profile.role]}
              </span>
              {profile.role === 'alumni' && profile.is_verified && (
                <span className="badge badge-brand">
                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Doğrulanmış
                </span>
              )}
            </div>
          </div>
        </div>

        {profile.role === 'alumni' && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t border-surface-200">
            <div>
              <p className="text-xs text-surface-500">Öğrenci No</p>
              <p className="text-sm font-medium text-surface-900 mt-0.5">{profile.student_number || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-surface-500">Mezuniyet Yılı</p>
              <p className="text-sm font-medium text-surface-900 mt-0.5">{profile.graduation_year || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-surface-500">Alan</p>
              <p className="text-sm font-medium text-surface-900 mt-0.5">{profile.field_of_study || '—'}</p>
            </div>
          </div>
        )}
      </div>

      {/* Edit Form */}
      <form onSubmit={handleSave} className="card space-y-6">
        <h3 className="text-base font-semibold text-surface-900">Profil Bilgileri</h3>

        {success && (
          <div className="rounded-xl bg-brand-500/10 border border-brand-500/20 px-4 py-3 text-sm text-brand-400">
            Profil başarıyla güncellendi.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="university" className="label">Üniversite</label>
            <input
              id="university"
              type="text"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="İstanbul Teknik Üniversitesi"
              className="input"
            />
          </div>
          <div>
            <label htmlFor="department" className="label">Bölüm</label>
            <input
              id="department"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Bilgisayar Mühendisliği"
              className="input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="bio" className="label">Hakkımda</label>
          <textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Kendinden kısaca bahset..."
            rows={3}
            className="input resize-none"
          />
        </div>

        <div>
          <label className="label">İlgi Alanları</label>
          <p className="text-xs text-surface-500 mb-3">Eşleşme önerileri için en az 1 alan seç</p>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((interest) => (
              <button
                key={interest}
                type="button"
                onClick={() => toggleInterest(interest)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  selectedInterests.includes(interest)
                    ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20'
                    : 'bg-surface-100 text-surface-500 hover:text-surface-900 hover:bg-surface-200 border border-surface-200'
                }`}
              >
                {interest}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary"
          >
            {saving ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
        </div>
      </form>
    </div>
  );
}
