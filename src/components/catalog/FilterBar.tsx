import { useEffect, useRef, useState } from "react";
import {
  ArrowUpDown,
  Check,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { PRIMARY_GRADES, subjectsForGrade } from "@/lib/curriculum";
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
import type { Grade, ResourceType } from "@/types";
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
  const [isStuck, setIsStuck] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchDraft(filters.q);
  }, [filters.q]);

  useEffect(() => {
    if (searchDraft === filters.q) return;
    const t = window.setTimeout(() => {
      onChange({ ...filters, q: searchDraft });
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchDraft, filters, onChange]);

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

  // Phát hiện trạng thái ghim (isStuck) bằng sentinel 1px + IntersectionObserver (không lắng nghe scroll liên tục)
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;

    let observer: IntersectionObserver | null = null;

    const setupObserver = () => {
      observer?.disconnect();
      const raw = getComputedStyle(document.documentElement).getPropertyValue("--header-height").trim();
      const headerH = Number.parseInt(raw, 10) || 65;

      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          const stuck = !entry.isIntersecting && entry.boundingClientRect.top <= headerH + 2;
          setIsStuck(stuck);
          if (!stuck) setMobileExpanded(false);
        },
        {
          rootMargin: `-${headerH + 1}px 0px 0px 0px`,
          threshold: 0,
        },
      );
      observer.observe(sentinel);
    };

    setupObserver();
    window.addEventListener("resize", setupObserver);
    return () => {
      window.removeEventListener("resize", setupObserver);
      observer?.disconnect();
    };
  }, []);

  const availableSubjects = subjectsForGrade(filters.grade);
  const active = hasActiveFilters(filters);
  const activeFilterCount = [
    filters.type,
    filters.grade,
    filters.subject,
    filters.chapter,
    filters.lesson,
    filters.quick,
  ].filter(Boolean).length;

  const handleGradeChange = (v: string) => {
    const grade = v === ALL ? undefined : (Number(v) as Grade);
    const nextSubjects = subjectsForGrade(grade);
    const subjectStillValid = filters.subject && nextSubjects.some((s) => s.value === filters.subject);
    onChange({
      ...filters,
      grade,
      subject: subjectStillValid ? filters.subject : undefined,
      chapter: undefined,
      lesson: undefined,
    });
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
  // Trên mobile (<768px), mặc định luôn gọn 1 hàng (Tìm kiếm + nút Bộ lọc) để không giật chiều cao khi dính sticky và thấy ngay thẻ học liệu
  const hideMobileDetails = !mobileExpanded;

  return (
    <>
      {/* Phần tử mốc 1px (sentinel) — bù trừ -mb-4 của flex gap-4 để CLS = 0 */}
      <div ref={sentinelRef} aria-hidden="true" className="pointer-events-none h-px w-full -mb-4" />

      {/* Vùng ghim cố định ngay dưới Header (--header-height), z-30 dưới Header z-40 & trên lưới thẻ z-0 */}
      <div
        data-testid="sticky-filter-wrapper"
        data-stuck={isStuck ? "true" : "false"}
        className="sticky top-[var(--header-height,65px)] z-30"
      >
        {/* Nền kính mờ tràn ngang khi đang ghim (che sạch thẻ học liệu trôi phía sau, không gây tràn ngang nhờ overflow-x-clip) */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[100vw] transition-opacity duration-200",
            isStuck
              ? "opacity-100 bg-[#EDF2F7]/92 dark:bg-[#0B131E]/92 backdrop-blur-xl border-b border-[#D8D8D8]/85 dark:border-sky-400/18 shadow-[0_12px_28px_-10px_rgba(11,56,92,0.18)] dark:shadow-[0_14px_30px_-8px_rgba(0,0,0,0.68)]"
              : "opacity-0",
          )}
        />

        <section
          aria-label="Tìm kiếm và bộ lọc học liệu Tiểu học"
          data-testid="filter-bar"
          className={cn(
            "relative z-10 flex flex-col transition-[padding,border-color,background-color] duration-200",
            isStuck
              ? "gap-2 md:gap-2.5 py-2 md:py-2.5 px-0 border-transparent bg-transparent shadow-none rounded-none"
              : "gap-3 rounded-2xl border p-3.5 sm:p-4 surface-glass",
          )}
        >
          {/* Nhãn nhận diện phạm vi trên màn hình nhỏ (chỉ hiện khi ở đầu trang) */}
          {!isStuck && (
            <div className="flex items-center justify-between gap-2 md:hidden">
              <span className="inline-flex items-center rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-primary-soft-foreground">
                {siteConfig.scopeBadge}
              </span>
              <span className="truncate text-[11px] font-medium text-muted-foreground">
                Kết nối tri thức với cuộc sống
              </span>
            </div>
          )}

          {/* HÀNG 1: 6 nhóm định dạng + Tìm kiếm + (Mobile Bộ lọc) + Chọn nhanh + Sắp xếp + Lưới/Danh sách */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <div className={cn("w-full sm:w-44", hideMobileDetails && "hidden md:block")}>
              <Select
                value={filters.type ?? ALL}
                onValueChange={(v) => onChange({ ...filters, type: v === ALL ? undefined : (v as ResourceType) })}
              >
                <SelectTrigger aria-label="Nhóm định dạng học liệu" className="h-10 w-full rounded-full bg-card">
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
            </div>

            {/* Ô tìm kiếm chính + nút mở bộ lọc gọn trên mobile (ổn định không unmount khi cuộn) */}
            <div className="flex flex-1 items-center gap-2 min-w-[200px]">
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  ref={searchRef}
                  type="search"
                  value={searchDraft}
                  onChange={(e) => setSearchDraft(e.target.value)}
                  placeholder="Tìm kiếm tên bài, chủ đề, từ khóa… (nhấn /)"
                  aria-label="Tìm kiếm học liệu"
                  className={cn(
                    "w-full rounded-full border border-input bg-card pl-10 pr-9 text-sm text-foreground shadow-2xs transition-colors placeholder:text-muted-foreground/80 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/25",
                    isStuck ? "h-9 md:h-10" : "h-10",
                  )}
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

              {/* Nút Bộ lọc gọn trên Mobile (hiện badge số bộ lọc đang bật) */}
              <button
                type="button"
                data-testid="mobile-sticky-filter-toggle"
                aria-expanded={mobileExpanded}
                aria-label={mobileExpanded ? "Thu gọn bộ lọc" : "Mở bộ lọc học liệu"}
                onClick={() => setMobileExpanded((v) => !v)}
                className={cn(
                  "md:hidden inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer chip-3d",
                  isStuck && "h-9",
                  mobileExpanded || activeFilterCount > 0
                    ? "border-[#00B0F0]/60 bg-primary-soft text-primary-soft-foreground"
                    : "border-border bg-card text-foreground",
                )}
              >
                <SlidersHorizontal className="size-3.5" />
                <span>{mobileExpanded ? "Thu gọn" : "Bộ lọc"}</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            <div
              className={cn(
                "flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end",
                hideMobileDetails && "hidden md:flex",
              )}
            >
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

          {/* HÀNG 2: Đúng 4 bộ lọc Tiểu học (Lớp 1–5 -> Môn -> Chương/chủ đề -> Bài) + Bộ đếm + Xóa bộ lọc */}
          <div
            className={cn(
              "flex flex-wrap items-center justify-between gap-2 pt-0.5",
              hideMobileDetails && "hidden md:flex",
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              {/* Lớp 1–5 */}
              <Select value={filters.grade ? String(filters.grade) : ALL} onValueChange={handleGradeChange}>
                <SelectTrigger aria-label="Lọc theo lớp" className="h-9 min-w-[122px] rounded-full bg-card text-xs sm:text-sm">
                  <SelectValue placeholder="Tất cả lớp" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value={ALL}>Tất cả lớp</SelectItem>
                    {PRIMARY_GRADES.map((g) => (
                      <SelectItem key={g} value={String(g)}>
                        Lớp {g}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>

              {/* Môn Tiểu học theo Lớp */}
              <Select value={filters.subject ?? ALL} onValueChange={handleSubjectChange}>
                <SelectTrigger aria-label="Lọc theo môn học" className="h-9 min-w-[144px] max-w-[220px] rounded-full bg-card text-xs sm:text-sm">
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
                <SelectTrigger aria-label="Lọc theo chương hoặc chủ đề" className="h-9 min-w-[162px] max-w-[240px] rounded-full bg-card text-xs sm:text-sm">
                  <SelectValue placeholder="Tất cả chương/chủ đề" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value={ALL}>Tất cả chương/chủ đề</SelectItem>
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
                <SelectTrigger aria-label="Lọc theo bài học" className="h-9 min-w-[132px] max-w-[220px] rounded-full bg-card text-xs sm:text-sm">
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
            </div>

            {/* Bộ đếm & Xóa bộ lọc */}
            <div className="flex items-center gap-2.5 ml-auto">
              <span className="text-xs sm:text-sm font-medium text-muted-foreground tabular-nums" data-testid="result-count">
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
      </div>
    </>
  );
}
