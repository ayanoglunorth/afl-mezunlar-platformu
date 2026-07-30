import Link from 'next/link';
import { createAdminClientAsync } from '@/lib/supabase/admin';
import { getAdminActionLabel } from '@/lib/admin-audit';
import { AdminDirectoryPanels, type AdminDirectoryUser, type AdminRegistryEntry } from './AdminDirectoryPanels';
import type { AdminAuditLog, AlumniRegistryEntry, Profile } from '@/types/database';

export default async function AdminDashboard() {
  const supabase = await createAdminClientAsync();

  const results = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'alumni'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'teacher'),
    supabase.from('alumni_registry').select('id', { count: 'exact', head: true }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'alumni').eq('is_verified', false),
    supabase.from('mentorship_requests').select('id', { count: 'exact', head: true }).eq('status', 'accepted'),
    supabase.from('forum_threads').select('id', { count: 'exact', head: true }),
    supabase.from('mentorship_requests').select('id', { count: 'exact', head: true }).in('status', ['pending', 'accepted', 'completed']),
    supabase.from('admin_privileges').select('user_id', { count: 'exact', head: true }),
  ]);

  const totalUsers = results[0]?.count ?? 0;
  const students = results[1]?.count ?? 0;
  const alumni = results[2]?.count ?? 0;
  const teachers = results[3]?.count ?? 0;
  const registryCount = results[4]?.count ?? 0;
  const pendingAlumni = results[5]?.count ?? 0;
  const activeMentorships = results[6]?.count ?? 0;
  const totalThreads = results[7]?.count ?? 0;
  const totalMentorshipRequests = results[8]?.count ?? 0;
  const privilegeAdmins = results[9]?.count ?? 0;
  const [{ data: directoryProfiles }, { data: registryData }, { data: alumniProfiles }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, role, student_number, university, department, graduation_year')
      .order('full_name', { ascending: true })
      .limit(1000),
    supabase
      .from('alumni_registry')
      .select('*')
      .order('full_name', { ascending: true })
      .limit(1000),
    supabase
      .from('profiles')
      .select('id, student_number')
      .eq('role', 'alumni')
      .not('student_number', 'is', null)
      .limit(1000),
  ]);
  const alumniStudentNumbers = new Set(
    ((alumniProfiles || []) as Pick<Profile, 'student_number'>[])
      .map((profile) => profile.student_number)
      .filter(Boolean),
  );
  const registryEntries = ((registryData || []) as AlumniRegistryEntry[]).map((entry) => ({
    ...entry,
    has_account: entry.is_claimed || Boolean(entry.claimed_by) || alumniStudentNumbers.has(entry.student_number),
  }));
  const claimedCount = Math.max(alumni, registryEntries.filter((entry) => entry.has_account).length);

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
        <StatCard label="Toplam Kullanıcı" value={totalUsers} detail={`${students} öğrenci · ${alumni} mezun · ${teachers} öğretmen`} />
        <Link
          href="/admin/onay-bekleyenler"
          className={
            pendingAlumni > 0
              ? 'block rounded-xl border border-orange-300 bg-orange-500 p-6 text-white shadow-[0_18px_42px_-26px_rgba(249,115,22,0.8)] transition-colors hover:bg-orange-600'
              : 'block card hover:border-brand-500 transition-colors'
          }
        >
          <p className={pendingAlumni > 0 ? 'text-xs font-semibold uppercase tracking-[0.08em] text-orange-50' : 'text-xs font-semibold uppercase tracking-[0.08em] text-surface-500'}>Onay Bekleyen</p>
          <p className={pendingAlumni > 0 ? 'mt-2 text-3xl font-bold text-white' : 'mt-2 text-3xl font-bold text-surface-900'}>{pendingAlumni}</p>
          <p className={pendingAlumni > 0 ? 'mt-3 text-xs font-semibold text-orange-50' : 'mt-3 text-xs font-medium text-brand-600'}>İncele ve onayla</p>
        </Link>
        <StatCard label="Mezun Kaydı" value={registryCount} detail={`${claimedCount} hesap açmış`} />
        <StatCard label="Aktif Mentorluk" value={activeMentorships} detail={`${totalMentorshipRequests} açık/tamamlanmış istek`} />
        <StatCard label="Forum Konuları" value={totalThreads} detail="Toplam konu" />
        <StatCard label="Admin" value={privilegeAdmins} detail="Yetkili kullanıcı" />
      </div>

      <AdminDirectoryPanels
        users={(directoryProfiles || []) as AdminDirectoryUser[]}
        registryEntries={registryEntries as AdminRegistryEntry[]}
      />

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-surface-900">Son Admin İşlemleri</h2>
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

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card space-y-4">
          <div>
            <h2 className="text-base font-semibold text-surface-900">Sohbet Değerlendirmeleri</h2>
            <p className="mt-1 text-sm text-surface-500">Her iki tarafın sohbet ekranından bıraktığı özel puan ve notlar.</p>
          </div>
          <ConversationReviews />
        </div>
        <div className="card space-y-4">
          <div>
            <h2 className="text-base font-semibold text-surface-900">Mesaj Şikâyetleri</h2>
            <p className="mt-1 text-sm text-surface-500">Seçilen mesajların olay anındaki kopyalarıyla birlikte.</p>
          </div>
          <MessageReports />
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="text-base font-semibold text-surface-900">Dashboard Geri Bildirimleri</h2>
          <p className="mt-1 text-sm text-surface-500">Dashboard altındaki iletişim kutusundan iletilen görüş, öneri ve geri bildirimler.</p>
        </div>
        <DashboardFeedbacks />
      </div>
    </div>
  );
}

