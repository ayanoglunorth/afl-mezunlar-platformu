import { createAdminClientAsync } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const rateLimit = checkRateLimit(`student-number:${getClientIp(request)}`, 12, 60_000);
    if (!rateLimit.allowed) {
      return Response.json({ available: false, error: 'Çok fazla deneme yapıldı.' }, { status: 429 });
    }

    const body = await request.json() as { studentNumber?: unknown };
    const studentNumber = String(body.studentNumber || '').trim();
    if (!/^\d{2,16}$/.test(studentNumber)) {
      return Response.json({ available: false, error: 'Okul numarası formatı geçersiz.' }, { status: 400 });
    }

    const supabase = await createAdminClientAsync();
    const { count, error } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('student_number', studentNumber);
    if (error) return Response.json({ available: false, error: 'Kontrol tamamlanamadı.' }, { status: 500 });

    return Response.json({
      available: (count || 0) === 0,
      error: count ? 'Bu okul numarasıyla daha önce bir hesap oluşturulmuş.' : undefined,
    }, { status: count ? 409 : 200 });
  } catch {
    return Response.json({ available: false, error: 'Kontrol tamamlanamadı.' }, { status: 500 });
  }
}
