'use server';

import { createAdminClientAsync } from '@/lib/supabase/admin';
import { requirePlatformAdmin } from '@/lib/admin-auth';
import { revalidatePath } from 'next/cache';

export async function approveAlumni(userId: string) {
  const context = await requirePlatformAdmin();
  if (!context) {
    throw new Error('Yetkisiz işlem');
  }

  const adminClient = await createAdminClientAsync();
  const { error } = await adminClient
    .from('profiles')
    .update({ is_verified: true })
    .eq('id', userId);
    
  if (error) {
    throw new Error('Onay işlemi sırasında bir hata oluştu');
  }
  
  await adminClient.from('admin_audit_logs').insert({
    action: 'approved_pending_alumni',
    actor_id: context.userId,
    target_id: userId,
    metadata: {},
  });

  revalidatePath('/admin/onay-bekleyenler');
  revalidatePath('/admin');
  return { success: true };
}
