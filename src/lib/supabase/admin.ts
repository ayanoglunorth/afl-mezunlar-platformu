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
    const envKeys = Object.keys(process.env).join(', ');
    const globalKeys = typeof (globalThis as any).env === 'object' ? Object.keys((globalThis as any).env).join(', ') : 'no env on global';
    throw new Error(`createAdminClient: SUPABASE_SERVICE_ROLE_KEY missing. process.env: ${envKeys}. ctx.env: ${ctxInfo}. globalThis.env: ${globalKeys}`);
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
