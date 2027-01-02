import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Clock,
  Download,
  Edit3,
  Eye,
  Gamepad2,
  Globe,
  HardDrive,
  Heart,
  Lock,
  MoreVertical,
  Play,
  Printer,
  Trash2,
} from "lucide-react";
import {
  FIXED_TEXTBOOK_SHORT,
  formatGradesCompact,
  formatSubjectsCompact,
  subjectColor,
} from "@/lib/curriculum";
import { formatBytes, formatCount } from "@/lib/format";
import { typeDef } from "@/lib/resource-types";
import { cn } from "@/lib/utils";
import type { Resource } from "@/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ResolvedImage } from "@/components/catalog/ResolvedImage";

export interface ResourceCardProps {
  resource: Resource;
  viewMode: "grid" | "list";
  priority?: boolean;
  liked: boolean;
  onOpen: (resource: Resource) => void;
  onToggleLike: (resourceId: string) => void;
  onBookmark?: (resource: Resource) => void;
  /** Hiện menu quản lý khi ở Kho của tôi */
  ownerActions?: {
    onEdit: (resource: Resource) => void;
    onToggleVisibility: (resource: Resource) => void;
    onDelete: (resource: Resource) => void;
  };
}

/**
 * Thẻ học liệu 3D xúc giác:
 * - Bề mặt card-3d 3 tầng bóng đổ (KHÔNG dùng backdrop-filter trên thẻ trong lưới)
 * - Nghiêng 3D mượt tối đa ±5deg + vệt sáng phản chiếu qua rAF + CSS variables (0 React re-render)
 * - Tự tắt nghiêng trên màn hình cảm ứng & khi bật prefers-reduced-motion
 */
