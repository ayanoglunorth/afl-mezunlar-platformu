import { createAdminClientAsync } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return Response.json({ error: 'Oturum bulunamadı.' }, { status: 401 });
    }

    const payload = (await request.json().catch(() => null)) as { message?: unknown } | null;
    const message = typeof payload?.message === 'string' ? payload.message.trim() : '';

    if (message.length < 8) {
      return Response.json({ error: 'Mesaj biraz daha açıklayıcı olmalı.' }, { status: 400 });
    }

    if (message.length > 1200) {
      return Response.json({ error: 'Mesaj 1200 karakterden kısa olmalı.' }, { status: 400 });
    }

    const admin = await createAdminClientAsync();
    const { data: profile, error: profileError } = await admin
      .from('profiles')
      .select('full_name, role')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError || !profile) {
      console.error('Dashboard feedback profile lookup failed:', profileError?.message || user.id);
      return Response.json({ error: 'Mesaj iletilemedi.' }, { status: 500 });
    }

    const { error } = await admin.from('dashboard_feedback').insert({
      user_id: user.id,
      sender_name: profile.full_name || null,
      sender_email: user.email || null,
      sender_role: profile.role || null,
      message,
    });

    if (error) {
      console.error('Dashboard feedback insert failed:', error.message);
      return Response.json({ error: 'Mesaj iletilemedi.' }, { status: 500 });
    }

    return Response.json({ saved: true });
  } catch (error) {
    console.error('Dashboard feedback route failed:', error instanceof Error ? error.message : error);
    return Response.json({ error: 'Mesaj iletilemedi.' }, { status: 500 });
  }
}
