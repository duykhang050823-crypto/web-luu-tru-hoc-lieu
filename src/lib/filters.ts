import type { Level, Resource, ResourceType, TextbookSeries } from "@/types";
import { matchesQuery } from "@/lib/vietnamese";
import { gradesForLevel, LEVELS, subjectsFor, TEXTBOOK_SERIES } from "@/lib/curriculum";
import { RESOURCE_TYPES } from "@/lib/resource-types";
import { siteConfig } from "@/config/site";

export type SortKey = "newest" | "views" | "likes";
export type QuickKey = "featured" | "free" | "new";
export type ViewMode = "grid" | "list";

export interface FilterState {
  type?: ResourceType;
  q: string;
  quick?: QuickKey;
  sort: SortKey;
  view: ViewMode;
  level?: Level;
  grade?: number;
  subject?: string;
  chapter?: string;
  lesson?: string;
  book?: TextbookSeries;
}

export const DEFAULT_FILTERS: FilterState = { q: "", sort: "newest", view: "grid" };

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Mới nhất" },
  { value: "views", label: "Xem nhiều nhất" },
  { value: "likes", label: "Yêu thích nhất" },
];

export const QUICK_OPTIONS: { value: QuickKey; label: string; hint: string }[] = [
  { value: "featured", label: "Nổi bật", hint: "Được ban biên tập chọn" },
  { value: "free", label: "Miễn phí", hint: "Tải về và dùng tự do" },
  { value: "new", label: "Mới đăng", hint: `Trong ${siteConfig.newWithinDays} ngày gần đây` },
];

const isType = (v: string | null): v is ResourceType => !!v && RESOURCE_TYPES.some((t) => t.value === v);
const isLevel = (v: string | null): v is Level => !!v && LEVELS.some((l) => l.value === v);
const isBook = (v: string | null): v is TextbookSeries => !!v && TEXTBOOK_SERIES.some((t) => t.value === v);

export function parseFilters(sp: URLSearchParams): FilterState {
  const f: FilterState = { ...DEFAULT_FILTERS };
  const type = sp.get("type");
  if (isType(type)) f.type = type;
  f.q = sp.get("q") ?? "";
  const quick = sp.get("quick");
  if (quick === "featured" || quick === "free" || quick === "new") f.quick = quick;
  const sort = sp.get("sort");
  if (sort === "views" || sort === "likes" || sort === "newest") f.sort = sort;
  if (sp.get("view") === "list") f.view = "list";
  const level = sp.get("level");
  if (isLevel(level)) f.level = level;
  const grade = Number(sp.get("grade"));
  if (Number.isInteger(grade) && grade >= 1 && grade <= 12) {
    // Lớp phải thuộc cấp đang chọn
    if (!f.level || gradesForLevel(f.level).includes(grade)) f.grade = grade;
  }
  const subject = sp.get("subject");
  if (subject && subjectsFor(f.level, f.grade).some((s) => s.value === subject)) f.subject = subject;
  const chapter = sp.get("chapter");
  if (chapter) f.chapter = chapter;
  const lesson = sp.get("lesson");
  if (lesson && f.chapter) f.lesson = lesson;
  const book = sp.get("book");
  if (isBook(book)) f.book = book;
  return f;
}

export function filtersToParams(f: FilterState, base?: URLSearchParams): URLSearchParams {
  const sp = new URLSearchParams();
  // giữ lại các tham số không thuộc bộ lọc (ví dụ ?xem=slug)
  if (base) base.forEach((v, k) => {
    if (!FILTER_KEYS.includes(k)) sp.set(k, v);
  });
  if (f.type) sp.set("type", f.type);
  if (f.q.trim()) sp.set("q", f.q.trim());
  if (f.quick) sp.set("quick", f.quick);
  if (f.sort !== "newest") sp.set("sort", f.sort);
  if (f.view !== "grid") sp.set("view", f.view);
  if (f.level) sp.set("level", f.level);
  if (f.grade) sp.set("grade", String(f.grade));
  if (f.subject) sp.set("subject", f.subject);
  if (f.chapter) sp.set("chapter", f.chapter);
  if (f.lesson) sp.set("lesson", f.lesson);
  if (f.book) sp.set("book", f.book);
  return sp;
}

export const FILTER_KEYS = ["type", "q", "quick", "sort", "view", "level", "grade", "subject", "chapter", "lesson", "book"];

/** Có bộ lọc nào làm thu hẹp kết quả không (không tính sort/view) */
export function hasActiveFilters(f: FilterState): boolean {
  return Boolean(f.type || f.q.trim() || f.quick || f.level || f.grade || f.subject || f.chapter || f.lesson || f.book);
}

function isNew(r: Resource): boolean {
  return Date.now() - new Date(r.created_at).getTime() <= siteConfig.newWithinDays * 86400000;
}

/** Áp bộ lọc phân cấp, trừ các khóa được chỉ định (dùng để tính tuỳ chọn chương/bài) */
function matchBase(r: Resource, f: FilterState, skip: Set<keyof FilterState> = new Set()): boolean {
  if (!skip.has("type") && f.type && r.resource_type !== f.type) return false;
  if (!skip.has("level") && f.level && r.level !== f.level) return false;
  if (!skip.has("grade") && f.grade && r.grade !== f.grade) return false;
  if (!skip.has("subject") && f.subject && r.subject !== f.subject) return false;
  if (!skip.has("chapter") && f.chapter && r.chapter !== f.chapter) return false;
  if (!skip.has("lesson") && f.lesson && r.lesson !== f.lesson) return false;
  if (!skip.has("book") && f.book && r.textbook_series !== f.book) return false;
  if (!skip.has("quick") && f.quick) {
    if (f.quick === "featured" && !r.is_featured) return false;
    if (f.quick === "free" && !r.is_free) return false;
    if (f.quick === "new" && !isNew(r)) return false;
  }
  if (!skip.has("q") && f.q.trim() && !matchesQuery(r.search_text, f.q)) return false;
  return true;
}

export function sortResources(list: Resource[], sort: SortKey): Resource[] {
  const arr = [...list];
  if (sort === "views") arr.sort((a, b) => b.views_count - a.views_count || b.created_at.localeCompare(a.created_at));
  else if (sort === "likes") arr.sort((a, b) => b.likes_count - a.likes_count || b.created_at.localeCompare(a.created_at));
  else arr.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return arr;
}

export function applyFilters(list: Resource[], f: FilterState): Resource[] {
  return sortResources(
    list.filter((r) => matchBase(r, f)),
    f.sort,
  );
}

/** Danh sách chương/bài khả dụng theo các bộ lọc phía trước (liên hoàn) */
export function facetOptions(list: Resource[], f: FilterState): { chapters: string[]; lessons: string[] } {
  const skipForChapter = new Set<keyof FilterState>(["chapter", "lesson", "q", "quick", "type"]);
  const chapters = new Set<string>();
  const lessons = new Set<string>();
  for (const r of list) {
    if (!matchBase(r, f, skipForChapter)) continue;
    if (r.chapter) chapters.add(r.chapter);
    if (f.chapter && r.chapter === f.chapter && r.lesson) lessons.add(r.lesson);
  }
  const collator = new Intl.Collator("vi", { numeric: true });
  return {
    chapters: [...chapters].sort(collator.compare),
    lessons: [...lessons].sort(collator.compare),
  };
}
