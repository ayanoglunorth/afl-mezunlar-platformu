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
    const envKeys = Object.keys(process.env);
    const sloppyKey = envKeys.find(k => k.includes('SUPABASE_SERVICE_ROLE_KEY'));
    if (sloppyKey) {
      key = process.env[sloppyKey];
    } else {
      let ctxVal;
      try { 
        const ctxKeys = Object.keys(getCloudflareContext()?.env || {});
        const sloppyCtx = ctxKeys.find(k => k.includes('SUPABASE_SERVICE_ROLE_KEY'));
        if (sloppyCtx) {
          key = (getCloudflareContext()?.env as any)[sloppyCtx];
        }
      } catch {}
    }
  }

  if (!key) {
    throw new Error(`createAdminClient: Still missing. Double check variable name in Cloudflare.`);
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
