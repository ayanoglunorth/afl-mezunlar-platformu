import { createClient } from '@/lib/supabase/server';

export default async function AdminDashboard() {
  const supabase = await createClient();

  const { count: totalUsers } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true });

  const { count: students } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .eq('role', 'student');

  const { count: alumni } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .eq('role', 'alumni');

  const { count: registryCount } = await supabase
    .from('alumni_registry')
    .select('*', { count: 'exact', head: true });

  const { count: claimedCount } = await supabase
    .from('alumni_registry')
    .select('*', { count: 'exact', head: true })
    .eq('is_claimed', true);

  const { count: activeChats } = await supabase
    .from('chat_rooms')
    .select('*', { count: 'exact', head: true })
    .eq('is_expired', false);

  const { count: totalThreads } = await supabase
    .from('forum_threads')
    .select('*', { count: 'exact', head: true });

  const { count: totalMatches } = await supabase
    .from('matches')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'accepted');

  return (
    <div className="space-y-8 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-surface-900">Yönetim Paneli</h1>
        <p className="text-surface-500 mt-1">Platform istatistikleri ve yönetim araçları</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <p className="text-xs text-surface-500 uppercase tracking-wider">Toplam Kullanıcı</p>
          <p className="text-3xl font-bold text-surface-900 mt-2">{totalUsers ?? 0}</p>
          <div className="flex items-center gap-3 mt-3 text-xs text-surface-500">
            <span>{students ?? 0} öğrenci</span>
            <span>{alumni ?? 0} mezun</span>
          </div>
        </div>

        <div className="card">
          <p className="text-xs text-surface-500 uppercase tracking-wider">Mezun Kaydı</p>
          <p className="text-3xl font-bold text-surface-900 mt-2">{registryCount ?? 0}</p>
          <p className="text-xs text-surface-500 mt-3">{claimedCount ?? 0} hesap açmış</p>
        </div>

        <div className="card">
          <p className="text-xs text-surface-500 uppercase tracking-wider">Aktif Sohbet</p>
          <p className="text-3xl font-bold text-surface-900 mt-2">{activeChats ?? 0}</p>
          <p className="text-xs text-surface-500 mt-3">{totalMatches ?? 0} eşleşme</p>
        </div>

        <div className="card">
          <p className="text-xs text-surface-500 uppercase tracking-wider">Forum Konuları</p>
          <p className="text-3xl font-bold text-surface-900 mt-2">{totalThreads ?? 0}</p>
        </div>
      </div>

      {/* Recent Alumni Registry */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-surface-900">Son Eklenen Mezunlar</h2>
        </div>
        <RecentAlumni />
      </div>
    </div>
  );
}

async function RecentAlumni() {
  const supabase = await createClient();

  const { data: recent } = await supabase
    .from('alumni_registry')
    .select('*')
    .order('uploaded_at', { ascending: false })
    .limit(10);

  if (!recent || recent.length === 0) {
    return <p className="text-sm text-surface-500">Henüz mezun verisi yüklenmemiş.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-surface-500 border-b border-surface-200">
            <th className="pb-2 pr-4 font-medium">Öğr. No</th>
            <th className="pb-2 pr-4 font-medium">Ad Soyad</th>
            <th className="pb-2 pr-4 font-medium">Alan</th>
            <th className="pb-2 pr-4 font-medium">Mezuniyet</th>
            <th className="pb-2 font-medium">Durum</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-200">
          {recent.map((entry) => (
            <tr key={entry.id}>
              <td className="py-2.5 pr-4 text-surface-700">{entry.student_number}</td>
              <td className="py-2.5 pr-4 text-surface-900 font-medium">{entry.full_name}</td>
              <td className="py-2.5 pr-4 text-surface-500 text-xs max-w-[200px] truncate">{entry.field_of_study}</td>
              <td className="py-2.5 pr-4 text-surface-700">{entry.graduation_year}</td>
              <td className="py-2.5">
                {entry.is_claimed ? (
                  <span className="badge badge-brand text-xs">Kayıtlı</span>
                ) : (
                  <span className="badge badge-neutral text-xs">Bekliyor</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
