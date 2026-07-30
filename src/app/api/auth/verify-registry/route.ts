import { NextResponse } from 'next/server';
import { createAdminClientAsync } from '@/lib/supabase/admin';
import { parseStudentNumber } from '@/lib/csv-parser';
import { repairTurkishText } from '@/lib/turkish-text';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

type VerifyRegistryRequest = {
  studentNumber?: unknown;
  fullName?: unknown;
};

function invalidResponse(status = 400) {
  return NextResponse.json(
    { ok: false, error: 'Lütfen verdiğiniz bilgilerin doğruluğunu kontrol edin.' },
    { status },
  );
}

export async function POST(req: Request) {
  try {
    const rateLimit = checkRateLimit(`registry-verify:${getClientIp(req)}`, 12, 60_000);
    if (!rateLimit.allowed) {
      return NextResponse.json({ ok: false, error: 'Çok fazla deneme yapıldı.' }, { status: 429 });
    }

    const body = (await req.json()) as VerifyRegistryRequest;
    const parsed = parseStudentNumber(String(body.studentNumber || ''));
    const fullName = repairTurkishText(String(body.fullName || '')).trim();

    if (!parsed || fullName.length < 3 || fullName.length > 160) {
      return invalidResponse();
    }

    const supabase = await createAdminClientAsync();
    const normalizedName = fullName.toLocaleUpperCase('tr-TR');

    // This protects the private alumni registry from enumeration and direct table reads.
    // Attack scenario: a bot probes student numbers to discover real alumni identities.
    const { data: entry, error } = await supabase
      .from('alumni_registry')
      .select('id, student_number, graduation_year, field_of_study, full_name_normalized, is_claimed')
      .eq('student_number', parsed.studentNumber)
      .single();

    if (error || !entry || entry.is_claimed || entry.full_name_normalized !== normalizedName) {
      return invalidResponse();
    }

    return NextResponse.json({
      ok: true,
      entry: {
        id: entry.id,
        student_number: entry.student_number,
        graduation_year: entry.graduation_year,
        field_of_study: entry.field_of_study,
      },
    });
  } catch (error) {
    console.error('Registry verification failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ ok: false, error: 'Doğrulama şu anda tamamlanamadı.' }, { status: 500 });
  }
}
