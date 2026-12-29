import { useEffect, useRef, useState } from "react";
import {
  ArrowUpDown,
  Check,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { gradesForLevel, LEVELS, subjectsFor, TEXTBOOK_SERIES } from "@/lib/curriculum";
import {
  DEFAULT_FILTERS,
  hasActiveFilters,
  QUICK_OPTIONS,
  SORT_OPTIONS,
  type FilterState,
  type QuickKey,
  type SortKey,
} from "@/lib/filters";
import { RESOURCE_TYPES, TYPE_FILTER_LABELS } from "@/lib/resource-types";
import { cn } from "@/lib/utils";
import type { Level, ResourceType, TextbookSeries } from "@/types";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/primitives";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  chapters: string[];
  lessons: string[];
  resultCount: number;
}

const ALL = "__all__";

export function FilterBar({ filters, onChange, chapters, lessons, resultCount }: FilterBarProps) {
  const [searchDraft, setSearchDraft] = useState(filters.q);
  const [quickOpen, setQuickOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // Đồng bộ khi URL/reset đổi từ bên ngoài
  useEffect(() => {
    setSearchDraft(filters.q);
  }, [filters.q]);

  // Debounce tìm kiếm 250ms
  useEffect(() => {
    if (searchDraft === filters.q) return;
    const t = window.setTimeout(() => {
      onChange({ ...filters, q: searchDraft });
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchDraft, filters, onChange]);

  // Phím tắt `/` tập trung vào ô tìm kiếm
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target as HTMLElement | null)?.isContentEditable) {
        return;
      }
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const availableGrades = gradesForLevel(filters.level);
  const availableSubjects = subjectsFor(filters.level, filters.grade);
  const active = hasActiveFilters(filters);

  const handleLevelChange = (v: string) => {
    const level = v === ALL ? undefined : (v as Level);
    const nextGrades = gradesForLevel(level);
    const grade = filters.grade && nextGrades.includes(filters.grade) ? filters.grade : undefined;
    const nextSubjects = subjectsFor(level, grade);
    const subject = filters.subject && nextSubjects.some((s) => s.value === filters.subject) ? filters.subject : undefined;
    onChange({ ...filters, level, grade, subject, chapter: undefined, lesson: undefined });
  };

  const handleGradeChange = (v: string) => {
    const grade = v === ALL ? undefined : Number(v);
    const nextSubjects = subjectsFor(filters.level, grade);
    const subject = filters.subject && nextSubjects.some((s) => s.value === filters.subject) ? filters.subject : undefined;
    onChange({ ...filters, grade, subject, chapter: undefined, lesson: undefined });
  };

  const handleSubjectChange = (v: string) => {
    const subject = v === ALL ? undefined : v;
    onChange({ ...filters, subject, chapter: undefined, lesson: undefined });
  };

  const handleChapterChange = (v: string) => {
    const chapter = v === ALL ? undefined : v;
    onChange({ ...filters, chapter, lesson: undefined });
  };

  const handleLessonChange = (v: string) => {
    onChange({ ...filters, lesson: v === ALL ? undefined : v });
  };

  const handleReset = () => {
    setSearchDraft("");
    onChange({ ...DEFAULT_FILTERS, sort: filters.sort, view: filters.view });
  };

  const activeQuick = QUICK_OPTIONS.find((q) => q.value === filters.quick);

  return (
    <section
      aria-label="Tìm kiếm và bộ lọc học liệu"
      className="flex flex-col gap-3 rounded-2xl border border-white/75 dark:border-border bg-white/70 dark:bg-card/75 p-3.5 sm:p-4 shadow-card backdrop-blur-md"
    >
      {/* HÀNG 1: Nhóm định dạng + Tìm kiếm + Chọn nhanh + Sắp xếp + Chế độ xem */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Dropdown chọn nhóm định dạng */}
        <Select
          value={filters.type ?? ALL}
          onValueChange={(v) => onChange({ ...filters, type: v === ALL ? undefined : (v as ResourceType) })}
        >
          <SelectTrigger aria-label="Nhóm định dạng học liệu" className="h-10 w-full sm:w-44 rounded-full bg-card">
            <SelectValue placeholder="Tất cả học liệu" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>Tất cả học liệu</SelectItem>
              {RESOURCE_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {TYPE_FILTER_LABELS[t.value]}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        {/* Ô tìm kiếm tiếng Việt có dấu / không dấu */}
        <div className="relative flex-1 min-w-[210px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={searchRef}
            type="search"
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            placeholder="Tìm kiếm tên bài, chủ đề, từ khóa… (nhấn /)"
            aria-label="Tìm kiếm học liệu"
            className="h-10 w-full rounded-full border border-input bg-card pl-10 pr-9 text-sm text-foreground shadow-2xs transition-colors placeholder:text-muted-foreground/80 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/25"
          />
          {searchDraft && (
            <button
              type="button"
              aria-label="Xóa từ khóa tìm kiếm"
              onClick={() => {
                setSearchDraft("");
                onChange({ ...filters, q: "" });
                searchRef.current?.focus();
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Cụm điều khiển bên phải */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          {/* Chọn nhanh */}
          <Popover open={quickOpen} onOpenChange={setQuickOpen}>
            <PopoverTrigger asChild>
              <Button
                variant={filters.quick ? "default" : "outline"}
                className="h-10 rounded-full px-3.5"
                aria-expanded={quickOpen}
              >
                <Sparkles className="size-4" />
                <span>{activeQuick ? `Nhanh: ${activeQuick.label}` : "Chọn nhanh"}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-2">
              <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">Lọc nhanh</div>
              <div className="flex flex-col gap-1 mt-1">
                {QUICK_OPTIONS.map((opt) => {
                  const selected = filters.quick === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onChange({ ...filters, quick: selected ? undefined : (opt.value as QuickKey) });
                        setQuickOpen(false);
                      }}
                      className={cn(
                        "flex items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer",
                        selected ? "bg-primary-soft text-primary-soft-foreground" : "hover:bg-muted",
                      )}
                    >
                      <div>
                        <div className="text-sm font-semibold">{opt.label}</div>
                        <div className="text-xs text-muted-foreground">{opt.hint}</div>
                      </div>
                      {selected && <Check className="size-4 mt-0.5 shrink-0 text-primary" />}
                    </button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>

          {/* Sắp xếp */}
          <Select value={filters.sort} onValueChange={(v) => onChange({ ...filters, sort: v as SortKey })}>
            <SelectTrigger aria-label="Sắp xếp học liệu" className="h-10 w-40 rounded-full bg-card">
              <ArrowUpDown className="size-3.5 text-muted-foreground shrink-0" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {SORT_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {/* Chuyển Lưới / Danh sách */}
          <div
            role="group"
            aria-label="Chế độ hiển thị"
            className="inline-flex h-10 items-center rounded-full border border-input bg-card p-1 shadow-2xs"
          >
            <button
              type="button"
              aria-label="Xem dạng lưới"
              aria-pressed={filters.view === "grid"}
              title="Xem dạng lưới"
              onClick={() => onChange({ ...filters, view: "grid" })}
              className={cn(
                "flex size-8 items-center justify-center rounded-full transition-colors cursor-pointer",
                filters.view === "grid"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Xem dạng danh sách"
              aria-pressed={filters.view === "list"}
              title="Xem dạng danh sách"
              onClick={() => onChange({ ...filters, view: "list" })}
              className={cn(
                "flex size-8 items-center justify-center rounded-full transition-colors cursor-pointer",
                filters.view === "list"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <List className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* HÀNG 2: Bộ lọc phân cấp liên hoàn GDPT 2018 + Bộ đếm + Xóa bộ lọc */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Cấp */}
          <Select value={filters.level ?? ALL} onValueChange={handleLevelChange}>
            <SelectTrigger aria-label="Lọc theo cấp học" className="h-9 min-w-[126px] rounded-full bg-card text-xs sm:text-sm">
              <SelectValue placeholder="Tất cả cấp" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Tất cả cấp</SelectItem>
                {LEVELS.map((l) => (
                  <SelectItem key={l.value} value={l.value}>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {/* Lớp */}
          <Select value={filters.grade ? String(filters.grade) : ALL} onValueChange={handleGradeChange}>
            <SelectTrigger aria-label="Lọc theo lớp" className="h-9 min-w-[118px] rounded-full bg-card text-xs sm:text-sm">
              <SelectValue placeholder="Tất cả lớp" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Tất cả lớp</SelectItem>
                {availableGrades.map((g) => (
                  <SelectItem key={g} value={String(g)}>
                    Lớp {g}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {/* Môn */}
          <Select value={filters.subject ?? ALL} onValueChange={handleSubjectChange}>
            <SelectTrigger aria-label="Lọc theo môn học" className="h-9 min-w-[138px] max-w-[210px] rounded-full bg-card text-xs sm:text-sm">
              <SelectValue placeholder="Tất cả môn" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Tất cả môn</SelectItem>
                {availableSubjects.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {/* Chương / Chủ đề */}
          <Select
            value={filters.chapter ?? ALL}
            onValueChange={handleChapterChange}
            disabled={chapters.length === 0}
          >
            <SelectTrigger aria-label="Lọc theo chương hoặc chủ đề" className="h-9 min-w-[144px] max-w-[220px] rounded-full bg-card text-xs sm:text-sm">
              <SelectValue placeholder="Tất cả chương" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Tất cả chương</SelectItem>
                {chapters.map((ch) => (
                  <SelectItem key={ch} value={ch}>
                    {ch}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {/* Bài */}
          <Select
            value={filters.lesson ?? ALL}
            onValueChange={handleLessonChange}
            disabled={!filters.chapter || lessons.length === 0}
          >
            <SelectTrigger aria-label="Lọc theo bài học" className="h-9 min-w-[130px] max-w-[210px] rounded-full bg-card text-xs sm:text-sm">
              <SelectValue placeholder="Tất cả bài" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Tất cả bài</SelectItem>
                {lessons.map((l) => (
                  <SelectItem key={l} value={l}>
                    {l}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {/* Bộ sách */}
          <Select
            value={filters.book ?? ALL}
            onValueChange={(v) => onChange({ ...filters, book: v === ALL ? undefined : (v as TextbookSeries) })}
          >
            <SelectTrigger aria-label="Lọc theo bộ sách" className="h-9 min-w-[136px] rounded-full bg-card text-xs sm:text-sm">
              <SelectValue placeholder="Tất cả bộ sách" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Tất cả bộ sách</SelectItem>
                {TEXTBOOK_SERIES.map((tb) => (
                  <SelectItem key={tb.value} value={tb.value}>
                    {tb.short} – {tb.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        {/* Bộ đếm & Xóa bộ lọc */}
        <div className="flex items-center gap-2.5 ml-auto">
          <span className="text-xs sm:text-sm font-medium text-muted-foreground" data-testid="result-count">
            Kết quả tìm kiếm: <strong className="font-bold text-foreground">{resultCount}</strong>
          </span>
          {active && (
            <Button variant="ghost" size="xs" onClick={handleReset} className="text-primary hover:text-primary">
              <RotateCcw className="size-3.5" />
              Xóa bộ lọc
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
