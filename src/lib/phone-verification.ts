import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';

type PhoneVerificationPayload = {
  phone: string;
  email: string;
  exp: number;
};

function verificationSecret() {
  const secret = process.env.PHONE_VERIFICATION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('PHONE_VERIFICATION_SECRET must be configured with at least 32 characters.');
  }
  return secret;
}

export function normalizeTurkishPhone(value: unknown) {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('5')) return `+90${digits}`;
  if (digits.length === 11 && digits.startsWith('05')) return `+9${digits}`;
  if (digits.length === 12 && digits.startsWith('905')) return `+${digits}`;
  return null;
}

export function createPhoneVerificationToken(phone: string, email: string) {
  const payload: PhoneVerificationPayload = {
    phone,
    email: email.trim().toLocaleLowerCase('tr-TR'),
    exp: Date.now() + 10 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', verificationSecret()).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyPhoneVerificationToken(token: unknown) {
  if (typeof token !== 'string') return null;
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;

  const expected = createHmac('sha256', verificationSecret()).update(encoded).digest();
  const supplied = Buffer.from(signature, 'base64url');
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as PhoneVerificationPayload;
    if (!payload.phone || !payload.email || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function twilioCredentials() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (!accountSid || !authToken || !verifyServiceSid) {
    throw new Error('Twilio Verify is not configured.');
  }
  return { accountSid, authToken, verifyServiceSid };
}
