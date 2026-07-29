import 'server-only';

import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

type RuntimeEnv = CloudflareEnv & {
  NEXT_PUBLIC_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
};

// Service role client for admin operations. Keep this module server-only because
// it protects the database trust boundary from client bundle exposure.
export function createAdminClient() {
  let url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    try {
      const ctx = getCloudflareContext();
      const runtimeEnv = ctx.env as RuntimeEnv;
      url ||= runtimeEnv.NEXT_PUBLIC_SUPABASE_URL;
      key ||= runtimeEnv.SUPABASE_SERVICE_ROLE_KEY;
    } catch {
      // The Cloudflare request context does not exist during local Node.js builds.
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
      try {
        const runtimeEnv = getCloudflareContext().env as RuntimeEnv;
        const ctxKeys = Object.keys(runtimeEnv);
        const sloppyCtx = ctxKeys.find(k => k.includes('SUPABASE_SERVICE_ROLE_KEY'));
        if (sloppyCtx) {
          const candidate = Reflect.get(runtimeEnv, sloppyCtx);
          if (typeof candidate === 'string') key = candidate;
        }
      } catch {}
    }
  }

  if (!key) {
    throw new Error(`createAdminClient: Still missing. Double check variable name in Cloudflare.`);
  }

  return createClient(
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
