import { createAdminClientAsync } from '@/lib/supabase/admin';
import { sendEmail } from '@/lib/ses';
import { mentorshipRequestAcceptedHtml } from '@/lib/email-templates';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

function siteUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL || 'https://aflmezunlar.org';
  return value.replace(/\/$/, '');
}

export async function POST(request: Request) {
  try {
    const session = await createClient();
    const { data: { user } } = await session.auth.getUser();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    if (!checkRateLimit(`mentorship-accept-mail:${user.id}`, 5, 60_000).allowed) {
      return Response.json({ error: 'Too many attempts.' }, { status: 429 });
    }

    const { conversationId } = await request.json() as { conversationId?: string };
    if (!conversationId) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Only the mentor of this conversation may notify its student.
    const [{ data: conversation }, { data: self }] = await Promise.all([
      session.from('mentorship_conversations').select('student_id')
        .eq('id', conversationId).eq('mentor_id', user.id).maybeSingle(),
      session.from('profiles').select('full_name').eq('id', user.id).single(),
    ]);
    if (!conversation) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const studentId = conversation.student_id;
    const finalMentorName = self?.full_name || 'Bir mentor';

    const supabase = await createAdminClientAsync();

    const [{ data: student }, { data: studentProfile }] = await Promise.all([
      supabase.auth.admin.getUserById(studentId),
      supabase.from('profiles').select('full_name').eq('id', studentId).single(),
    ]);

    const email = student.user?.email;
    if (!email) {
      return Response.json({ error: 'Student email not found' }, { status: 404 });
    }

    const studentName = studentProfile?.full_name || 'Öğrenci';
    const chatUrl = `${siteUrl()}/sohbet/${conversationId}`;

    const html = mentorshipRequestAcceptedHtml(studentName, finalMentorName, chatUrl);
    const result = await sendEmail({
      to: email,
      subject: 'AFL Mezun Platformu: Mentorluk isteğin kabul edildi!',
      html,
    });

    if (!result.success) {
      console.error('Failed to send accept notification:', result.error);
      return Response.json({ error: 'Email send failed' }, { status: 502 });
    }

    return Response.json({ sent: true, messageId: result.messageId });
  } catch (err) {
    console.error('Accept notification error:', err);
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}
