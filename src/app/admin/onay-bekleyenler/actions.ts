'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function approveAlumni(userId: string) {
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthorized');
  
  const { data: adminCheck } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
    
  if (adminCheck?.role !== 'admin') {
    throw new Error('Yetkisiz işlem');
  }

  const adminClient = createAdminClient();
  const { error } = await adminClient
    .from('profiles')
    .update({ is_verified: true })
    .eq('id', userId);
    
  if (error) {
    throw new Error('Onay işlemi sırasında bir hata oluştu');
  }
  
  await adminClient.from('admin_audit_logs').insert({
    action: 'approved_pending_alumni',
    actor_id: user.id,
    target_id: userId,
    metadata: {},
  });

  revalidatePath('/admin/onay-bekleyenler');
  revalidatePath('/admin');
  return { success: true };
}
