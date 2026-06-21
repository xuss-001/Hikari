import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { createServiceClient } from '@/utils/supabase/service';

export async function POST(request: Request) {
  const supabase = createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { avatarUrl }: { avatarUrl: string | null | undefined } = await request.json();

  if (!avatarUrl || typeof avatarUrl !== 'string' || avatarUrl.trim().length === 0) {
    return NextResponse.json({ error: 'Invalid avatar URL' }, { status: 400 });
  }

  const serviceSupabase = createServiceClient();
  const { data, error } = await serviceSupabase
    .from('users')
    .update({ avatar_url: avatarUrl })
    .eq('id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data });
}