import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user!.id)
    .single();

  // Get stats
  const { count: matchCount } = await supabase
    .from('matches')
    .select('*', { count: 'exact', head: true })
    .or(`user_a.eq.${user!.id},user_b.eq.${user!.id}`)
    .eq('status', 'accepted');

  const { count: chatCount } = await supabase
    .from('chat_rooms')
    .select('*', { count: 'exact', head: true })
    .or(`user_a.eq.${user!.id},user_b.eq.${user!.id}`)
    .eq('is_expired', false);

  const { count: suggestionCount } = await supabase
    .from('match_suggestions')
    .select('*', { count: 'exact', head: true })
    .eq('for_user', user!.id)
    .eq('is_dismissed', false);

  const isProfileComplete = profile?.role === 'alumni'
    ? (profile?.university && profile?.department && profile?.interests && profile.interests.length > 0)
    : (profile?.target_universities?.length > 0 && profile?.target_departments?.length > 0 && profile?.mentorship_expectations?.length > 0);

  return (
    <div className="space-y-8 fade-in">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-surface-900">
          Merhaba, {profile?.full_name?.split(' ')[0]}
        </h1>
        <p className="text-surface-500 mt-1">
          {profile?.role === 'alumni' ? 'Mentorluk paneline hoş geldin.' : 'Mentorluk ağına hoş geldin.'}
        </p>
      </div>

      {/* Profile completion alert */}
      {!isProfileComplete && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-amber-400">Profilini Tamamla</h3>
            <p className="text-sm text-amber-400/80 mt-1">
              {profile?.role === 'alumni'
                ? 'Eşleşme talepleri alabilmek için üniversite, bölüm ve ilgi alanlarını eksiksiz doldurmalısın.'
                : 'Sana en uygun mentorları bulabilmemiz için hedeflerini ve beklentilerini eksiksiz doldurmalısın.'}
            </p>
            <Link href="/panel/profil" className="inline-flex items-center gap-1 text-sm font-medium text-amber-400 mt-3 hover:text-amber-300">
              Profili Düzenle
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Link>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/panel/eslesme" className="card-hover group">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-surface-500">
                {profile?.role === 'alumni' ? 'Mentorluk Talepleri' : 'Mentor Önerileri'}
              </p>
              <p className="text-2xl font-bold text-surface-900 mt-1">{suggestionCount ?? 0}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center group-hover:bg-brand-500/20 transition-colors">
              <svg className="w-5 h-5 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
              </svg>
            </div>
          </div>
        </Link>

        <Link href="/panel/mesajlar" className="card-hover group">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-surface-500">Aktif Sohbet</p>
              <p className="text-2xl font-bold text-surface-900 mt-1">{chatCount ?? 0}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
              <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
          </div>
        </Link>

        <Link href="/panel/forum" className="card-hover group">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-surface-500">Kabul Edilen Eşleşme</p>
              <p className="text-2xl font-bold text-surface-900 mt-1">{matchCount ?? 0}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center group-hover:bg-amber-500/20 transition-colors">
              <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </Link>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-surface-900 mb-4">Hızlı İşlemler</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link href="/panel/eslesme" className="card-hover flex items-center gap-4 group">
            <div className="w-12 h-12 rounded-2xl bg-brand-500/10 flex items-center justify-center group-hover:bg-brand-500/20 transition-colors">
              <svg className="w-6 h-6 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-surface-900">
                {profile?.role === 'alumni' ? 'Talepleri İncele' : 'Mentorleri Keşfet'}
              </h3>
              <p className="text-xs text-surface-500 mt-0.5">
                {profile?.role === 'alumni' ? 'Gelen mentorluk isteklerini yanıtla' : 'Sana uygun mentorları bul'}
              </p>
            </div>
          </Link>
          <Link href="/panel/forum" className="card-hover flex items-center gap-4 group">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
              <svg className="w-6 h-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 01-.923 1.785A5.969 5.969 0 006 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-surface-900">Foruma Göz At</h3>
              <p className="text-xs text-surface-500 mt-0.5">Tartışmalara katıl</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
