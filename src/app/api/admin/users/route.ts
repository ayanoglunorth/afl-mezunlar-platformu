import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdminManager, requirePlatformAdmin } from '@/lib/admin-auth';
import type { AdminPrivilege, Profile, UserRole } from '@/types/database';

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
  admin_privilege: AdminPrivilege | null;
  is_platform_admin: boolean;
  can_manage_admins: boolean;
  email: string | null;
  phone: string | null;
};

const DEMOTE_ROLES: UserRole[] = ['student', 'alumni'];

async function countRemainingAdmins(adminClient: ReturnType<typeof createAdminClient>, targetUserId: string) {
  const [{ data: legacyAdmins }, { data: privilegeAdmins }] = await Promise.all([
    adminClient.from('profiles').select('id').eq('role', 'admin'),
    adminClient.from('admin_privileges').select('user_id'),
  ]);

  const adminIds = new Set<string>();
  ((legacyAdmins || []) as Pick<Profile, 'id'>[]).forEach((admin) => adminIds.add(admin.id));
  ((privilegeAdmins || []) as Pick<AdminPrivilege, 'user_id'>[]).forEach((admin) => adminIds.add(admin.user_id));
  adminIds.delete(targetUserId);

  return adminIds.size;
}

async function countRemainingManagers(adminClient: ReturnType<typeof createAdminClient>, targetUserId: string) {
  const { data } = await adminClient
    .from('admin_privileges')
    .select('user_id')
    .eq('can_manage_admins', true);

  const managerIds = new Set(((data || []) as Pick<AdminPrivilege, 'user_id'>[]).map((row) => row.user_id));
  managerIds.delete(targetUserId);

  return managerIds.size;
}

async function writeAuditLog({
  actorId,
  targetId,
  action,
  metadata = {},
}: {
  actorId: string;
  targetId: string;
  action: string;
  metadata?: Record<string, unknown>;
}) {
  const adminClient = createAdminClient();
  await adminClient.from('admin_audit_logs').insert({
    actor_id: actorId,
    target_id: targetId,
    action,
    metadata,
  });
}

