import 'server-only';

import { createClient } from '@/lib/supabase/server';
import { createAdminClientAsync } from '@/lib/supabase/admin';
import type { AdminPrivilege, Profile } from '@/types/database';

export type AdminContext = {
  userId: string;
  profile: Pick<Profile, 'id' | 'full_name' | 'role'>;
  privilege: AdminPrivilege | null;
  isPlatformAdmin: boolean;
  canManageAdmins: boolean;
};

export async function getAdminContext(): Promise<AdminContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const adminClient = await createAdminClientAsync();
  const [{ data: profile }, { data: privilege }] = await Promise.all([
    adminClient
      .from('profiles')
      .select('id, full_name, role')
      .eq('id', user.id)
      .single(),
    adminClient
      .from('admin_privileges')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle(),
  ]);

  if (!profile) return null;

  const typedPrivilege = (privilege || null) as AdminPrivilege | null;
  const isPlatformAdmin = profile.role === 'admin' || Boolean(typedPrivilege);

  return {
    userId: user.id,
    profile: profile as Pick<Profile, 'id' | 'full_name' | 'role'>,
    privilege: typedPrivilege,
    isPlatformAdmin,
    canManageAdmins: Boolean(typedPrivilege?.can_manage_admins),
  };
}

export async function requirePlatformAdmin() {
  const context = await getAdminContext();
  if (!context?.isPlatformAdmin) return null;
  return context;
}

export async function requireAdminManager() {
  const context = await getAdminContext();
  if (!context?.isPlatformAdmin || !context.canManageAdmins) return null;
  return context;
}
