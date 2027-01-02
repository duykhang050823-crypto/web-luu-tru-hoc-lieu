-- ============================================================================
-- KHO HỌC LIỆU SỐ ĐA ĐỊNH DẠNG (GDPT 2018) – SUPABASE SCHEMA
-- Chuẩn hoá theo Supabase Postgres Best Practices (RLS initPlan, search_path,
-- extensions schema, đầy đủ chỉ mục FK và Storage policies).
-- ============================================================================

-- 1. Extensions đặt trong schema `extensions` (tránh cảnh báo extension_in_public)
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Hàm bỏ dấu tiếng Việt (xử lý cả đ/Đ) phục vụ tìm kiếm không dấu
create or replace function public.f_unaccent(input text)
returns text
language sql
stable
parallel safe
set search_path = ''
as $$
  select lower(
    replace(
      replace(
        extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(input, '')),
        'đ', 'd'
      ),
      'Đ', 'd'
    )
  );
$$;

-- Trigger tự động cập nhật cột updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 2. BẢNG PROFILES (liên kết 1-1 với auth.users)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  avatar_url text not null default '',
  role text not null default 'teacher' check (role in ('teacher', 'admin')),
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Tự động tạo hồ sơ khi người dùng đăng ký tài khoản Gmail mới (không phụ thuộc Google OAuth)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(new.email, '')));
  v_name text := coalesce(
    nullif(trim(coalesce(new.raw_user_meta_data, '{}'::jsonb) ->> 'full_name'), ''),
    nullif(split_part(v_email, '@', 1), ''),
    'Giáo viên'
  );
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (new.id, v_email, v_name, '')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 3. BẢNG RESOURCES (Học liệu đa định dạng)
-- ============================================================================
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  slug text not null unique,
  description text not null default '',
  pedagogical_notes text not null default '',
  resource_type text not null check (resource_type in ('web_app', 'game', 'image', 'khbd', 'worksheet', 'other')),
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  level text not null default 'Tiểu học' check (level = 'Tiểu học'),
  grade smallint not null check (grade between 1 and 5),
  grades integer[] not null default array[3]::integer[] check (array_length(grades, 1) >= 1 and grades <@ array[1, 2, 3, 4, 5]::integer[]),
  subject text not null,
  subjects text[] not null default array['toan']::text[] check (array_length(subjects, 1) >= 1),
  textbook_series text not null default 'Kết nối tri thức với cuộc sống' check (textbook_series = 'Kết nối tri thức với cuộc sống'),
  chapter text not null default '',
  lesson text not null default '',
  thumbnail_url text not null default '',
  file_url text not null default '',
  external_url text not null default '',
  gallery_urls jsonb not null default '[]'::jsonb,
  file_name text not null default '',
  file_size bigint not null default 0 check (file_size >= 0),
  duration_minutes int not null default 0 check (duration_minutes >= 0),
  tags text[] not null default '{}'::text[],
  search_text text not null default '',
  is_featured boolean not null default false,
  is_free boolean not null default true,
  likes_count int not null default 0 check (likes_count >= 0),
  views_count int not null default 0 check (views_count >= 0),
  downloads_count int not null default 0 check (downloads_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_resources_updated_at on public.resources;
create trigger trg_resources_updated_at
  before update on public.resources
  for each row execute function public.set_updated_at();

-- Tự động đồng bộ grade/subject <-> grades/subjects và chuẩn hóa search_text
create or replace function public.sync_resource_search_text()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_grades_text text;
begin
  if new.grades is null or coalesce(array_length(new.grades, 1), 0) = 0 then
    new.grades := array[least(5, greatest(1, coalesce(new.grade::integer, 3)))];
  else
    select array_agg(distinct g order by g)
    into new.grades
    from unnest(new.grades) as g
    where g between 1 and 5;

    if new.grades is null or coalesce(array_length(new.grades, 1), 0) = 0 then
      new.grades := array[least(5, greatest(1, coalesce(new.grade::integer, 3)))];
    end if;
  end if;

  if new.subjects is null or coalesce(array_length(new.subjects, 1), 0) = 0 then
    new.subjects := array[coalesce(nullif(trim(new.subject), ''), 'toan')];
  end if;

  new.grade := new.grades[1]::smallint;
  new.subject := new.subjects[1];

  if coalesce(trim(new.search_text), '') = '' then
    select string_agg('lop ' || g::text, ' ')
    into v_grades_text
    from unnest(new.grades) as g;

    new.search_text := public.f_unaccent(
      concat_ws(
        ' ',
        new.title,
        new.description,
        new.pedagogical_notes,
        array_to_string(new.subjects, ' '),
        v_grades_text,
        new.chapter,
        new.lesson,
        array_to_string(new.tags, ' ')
      )
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_resources_search_text on public.resources;
create trigger trg_resources_search_text
  before insert or update on public.resources
  for each row execute function public.sync_resource_search_text();

-- ============================================================================
-- 4. BẢNG COLLECTIONS & COLLECTION_ITEMS (Bộ sưu tập cá nhân)
-- ============================================================================
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_collections_updated_at on public.collections;
create trigger trg_collections_updated_at
  before update on public.collections
  for each row execute function public.set_updated_at();

create table if not exists public.collection_items (
  collection_id uuid not null references public.collections(id) on delete cascade,
  resource_id uuid not null references public.resources(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (collection_id, resource_id)
);

-- ============================================================================
-- 5. BẢNG RESOURCE_LIKES (Yêu thích duy nhất theo cặp user_id, resource_id)
-- ============================================================================
create table if not exists public.resource_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  resource_id uuid not null references public.resources(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, resource_id)
);

create or replace function public.sync_likes_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.resources set likes_count = likes_count + 1 where id = new.resource_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.resources set likes_count = greatest(0, likes_count - 1) where id = old.resource_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_resource_likes_count on public.resource_likes;
create trigger trg_resource_likes_count
  after insert or delete on public.resource_likes
  for each row execute function public.sync_likes_count();

-- RPC tăng lượt xem / lượt tải an toàn cho khách vãng lai & thành viên
create or replace function public.increment_resource_counter(p_resource_id uuid, p_kind text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_kind = 'views' then
    update public.resources
    set views_count = views_count + 1
    where id = p_resource_id
      and (visibility = 'public' or owner_id = auth.uid());
  elsif p_kind = 'downloads' then
    update public.resources
    set downloads_count = downloads_count + 1
    where id = p_resource_id
      and (visibility = 'public' or owner_id = auth.uid());
  end if;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_likes_count() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.sync_resource_search_text() from public, anon, authenticated;
revoke execute on function public.increment_resource_counter(uuid, text) from public;
grant execute on function public.increment_resource_counter(uuid, text) to anon, authenticated;

-- ============================================================================
-- 6. CHỈ MỤC TỐI ƯU HIỆU NĂNG (INDEXES – gồm đầy đủ FK indexes)
-- ============================================================================
create index if not exists idx_resources_vis_curriculum
  on public.resources (visibility, level, grade, subject);

create index if not exists idx_resources_type_created
  on public.resources (resource_type, created_at desc);

create index if not exists idx_resources_owner_created
  on public.resources (owner_id, created_at desc);

create index if not exists idx_resources_grades_gin
  on public.resources using gin (grades);

create index if not exists idx_resources_subjects_gin
  on public.resources using gin (subjects);

create index if not exists idx_resources_tags_gin
  on public.resources using gin (tags);

create index if not exists idx_resources_search_trgm
  on public.resources using gin (search_text extensions.gin_trgm_ops);

create index if not exists idx_collections_user
  on public.collections (user_id, updated_at desc);

create index if not exists idx_collection_items_user
  on public.collection_items (user_id, resource_id);

create index if not exists idx_collection_items_resource
  on public.collection_items (resource_id);

create index if not exists idx_resource_likes_resource
  on public.resource_likes (resource_id);

-- ============================================================================
-- 7. QUYỀN DATA API & ROW-LEVEL SECURITY (RLS) TRÊN MỌI BẢNG
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.resources to anon, authenticated;
grant insert, update, delete on public.profiles, public.resources, public.collections, public.collection_items, public.resource_likes to authenticated;
grant select on public.collections, public.collection_items, public.resource_likes to authenticated;

alter table public.profiles enable row level security;
alter table public.resources enable row level security;
alter table public.collections enable row level security;
alter table public.collection_items enable row level security;
alter table public.resource_likes enable row level security;

-- PROFILES
drop policy if exists "profiles_public_read" on public.profiles;
create policy "profiles_public_read" on public.profiles
  for select to anon, authenticated
  using (true);

drop policy if exists "profiles_owner_update" on public.profiles;
create policy "profiles_owner_update" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- RESOURCES
drop policy if exists "resources_select_public_or_owner" on public.resources;
create policy "resources_select_public_or_owner" on public.resources
  for select to anon, authenticated
  using (visibility = 'public' or owner_id = (select auth.uid()));

drop policy if exists "resources_insert_owner" on public.resources;
create policy "resources_insert_owner" on public.resources
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "resources_update_owner" on public.resources;
create policy "resources_update_owner" on public.resources
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "resources_delete_owner" on public.resources;
create policy "resources_delete_owner" on public.resources
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- COLLECTIONS (hoàn toàn riêng tư theo user_id)
drop policy if exists "collections_owner_all" on public.collections;
create policy "collections_owner_all" on public.collections
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- COLLECTION_ITEMS (hoàn toàn riêng tư theo user_id)
drop policy if exists "collection_items_owner_all" on public.collection_items;
create policy "collection_items_owner_all" on public.collection_items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- RESOURCE_LIKES
drop policy if exists "resource_likes_owner_select" on public.resource_likes;
create policy "resource_likes_owner_select" on public.resource_likes
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "resource_likes_owner_insert" on public.resource_likes;
create policy "resource_likes_owner_insert" on public.resource_likes
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "resource_likes_owner_delete" on public.resource_likes;
create policy "resource_likes_owner_delete" on public.resource_likes
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ============================================================================
-- 8. SUPABASE STORAGE BUCKETS & POLICIES
--    - thumbnails: công khai (public read), chỉ ảnh <= 10MB
--    - materials : bảo mật theo tiền tố public/<uid>/... và private/<uid>/... (<= 50MB)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'thumbnails',
  'thumbnails',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'materials',
  'materials',
  false,
  52428800,
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.openxmlformats-officedocument.presentationml.slideshow',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'application/zip', 'application/x-zip-compressed',
    'video/mp4', 'video/webm',
    'audio/mpeg', 'audio/wav', 'audio/mp4',
    'text/html'
  ]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Policies cho bucket thumbnails
drop policy if exists "thumbnails_public_read" on storage.objects;
create policy "thumbnails_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'thumbnails');

drop policy if exists "thumbnails_owner_insert" on storage.objects;
create policy "thumbnails_owner_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "thumbnails_owner_update" on storage.objects;
create policy "thumbnails_owner_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "thumbnails_owner_delete" on storage.objects;
create policy "thumbnails_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'thumbnails' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Policies cho bucket materials (public/<uid>/file hoặc private/<uid>/file)
drop policy if exists "materials_read_public_or_owner" on storage.objects;
create policy "materials_read_public_or_owner" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'materials'
    and (
      (storage.foldername(name))[1] = 'public'
      or (
        (storage.foldername(name))[1] = 'private'
        and (storage.foldername(name))[2] = (select auth.uid())::text
      )
    )
  );

drop policy if exists "materials_owner_insert" on storage.objects;
create policy "materials_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'materials'
    and (storage.foldername(name))[1] in ('public', 'private')
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

drop policy if exists "materials_owner_update" on storage.objects;
create policy "materials_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'materials'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'materials'
    and (storage.foldername(name))[1] in ('public', 'private')
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

drop policy if exists "materials_owner_delete" on storage.objects;
create policy "materials_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'materials'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
