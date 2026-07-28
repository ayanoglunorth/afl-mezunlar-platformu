import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as { sourceIds?: unknown };
  const sourceIds = Array.isArray(body.sourceIds) ? body.sourceIds.filter((id): id is string => typeof id === 'string') : [];
  if (sourceIds.length === 0) return Response.json({ cancelled: 0 });

  const userSupabase = await createClient();
  const { data: { user } } = await userSupabase.auth.getUser();
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });

  const supabase = createAdminClient();
  const { data: notifications } = await supabase
    .from('message_email_notifications')
    .select('id, resend_email_id')
    .eq('recipient_id', user.id)
    .is('cancelled_at', null)
    .in('source_id', sourceIds);

  const activeNotifications = notifications || [];
  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey) {
    await Promise.all(activeNotifications.map(async (notification) => {
      await fetch(`https://api.resend.com/emails/${notification.resend_email_id}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendApiKey}` },
      });
    }));
  }

  if (activeNotifications.length > 0) {
    await supabase
      .from('message_email_notifications')
      .update({ cancelled_at: new Date().toISOString() })
      .in('id', activeNotifications.map((notification) => notification.id));
  }

  return Response.json({ cancelled: activeNotifications.length });
}
