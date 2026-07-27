import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import type { AdminAuditLog, Profile } from '@/types/database';

export default async function AdminDashboard() {
  try {
    const supabase = await createClient();

    const results = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'alumni'),
      supabase.from('alumni_registry').select('*', { count: 'exact', head: true }),
      supabase.from('alumni_registry').select('*', { count: 'exact', head: true }).eq('is_claimed', true),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'alumni').eq('is_verified', false),
      supabase.from('mentorship_requests').select('*', { count: 'exact', head: true }).eq('status', 'accepted'),
      supabase.from('forum_threads').select('*', { count: 'exact', head: true }),
      supabase.from('mentorship_requests').select('*', { count: 'exact', head: true }).in('status', ['pending', 'accepted', 'completed']),
      supabase.from('admin_privileges').select('*', { count: 'exact', head: true }),
      supabase.from('admin_privileges').select('*', { count: 'exact', head: true }).eq('can_manage_admins', true),
    ]);

    const totalUsers = results[0]?.count ?? 0;
    const students = results[1]?.count ?? 0;
    const alumni = results[2]?.count ?? 0;
    const registryCount = results[3]?.count ?? 0;
    const claimedCount = results[4]?.count ?? 0;
    const pendingAlumni = results[5]?.count ?? 0;
    const activeMentorships = results[6]?.count ?? 0;
    const totalThreads = results[7]?.count ?? 0;
    const totalMentorshipRequests = results[8]?.count ?? 0;
    const privilegeAdmins = results[9]?.count ?? 0;
    const adminManagers = results[10]?.count ?? 0;

    return (
      <div className="space-y-8 fade-in">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-surface-900">Yönetim Paneli</h1>
            <p className="mt-1 text-surface-500">Platform istatistikleri ve yönetim araçları</p>
          </div>
          <Link href="/admin/kullanicilar" className="btn-primary h-11 px-4">
            Kullanıcıları yönet
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          <StatCard
            label="Toplam Kullanıcı"
            value={totalUsers ?? 0}
            detail={`${students ?? 0} öğrenci · ${alumni ?? 0} mezun`}
          />
          <Link href="/admin/onay-bekleyenler" className="block card hover:border-brand-500 transition-colors">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-surface-500">Onay Bekleyen</p>
            <p className="mt-2 text-3xl font-bold text-surface-900">{pendingAlumni ?? 0}</p>
            <p className="mt-3 text-xs text-brand-600 font-medium">Onaylamak için tıkla →</p>
          </Link>
          <StatCard
            label="Mezun Kaydı"
            value={registryCount ?? 0}
            detail={`${claimedCount ?? 0} hesap açmış`}
          />
          <StatCard
            label="Aktif Mentorluk"
            value={activeMentorships ?? 0}
            detail={`${totalMentorshipRequests ?? 0} açık/tamamlanmış istek`}
          />
          <StatCard label="Forum Konuları" value={totalThreads ?? 0} detail="Toplam konu" />
          <StatCard
            label="Admin"
            value={privilegeAdmins ?? 0}
            detail={`${adminManagers ?? 0} admin yöneticisi`}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
          <div className="card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-surface-900">Son Eklenen Mezunlar</h2>
              <Link href="/admin/csv-yukle" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
                CSV yükle
              </Link>
            </div>
            <RecentAlumni />
          </div>

          <div className="card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-surface-900">Son Admin İşlemleri</h2>
              <Link href="/admin/kullanicilar" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
                Tümünü gör
              </Link>
            </div>
            <RecentAdminActions />
          </div>
        </div>

        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-surface-900">Mentorluk Değerlendirmeleri</h2>
          </div>
          <MentorshipReviews />
        </div>
      </div>
    );
  } catch (error: any) {
    return (
      <div className="bg-red-50 p-6 rounded-xl border border-red-200">
        <h1 className="text-lg font-bold text-red-700 mb-2">AdminDashboard Error</h1>
        <pre className="text-xs text-red-600 whitespace-pre-wrap font-mono">
          {error.message || String(error)}
        </pre>
        <pre className="mt-2 text-[10px] text-surface-500 whitespace-pre-wrap font-mono">
          {error.stack || ''}
        </pre>
      </div>
    );
  }
}

function StatCard({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="card">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-surface-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-surface-900">{value}</p>
      <p className="mt-3 text-xs text-surface-500">{detail}</p>
    </div>
  );
}

async function MentorshipReviews() {
  const supabase = await createClient();

  const { data: reviews } = await supabase
    .from('mentorship_reviews')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  if (!reviews || reviews.length === 0) {
    return <p className="text-sm text-surface-500">Henüz mentorluk değerlendirmesi yok.</p>;
  }

  const profileIds = Array.from(new Set(reviews.flatMap((review) => [review.student_id, review.mentor_id])));
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', profileIds);
  const profileById = new Map(((profiles || []) as Pick<Profile, 'id' | 'full_name'>[]).map((profile) => [profile.id, profile]));

  return (
    <div className="space-y-3">
      {reviews.map((review) => (
        <div key={review.id} className="rounded-xl border border-surface-200 bg-surface-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-surface-900">
              {profileById.get(review.student_id)?.full_name || 'Öğrenci'} → {profileById.get(review.mentor_id)?.full_name || 'Mentor'}
            </p>
            <span className="badge badge-brand">{review.rating}/5</span>
          </div>
          {review.feedback && <p className="mt-2 whitespace-pre-wrap text-sm text-surface-600">{review.feedback}</p>}
        </div>
      ))}
    </div>
  );
}

async function RecentAdminActions() {
  const supabase = await createClient();
  const { data: logs } = await supabase
    .from('admin_audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(6);

  if (!logs || logs.length === 0) {
    return <p className="text-sm text-surface-500">Henüz admin işlemi kaydı yok.</p>;
  }

  const ids = Array.from(new Set((logs as AdminAuditLog[]).flatMap((log) => [log.actor_id, log.target_id]).filter(Boolean))) as string[];
  const { data: profiles } = ids.length > 0
    ? await supabase.from('profiles').select('id, full_name').in('id', ids)
    : { data: [] };
  const profileById = new Map(((profiles || []) as Pick<Profile, 'id' | 'full_name'>[]).map((profile) => [profile.id, profile]));

  return (
    <div className="space-y-2">
      {(logs as AdminAuditLog[]).map((log) => (
        <div key={log.id} className="rounded-xl border border-surface-100 bg-surface-50 px-4 py-3">
          <p className="text-sm font-semibold text-surface-900">{log.action}</p>
          <p className="mt-1 text-xs text-surface-500">
            {log.actor_id ? profileById.get(log.actor_id)?.full_name || log.actor_id : 'Sistem'} →{' '}
            {log.target_id ? profileById.get(log.target_id)?.full_name || log.target_id : 'Genel işlem'}
          </p>
        </div>
      ))}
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
          <tr className="border-b border-surface-200 text-left text-xs text-surface-500">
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
              <td className="py-2.5 pr-4 font-medium text-surface-900">{entry.full_name}</td>
              <td className="max-w-[200px] truncate py-2.5 pr-4 text-xs text-surface-500">{entry.field_of_study}</td>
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
