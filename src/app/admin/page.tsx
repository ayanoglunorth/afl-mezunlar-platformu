import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminActionLabel } from '@/lib/admin-audit';
import { AdminDirectoryPanels, type AdminDirectoryUser } from './AdminDirectoryPanels';
import type { AdminAuditLog, AlumniRegistryEntry, Profile } from '@/types/database';

export default async function AdminDashboard() {
  const supabase = createAdminClient();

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
  const [{ data: directoryProfiles }, authUsersResult, { data: registryData }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, role, student_number, university, department, graduation_year')
      .order('full_name', { ascending: true })
      .limit(1000),
    supabase.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    supabase
      .from('alumni_registry')
      .select('*')
      .order('full_name', { ascending: true })
      .limit(1000),
  ]);
  const emailByUserId = new Map((authUsersResult.data?.users || []).map((user) => [user.id, user.email || null]));
  const directoryUsers = ((directoryProfiles || []) as AdminDirectoryUser[]).map((profile) => ({
    ...profile,
    email: emailByUserId.get(profile.id) || null,
  }));

  return (
    <div className="space-y-8 fade-in">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-surface-900">Yönetim Paneli</h1>
        <p className="max-w-[78ch] text-sm leading-6 text-surface-500">
          Kullanıcı, mezun veri tabanı, onay ve denetim kayıtlarını tek ekrandan izle.
          Kritik işlemler yalnızca admin yöneticilerine açıktır.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <StatCard label="Toplam Kullanıcı" value={totalUsers} detail={`${students} öğrenci · ${alumni} mezun`} />
        <Link href="/admin/onay-bekleyenler" className="block card hover:border-brand-500 transition-colors">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-surface-500">Onay Bekleyen</p>
          <p className="mt-2 text-3xl font-bold text-surface-900">{pendingAlumni}</p>
          <p className="mt-3 text-xs font-medium text-brand-600">İncele ve onayla</p>
        </Link>
        <StatCard label="Mezun Kaydı" value={registryCount} detail={`${claimedCount} hesap açmış`} />
        <StatCard label="Aktif Mentorluk" value={activeMentorships} detail={`${totalMentorshipRequests} açık/tamamlanmış istek`} />
        <StatCard label="Forum Konuları" value={totalThreads} detail="Toplam konu" />
        <StatCard label="Admin" value={privilegeAdmins} detail={`${adminManagers} admin yöneticisi`} />
      </div>

      <AdminDirectoryPanels
        users={directoryUsers}
        registryEntries={(registryData || []) as AlumniRegistryEntry[]}
      />

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-surface-900">Son Admin İşlemleri</h2>
            <Link href="/admin/kullanicilar" className="text-sm font-semibold text-brand-700 hover:text-brand-800">
              Kullanıcı yönetimi
            </Link>
          </div>
          <RecentAdminActions />
        </div>

        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-surface-900">Mentorluk Değerlendirmeleri</h2>
          </div>
          <MentorshipReviews />
        </div>
      </div>
    </div>
  );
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
  const supabase = createAdminClient();
  const { data: reviews } = await supabase
    .from('mentorship_reviews')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(8);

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
        <div key={review.id} className="rounded-lg border border-surface-200 bg-surface-50 p-4">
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
  const supabase = createAdminClient();
  const { data: logs } = await supabase
    .from('admin_audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(8);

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
        <div key={log.id} className="rounded-lg border border-surface-100 bg-surface-50 px-4 py-3">
          <p className="text-sm font-semibold text-surface-900">{getAdminActionLabel(log.action)}</p>
          <p className="mt-1 text-xs text-surface-500">
            {log.actor_id ? profileById.get(log.actor_id)?.full_name || log.actor_id : 'Sistem'} →{' '}
            {log.target_id ? profileById.get(log.target_id)?.full_name || log.target_id : 'Genel işlem'}
          </p>
        </div>
      ))}
    </div>
  );
}
