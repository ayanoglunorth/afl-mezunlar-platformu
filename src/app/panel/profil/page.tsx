'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import type { Profile } from '@/types/database';
import { INTEREST_OPTIONS, ROLE_LABELS } from '@/lib/utils';
import universitiesData from '@/data/universities.json';
import { MultiSearchableSelect } from '@/components/forms/MultiSearchableSelect';

const allUniversities = Object.keys(universitiesData);
const allDepartments = Array.from(new Set(
  Object.values(universitiesData).flatMap(faculties =>
    Object.values(faculties).flatMap(deps => deps)
  )
)).sort((a, b) => a.localeCompare(b, 'tr-TR'));

const EXPECTATIONS_LIST = [
  'Meslek ve bölüm seçimi konusunda kararsızlık yaşıyorum',
  'YKS çalışma düzeni, motivasyon ve programlama desteği',
  'Üniversite hayatı, yurt dışı imkanları ve stajlar hakkında vizyon',
  'Girişimcilik ve projeler konusunda rehberlik',
  'Sadece fikir alışverişi yapabileceğim bir mentor',
];

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  
  // Common
  const [bio, setBio] = useState('');
  
  // Alumni
  const [university, setUniversity] = useState('');
  const [department, setDepartment] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  
  // Student
  const [currentGrade, setCurrentGrade] = useState('');
  const [targetUniversities, setTargetUniversities] = useState<string[]>([]);
  const [targetDepartments, setTargetDepartments] = useState<string[]>([]);
  const [expectations, setExpectations] = useState<string[]>([]);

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
        setBio(data.bio || '');
        
        if (data.role === 'alumni') {
          setUniversity(data.university || '');
          setDepartment(data.department || '');
          setCompanyName(data.company_name || '');
          setLinkedinUrl(data.linkedin_url || '');
        } else if (data.role === 'student') {
          setCurrentGrade(data.current_grade || '');
          setTargetUniversities(data.target_universities || []);
          setTargetDepartments(data.target_departments || []);
          setExpectations(data.mentorship_expectations || []);
        }
      }
      setLoading(false);
    }
    loadProfile();
  }, [supabase]);

  function toggleExpectation(exp: string) {
    setExpectations(prev =>
      prev.includes(exp) ? prev.filter(e => e !== exp) : [...prev, exp]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    let updates: Partial<Profile> = {
      bio,
    };

    if (profile?.role === 'alumni') {
      updates = {
        ...updates,
        university,
        department,
        company_name: companyName,
        linkedin_url: linkedinUrl,
        is_profile_complete: !!(university && department),
      };
    } else if (profile?.role === 'student') {
      updates = {
        ...updates,
        current_grade: currentGrade,
        target_universities: targetUniversities,
        target_departments: targetDepartments,
        mentorship_expectations: expectations,
        is_profile_complete: !!(targetUniversities.length > 0 && targetDepartments.length > 0 && expectations.length > 0),
      };
    }

    const { error } = await supabase
      .from('profiles')
      .update(updates)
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
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="card space-y-6">
        <h3 className="text-base font-semibold text-surface-900">Profil Bilgileri</h3>

        {success && (
          <div className="rounded-xl bg-brand-500/10 border border-brand-500/20 px-4 py-3 text-sm text-brand-400">
            Profil başarıyla güncellendi.
          </div>
        )}

        {profile.role === 'alumni' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="university" className="label">Üniversite</label>
              <input id="university" type="text" value={university} onChange={(e) => setUniversity(e.target.value)} className="input" placeholder="Örn: İTÜ" />
            </div>
            <div>
              <label htmlFor="department" className="label">Bölüm</label>
              <input id="department" type="text" value={department} onChange={(e) => setDepartment(e.target.value)} className="input" placeholder="Örn: Bilgisayar Müh." />
            </div>
            <div>
              <label htmlFor="companyName" className="label">Şirket (Çalışıyorsanız)</label>
              <input id="companyName" type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="input" placeholder="Örn: Google" />
            </div>
            <div>
              <label htmlFor="linkedinUrl" className="label">LinkedIn URL</label>
              <input id="linkedinUrl" type="url" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} className="input" placeholder="https://linkedin.com/in/..." />
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <label htmlFor="currentGrade" className="label">Sınıfın</label>
              <select id="currentGrade" value={currentGrade} onChange={(e) => setCurrentGrade(e.target.value)} className="input">
                <option value="">Seçiniz</option>
                <option value="Hazırlık">Hazırlık</option>
                <option value="9. Sınıf">9. Sınıf</option>
                <option value="10. Sınıf">10. Sınıf</option>
                <option value="11. Sınıf">11. Sınıf</option>
                <option value="12. Sınıf">12. Sınıf</option>
                <option value="Mezun (Sınava Hazırlanıyor)">Mezun (Sınava Hazırlanıyor)</option>
              </select>
            </div>
            <div>
              <label className="label">Hedef Üniversiteler</label>
              <MultiSearchableSelect
                id="targetUniversities"
                options={allUniversities}
                value={targetUniversities}
                onChange={setTargetUniversities}
                placeholder="Üniversite ara..."
              />
            </div>
            <div>
              <label className="label">Hedef Bölümler</label>
              <MultiSearchableSelect
                id="targetDepartments"
                options={allDepartments}
                value={targetDepartments}
                onChange={setTargetDepartments}
                placeholder="Bölüm ara..."
              />
            </div>
            <div>
              <label className="label">Mentorluk Beklentisi</label>
              <div className="space-y-2 mt-2">
                {EXPECTATIONS_LIST.map((exp) => (
                  <label key={exp} className="flex items-start gap-3 p-3 rounded-xl border border-surface-200 cursor-pointer hover:bg-surface-50 transition-colors">
                    <div className="flex h-5 items-center">
                      <input
                        type="checkbox"
                        checked={expectations.includes(exp)}
                        onChange={() => toggleExpectation(exp)}
                        className="h-4 w-4 rounded border-surface-300 text-brand-500 focus:ring-brand-500 transition-colors"
                      />
                    </div>
                    <span className="text-sm text-surface-700">{exp}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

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

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
        </div>
      </form>
    </div>
  );
}
