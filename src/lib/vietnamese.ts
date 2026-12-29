/**
 * Tiện ích xử lý tiếng Việt: bỏ dấu, tạo slug, tạo chuỗi tìm kiếm.
 * Đồng bộ với hàm `public.f_unaccent` trong supabase/schema.sql.
 */
export function removeVietnameseTones(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFC");
}

/** Chuẩn hoá để so khớp: bỏ dấu, chữ thường, gộp khoảng trắng */
export function normalizeSearch(input: string): string {
  return removeVietnameseTones(input)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugify(input: string): string {
  return normalizeSearch(input).replace(/\s/g, "-").replace(/-+/g, "-").slice(0, 80);
}

/** Tách từ khoá thành các token; tất cả token phải xuất hiện (AND) */
export function tokenize(query: string): string[] {
  return normalizeSearch(query).split(" ").filter(Boolean);
}

export function matchesQuery(searchText: string, query: string): boolean {
  const tokens = tokenize(query);
  if (tokens.length === 0) return true;
  const haystack = ` ${searchText} `;
  return tokens.every((t) => haystack.includes(t));
}
