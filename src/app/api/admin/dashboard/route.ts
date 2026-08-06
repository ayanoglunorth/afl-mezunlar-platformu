import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requirePlatformAdmin } from '@/lib/admin-auth';
import type { AdminAuditLog, Profile } from '@/types/database';

function isMissingRpcError(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message?.toLowerCase() || '';
  return error.code === 'PGRST202' || error.code === '42883' || message.includes('could not find the function');
}

export async function GET() {
  const supabase = await createClient();
  // Geçici olarak RPC'yi devre dışı bırakıyoruz çünkü eski sürümde 60 limiti var.
  // JS fallback kodu çalışacak ve 5000 kullanıcı getirecek.
  const { data, error } = await supabase.rpc('admin_get_dashboard_snapshot_v2' as any);

  if (!error && data) {
    return NextResponse.json(data);
  }

  if (error && !isMissingRpcError(error)) {
    const status = error.code === '42501' ? 403 : 500;
    const message = status === 403 ? 'Yönetici yetkisi gerekli.' : 'Dashboard verileri alınamadı.';
    return NextResponse.json(
      { error: message, detail: process.env.NODE_ENV !== 'production' ? error.message : undefined },
      { status },
    );
  }

  const context = await requirePlatformAdmin();
  if (!context) {
    return NextResponse.json({ error: 'Yönetici yetkisi gerekli.' }, { status: 403 });
  }

  const [
    { count: totalUsers },
    { count: students },
    { count: alumni },
    { count: teachers },
    { data: registryCount },
    { count: pendingAlumni },
    { data: mentorshipStatsData },
    { count: totalThreads },
    { count: privilegeAdmins },
    { count: activeSocialMatches },
    { count: pendingSocialMatches },
    { data: verifiedEmailsCount },
    { count: openForumReports },
    { data: recentAdminActions },
    { data: dashboardFeedbacks },
    { data: directoryUsers },
    { data: registryEntries },
    { count: exactPendingMentorshipRequests },
  ] = await Promise.all([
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
    supabase.from('admin_audit_logs').select('id, actor_id, target_id, action, created_at').order('created_at', { ascending: false }).limit(8),
    supabase.from('dashboard_feedback').select('id, sender_name, sender_email, sender_role, message, status, created_at').order('created_at', { ascending: false }).limit(12),
    supabase.from('profiles').select('id, full_name, role, student_number, university, department, graduation_year, registration_review_reason, registration_registry_entry_id').order('full_name', { ascending: true }).limit(5000),
    supabase.rpc('admin_list_alumni_registry', { p_limit: 5000 }),
    supabase.from('mentorship_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ]);

  const logs = (recentAdminActions || []) as Pick<AdminAuditLog, 'id' | 'actor_id' | 'target_id' | 'action' | 'created_at'>[];
  const logProfileIds = Array.from(new Set(logs.flatMap((log) => [log.actor_id, log.target_id]).filter(Boolean))) as string[];
  const { data: logProfiles } = logProfileIds.length
    ? await supabase.from('profiles').select('id, full_name').in('id', logProfileIds)
    : { data: [] };
  const profileById = new Map(((logProfiles || []) as Pick<Profile, 'id' | 'full_name'>[]).map((profile) => [profile.id, profile.full_name]));
  const mentorshipStats = Array.isArray(mentorshipStatsData) ? mentorshipStatsData[0] : null;

  return NextResponse.json({
    totalUsers: totalUsers ?? 0,
    students: students ?? 0,
    alumni: alumni ?? 0,
    teachers: teachers ?? 0,
    registryCount: Number(registryCount ?? 0),
    claimedRegistryCount: 0,
    pendingAlumni: pendingAlumni ?? 0,
    activeMentorships: Number(mentorshipStats?.active_conversation_count ?? 0),
    totalMentorshipRequests: exactPendingMentorshipRequests ?? 0,
    totalThreads: totalThreads ?? 0,
    privilegeAdmins: privilegeAdmins ?? 0,
    activeSocialMatches: activeSocialMatches ?? 0,
    pendingSocialMatches: pendingSocialMatches ?? 0,
    verifiedEmailsCount: Number(verifiedEmailsCount ?? 0),
    openForumReports: openForumReports ?? 0,
    directoryUsers: directoryUsers || [],
    registryEntries: registryEntries || [],
    recentAdminActions: logs.map((log) => ({
      ...log,
      actor_name: log.actor_id ? profileById.get(log.actor_id) || null : null,
      target_name: log.target_id ? profileById.get(log.target_id) || null : null,
    })),
    dashboardFeedbacks: dashboardFeedbacks || [],
    conversationReviews: [],
    messageReports: [],
    archivedForumContent: [],
    forumReports: [],
  });
}
