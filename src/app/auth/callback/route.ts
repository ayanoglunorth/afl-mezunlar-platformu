import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { type EmailOtpType } from '@supabase/supabase-js';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  // Only same-site paths: a value like "@evil.com" would otherwise change the host.
  const requestedNext = searchParams.get('next') ?? '/';
  const next = requestedNext.startsWith('/') ? requestedNext : '/';

  const supabase = await createClient();

  // Handle traditional OAuth / Magic Link code exchange
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  } 
  // Handle new SSR Email Verification flows using token_hash
  else if (token_hash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Auth code/token error — redirect to login with error
  return NextResponse.redirect(`${origin}/giris?error=auth`);
}
