import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getAdminActionLabel } from '@/lib/admin-audit';
import { AdminDirectoryPanels, type AdminDirectoryUser, type AdminRegistryEntry } from './AdminDirectoryPanels';
import { reviewForumReport } from '@/app/(main)/topluluk/actions';
import type { AdminAuditLog, ForumPost, ForumReport, ForumThread, Profile } from '@/types/database';

type AdminConversationReview = {
  id: string;
  reviewer_id: string;
  reviewer_name: string | null;
  reviewed_user_id: string;
  reviewed_user_name: string | null;
  conversation_kind: 'social' | 'mentorship';
  conversation_id: string;
  rating: number;
  note: string | null;
  created_at: string;
};

type AdminReportMessage = {
  message_id: string;
  sender_id: string;
  content_snapshot: string;
  message_created_at: string;
};

type AdminMessageReport = {
  id: string;
  reporter_id: string;
  reporter_name: string | null;
  reported_user_id: string;
  reported_user_name: string | null;
  conversation_kind: 'social' | 'mentorship';
  conversation_id: string;
  note: string | null;
  status: string;
  created_at: string;
  messages: AdminReportMessage[];
};

export default async function AdminDashboard() {
  const supabase = await createClient();

  const results = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'alumni'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'teacher'),
    supabase.rpc('admin_count_alumni_registry'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'alumni').eq('is_verified', false),
    supabase.rpc('admin_get_mentorship_dashboard_stats'),
    supabase.from('forum_threads_public').select('id', { count: 'exact', head: true }),
    supabase.from('admin_privileges').select('user_id', { count: 'exact', head: true }),
    supabase.from('matches').select('id', { count: 'exact', head: true }).eq('status', 'accepted'),
    supabase.from('matches').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.rpc('admin_count_verified_emails'),
    supabase.from('forum_reports').select('id', { count: 'exact', head: true }).in('status', ['open', 'reviewing']),
  ]);

  const totalUsers = results[0]?.count ?? 0;
  const students = results[1]?.count ?? 0;
  const alumni = results[2]?.count ?? 0;
  const registryCount = Number(results[4]?.data ?? 0);
  const pendingAlumni = results[5]?.count ?? 0;
  const mentorshipStats = Array.isArray(results[6]?.data) ? results[6]?.data?.[0] : null;
  const mentorshipStatsError = results[6]?.error?.message || null;
  const activeMentorships = Number(mentorshipStats?.active_conversation_count ?? 0);
  const totalMentorshipRequests = Number(mentorshipStats?.open_request_count ?? 0);
  const totalThreads = results[7]?.count ?? 0;
  const privilegeAdmins = results[8]?.count ?? 0;
  const activeSocialMatches = results[9]?.count ?? 0;
  const pendingSocialMatches = results[10]?.count ?? 0;
  const verifiedEmailsCount = Number(results[11]?.data ?? 0);
  const openForumReports = results[12]?.count ?? 0;

  const [{ data: directoryProfilesWithReview, error: directoryProfilesWithReviewError }, { data: registryData }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, role, student_number, university, department, graduation_year, registration_review_reason, registration_registry_entry_id')
      .order('full_name', { ascending: true })
      .limit(1000),
    supabase.rpc('admin_list_alumni_registry', { p_limit: 1000 }),
  ]);
  let directoryProfiles = (directoryProfilesWithReview || null) as AdminDirectoryUser[] | null;

  if (directoryProfilesWithReviewError) {
    const { data: fallbackProfiles } = await supabase
      .from('profiles')
      .select('id, full_name, role, student_number, university, department, graduation_year')
      .order('full_name', { ascending: true })
      .limit(1000);
    directoryProfiles = (fallbackProfiles || null) as AdminDirectoryUser[] | null;
  }
  const registryEntries = (registryData || []) as AdminRegistryEntry[];
  const claimedCount = Math.max(alumni, registryEntries.filter((entry) => entry.has_account).length);

  return (
    <div className="space-y-8 fade-in">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-surface-900">YÃ¶netim Paneli</h1>
        <p className="max-w-[78ch] text-sm leading-6 text-surface-500">
          KullanÄ±cÄ±, mezun veri tabanÄ±, onay ve denetim kayÄ±tlarÄ±nÄ± tek ekrandan izle.
          Kritik iÅŸlemler yalnÄ±zca admin yÃ¶neticilerine aÃ§Ä±ktÄ±r.
        </p>
      </div>

      <div className="space-y-6">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-surface-500 mb-3">KullanÄ±cÄ± DaÄŸÄ±lÄ±mÄ±</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
            <StatCard label="Toplam KullanÄ±cÄ±" value={totalUsers} detail="KayÄ±tlÄ± hesaplar" />
            <StatCard label="Ã–ÄŸrenci" value={students} detail={`%${Math.round((students / (totalUsers || 1)) * 100)}`} />
            <StatCard label="Mezun" value={alumni} detail={`%${Math.round((alumni / (totalUsers || 1)) * 100)}`} />
            <StatCard label="E-posta OnaylÄ±" value={verifiedEmailsCount} detail={`%${Math.round((verifiedEmailsCount / (totalUsers || 1)) * 100)}`} />
            <StatCard label="Mezun KaydÄ±" value={registryCount} detail={`${claimedCount} eÅŸleÅŸmiÅŸ`} />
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
              <p className={pendingAlumni > 0 ? 'mt-3 text-xs font-semibold text-orange-50' : 'mt-3 text-xs font-medium text-brand-600'}>Ä°ncele ve onayla</p>
            </Link>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-surface-500 mb-3">Platform EtkileÅŸimi</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
            <StatCard
              label="Aktif Mentorluk"
              value={mentorshipStatsError ? '-' : activeMentorships}
              detail={
                mentorshipStatsError
                  ? `Hata: ${mentorshipStatsError}`
                  : `${totalMentorshipRequests} aÃ§Ä±k istek`
              }
            />
            <StatCard label="Aktif EÅŸleÅŸme" value={activeSocialMatches} detail="Sosyal sohbet" />
            <StatCard label="Bekleyen Ä°stek" value={pendingSocialMatches} detail="Sosyal eÅŸleÅŸme isteÄŸi" />
            <StatCard label="Topluluk KonularÄ±" value={totalThreads} detail="TÃ¼m kategoriler" />
            <StatCard label="Topluluk RaporlarÄ±" value={openForumReports} detail="AÃ§Ä±k inceleme" />
            <StatCard label="YÃ¶neticiler" value={privilegeAdmins} detail="Admin yetkisi olanlar" />
          </div>
        </div>
      </div>

      <AdminDirectoryPanels
        users={(directoryProfiles || []) as AdminDirectoryUser[]}
        registryEntries={registryEntries as AdminRegistryEntry[]}
      />

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-surface-900">Son Admin Ä°ÅŸlemleri</h2>
          </div>
          <RecentAdminActions />
        </div>

        <div className="card space-y-4">
          <div>
            <h2 className="text-base font-semibold text-surface-900">Dashboard Geri Bildirimleri</h2>
            <p className="mt-1 text-sm text-surface-500">Dashboard ve kayÄ±t ekranÄ±ndaki iletiÅŸim kutusundan iletilen gÃ¶rÃ¼ÅŸ, Ã¶neri ve geri bildirimler.</p>
          </div>
          <DashboardFeedbacks />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card space-y-4">
          <div>
            <h2 className="text-base font-semibold text-surface-900">Sohbet DeÄŸerlendirmeleri</h2>
            <p className="mt-1 text-sm text-surface-500">Her iki tarafÄ±n sohbet ekranÄ±ndan bÄ±raktÄ±ÄŸÄ± Ã¶zel puan ve notlar.</p>
          </div>
          <ConversationReviews />
        </div>
        <div className="card space-y-4">
          <div>
            <h2 className="text-base font-semibold text-surface-900">Mesaj ÅžikÃ¢yetleri</h2>
            <p className="mt-1 text-sm text-surface-500">SeÃ§ilen mesajlarÄ±n olay anÄ±ndaki kopyalarÄ±yla birlikte.</p>
          </div>
          <MessageReports />
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="text-base font-semibold text-surface-900">Topluluk RaporlarÄ±</h2>
          <p className="mt-1 text-sm text-surface-500">Konu ve yanÄ±tlar iÃ§in kullanÄ±cÄ±larÄ±n gÃ¶nderdiÄŸi moderasyon raporlarÄ±.</p>
        </div>
        <ForumReports />
      </div>

    </div>
  );
}

