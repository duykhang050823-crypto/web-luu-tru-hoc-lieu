-- ============================================================================
-- Migration: Chuyên biệt hóa Kho Học Liệu Số Cấp Tiểu Học – KNTTVCS
-- - Đổi resource_type cũ 'pptx_game' -> 'game'
-- - Cập nhật CHECK resource_type gồm đúng 6 loại:
--   'web_app', 'game', 'image', 'khbd', 'worksheet', 'other'
-- - Giới hạn grade trong 1..5, cố định mặc định level = 'Tiểu học'
--   và textbook_series = 'Kết nối tri thức với cuộc sống'
-- ============================================================================

-- 1. Gỡ các ràng buộc CHECK cũ trên bảng resources (an toàn bất kể tên tự sinh)
do $$
declare
  r record;
begin
  for r in
    select conname
    from pg_constraint
    where conrelid = 'public.resources'::regclass
      and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%resource_type%'
        or pg_get_constraintdef(oid) ilike '%level%'
        or pg_get_constraintdef(oid) ilike '%grade%'
        or pg_get_constraintdef(oid) ilike '%textbook_series%'
      )
  loop
    execute format('alter table public.resources drop constraint if exists %I', r.conname);
  end loop;
end;
$$;

-- 2. Chuẩn hóa dữ liệu cũ nếu có
update public.resources
set resource_type = 'game'
where resource_type = 'pptx_game';

update public.resources
set resource_type = 'other'
where resource_type not in ('web_app', 'game', 'image', 'khbd', 'worksheet', 'other');

update public.resources
set level = 'Tiểu học'
where level is distinct from 'Tiểu học';

update public.resources
set textbook_series = 'Kết nối tri thức với cuộc sống'
where textbook_series is distinct from 'Kết nối tri thức với cuộc sống';

update public.resources
set grade = least(5, greatest(1, grade))
where grade < 1 or grade > 5;

-- 3. Đặt giá trị mặc định & thêm các ràng buộc CHECK chuẩn Tiểu học KNTTVCS
alter table public.resources
  alter column level set default 'Tiểu học',
  alter column textbook_series set default 'Kết nối tri thức với cuộc sống';

alter table public.resources
  add constraint resources_resource_type_check
    check (resource_type in ('web_app', 'game', 'image', 'khbd', 'worksheet', 'other')),
  add constraint resources_level_check
    check (level = 'Tiểu học'),
  add constraint resources_grade_check
    check (grade between 1 and 5),
  add constraint resources_textbook_series_check
    check (textbook_series = 'Kết nối tri thức với cuộc sống');
