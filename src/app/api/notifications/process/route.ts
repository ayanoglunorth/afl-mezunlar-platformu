import { createAdminClientAsync } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Job = {
  id: string;
  recipient_id: string;
  conversation_kind: 'social' | 'mentorship';
  conversation_id: string;
  attempt_count: number;
};

function siteUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL || 'https://aflmezunlar.org';
  return value.replace(/\/$/, '');
}

function hasServiceRoleKey() {
  return Boolean(process.env['SUPABASE_SERVICE_ROLE_KEY']);
}

export async function POST(request: Request) {
  const secret = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!process.env.NOTIFICATION_CRON_SECRET || secret !== process.env.NOTIFICATION_CRON_SECRET) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.EMAIL_FROM;
  if (!resendApiKey || !emailFrom) return Response.json({ error: 'email is not configured' }, { status: 503 });
  if (!hasServiceRoleKey()) return Response.json({ error: 'notification worker is not configured' }, { status: 503 });

  const supabase = await createAdminClientAsync();
  const { data: jobs, error } = await supabase.rpc('claim_due_notification_jobs', { p_limit: 25 });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  let sent = 0;
  for (const job of (jobs || []) as Job[]) {
    const table = job.conversation_kind === 'social' ? 'messages' : 'mentorship_messages';
    const foreignKey = job.conversation_kind === 'social' ? 'room_id' : 'conversation_id';
    const [{ data: recipient }, { data: unread }] = await Promise.all([
      supabase.auth.admin.getUserById(job.recipient_id),
      supabase.from(table).select('id, content, sender_id').eq(foreignKey, job.conversation_id).eq('is_read', false).neq('sender_id', job.recipient_id).order('created_at', { ascending: false }).limit(5),
    ]);
    if (!unread?.length) {
      await supabase.from('notification_jobs').update({ status: 'cancelled', cancelled_at: new Date().toISOString() }).eq('id', job.id);
      continue;
    }
    const email = recipient.user?.email;
    if (!email) {
      await supabase.from('notification_jobs').update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
        last_error: 'Recipient email is missing.',
      }).eq('id', job.id).eq('status', 'processing');
      continue;
    }
    const href = job.conversation_kind === 'social' ? `/sohbet/genel/${job.conversation_id}` : `/sohbet/${job.conversation_id}`;
    const text = unread[0].content.length > 160 ? `${unread[0].content.slice(0, 160)}...` : unread[0].content;
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `afl-unread-${job.id}` },
      body: JSON.stringify({ from: emailFrom, to: email, subject: 'AFL Mezun Platformu: yeni mesajların var', html: `<p>${unread.length > 1 ? `${unread.length}+` : 'Yeni'} okunmamış mesajın var.</p><p>${text.replace(/[<>&]/g, '')}</p><p><a href="${siteUrl()}${href}">Sohbeti aç</a></p>` }),
    });
    if (response.ok) {
      await supabase.from('notification_jobs').update({
        status: 'sent',
        sent_at: new Date().toISOString(),
        locked_at: null,
        last_error: null,
      }).eq('id', job.id).eq('status', 'processing');
      sent += 1;
    } else {
      const retryMinutes = Math.min(60, Math.max(5, 2 ** Math.min(job.attempt_count, 5)));
      await supabase.from('notification_jobs').update({
        status: 'failed',
        locked_at: null,
        scheduled_for: new Date(Date.now() + retryMinutes * 60_000).toISOString(),
        last_error: (await response.text()).slice(0, 2000),
      }).eq('id', job.id).eq('status', 'processing');
    }
  }
  return Response.json({ processed: jobs?.length || 0, sent });
}
