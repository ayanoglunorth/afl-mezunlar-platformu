import 'server-only';

import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

// Service role client for admin operations. Keep this module server-only because
// it protects the database trust boundary from client bundle exposure.
export function createAdminClient() {
  let url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    try {
      const ctx = getCloudflareContext();
      if (ctx?.env) {
        url = url || (ctx.env as any).NEXT_PUBLIC_SUPABASE_URL;
        key = key || (ctx.env as any).SUPABASE_SERVICE_ROLE_KEY;
      }
    } catch {
      // Ignore if not on Cloudflare or outside request context
    }
  }

  if (!url) {
    throw new Error('createAdminClient: NEXT_PUBLIC_SUPABASE_URL is missing in environment variables.');
  }
  if (!key) {
    throw new Error('createAdminClient: SUPABASE_SERVICE_ROLE_KEY is completely missing in process.env. If you are on Cloudflare, ensure it is added to both Production and Preview environments exactly as SUPABASE_SERVICE_ROLE_KEY without any spaces, and redeploy.');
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
