import { memo, useState } from "react";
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
import { FIXED_TEXTBOOK_SHORT, subjectColor, subjectLabel } from "@/lib/curriculum";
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
  const [popping, setPopping] = useState(false);
  const def = typeDef(resource.resource_type);
  const TypeIcon = def.icon;
  const color = subjectColor(resource.subject);
  const isAmberCta =
    resource.resource_type === "web_app" ||
    resource.resource_type === "game" ||
    resource.resource_type === "image";

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPopping(true);
    window.setTimeout(() => setPopping(false), 420);
    onToggleLike(resource.id);
  };

  const footerMeta =
    resource.duration_minutes > 0 ? (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Clock className="size-3.5" /> {resource.duration_minutes} phút
      </span>
    ) : resource.file_size > 0 ? (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <HardDrive className="size-3.5" /> {formatBytes(resource.file_size)}
      </span>
    ) : (
      <span className="text-xs text-muted-foreground">{FIXED_TEXTBOOK_SHORT}</span>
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

  if (viewMode === "list") {
    return (
      <Card
        role="article"
        data-testid={`resource-card-${resource.slug}`}
        onClick={() => onOpen(resource)}
        className="group flex flex-col sm:flex-row gap-4 p-3.5 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-card-hover cursor-pointer"
      >
        {/* Ảnh bìa */}
        <div className="relative aspect-[16/10] w-full sm:w-56 shrink-0 overflow-hidden rounded-xl bg-muted">
          <ResolvedImage
            src={resource.thumbnail_url}
            alt={resource.title}
            priority={priority}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <span
            className={cn(
              "absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-sm",
              def.badgeClass,
            )}
          >
            <TypeIcon className="size-3" /> {def.badge}
          </span>
          {resource.visibility === "private" && (
            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 backdrop-blur-xs">
              <Lock className="size-3" /> Riêng tư
            </span>
          )}
        </div>

        {/* Nội dung */}
        <div className="flex flex-1 flex-col justify-between gap-2 min-w-0">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                <span className="truncate font-semibold text-foreground/85">
                  {subjectLabel(resource.subject)} · Lớp {resource.grade}
                </span>
                <span className="hidden sm:inline text-muted-foreground/70">· {FIXED_TEXTBOOK_SHORT}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label={liked ? "Bỏ yêu thích" : "Yêu thích học liệu"}
                  aria-pressed={liked}
                  onClick={handleLike}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold transition-colors cursor-pointer",
                    liked ? "text-rose-600 bg-rose-50 dark:bg-rose-950/50" : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  <Heart className={cn("size-3.5", liked && "fill-current", popping && "animate-heart-pop")} />
                  <span>{formatCount(resource.likes_count)}</span>
                </button>
                {onBookmark && (
                  <button
                    type="button"
                    aria-label="Lưu vào bộ sưu tập"
                    title="Lưu vào bộ sưu tập"
                    onClick={(e) => {
                      e.stopPropagation();
                      onBookmark(resource);
                    }}
                    className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-primary cursor-pointer"
                  >
                    <Bookmark className="size-3.5" />
                  </button>
                )}
                {ownerMenu}
              </div>
            </div>

            <h3 className="mt-1 font-display text-base font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
              {resource.title}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{resource.description}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/60">
            <div className="flex items-center gap-3">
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

  /* ---------- Chế độ Lưới (Grid) ---------- */
  return (
    <Card
      role="article"
      data-testid={`resource-card-${resource.slug}`}
      onClick={() => onOpen(resource)}
      className="group flex flex-col overflow-hidden p-3 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-card-hover cursor-pointer"
    >
      {/* Ảnh bìa tỷ lệ cố định 16:10 */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted">
        <ResolvedImage
          src={resource.thumbnail_url}
          alt={resource.title}
          priority={priority}
          className="transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <span
          className={cn(
            "absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-sm",
            def.badgeClass,
          )}
        >
          <TypeIcon className="size-3" /> {def.badge}
        </span>

        {resource.visibility === "private" ? (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 backdrop-blur-xs">
            <Lock className="size-3" /> Riêng tư
          </span>
        ) : resource.gallery_urls.length > 1 ? (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-slate-900/70 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
            {resource.gallery_urls.length} ảnh
          </span>
        ) : null}
      </div>

      {/* Hàng metadata: Môn/Lớp bên trái · Tim + Bookmark bên phải */}
      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
          <span className="truncate font-semibold text-muted-foreground">
            {subjectLabel(resource.subject)} · Lớp {resource.grade}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            aria-label={liked ? "Bỏ yêu thích" : "Yêu thích học liệu"}
            aria-pressed={liked}
            onClick={handleLike}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold transition-colors cursor-pointer",
              liked ? "text-rose-600 bg-rose-50 dark:bg-rose-950/50" : "text-muted-foreground hover:bg-muted",
            )}
          >
            <Heart className={cn("size-3.5", liked && "fill-current", popping && "animate-heart-pop")} />
            <span>{formatCount(resource.likes_count)}</span>
          </button>

          {onBookmark && (
            <button
              type="button"
              aria-label="Lưu vào bộ sưu tập"
              title="Lưu vào bộ sưu tập"
              onClick={(e) => {
                e.stopPropagation();
                onBookmark(resource);
              }}
              className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-primary cursor-pointer"
            >
              <Bookmark className="size-3.5" />
            </button>
          )}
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

      {/* Chân thẻ */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
        {footerMeta}
        <Button
          size="xs"
          variant={isAmberCta ? "amber" : "default"}
          className="rounded-full px-3.5 font-bold"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(resource);
          }}
        >
          {actionIcon}
          {def.action}
        </Button>
      </div>
    </Card>
  );
});