export const ResourceCard = memo(function ResourceCard({
  resource,
  viewMode,
  priority = false,
  liked,
  onOpen,
  onToggleLike,
  onBookmark,
  ownerActions,
}: ResourceCardProps) {
  const [poppingLike, setPoppingLike] = useState(false);
  const [poppingBookmark, setPoppingBookmark] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const node = cardRef.current;
    if (!node) return;
    const { clientX, clientY } = e;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (clientX - rect.left) / rect.width;
      const py = (clientY - rect.top) / rect.height;
      // Giới hạn tối đa ±5deg để dấu tiếng Việt luôn sắc nét, không mờ
      const ry = (px - 0.5) * 9;
      const rx = (0.5 - py) * 9;
      node.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      node.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      node.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      node.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    });
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const node = cardRef.current;
    if (!node) return;
    node.style.setProperty("--rx", "0deg");
    node.style.setProperty("--ry", "0deg");
  }, []);

  const def = typeDef(resource.resource_type);
  const TypeIcon = def.icon;
  const primarySubject = resource.subjects?.[0] ?? resource.subject;
  const color = subjectColor(primarySubject);
  const gradesMeta = formatGradesCompact(resource.grades, resource.grade);
  const subjectsMeta = formatSubjectsCompact(resource.subjects, resource.subject);
  const curriculumSummary = `${subjectsMeta.text} · ${gradesMeta.text}`;
  const curriculumFullTitle = `${subjectsMeta.fullTitle} · ${gradesMeta.fullTitle}`;
  const isAmberCta =
    resource.resource_type === "web_app" ||
    resource.resource_type === "game" ||
    resource.resource_type === "image";

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPoppingLike(true);
    window.setTimeout(() => setPoppingLike(false), 480);
    onToggleLike(resource.id);
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPoppingBookmark(true);
    window.setTimeout(() => setPoppingBookmark(false), 440);
    onBookmark?.(resource);
  };

  const footerMeta =
    resource.duration_minutes > 0 ? (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums">
        <Clock className="size-3.5" /> {resource.duration_minutes} phút
      </span>
    ) : resource.file_size > 0 ? (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums">
        <HardDrive className="size-3.5" /> {formatBytes(resource.file_size)}
      </span>
    ) : (
      <span className="text-xs font-medium text-muted-foreground">{FIXED_TEXTBOOK_SHORT}</span>
    );

  const actionIcon =
    resource.resource_type === "web_app" ? (
      <Play className="size-3.5 fill-current" />
    ) : resource.resource_type === "game" ? (
      <Gamepad2 className="size-3.5" />
    ) : resource.resource_type === "worksheet" ? (
      <Printer className="size-3.5" />
    ) : resource.resource_type === "image" ? (
      <Eye className="size-3.5" />
    ) : (
      <Download className="size-3.5" />
    );

  const ownerMenu = ownerActions ? (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Tùy chọn cho ${resource.title}`}
          onClick={(e) => e.stopPropagation()}
          className="size-8 rounded-full"
        >
          <MoreVertical className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onClick={() => ownerActions.onEdit(resource)}>
          <Edit3 className="size-4" /> Chỉnh sửa thông tin
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => ownerActions.onToggleVisibility(resource)}>
          {resource.visibility === "private" ? (
            <>
              <Globe className="size-4" /> Chuyển sang Công khai
            </>
          ) : (
            <>
              <Lock className="size-4" /> Chuyển sang Riêng tư
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => ownerActions.onDelete(resource)}
          className="text-destructive focus:text-destructive"
        >
          <Trash2 className="size-4" /> Xóa học liệu
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ) : null;

  const likeBtn = (
    <button
      type="button"
      aria-label={liked ? "Bỏ yêu thích" : "Yêu thích học liệu"}
      aria-pressed={liked}
      onClick={handleLike}
      className={cn(
        "relative inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold transition-colors cursor-pointer tabular-nums",
        liked
          ? "text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-300"
          : "text-muted-foreground hover:bg-muted",
      )}
    >
      {poppingLike && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-rose-400/75 animate-sparkle"
        />
      )}
      <Heart className={cn("size-3.5", liked && "fill-current", poppingLike && "animate-heart-pop")} />
      <span>{formatCount(resource.likes_count)}</span>
    </button>
  );

  const bookmarkBtn = onBookmark ? (
    <button
      type="button"
      aria-label="Lưu vào bộ sưu tập"
      title="Lưu vào bộ sưu tập"
      onClick={handleBookmark}
      className="relative rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-primary transition-colors cursor-pointer"
    >
      {poppingBookmark && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-amber-400/80 animate-sparkle"
        />
      )}
      <Bookmark className={cn("size-3.5", poppingBookmark && "animate-heart-pop text-amber-500")} />
    </button>
  ) : null;

  if (viewMode === "list") {
    return (
      <Card
        role="article"
        data-testid={`resource-card-${resource.slug}`}
        onClick={() => onOpen(resource)}
        className="group flex flex-col sm:flex-row gap-4 p-3.5 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-card-hover cursor-pointer"
      >
        <div className="relative aspect-[16/10] w-full sm:w-56 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-black/5 dark:ring-white/10">
          <ResolvedImage
            src={resource.thumbnail_url}
            alt={resource.title}
            resourceType={resource.resource_type}
            priority={priority}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <span
            className={cn(
              "absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold badge-3d",
              def.badgeClass,
            )}
          >
            <TypeIcon className="size-3" /> {def.badge}
          </span>
          {resource.visibility === "private" && (
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 badge-3d">
              <Lock className="size-3" /> Riêng tư
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col justify-between gap-2 min-w-0">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="size-2.5 rounded-full shrink-0 shadow-2xs" style={{ backgroundColor: color }} />
                <span
                  title={curriculumFullTitle}
                  data-testid="card-curriculum-meta"
                  className="truncate font-semibold text-foreground/85"
                >
                  {curriculumSummary}
                </span>
                <span className="hidden sm:inline text-muted-foreground/70">· {FIXED_TEXTBOOK_SHORT}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {likeBtn}
                {bookmarkBtn}
                {ownerMenu}
              </div>
            </div>

            <h3 className="mt-1 font-display text-base font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
              {resource.title}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{resource.description}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
            <div className="flex items-center gap-3 tabular-nums">
              {footerMeta}
              {resource.file_size > 0 && resource.duration_minutes > 0 && (
                <span className="text-xs text-muted-foreground">{formatBytes(resource.file_size)}</span>
              )}
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Eye className="size-3.5" /> {formatCount(resource.views_count)}
              </span>
            </div>
            <Button
              size="sm"
              variant={isAmberCta ? "amber" : "default"}
              className="rounded-full px-4"
              onClick={(e) => {
                e.stopPropagation();
                onOpen(resource);
              }}
            >
              {actionIcon}
              {def.action}
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  /* ---------- Chế độ Lưới (Grid 3D Tilt) ---------- */
  return (
    <div
      ref={cardRef}
      role="article"
      data-testid={`resource-card-${resource.slug}`}
      onClick={() => onOpen(resource)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="group flex h-full flex-col rounded-2xl border border-border bg-card text-card-foreground p-3 card-3d card-tilt cursor-pointer"
    >
      {/* Vệt sáng phản chiếu theo con trỏ chuột (bọc overflow-hidden riêng để KHÔNG làm phẳng preserve-3d) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl"
      >
        <div className="card-tilt-glare size-full" />
      </div>

      {/* Ảnh bìa tỷ lệ cố định 16:10 nổi Z-depth 18px khi hover (Zero CLS) */}
      <div className="card-z-media relative aspect-[16/10] w-full rounded-xl bg-muted ring-1 ring-black/6 dark:ring-white/12 shadow-xs">
        <div className="size-full overflow-hidden rounded-xl">
          <ResolvedImage
            src={resource.thumbnail_url}
            alt={resource.title}
            resourceType={resource.resource_type}
            priority={priority}
            className="transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </div>
        <span
          data-testid={`card-type-badge-${resource.resource_type}`}
          className={cn(
            "card-z-badge absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold badge-3d",
            def.badgeClass,
          )}
        >
          <TypeIcon className="size-3" /> {def.badge}
        </span>

        {resource.visibility === "private" ? (
          <span className="card-z-badge absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 badge-3d">
            <Lock className="size-3" /> Riêng tư
          </span>
        ) : resource.gallery_urls.length > 1 ? (
          <span className="card-z-badge absolute right-2.5 top-2.5 z-10 rounded-full bg-slate-900/75 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
            {resource.gallery_urls.length} ảnh
          </span>
        ) : null}
      </div>

      {/* Hàng metadata */}
      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="size-2.5 rounded-full shrink-0 shadow-2xs" style={{ backgroundColor: color }} />
          <span
            title={curriculumFullTitle}
            data-testid="card-curriculum-meta"
            className="truncate font-semibold text-muted-foreground"
          >
            {curriculumSummary}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {likeBtn}
          {bookmarkBtn}
          {ownerMenu}
        </div>
      </div>

      {/* Tiêu đề & mô tả */}
      <h3 className="mt-1.5 font-display text-[15px] font-bold leading-snug text-foreground line-clamp-2 group-hover:text-primary transition-colors">
        {resource.title}
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground line-clamp-2 flex-1">
        {resource.description || "Học liệu số Tiểu học theo bộ sách Kết nối tri thức với cuộc sống."}
      </p>

      {/* Chân thẻ với nút 3D nổi Z-depth 14px khi hover */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
        {footerMeta}
        <Button
          size="xs"
          variant={isAmberCta ? "amber" : "default"}
          className="card-z-cta rounded-full px-3.5 font-bold"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(resource);
          }}
        >
          {actionIcon}
          {def.action}
        </Button>
      </div>
    </div>
  );
});
