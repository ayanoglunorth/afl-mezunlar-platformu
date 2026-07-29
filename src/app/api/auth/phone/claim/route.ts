import { createAdminClient } from '@/lib/supabase/admin';
import { verifyPhoneVerificationToken } from '@/lib/phone-verification';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const rateLimit = checkRateLimit(`phone-claim:${getClientIp(request)}`, 8, 10 * 60_000);
    if (!rateLimit.allowed) {
      return Response.json({ error: 'Çok fazla kayıt denemesi yapıldı.' }, { status: 429 });
    }

    const body = await request.json() as { userId?: unknown; token?: unknown };
    const userId = String(body.userId || '');
    const payload = verifyPhoneVerificationToken(body.token);
    if (!/^[0-9a-f-]{36}$/i.test(userId) || !payload) {
      return Response.json({ error: 'Telefon doğrulaması geçersiz veya süresi dolmuş.' }, { status: 400 });
    }

    const supabase = createAdminClient();
    const { data, error: userError } = await supabase.auth.admin.getUserById(userId);
    const userEmail = data.user?.email?.trim().toLocaleLowerCase('tr-TR');
    if (userError || !userEmail || userEmail !== payload.email) {
      return Response.json({ error: 'Telefon doğrulaması bu hesapla eşleşmiyor.' }, { status: 403 });
    }

    const createdAt = Date.parse(data.user.created_at);
    if (!Number.isFinite(createdAt) || Date.now() - createdAt > 15 * 60_000) {
      return Response.json({ error: 'Telefon yalnızca yeni hesap oluşturma sırasında kaydedilebilir.' }, { status: 403 });
    }

    const { data: existingContact, error: contactLookupError } = await supabase
      .from('private_user_contacts')
      .select('phone_e164')
      .eq('user_id', userId)
      .maybeSingle();
    if (contactLookupError) {
      return Response.json({ error: 'Telefon kaydı kontrol edilemedi.' }, { status: 500 });
    }
    if (existingContact) {
      return existingContact.phone_e164 === payload.phone
        ? Response.json({ success: true })
        : Response.json({ error: 'Bu hesap için telefon numarası zaten kaydedilmiş.' }, { status: 409 });
    }

    const now = new Date().toISOString();
    const { error } = await supabase.from('private_user_contacts').insert({
      user_id: userId,
      phone_e164: payload.phone,
      phone_verified_at: now,
      verification_provider: 'twilio_verify',
      updated_at: now,
    });

    if (error) {
      // Do not leave an unusable Auth account behind when the final, mandatory
      // contact write fails. Database cascades remove its incomplete profile.
      await supabase.auth.admin.deleteUser(userId);
      const duplicate = error.code === '23505';
      return Response.json(
        { error: duplicate ? 'Bu telefon numarası başka bir hesapta kullanılıyor.' : 'Telefon kaydı tamamlanamadı.' },
        { status: duplicate ? 409 : 500 },
      );
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Phone claim error:', error instanceof Error ? error.message : error);
    return Response.json({ error: 'Telefon kaydı tamamlanamadı.' }, { status: 500 });
  }
}
