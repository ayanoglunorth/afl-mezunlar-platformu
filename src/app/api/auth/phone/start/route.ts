import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { normalizeTurkishPhone, twilioCredentials } from '@/lib/phone-verification';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const body = await request.json() as { phone?: unknown; email?: unknown };
    const phone = normalizeTurkishPhone(body.phone);
    const email = String(body.email || '').trim().toLocaleLowerCase('tr-TR');
    if (!phone || !email.includes('@') || email.length > 254) {
      return Response.json({ error: 'Geçerli bir telefon ve e-posta adresi girin.' }, { status: 400 });
    }

    const rateLimit = checkRateLimit(`phone-start:${getClientIp(request)}:${phone}`, 3, 10 * 60_000);
    if (!rateLimit.allowed) {
      return Response.json({ error: 'Çok fazla kod istendi. Lütfen daha sonra tekrar deneyin.' }, { status: 429 });
    }

    const { accountSid, authToken, verifyServiceSid } = twilioCredentials();
    const form = new URLSearchParams({ To: phone, Channel: 'sms', Locale: 'tr' });
    const response = await fetch(
      `https://verify.twilio.com/v2/Services/${verifyServiceSid}/Verifications`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form,
      },
    );

    if (!response.ok) {
      console.error('Twilio verification start failed:', response.status, await response.text());
      return Response.json({ error: 'SMS doğrulama kodu şu anda gönderilemedi.' }, { status: 502 });
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Phone verification start error:', error instanceof Error ? error.message : error);
    return Response.json({ error: 'SMS doğrulama servisi yapılandırılmamış veya kullanılamıyor.' }, { status: 503 });
  }
}
