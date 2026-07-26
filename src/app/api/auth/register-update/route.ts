import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

// Fields that users must NEVER be able to set via this endpoint
const FORBIDDEN_UPDATE_FIELDS = ['role', 'is_verified', 'id', 'created_at'];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, role, updates, registryEntryId } = body;

    if (!userId || !role || !updates) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // ── Auth kontrolü: isteği atan kişi gerçekten bu userId mi? ──
    const authClient = await createClient();
    const { data: { user: authenticatedUser } } = await authClient.auth.getUser();

    if (!authenticatedUser || authenticatedUser.id !== userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ── Tehlikeli alan kontrolü: role, is_verified vb. değiştirilemez ──
    const sanitizedUpdates = { ...updates };
    for (const field of FORBIDDEN_UPDATE_FIELDS) {
      delete sanitizedUpdates[field];
    }

    const supabase = createAdminClient();

    // Verify user exists
    const { data: user, error: userError } = await supabase.auth.admin.getUserById(userId);
    if (userError || !user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Determine if profile exists with retry logic for race conditions
    let profile = null;
    let profileError = null;
    let retries = 3;
    
    while (retries > 0) {
      const { data: p, error: pe } = await supabase
        .from('profiles')
        .select('id, is_profile_complete')
        .eq('id', userId)
        .single();
        
      if (p) {
        profile = p;
        break;
      }
      
      profileError = pe;
      retries--;
      if (retries > 0) await new Promise(resolve => setTimeout(resolve, 500));
    }

    if (!profile) {
      return NextResponse.json({ error: 'Profile not created yet' }, { status: 404 });
    }

    if (profile.is_profile_complete) {
      // Don't overwrite complete profiles to prevent abuse
      return NextResponse.json({ error: 'Profile already complete' }, { status: 400 });
    }

    // Update the profile with sanitized data
    const { error: updateError } = await supabase
      .from('profiles')
      .update(sanitizedUpdates)
      .eq('id', userId);

    if (updateError) {
      console.error('Error updating profile:', updateError);
      return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
    }

    // If alumni, mark registry entry as claimed
    if (role === 'alumni' && registryEntryId) {
      const { error: registryError } = await supabase
        .from('alumni_registry')
        .update({
          is_claimed: true,
          claimed_by: userId,
        })
        .eq('id', registryEntryId);
        
      if (registryError) {
        console.error('Error updating registry:', registryError);
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error('API Error:', err);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: err instanceof Error ? err.message : String(err),
      env_status: `URL: ${!!process.env.NEXT_PUBLIC_SUPABASE_URL}, KEY: ${!!process.env.SUPABASE_SERVICE_ROLE_KEY}`
    }, { status: 500 });
  }
}
