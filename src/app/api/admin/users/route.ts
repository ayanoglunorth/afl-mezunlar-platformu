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

export async function GET(request: NextRequest) {
  const context = await requirePlatformAdmin();
  if (!context) {
    return NextResponse.json({ error: 'Yönetici yetkisi gerekli.' }, { status: 403 });
  }

  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get('q')?.trim().toLocaleLowerCase('tr-TR') || '';

  const supabase = await createClient();
  const [{ data: profilesWithReviewData, error: profilesWithReviewError }, { data: privilegesData }, { data: logsData }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, role, student_number, university, department, graduation_year, is_profile_complete, registration_review_reason, registration_registry_entry_id, created_at')
      .order('created_at', { ascending: false })
      .limit(1000),
    supabase.from('admin_privileges').select('*'),
    supabase
      .from('admin_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20),
  ]);
  let profilesData = (profilesWithReviewData || null) as AdminUserRow[] | null;

  if (profilesWithReviewError) {
    const { data: fallbackProfilesData } = await supabase
      .from('profiles')
      .select('id, full_name, role, student_number, university, department, graduation_year, is_profile_complete, created_at')
      .order('created_at', { ascending: false })
      .limit(1000);
    profilesData = (fallbackProfilesData || null) as AdminUserRow[] | null;
  }

  const privilegeByUserId = new Map(
    ((privilegesData || []) as AdminPrivilege[]).map((privilege) => [privilege.user_id, privilege]),
  );

  const users = ((profilesData || []) as AdminUserRow[])
    .map((profile) => {
      const adminPrivilege = privilegeByUserId.get(profile.id) || null;
      return {
        ...profile,
        admin_privilege: adminPrivilege,
        is_platform_admin: profile.role === 'admin' || Boolean(adminPrivilege),
        can_manage_admins: Boolean(adminPrivilege?.can_manage_admins),
        email: null,
      };
    })
    .filter((user) => {
      if (!query) return true;
      return [
        user.full_name,
        user.email,
        user.student_number,
        user.university,
        user.department,
        user.role,
        user.registration_review_reason,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLocaleLowerCase('tr-TR').includes(query));
    });

  return NextResponse.json({
    users,
    auditLogs: logsData || [],
    currentUserId: context.userId,
    canManageAdmins: context.canManageAdmins,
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
