-- Optional Seed Data for Local Testing
-- Replace the UUID below with a real auth.users.id from your Supabase project.
-- Example: select id from auth.users limit 1;

do $$
declare
  demo_user_id uuid;
begin
  select id into demo_user_id from auth.users limit 1;
  if demo_user_id is null then
    raise notice 'No auth.users found yet. Sign in once, then re-run seed.sql.';
    return;
  end if;

  insert into public.posts (
    user_id, video_url, thumbnail_url, duration_seconds, aspect_ratio,
    base_caption, platforms, youtube_config, instagram_config,
    status, scheduled_at, timezone, platform_statuses, last_error
  ) values
  (
    demo_user_id,
    'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    null,
    28,
    '9:16',
    'Behind the scenes of our latest 9:16 vertical edit! Drop a comment if you want the full breakdown.',
    array['youtube', 'instagram'],
    '{"title":"Behind the Scenes Vertical Edit #Shorts","description":"Behind the scenes of our latest 9:16 vertical edit!","tags":["shorts","editing","reels"],"visibility":"public","isShorts":true}'::jsonb,
    '{"caption":"Behind the scenes of our latest 9:16 vertical edit!","hashtags":["#reels","#videoediting","#creator"],"shareToFeed":true}'::jsonb,
    'scheduled',
    now() + interval '1 day',
    'Asia/Kolkata',
    '{"youtube":{"status":"scheduled","progress":0},"instagram":{"status":"scheduled","progress":0}}'::jsonb,
    null
  ),
  (
    demo_user_id,
    'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    null,
    42,
    '9:16',
    'Morning lighting trick that instantly upgrades your vertical reels.',
    array['youtube', 'instagram'],
    '{"title":"Instant Lighting Upgrade for Reels & Shorts","description":"Morning lighting trick for vertical videos.","tags":["lighting","filmmaking","shorts"],"visibility":"public","isShorts":true}'::jsonb,
    '{"caption":"Morning lighting trick that instantly upgrades your vertical reels.","hashtags":["#filmmaking","#lightingtips","#reelsindia"],"shareToFeed":true}'::jsonb,
    'published',
    now() - interval '2 days',
    'Asia/Kolkata',
    '{"youtube":{"status":"published","progress":100,"externalId":"dQw4w9WgXcQ","liveUrl":"https://youtube.com/shorts/dQw4w9WgXcQ"},"instagram":{"status":"published","progress":100,"externalId":"180123456789","liveUrl":"https://www.instagram.com/reel/demo123/"}}'::jsonb,
    null
  ),
  (
    demo_user_id,
    'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    null,
    55,
    '9:16',
    'Testing Instagram token expiration retry workflow.',
    array['instagram'],
    '{}'::jsonb,
    '{"caption":"Testing Instagram token expiration retry workflow.","hashtags":["#creator","#workflow"],"shareToFeed":true}'::jsonb,
    'failed',
    now() - interval '4 hours',
    'Asia/Kolkata',
    '{"instagram":{"status":"failed","progress":20,"error":"Instagram OAuth token expired (Code 190). Reconnect your account and click Retry."}}'::jsonb,
    'Instagram OAuth token expired (Code 190). Reconnect your account and click Retry.'
  );
end $$;
