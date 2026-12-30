import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, RotateCcw, Sparkles } from "lucide-react";
import { siteConfig } from "@/config/site";
import type { Resource } from "@/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/primitives";
import { ResourceCard, type ResourceCardProps } from "@/components/catalog/ResourceCard";

interface ResourceGridProps {
  resources: Resource[];
  loading: boolean;
  viewMode: "grid" | "list";
  likedIds: Set<string>;
  onOpen: (r: Resource) => void;
  onToggleLike: (id: string) => void;
  onBookmark?: (r: Resource) => void;
  ownerActions?: ResourceCardProps["ownerActions"];
  emptyTitle?: string;
  emptyDescription?: string;
  onResetFilters?: () => void;
  onCreateFirst?: () => void;
}

export function ResourceGrid({
  resources,
  loading,
  viewMode,
  likedIds,
  onOpen,
  onToggleLike,
  onBookmark,
  ownerActions,
  emptyTitle = "Chưa tìm thấy học liệu Tiểu học phù hợp",
  emptyDescription = "Hãy thử bỏ bớt bộ lọc, chọn lớp/môn khác hoặc đăng học liệu mới nhé!",
  onResetFilters,
  onCreateFirst,
}: ResourceGridProps) {
  const [visibleCount, setVisibleCount] = useState<number>(siteConfig.pageSize);

  if (loading) {
    return (
      <div
        className={
          viewMode === "grid"
            ? "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            : "flex flex-col gap-4"
        }
        aria-busy="true"
        aria-label="Đang tải danh sách học liệu"
      >
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i} className="p-3">
            <Skeleton className="aspect-[16/10] w-full rounded-xl" />
            <div className="mt-3 flex justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-12" />
            </div>
            <Skeleton className="mt-2 h-5 w-4/5" />
            <Skeleton className="mt-1.5 h-4 w-full" />
            <div className="mt-3 flex justify-between pt-2 border-t border-border/50">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (resources.length === 0) {
    return (
      <Card className="relative overflow-hidden flex flex-col items-center justify-center gap-3.5 px-6 py-16 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 size-48 rounded-full bg-[#00B0F0]/18 dark:bg-[#00B0F0]/14 blur-3xl"
        />
        {/* Khối minh họa 3D đất nặn nổi */}
        <div className="relative flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00B0F0] to-[#0077B6] text-white clay-icon animate-float-mid">
          <Sparkles className="size-8" />
        </div>
        <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">{emptyTitle}</h3>
        <p className="max-w-md text-sm text-muted-foreground leading-relaxed">{emptyDescription}</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          {onResetFilters && (
            <Button variant="outline" onClick={onResetFilters} className="rounded-full px-5">
              <RotateCcw className="size-4" /> Đặt lại bộ lọc
            </Button>
          )}
          {onCreateFirst && (
            <Button onClick={onCreateFirst} className="rounded-full px-5 font-bold">
              <Plus className="size-4" /> Đăng học liệu đầu tiên
            </Button>
          )}
        </div>
      </Card>
    );
  }

  const sliced = resources.slice(0, visibleCount);
  const remaining = resources.length - sliced.length;

  return (
    <div className="relative z-0 isolate flex flex-col gap-6">
      <div
        data-testid="resource-grid"
        className={
          viewMode === "grid"
            ? "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            : "flex flex-col gap-4"
        }
      >
        {sliced.map((resource, idx) => (
          <motion.div
            key={resource.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: Math.min(idx, 10) * 0.028, ease: [0.22, 1, 0.36, 1] }}
            className="h-full"
          >
            <ResourceCard
              resource={resource}
              viewMode={viewMode}
              priority={idx < 4}
              liked={likedIds.has(resource.id)}
              onOpen={onOpen}
              onToggleLike={onToggleLike}
              onBookmark={onBookmark}
              ownerActions={ownerActions}
            />
          </motion.div>
        ))}
      </div>

      {remaining > 0 && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="lg"
            className="rounded-full px-8 tabular-nums"
            onClick={() => setVisibleCount((n) => n + siteConfig.pageSize)}
          >
            Xem thêm ({remaining} học liệu nữa)
          </Button>
        </div>
      )}
    </div>
  );
}
