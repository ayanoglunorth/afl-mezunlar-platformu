import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  createPhoneVerificationToken,
  normalizeTurkishPhone,
  twilioCredentials,
} from '@/lib/phone-verification';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const body = await request.json() as { phone?: unknown; email?: unknown; code?: unknown };
    const phone = normalizeTurkishPhone(body.phone);
    const email = String(body.email || '').trim().toLocaleLowerCase('tr-TR');
    const code = String(body.code || '').replace(/\D/g, '');
    if (!phone || !email.includes('@') || !/^\d{4,10}$/.test(code)) {
      return Response.json({ error: 'Doğrulama bilgileri geçersiz.' }, { status: 400 });
    }

    const rateLimit = checkRateLimit(`phone-check:${getClientIp(request)}:${phone}`, 8, 10 * 60_000);
    if (!rateLimit.allowed) {
      return Response.json({ error: 'Çok fazla doğrulama denemesi yapıldı.' }, { status: 429 });
    }

    const { accountSid, authToken, verifyServiceSid } = twilioCredentials();
    const form = new URLSearchParams({ To: phone, Code: code });
    const response = await fetch(
      `https://verify.twilio.com/v2/Services/${verifyServiceSid}/VerificationCheck`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form,
      },
    );
    const result = await response.json() as { status?: string };
    if (!response.ok || result.status !== 'approved') {
      return Response.json({ error: 'Kod yanlış veya süresi dolmuş.' }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { count, error: lookupError } = await supabase
      .from('private_user_contacts')
      .select('user_id', { count: 'exact', head: true })
      .eq('phone_e164', phone);
    if (lookupError) {
      return Response.json({ error: 'Telefon kullanılabilirliği kontrol edilemedi.' }, { status: 500 });
    }
    if ((count || 0) > 0) {
      return Response.json({ error: 'Bu telefon numarası başka bir hesapta kullanılıyor.' }, { status: 409 });
    }

    return Response.json({
      success: true,
      token: createPhoneVerificationToken(phone, email),
      phone,
    });
  } catch (error) {
    console.error('Phone verification check error:', error instanceof Error ? error.message : error);
    return Response.json({ error: 'Telefon doğrulaması tamamlanamadı.' }, { status: 503 });
  }
}
