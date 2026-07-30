import { createClient } from '@/lib/supabase/server';
import { createAdminClientAsync } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';

type ConversationKind = 'social' | 'mentorship';

async function getParticipants(
  admin: Awaited<ReturnType<typeof createAdminClientAsync>>,
  kind: ConversationKind,
  conversationId: string,
) {
  if (kind === 'social') {
    const { data } = await admin
      .from('chat_rooms')
      .select('user_a, user_b')
      .eq('id', conversationId)
      .maybeSingle();
    return data ? [data.user_a as string, data.user_b as string] : null;
  }

  const { data } = await admin
    .from('mentorship_conversations')
    .select('student_id, mentor_id')
    .eq('id', conversationId)
    .maybeSingle();
  return data ? [data.student_id as string, data.mentor_id as string] : null;
}

export async function POST(request: Request) {
  try {
    const auth = await createClient();
    const { data: { user } } = await auth.auth.getUser();
    if (!user) return Response.json({ error: 'Oturum gerekli.' }, { status: 401 });

    const rateLimit = checkRateLimit(`chat-moderation:${user.id}:${getClientIp(request)}`, 15, 60_000);
    if (!rateLimit.allowed) {
      return Response.json({ error: 'Çok fazla işlem yapıldı. Lütfen biraz bekleyin.' }, { status: 429 });
    }

    const body = await request.json() as {
      action?: unknown;
      kind?: unknown;
      conversationId?: unknown;
      rating?: unknown;
      note?: unknown;
      messageIds?: unknown;
    };
    const action = body.action;
    const kind = body.kind;
    const conversationId = String(body.conversationId || '');
    const note = String(body.note || '').trim().slice(0, 2000) || null;
    if ((kind !== 'social' && kind !== 'mentorship') || !/^[0-9a-f-]{36}$/i.test(conversationId)) {
      return Response.json({ error: 'Sohbet bilgisi geçersiz.' }, { status: 400 });
    }

    const admin = await createAdminClientAsync();
    const participants = await getParticipants(admin, kind, conversationId);
    if (!participants?.includes(user.id)) {
      return Response.json({ error: 'Bu sohbet için işlem yetkiniz yok.' }, { status: 403 });
    }
    const reviewedUserId = participants.find((id) => id !== user.id);
    if (!reviewedUserId) return Response.json({ error: 'Karşı taraf bulunamadı.' }, { status: 400 });

    if (action === 'review') {
      const rating = Number(body.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return Response.json({ error: 'Puan 1 ile 5 arasında olmalı.' }, { status: 400 });
      }

      const { error } = await admin.from('conversation_reviews').upsert({
        reviewer_id: user.id,
        reviewed_user_id: reviewedUserId,
        conversation_kind: kind,
        conversation_id: conversationId,
        rating,
        note,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'reviewer_id,conversation_kind,conversation_id' });
      if (error) return Response.json({ error: 'Değerlendirme kaydedilemedi.' }, { status: 500 });
      return Response.json({ success: true });
    }

    if (action === 'report') {
      const messageIds = Array.isArray(body.messageIds)
        ? Array.from(new Set(body.messageIds.map(String))).filter((id) => /^[0-9a-f-]{36}$/i.test(id)).slice(0, 20)
        : [];
      if (messageIds.length === 0) {
        return Response.json({ error: 'En az bir mesaj seçin.' }, { status: 400 });
      }

      const table = kind === 'social' ? 'messages' : 'mentorship_messages';
      const conversationColumn = kind === 'social' ? 'room_id' : 'conversation_id';
      const { data: messages, error: messagesError } = await admin
        .from(table)
        .select('id, sender_id, content, created_at')
        .eq(conversationColumn, conversationId)
        .in('id', messageIds);
      if (
        messagesError
        || !messages
        || messages.length !== messageIds.length
        || messages.some((message: { sender_id: string }) => message.sender_id !== reviewedUserId)
      ) {
        return Response.json({ error: 'Seçilen mesajlardan biri şikâyet için uygun değil.' }, { status: 400 });
      }

      const { data: report, error: reportError } = await admin.from('message_reports').insert({
        reporter_id: user.id,
        reported_user_id: reviewedUserId,
        conversation_kind: kind,
        conversation_id: conversationId,
        note,
      }).select('id').single();
      if (reportError || !report) {
        return Response.json({ error: 'Şikâyet oluşturulamadı.' }, { status: 500 });
      }

      const { error: snapshotError } = await admin.from('reported_messages').insert(
        messages.map((message: { id: string; sender_id: string; content: string; created_at: string }) => ({
          report_id: report.id,
          message_id: message.id,
          sender_id: message.sender_id,
          content_snapshot: message.content,
          message_created_at: message.created_at,
        })),
      );
      if (snapshotError) {
        await admin.from('message_reports').delete().eq('id', report.id);
        return Response.json({ error: 'Mesaj kanıtları kaydedilemedi.' }, { status: 500 });
      }

      return Response.json({ success: true });
    }

    return Response.json({ error: 'İşlem türü geçersiz.' }, { status: 400 });
  } catch (error) {
    console.error('Chat moderation error:', error instanceof Error ? error.message : error);
    return Response.json({ error: 'İşlem tamamlanamadı.' }, { status: 500 });
  }
}
