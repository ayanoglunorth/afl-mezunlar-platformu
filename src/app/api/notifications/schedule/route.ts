import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

const DELAY_MS = 2 * 60 * 1000;

type NotificationKind = 'social_message' | 'mentorship_message' | 'social_request' | 'mentorship_request';

type NotificationSource = {
  recipientId: string;
  senderName: string;
  subject: string;
  preview: string;
  href: string;
};

function isNotificationKind(value: unknown): value is NotificationKind {
  return value === 'social_message'
    || value === 'mentorship_message'
    || value === 'social_request'
    || value === 'mentorship_request';
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSiteUrl() {
  const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || 'http://localhost:3000';
  return rawSiteUrl.startsWith('http') ? rawSiteUrl.replace(/\/$/, '') : `https://${rawSiteUrl}`;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as { kind?: unknown; sourceId?: unknown };
  if (!isNotificationKind(body.kind) || typeof body.sourceId !== 'string') {
    return Response.json({ error: 'kind and sourceId are required' }, { status: 400 });
  }

  const userSupabase = await createClient();
  const { data: { user } } = await userSupabase.auth.getUser();
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });

  // Message email jobs are created in the same database transaction as the
  // message INSERT. The browser request is retained for backward compatibility.
  if (body.kind === 'social_message' || body.kind === 'mentorship_message') {
    return Response.json({ queued: true });
  }

  const supabase = createAdminClient();
  const { data: existing } = await supabase
    .from('message_email_notifications')
    .select('id, resend_email_id')
    .eq('source_kind', body.kind)
    .eq('source_id', body.sourceId)
    .maybeSingle();

  if (existing) return Response.json({ scheduled: true, id: existing.resend_email_id });

  let source: NotificationSource | null = null;

  if ((body.kind as NotificationKind) === 'social_message') {
    const { data: message } = await supabase.from('messages').select('*').eq('id', body.sourceId).maybeSingle();
    if (!message || message.sender_id !== user.id || message.is_read) return Response.json({ skipped: true });

    const [{ data: room }, { data: sender }] = await Promise.all([
      supabase.from('chat_rooms').select('id, user_a, user_b').eq('id', message.room_id).maybeSingle(),
      supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
    ]);

    if (!room) return Response.json({ error: 'chat room not found' }, { status: 404 });

    source = {
      recipientId: room.user_a === user.id ? room.user_b : room.user_a,
      senderName: sender?.full_name || 'AFL Mezun Platformu',
      subject: 'Sana yeni bir mesaj gonderildi',
      preview: message.content,
      href: `/sohbet/genel/${room.id}`,
    };
  } else if ((body.kind as NotificationKind) === 'mentorship_message') {
    const { data: message } = await supabase.from('mentorship_messages').select('*').eq('id', body.sourceId).maybeSingle();
    if (!message || message.sender_id !== user.id || message.is_read) return Response.json({ skipped: true });

    const [{ data: conversation }, { data: sender }] = await Promise.all([
      supabase.from('mentorship_conversations').select('id, student_id, mentor_id').eq('id', message.conversation_id).maybeSingle(),
      supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
    ]);

    if (!conversation) return Response.json({ error: 'conversation not found' }, { status: 404 });

    source = {
      recipientId: conversation.student_id === user.id ? conversation.mentor_id : conversation.student_id,
      senderName: sender?.full_name || 'AFL Mezun Platformu',
      subject: 'Sana yeni bir mentorluk mesaji gonderildi',
      preview: message.content,
      href: `/sohbet/${conversation.id}`,
    };
  } else if (body.kind === 'social_request') {
    const { data: match } = await supabase.from('matches').select('*').eq('id', body.sourceId).maybeSingle();
    if (!match || match.requested_by !== user.id || match.status !== 'pending') return Response.json({ skipped: true });

    const { data: sender } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle();
    const preview = match.match_reasons.find((reason: string) => reason.startsWith('Mesaj:'))?.replace(/^Mesaj:\s*/, '').trim()
      || `${sender?.full_name || 'Bir kullanici'} seninle iletisime gecmek istiyor.`;

    source = {
      recipientId: match.user_a === user.id ? match.user_b : match.user_a,
      senderName: sender?.full_name || 'AFL Mezun Platformu',
      subject: 'Sana yeni bir mesaj istegi gonderildi',
      preview,
      href: '/mesajlar',
    };
  } else {
    const { data: mentorshipRequest } = await supabase.from('mentorship_requests').select('*').eq('id', body.sourceId).maybeSingle();
    if (!mentorshipRequest || mentorshipRequest.student_id !== user.id || mentorshipRequest.status !== 'pending') {
      return Response.json({ skipped: true });
    }

    const { data: sender } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle();
    source = {
      recipientId: mentorshipRequest.mentor_id,
      senderName: sender?.full_name || 'AFL Mezun Platformu',
      subject: 'Sana yeni bir mentorluk istegi gonderildi',
      preview: mentorshipRequest.request_message,
      href: '/eslesmeler',
    };
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.EMAIL_FROM;
  if (!source || !resendApiKey || !emailFrom) {
    console.warn('Notification scheduling skipped because email environment is missing.', {
      kind: body.kind,
      hasSource: Boolean(source),
      hasResendApiKey: Boolean(resendApiKey),
      hasEmailFrom: Boolean(emailFrom),
    });
    return Response.json({ skipped: true, reason: 'email environment is not configured' });
  }

  const { data: recipientUser } = await supabase.auth.admin.getUserById(source.recipientId);
  if (!recipientUser.user?.email) return Response.json({ skipped: true, reason: 'recipient email not found' });

  const scheduledFor = new Date(Date.now() + DELAY_MS).toISOString();
  const preview = source.preview.length > 140 ? `${source.preview.slice(0, 140)}...` : source.preview;
  const resendResponse = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `afl-notification-${body.kind}-${body.sourceId}`,
    },
    body: JSON.stringify({
      from: emailFrom,
      to: recipientUser.user.email,
      subject: `${source.senderName}: ${source.subject}`,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#172018"><h2 style="margin:0 0 12px">${escapeHtml(source.subject)}</h2><p style="margin:0 0 12px"><strong>${escapeHtml(source.senderName)}</strong></p><p style="margin:0 0 20px;color:#4f5d52">${escapeHtml(preview)}</p><a href="${getSiteUrl()}${source.href}" style="display:inline-block;padding:10px 14px;border-radius:10px;background:#1f7a4d;color:white;text-decoration:none;font-weight:700">Goruntule</a></div>`,
      scheduled_at: scheduledFor,
    }),
  });

  if (!resendResponse.ok) return Response.json({ error: await resendResponse.text() }, { status: 502 });

  const resendData = await resendResponse.json() as { id?: string };
  if (!resendData.id) return Response.json({ error: 'email provider did not return an id' }, { status: 502 });

  const { error } = await supabase.from('message_email_notifications').insert({
    source_kind: body.kind,
    source_id: body.sourceId,
    recipient_id: source.recipientId,
    resend_email_id: resendData.id,
    scheduled_for: scheduledFor,
  });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  return Response.json({ scheduled: true, id: resendData.id });
}
