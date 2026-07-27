import 'server-only';

import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

// Service role client for admin operations. Keep this module server-only because
// it protects the database trust boundary from client bundle exposure.
export function createAdminClient() {
  let url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  let ctxInfo = 'none';
  if (!url || !key) {
    try {
      const ctx = getCloudflareContext();
      if (ctx?.env) {
        ctxInfo = Object.keys(ctx.env).join(', ');
        url = url || (ctx.env as any).NEXT_PUBLIC_SUPABASE_URL;
        key = key || (ctx.env as any).SUPABASE_SERVICE_ROLE_KEY;
      } else {
        ctxInfo = 'ctx exists but no env';
      }
    } catch (err: any) {
      ctxInfo = 'error: ' + err.message;
    }
  }

  if (!url) {
    throw new Error('createAdminClient: NEXT_PUBLIC_SUPABASE_URL is missing.');
  }
  if (!key) {
    const envVal = process.env.SUPABASE_SERVICE_ROLE_KEY;
    let ctxVal;
    try { ctxVal = (getCloudflareContext()?.env as any)?.SUPABASE_SERVICE_ROLE_KEY; } catch {}
    
    throw new Error(`createAdminClient: SUPABASE_SERVICE_ROLE_KEY missing. envVal type: ${typeof envVal}, length: ${String(envVal).length}. ctxVal type: ${typeof ctxVal}, length: ${String(ctxVal).length}`);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return createClient<any>(
    url,
    key,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
