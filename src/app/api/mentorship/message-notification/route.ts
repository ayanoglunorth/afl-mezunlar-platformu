import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

type NotificationBody = {
  messageId?: string;
};

function getString(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as NotificationBody;
  const messageId = getString(body.messageId);

  if (!messageId) {
    return Response.json({ error: 'messageId is required' }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const resendApiKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.EMAIL_FROM;

  if (!supabaseUrl || !serviceRoleKey || !resendApiKey || !emailFrom) {
    return Response.json({ skipped: true, reason: 'email environment is not configured' });
  }

  const userSupabase = await createClient();
  const { data: { user } } = await userSupabase.auth.getUser();
  if (!user) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }

  const supabase = createAdminClient();
  const { data: message, error: messageError } = await supabase
    .from('mentorship_messages')
    .select('*')
    .eq('id', messageId)
    .single();

  if (messageError || !message) {
    return Response.json({ error: 'message not found' }, { status: 404 });
  }

  if (message.is_read) {
    return Response.json({ skipped: true, reason: 'message already read' });
  }

  if (message.sender_id !== user.id) {
    return Response.json({ error: 'forbidden' }, { status: 403 });
  }

  const { data: conversation } = await supabase
    .from('mentorship_conversations')
    .select('*')
    .eq('id', message.conversation_id)
    .single();

  if (!conversation) {
    return Response.json({ error: 'conversation not found' }, { status: 404 });
  }

  const recipientId = conversation.student_id === message.sender_id
    ? conversation.mentor_id
    : conversation.student_id;

  const [{ data: sender }, { data: recipientUser }] = await Promise.all([
    supabase.from('profiles').select('full_name').eq('id', message.sender_id).single(),
    supabase.auth.admin.getUserById(recipientId),
  ]);

  const recipientEmail = recipientUser.user?.email;
  if (!recipientEmail) {
    return Response.json({ skipped: true, reason: 'recipient email not found' });
  }

  const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || 'http://localhost:3000';
  const siteUrl = rawSiteUrl.startsWith('http') ? rawSiteUrl : `https://${rawSiteUrl}`;
  const conversationUrl = `${siteUrl.replace(/\/$/, '')}/sohbet/${conversation.id}`;
  const senderName = sender?.full_name || 'AFL Mezun Platformu';
  const safeSenderName = escapeHtml(senderName);
  const preview = message.content.length > 140 ? `${message.content.slice(0, 140)}...` : message.content;
  const safePreview = escapeHtml(preview);

  const resendResponse = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: emailFrom,
      to: recipientEmail,
      subject: `${senderName} sana yeni bir mesaj gönderdi`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #172018;">
          <h2 style="margin: 0 0 12px;">Yeni mentorluk mesajın var</h2>
          <p style="margin: 0 0 12px;"><strong>${safeSenderName}</strong> sana AFL Mezun Platformu üzerinden mesaj gönderdi.</p>
          <p style="margin: 0 0 20px; color: #4f5d52;">${safePreview}</p>
          <a href="${conversationUrl}" style="display: inline-block; padding: 10px 14px; border-radius: 10px; background: #1f7a4d; color: white; text-decoration: none; font-weight: 700;">Sohbeti aç</a>
        </div>
      `,
    }),
  });

  if (!resendResponse.ok) {
    const errorText = await resendResponse.text();
    return Response.json({ error: errorText }, { status: 502 });
  }

  return Response.json({ sent: true });
}
