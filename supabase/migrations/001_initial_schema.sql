-- PostFlow Database Schema (Supabase Postgres)
-- Run in Supabase SQL Editor or via `supabase db push`

create extension if not exists "pgcrypto";

-- 1. User Profiles & Notification Preferences
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  default_timezone text not null default 'Asia/Kolkata',
  email_on_publish boolean not null default true,
  email_on_failure boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Connected Social Accounts (Encrypted OAuth Tokens)
create table if not exists public.connected_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('youtube', 'instagram')),
  platform_account_id text not null,
  account_name text not null,
  account_handle text,
  avatar_url text,
  access_token_encrypted text not null,
  refresh_token_encrypted text,
  token_expires_at timestamptz,
  scopes text[] not null default '{}',
  status text not null default 'connected' check (status in ('connected', 'expired', 'revoked')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, platform, platform_account_id)
);

-- 3. Posts & Scheduled Jobs
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  video_url text not null,
  video_storage_path text,
  thumbnail_url text,
  duration_seconds numeric(8,2),
  aspect_ratio text default '9:16',
  file_size_bytes bigint,

  -- Unified caption & per-platform overrides
  base_caption text not null default '',
  platforms text[] not null default '{}',
  youtube_config jsonb not null default '{}'::jsonb,
  instagram_config jsonb not null default '{}'::jsonb,

  -- Scheduling & execution state
  status text not null default 'draft' check (
    status in ('draft', 'scheduled', 'uploading', 'processing', 'published', 'partial', 'failed')
  ),
  scheduled_at timestamptz,
  timezone text not null default 'Asia/Kolkata',
  published_at timestamptz,
  retry_count integer not null default 0,
  max_retries integer not null default 3,
  bullmq_job_id text,

  -- Per-platform publish results:
  -- { youtube: { status, progress, externalId, liveUrl, error, updatedAt }, instagram: { ... } }
  platform_statuses jsonb not null default '{}'::jsonb,
  last_error text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Publish Activity & Audit Logs
create table if not exists public.publish_logs (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('youtube', 'instagram', 'system')),
  level text not null default 'info' check (level in ('info', 'warn', 'error', 'success')),
  message text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes for fast dashboard, calendar, and cron queries
create index if not exists idx_posts_user_status on public.posts(user_id, status);
create index if not exists idx_posts_scheduled_due on public.posts(scheduled_at) where status = 'scheduled';
create index if not exists idx_accounts_user_platform on public.connected_accounts(user_id, platform);
create index if not exists idx_publish_logs_post on public.publish_logs(post_id, created_at desc);

-- Updated-at trigger helper
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_accounts_updated on public.connected_accounts;
create trigger trg_accounts_updated before update on public.connected_accounts
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_posts_updated on public.posts;
create trigger trg_posts_updated before update on public.posts
  for each row execute function public.handle_updated_at();

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.connected_accounts enable row level security;
alter table public.posts enable row level security;
alter table public.publish_logs enable row level security;

create policy "Users view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);

create policy "Users manage own accounts" on public.connected_accounts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own posts" on public.posts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users read own logs" on public.publish_logs
  for select using (auth.uid() = user_id);

-- Storage bucket for videos & thumbnails (public read required for Instagram Graph API video_url)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  524288000, -- 500 MB
  array['video/mp4', 'video/quicktime', 'video/webm', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Authenticated users upload media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Public read media for Instagram/YouTube ingestion" on storage.objects
  for select to public using (bucket_id = 'media');

create policy "Users delete own media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