export async function GET(request: NextRequest) {
  const context = await requirePlatformAdmin();
  if (!context) {
    return NextResponse.json({ error: 'Yönetici yetkisi gerekli.' }, { status: 403 });
  }

  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get('q')?.trim().toLocaleLowerCase('tr-TR') || '';

  const adminClient = createAdminClient();
  const [{ data: profilesData }, { data: privilegesData }, authUsersResult, { data: logsData }, { data: contactsData }] = await Promise.all([
    adminClient
      .from('profiles')
      .select('id, full_name, role, student_number, university, department, graduation_year, is_profile_complete, created_at')
      .order('created_at', { ascending: false })
      .limit(1000),
    adminClient.from('admin_privileges').select('*'),
    adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    adminClient
      .from('admin_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20),
    adminClient.from('private_user_contacts').select('user_id, phone_e164'),
  ]);

  const privilegeByUserId = new Map(
    ((privilegesData || []) as AdminPrivilege[]).map((privilege) => [privilege.user_id, privilege]),
  );
  const emailByUserId = new Map(
    (authUsersResult.data?.users || []).map((user) => [user.id, user.email || null]),
  );
  const phoneByUserId = new Map(
    ((contactsData || []) as { user_id: string; phone_e164: string }[])
      .map((contact) => [contact.user_id, contact.phone_e164]),
  );

  const users = ((profilesData || []) as AdminUserRow[])
    .map((profile) => {
      const adminPrivilege = privilegeByUserId.get(profile.id) || null;
      return {
        ...profile,
        admin_privilege: adminPrivilege,
        is_platform_admin: profile.role === 'admin' || Boolean(adminPrivilege),
        can_manage_admins: Boolean(adminPrivilege?.can_manage_admins),
        email: emailByUserId.get(profile.id) || null,
        phone: phoneByUserId.get(profile.id) || null,
      };
    })
    .filter((user) => {
      if (!query) return true;
      return [
        user.full_name,
        user.email,
        user.phone,
        user.student_number,
        user.university,
        user.department,
        user.role,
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

  const adminClient = createAdminClient();
  const { data: targetProfile } = await adminClient
    .from('profiles')
    .select('id, full_name, role')
    .eq('id', targetUserId)
    .single();

  if (!targetProfile) {
    return NextResponse.json({ error: 'Kullanıcı bulunamadı.' }, { status: 404 });
  }

  if (action === 'grant_admin') {
    await adminClient.from('admin_privileges').upsert({
      user_id: targetUserId,
      can_manage_admins: false,
      granted_by: context.userId,
    });

    await writeAuditLog({
      actorId: context.userId,
      targetId: targetUserId,
      action: 'grant_admin',
    });

    return NextResponse.json({ success: true });
  }

  if (action === 'revoke_admin') {
    if (targetUserId === context.userId) {
      return NextResponse.json({ error: 'Kendi adminliğini kaldıramazsın.' }, { status: 400 });
    }

    if (targetProfile.role === 'admin' && (!demoteTo || !DEMOTE_ROLES.includes(demoteTo))) {
      return NextResponse.json({ error: 'Eski admin rolü için öğrenci veya mezun dönüş rolü gerekli.' }, { status: 400 });
    }

    const remainingAdmins = await countRemainingAdmins(adminClient, targetUserId);
    if (remainingAdmins < 1) {
      return NextResponse.json({ error: 'Son admin kaldırılamaz.' }, { status: 400 });
    }

    const remainingManagers = await countRemainingManagers(adminClient, targetUserId);
    const { data: targetPrivilege } = await adminClient
      .from('admin_privileges')
      .select('*')
      .eq('user_id', targetUserId)
      .maybeSingle();

    if ((targetPrivilege as AdminPrivilege | null)?.can_manage_admins && remainingManagers < 1) {
      return NextResponse.json({ error: 'Son admin yöneticisi kaldırılamaz.' }, { status: 400 });
    }

    await adminClient.from('admin_privileges').delete().eq('user_id', targetUserId);

    if (targetProfile.role === 'admin') {
      await adminClient.from('profiles').update({ role: demoteTo }).eq('id', targetUserId);
    }

    await writeAuditLog({
      actorId: context.userId,
      targetId: targetUserId,
      action: 'revoke_admin',
      metadata: { demoteTo: targetProfile.role === 'admin' ? demoteTo : null },
    });

    return NextResponse.json({ success: true });
  }

  if (action === 'grant_manager') {
    const { data: targetPrivilege } = await adminClient
      .from('admin_privileges')
      .select('*')
      .eq('user_id', targetUserId)
      .maybeSingle();

    if (targetProfile.role !== 'admin' && !targetPrivilege) {
      return NextResponse.json({ error: 'Admin yönetme yetkisi vermeden önce kullanıcı admin yapılmalı.' }, { status: 400 });
    }

    await adminClient.from('admin_privileges').upsert({
      user_id: targetUserId,
      can_manage_admins: true,
      granted_by: context.userId,
    });

    await writeAuditLog({
      actorId: context.userId,
      targetId: targetUserId,
      action: 'grant_manager',
    });

    return NextResponse.json({ success: true });
  }

  if (action === 'revoke_manager') {
    if (targetUserId === context.userId) {
      return NextResponse.json({ error: 'Kendi admin yönetme yetkini kaldıramazsın.' }, { status: 400 });
    }

    const remainingManagers = await countRemainingManagers(adminClient, targetUserId);
    if (remainingManagers < 1) {
      return NextResponse.json({ error: 'Son admin yöneticisi kaldırılamaz.' }, { status: 400 });
    }

    await adminClient
      .from('admin_privileges')
      .update({ can_manage_admins: false })
      .eq('user_id', targetUserId);

    await writeAuditLog({
      actorId: context.userId,
      targetId: targetUserId,
      action: 'revoke_manager',
    });

    return NextResponse.json({ success: true });
  }

  if (action === 'delete_user') {
    if (targetUserId === context.userId) {
      return NextResponse.json({ error: 'Kendi hesabını yönetim panelinden silemezsin.' }, { status: 400 });
    }

    const { data: targetPrivilege } = await adminClient
      .from('admin_privileges')
      .select('*')
      .eq('user_id', targetUserId)
      .maybeSingle();
    const typedPrivilege = (targetPrivilege || null) as AdminPrivilege | null;

    if (targetProfile.role === 'admin' || typedPrivilege) {
      const remainingAdmins = await countRemainingAdmins(adminClient, targetUserId);
      if (remainingAdmins < 1) {
        return NextResponse.json({ error: 'Son admin silinemez.' }, { status: 400 });
      }
    }

    if (typedPrivilege?.can_manage_admins) {
      const remainingManagers = await countRemainingManagers(adminClient, targetUserId);
      if (remainingManagers < 1) {
        return NextResponse.json({ error: 'Son admin yöneticisi silinemez.' }, { status: 400 });
      }
    }

    await writeAuditLog({
      actorId: context.userId,
      targetId: targetUserId,
      action: 'admin_deleted_user',
      metadata: {
        target_user_id: targetUserId,
        target_role: targetProfile.role,
        was_admin: targetProfile.role === 'admin' || Boolean(typedPrivilege),
        was_admin_manager: Boolean(typedPrivilege?.can_manage_admins),
      },
    });

    const { error } = await adminClient.auth.admin.deleteUser(targetUserId);
    if (error) {
      return NextResponse.json({ error: 'Kullanıcı silinemedi.' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 });
}