async function DashboardFeedbacks() {
  const supabase = await createAdminClientAsync();
  const { data: feedbacks } = await supabase
    .from('dashboard_feedback')
    .select('id, sender_name, sender_email, sender_role, message, status, created_at')
    .order('created_at', { ascending: false })
    .limit(20);

  if (!feedbacks?.length) {
    return <p className="text-sm text-surface-500">Henüz dashboard geri bildirimi yok.</p>;
  }

  return (
    <div className="max-h-[34rem] space-y-3 overflow-y-auto pr-1">
      {feedbacks.map((feedback) => (
        <article key={feedback.id} className="rounded-xl border border-surface-200 bg-surface-50 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-surface-900">{feedback.sender_name || 'Kullanıcı'}</p>
              <p className="mt-1 text-xs text-surface-500">
                {[feedback.sender_email, feedback.sender_role].filter(Boolean).join(' · ') || 'Kullanıcı bilgisi yok'}
              </p>
            </div>
            <span className="rounded-lg border border-brand-100 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
              {feedback.status === 'new' ? 'Yeni' : feedback.status}
            </span>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-surface-700">{feedback.message}</p>
          <p className="mt-3 text-[11px] uppercase tracking-wide text-surface-400">
            {new Date(feedback.created_at).toLocaleString('tr-TR')}
          </p>
        </article>
      ))}
    </div>
  );
}

async function ConversationReviews() {
  const supabase = await createAdminClientAsync();
  const { data: reviews } = await supabase
    .from('conversation_reviews')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20);
  if (!reviews?.length) return <p className="text-sm text-surface-500">Henüz sohbet değerlendirmesi yok.</p>;

  const profileIds = Array.from(new Set(
    reviews.flatMap((review) => [review.reviewer_id as string, review.reviewed_user_id as string]),
  ));
  const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', profileIds);
  const names = new Map(((profiles || []) as Pick<Profile, 'id' | 'full_name'>[]).map((profile) => [profile.id, profile.full_name]));

  return (
    <div className="max-h-[34rem] space-y-3 overflow-y-auto pr-1">
      {reviews.map((review) => (
        <article key={review.id} className="rounded-xl border border-surface-200 bg-surface-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-surface-900">
              {names.get(review.reviewer_id) || 'Kullanıcı'} → {names.get(review.reviewed_user_id) || 'Kullanıcı'}
            </p>
            <span className="badge badge-brand">{review.rating}/5</span>
          </div>
          {review.note && <p className="mt-2 whitespace-pre-wrap text-sm text-surface-600">{review.note}</p>}
          <p className="mt-2 text-[11px] uppercase tracking-wide text-surface-400">
            {review.conversation_kind === 'social' ? 'Sosyal sohbet' : 'Mentorluk sohbeti'}
          </p>
        </article>
      ))}
    </div>
  );
}

async function MessageReports() {
  const supabase = await createAdminClientAsync();
  const { data: reports } = await supabase
    .from('message_reports')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20);
  if (!reports?.length) return <p className="text-sm text-surface-500">Henüz mesaj şikâyeti yok.</p>;

  const reportIds = reports.map((report) => report.id as string);
  const profileIds = Array.from(new Set(
    reports.flatMap((report) => [report.reporter_id as string, report.reported_user_id as string]),
  ));
  const [{ data: snapshots }, { data: profiles }] = await Promise.all([
    supabase.from('reported_messages').select('*').in('report_id', reportIds).order('message_created_at'),
    supabase.from('profiles').select('id, full_name').in('id', profileIds),
  ]);
  const names = new Map(((profiles || []) as Pick<Profile, 'id' | 'full_name'>[]).map((profile) => [profile.id, profile.full_name]));
  const messagesByReport = new Map<string, { message_id: string; content_snapshot: string }[]>();
  for (const snapshot of snapshots || []) {
    const current = messagesByReport.get(snapshot.report_id) || [];
    current.push(snapshot);
    messagesByReport.set(snapshot.report_id, current);
  }

  return (
    <div className="max-h-[34rem] space-y-3 overflow-y-auto pr-1">
      {reports.map((report) => (
        <article key={report.id} className="rounded-xl border border-red-100 bg-red-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-surface-900">
              {names.get(report.reporter_id) || 'Kullanıcı'} → {names.get(report.reported_user_id) || 'Kullanıcı'}
            </p>
            <span className="rounded-lg bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">{report.status}</span>
          </div>
          {report.note && <p className="mt-2 text-sm text-surface-600">{report.note}</p>}
          <div className="mt-3 space-y-2">
            {(messagesByReport.get(report.id) || []).map((message) => (
              <blockquote key={message.message_id} className="rounded-lg border border-red-100 bg-white px-3 py-2 text-sm text-surface-700">
                {message.content_snapshot}
              </blockquote>
            ))}
          </div>
        </article>
      ))}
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
  const supabase = await createAdminClientAsync();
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
  const supabase = await createAdminClientAsync();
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
