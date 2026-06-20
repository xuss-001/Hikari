-- Create a function to safely create posts with subscription limits
-- This prevents race conditions where concurrent requests could exceed the limit
-- Uses an advisory lock per user to ensure atomicity of check + insert

create or replace function create_post_with_limit(
  p_title text,
  p_content text default null
) returns setof posts as $$
declare
  v_max_posts integer;
  v_current_count integer;
  v_new_post posts%rowtype;
  v_user_uid uuid;
  v_lock_key bigint;
begin
  -- Get current user ID
  v_user_uid := auth.uid();
  if v_user_uid is null then
    raise exception 'Not authenticated';
  end if;

  -- Generate a deterministic lock key from the user UUID
  -- We use the first 8 bytes of the UUID as a bigint for the advisory lock
  v_lock_key := ('x' || substr(replace(v_user_uid::text, '-', ''), 1, 16))::bit(64)::bigint;

  -- Acquire an exclusive advisory lock for this user
  perform pg_advisory_xact_lock(v_lock_key);

  -- Determine the max posts based on subscription status
  select case 
    when exists (
      select 1 from subscriptions s
      where s.user_id = v_user_uid
        and s.status in ('active', 'trialing')
        and s.current_period_end > now()
    ) then 2147483647 -- Effectively unlimited for Pro users
    else 3 -- Free plan limit
  end into v_max_posts;

  -- Count current posts
  select count(*) into v_current_count
  from posts
  where user_id = v_user_uid;

  -- Check if limit is reached
  if v_current_count >= v_max_posts then
    raise exception 'POST_LIMIT_EXCEEDED: You have % posts and your limit is %. Upgrade to Pro for unlimited posts!', v_current_count, v_max_posts;
  end if;

  -- Insert the new post
  insert into posts (user_id, title, content, created_at, updated_at)
  values (v_user_uid, p_title, p_content, now(), now())
  returning * into v_new_post;

  return next v_new_post;
  return;
end;
$$ language plpgsql security definer
   set search_path = public;

-- Grant execute permission to authenticated users
grant execute on function create_post_with_limit(text, text) to authenticated;