async function DashboardFeedbacks() {
  const supabase = await createClient();
  const { data: feedbacks, error } = await supabase
    .from('dashboard_feedback')
    .select('id, sender_name, sender_email, sender_role, message, status, created_at')
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) {
    return <p className="text-sm text-red-600">Dashboard geri bildirimleri alÄ±namadÄ±: {error.message}</p>;
  }

  if (!feedbacks?.length) {
    return <p className="text-sm text-surface-500">HenÃ¼z dashboard geri bildirimi yok.</p>;
  }

  return (
    <div className="max-h-[34rem] space-y-3 overflow-y-auto pr-1">
      {feedbacks.map((feedback) => (
        <article key={feedback.id} className="rounded-xl border border-surface-200 bg-surface-50 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-surface-900">{feedback.sender_name || 'KullanÄ±cÄ±'}</p>
              <p className="mt-1 text-xs text-surface-500">
                {[feedback.sender_email, feedback.sender_role].filter(Boolean).join(' Â· ') || 'KullanÄ±cÄ± bilgisi yok'}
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
  const supabase = await createClient();
  const { data: reviews, error } = await supabase.rpc('admin_list_conversation_reviews', { p_limit: 20 });
  if (error) return <p className="text-sm text-red-600">Sohbet deÄŸerlendirmeleri alÄ±namadÄ±: {error.message}</p>;
  if (!reviews?.length) return <p className="text-sm text-surface-500">HenÃ¼z sohbet deÄŸerlendirmesi yok.</p>;

  const typedReviews = reviews as AdminConversationReview[];

  return (
    <div className="max-h-[34rem] space-y-3 overflow-y-auto pr-1">
      {typedReviews.map((review) => (
        <article key={review.id} className="rounded-xl border border-surface-200 bg-surface-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-surface-900">
              {review.reviewer_name || 'KullanÄ±cÄ±'} â†’ {review.reviewed_user_name || 'KullanÄ±cÄ±'}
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
  const supabase = await createClient();
  const { data: reports, error } = await supabase.rpc('admin_list_message_reports', { p_limit: 20 });
  if (error) return <p className="text-sm text-red-600">Mesaj ÅŸikÃ¢yetleri alÄ±namadÄ±: {error.message}</p>;
  if (!reports?.length) return <p className="text-sm text-surface-500">HenÃ¼z mesaj ÅŸikÃ¢yeti yok.</p>;

  const typedReports = reports as AdminMessageReport[];

  return (
    <div className="max-h-[34rem] space-y-3 overflow-y-auto pr-1">
      {typedReports.map((report) => (
        <article key={report.id} className="rounded-xl border border-red-100 bg-red-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-surface-900">
              {report.reporter_name || 'KullanÄ±cÄ±'} â†’ {report.reported_user_name || 'KullanÄ±cÄ±'}
            </p>
            <span className="rounded-lg bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">{report.status}</span>
          </div>
          {report.note && <p className="mt-2 text-sm text-surface-600">{report.note}</p>}
          <div className="mt-3 space-y-2">
            {(report.messages || []).map((message) => (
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

async function ForumReports() {
  const supabase = await createClient();
  const { data: reports, error } = await supabase
    .from('forum_reports')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) return <p className="text-sm text-red-600">Topluluk raporlarÄ± alÄ±namadÄ±: {error.message}</p>;
  if (!reports?.length) return <p className="text-sm text-surface-500">HenÃ¼z topluluk raporu yok.</p>;

  const typedReports = reports as ForumReport[];
  const reporterIds = Array.from(new Set(typedReports.map((report) => report.reporter_id)));
  const threadIds = typedReports.map((report) => report.target_thread_id).filter(Boolean) as string[];
  const postIds = typedReports.map((report) => report.target_post_id).filter(Boolean) as string[];

  const [{ data: reportersData }, { data: threadsData }, { data: postsData }] = await Promise.all([
    reporterIds.length
      ? supabase.from('profiles').select('id, full_name').in('id', reporterIds)
      : Promise.resolve({ data: [] }),
    threadIds.length
      ? supabase.from('forum_threads_public').select('id, title, content').in('id', threadIds)
      : Promise.resolve({ data: [] }),
    postIds.length
      ? supabase.from('forum_posts_public').select('id, thread_id, content').in('id', postIds)
      : Promise.resolve({ data: [] }),
  ]);

  const reporterById = new Map(((reportersData || []) as Pick<Profile, 'id' | 'full_name'>[]).map((profile) => [profile.id, profile.full_name]));
  const threadById = new Map(((threadsData || []) as Pick<ForumThread, 'id' | 'title' | 'content'>[]).map((thread) => [thread.id, thread]));
  const postById = new Map(((postsData || []) as Pick<ForumPost, 'id' | 'thread_id' | 'content'>[]).map((post) => [post.id, post]));

  return (
    <div className="max-h-[42rem] space-y-3 overflow-y-auto pr-1">
      {typedReports.map((report) => {
        const thread = report.target_thread_id ? threadById.get(report.target_thread_id) : null;
        const post = report.target_post_id ? postById.get(report.target_post_id) : null;
        const targetHref = thread
          ? `/topluluk/konu/${thread.id}`
          : post
            ? `/topluluk/konu/${post.thread_id}`
            : '/topluluk';

        return (
          <article key={report.id} className="rounded-xl border border-surface-200 bg-surface-50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-surface-900">
                  {report.target_type === 'thread' ? 'Konu raporu' : 'YanÄ±t raporu'}
                </p>
                <p className="mt-1 text-xs text-surface-500">
                  {reporterById.get(report.reporter_id) || 'KullanÄ±cÄ±'} Â· {report.reason} Â· {new Date(report.created_at).toLocaleString('tr-TR')}
                </p>
              </div>
              <span className={report.status === 'open' ? 'badge bg-red-100 text-red-700' : 'badge badge-neutral'}>
                {report.status}
              </span>
            </div>

            <Link href={targetHref} className="mt-3 block rounded-lg border border-surface-200 bg-white px-3 py-2 text-sm text-surface-700 transition-colors hover:bg-surface-100">
              {thread?.title || post?.content.slice(0, 180) || 'Ä°Ã§erik bulunamadÄ±'}
            </Link>

            {report.note && <p className="mt-3 whitespace-pre-wrap text-sm text-surface-600">{report.note}</p>}

            <div className="mt-3 flex flex-wrap justify-end gap-2">
              <form action={reviewForumReport}>
                <input type="hidden" name="reportId" value={report.id} />
                <input type="hidden" name="status" value="reviewing" />
                <button type="submit" className="btn-secondary px-3 py-2 text-xs">Ä°ncelemede</button>
              </form>
              <form action={reviewForumReport}>
                <input type="hidden" name="reportId" value={report.id} />
                <input type="hidden" name="status" value="dismissed" />
                <button type="submit" className="btn-secondary px-3 py-2 text-xs">Reddet</button>
              </form>
              <form action={reviewForumReport}>
                <input type="hidden" name="reportId" value={report.id} />
                <input type="hidden" name="status" value="resolved" />
                <button type="submit" className="btn-primary px-3 py-2 text-xs">Ã‡Ã¶zÃ¼ldÃ¼</button>
              </form>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function StatCard({ label, value, detail }: { label: string; value: number | string; detail: string }) {
  return (
    <div className="card">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-surface-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-surface-900">{value}</p>
      <p className="mt-3 text-xs text-surface-500">{detail}</p>
    </div>
  );
}

async function RecentAdminActions() {
  const supabase = await createClient();
  const { data: logs } = await supabase
    .from('admin_audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(8);

  if (!logs || logs.length === 0) {
    return <p className="text-sm text-surface-500">HenÃ¼z admin iÅŸlemi kaydÄ± yok.</p>;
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
            {log.actor_id ? profileById.get(log.actor_id)?.full_name || log.actor_id : 'Sistem'} â†’{' '}
            {log.target_id ? profileById.get(log.target_id)?.full_name || log.target_id : 'Genel iÅŸlem'}
          </p>
        </div>
      ))}
    </div>
  );
}

