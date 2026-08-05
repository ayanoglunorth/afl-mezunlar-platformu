import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireAdminManager, requirePlatformAdmin } from '@/lib/admin-auth';
import type { AdminPrivilege, Profile, RegistrationReviewReason, UserRole } from '@/types/database';

type AdminAction = 'grant_admin' | 'revoke_admin' | 'grant_manager' | 'revoke_manager' | 'delete_user';

type AdminUserRow = Pick<
  Profile,
  | 'id'
  | 'full_name'
  | 'role'
  | 'student_number'
  | 'university'
  | 'department'
  | 'graduation_year'
  | 'is_profile_complete'
  | 'created_at'
> & {
  registration_review_reason?: RegistrationReviewReason | null;
  registration_registry_entry_id?: number | null;
  admin_privilege: AdminPrivilege | null;
  is_platform_admin: boolean;
  can_manage_admins: boolean;
  email: string | null;
};

const PRIVILEGE_ACTIONS = new Set<string>(['grant_admin', 'revoke_admin', 'grant_manager', 'revoke_manager']);

function readBoundedInteger(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(Math.trunc(parsed), min), max);
}

function isMissingRpcError(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message?.toLowerCase() || '';
  return error.code === 'PGRST202' || error.code === '42883' || message.includes('could not find the function');
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get('q')?.trim().toLocaleLowerCase('tr-TR') || '';
  const limit = readBoundedInteger(searchParams.get('limit'), 75, 1, 150);
  const offset = readBoundedInteger(searchParams.get('offset'), 0, 0, 10000);

  const supabase = await createClient();
  const { data: snapshotData, error: snapshotError } = await supabase.rpc('admin_get_users_snapshot', {
    p_query: query,
    p_limit: limit,
    p_offset: offset,
  });

  if (!snapshotError && snapshotData) {
    return NextResponse.json(snapshotData);
  }

  if (snapshotError && !isMissingRpcError(snapshotError)) {
    const status = snapshotError.code === '42501' ? 403 : 500;
    return NextResponse.json({ error: status === 403 ? 'Yönetici yetkisi gerekli.' : 'Kullanıcılar alınamadı.' }, { status });
  }

  const context = await requirePlatformAdmin();
  if (!context) {
    return NextResponse.json({ error: 'Yönetici yetkisi gerekli.' }, { status: 403 });
  }

  const profilesQuery = supabase
    .from('profiles')
    .select('id, full_name, role, student_number, university, department, graduation_year, is_profile_complete, registration_review_reason, registration_registry_entry_id, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (query) {
    profilesQuery.or([
      `full_name.ilike.%${query}%`,
      `student_number.ilike.%${query}%`,
      `university.ilike.%${query}%`,
      `department.ilike.%${query}%`,
    ].join(','));
  }

  const [
    { data: profilesData, count: totalCount },
    { data: privilegesData },
    { data: logsData },
    { count: legacyAdminCount },
  ] = await Promise.all([
    profilesQuery,
    supabase.from('admin_privileges').select('*'),
    supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(20),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'admin'),
  ]);

  const privilegeByUserId = new Map(
    ((privilegesData || []) as AdminPrivilege[]).map((privilege) => [privilege.user_id, privilege]),
  );

  const users = ((profilesData || []) as AdminUserRow[]).map((profile) => {
    const adminPrivilege = privilegeByUserId.get(profile.id) || null;
    return {
      ...profile,
      admin_privilege: adminPrivilege,
      is_platform_admin: profile.role === 'admin' || Boolean(adminPrivilege),
      can_manage_admins: Boolean(adminPrivilege?.can_manage_admins),
      email: null,
    };
  });

  const nextOffset = offset + users.length;

  return NextResponse.json({
    users,
    auditLogs: logsData || [],
    currentUserId: context.userId,
    canManageAdmins: context.canManageAdmins,
    totalCount: totalCount ?? nextOffset,
    adminCount: Math.max(legacyAdminCount ?? 0, privilegeByUserId.size),
    adminManagerCount: ((privilegesData || []) as AdminPrivilege[]).filter((privilege) => privilege.can_manage_admins).length,
    hasMore: nextOffset < (totalCount ?? nextOffset),
    nextOffset,
  });
}

export async function PATCH(request: NextRequest) {
  const context = await requireAdminManager();
  if (!context) {
    return NextResponse.json({ error: 'Admin yönetme yetkisi gerekli.' }, { status: 403 });
  }

  const body = await request.json();
  const action = body.action as AdminAction;
  const targetUserId = String(body.targetUserId || '');
  const demoteTo = body.demoteTo as UserRole | undefined;

  if (!targetUserId || !action) {
    return NextResponse.json({ error: 'Eksik istek.' }, { status: 400 });
  }

  const supabase = await createClient();

  if (PRIVILEGE_ACTIONS.has(action)) {
    const { data, error } = await supabase.rpc('admin_manage_privilege', {
      p_action: action,
      p_target_user_id: targetUserId,
      p_demote_to: demoteTo || null,
    });

    if (error) {
      console.error('Admin privilege RPC failed:', error.message);
      return NextResponse.json({ error: 'İşlem tamamlanamadı.' }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: 'İşlem güvenlik kuralları nedeniyle uygulanamadı.' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  }

  if (action === 'delete_user') {
    const { data, error } = await supabase.rpc('admin_delete_platform_user', {
      p_user_id: targetUserId,
    });

    if (error) {
      console.error('Admin delete user RPC failed:', error.message);
      return NextResponse.json({ error: 'Kullanıcı silinemedi.' }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: 'Kullanıcı güvenlik kuralları nedeniyle silinemedi.' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 });
}
