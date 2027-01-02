-- ============================================================================
-- MIGRATION: Hỗ trợ nhiều Lớp (grades integer[]) & nhiều Môn (subjects text[])
-- Tương thích ngược 100% (Zero-downtime): giữ nguyên cột cũ grade & subject
-- ============================================================================

-- 1. Thêm cột mảng mới (nullable tạm thời để backfill an toàn)
alter table public.resources
  add column if not exists grades integer[],
  add column if not exists subjects text[];

-- 2. Backfill toàn bộ bản ghi cũ chưa có mảng grades / subjects
update public.resources
set grades = array[least(5, greatest(1, coalesce(grade::integer, 3)))]
where grades is null or coalesce(array_length(grades, 1), 0) = 0;

update public.resources
set subjects = array[coalesce(nullif(trim(subject), ''), 'toan')]
where subjects is null or coalesce(array_length(subjects, 1), 0) = 0;

-- 3. Đặt NOT NULL, giá trị mặc định và ràng buộc CHECK chuẩn Tiểu học (Lớp 1–5)
alter table public.resources
  alter column grades set default array[3]::integer[],
  alter column grades set not null,
  alter column subjects set default array['toan']::text[],
  alter column subjects set not null;

alter table public.resources drop constraint if exists resources_grades_check;
alter table public.resources
  add constraint resources_grades_check
  check (array_length(grades, 1) >= 1 and grades <@ array[1, 2, 3, 4, 5]::integer[]);

alter table public.resources drop constraint if exists resources_subjects_check;
alter table public.resources
  add constraint resources_subjects_check
  check (array_length(subjects, 1) >= 1);

-- 4. Chỉ mục GIN tăng tốc truy vấn lọc mảng grades & subjects
create index if not exists idx_resources_grades_gin
  on public.resources using gin (grades);

create index if not exists idx_resources_subjects_gin
  on public.resources using gin (subjects);

-- 5. Cập nhật trigger đồng bộ grade/subject <-> grades/subjects & search_text đa lớp/đa môn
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

  -- Luôn giữ cột đơn cũ grade / subject đồng bộ với phần tử đầu tiên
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
