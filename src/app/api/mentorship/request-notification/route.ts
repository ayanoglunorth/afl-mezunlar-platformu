import { createAdminClientAsync } from '@/lib/supabase/admin';
import { sendEmail } from '@/lib/ses';
import { mentorshipRequestReceivedHtml } from '@/lib/email-templates';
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

    if (!checkRateLimit(`mentorship-request-mail:${user.id}`, 5, 60_000).allowed) {
      return Response.json({ error: 'Too many attempts.' }, { status: 429 });
    }

    const { mentorId } = await request.json() as { mentorId?: string };
    if (!mentorId) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Mail text comes from the database, so a caller cannot send arbitrary content.
    const [{ data: pending }, { data: self }] = await Promise.all([
      session.from('mentorship_requests').select('request_message')
        .eq('student_id', user.id).eq('mentor_id', mentorId).eq('status', 'pending').maybeSingle(),
      session.from('profiles').select('full_name').eq('id', user.id).single(),
    ]);
    if (!pending) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const requestMessage = pending.request_message;
    const finalStudentName = self?.full_name || 'Bir öğrenci';

    const supabase = await createAdminClientAsync();

    const [{ data: mentor }, { data: mentorProfile }] = await Promise.all([
      supabase.auth.admin.getUserById(mentorId),
      supabase.from('profiles').select('full_name').eq('id', mentorId).single(),
    ]);

    const email = mentor.user?.email;
    if (!email) {
      return Response.json({ error: 'Mentor email not found' }, { status: 404 });
    }

    const mentorName = mentorProfile?.full_name || 'Mentor';
    const dashboardUrl = `${siteUrl()}/eslesmeler`;

    const html = mentorshipRequestReceivedHtml(mentorName, finalStudentName, requestMessage, dashboardUrl);
    const result = await sendEmail({
      to: email,
      subject: 'AFL Mezun Platformu: Yeni mentorluk isteği',
      html,
    });

    if (!result.success) {
      console.error('Failed to send request notification:', result.error);
      return Response.json({ error: 'Email send failed' }, { status: 502 });
    }

    return Response.json({ sent: true, messageId: result.messageId });
  } catch (err) {
    console.error('Request notification error:', err);
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}
