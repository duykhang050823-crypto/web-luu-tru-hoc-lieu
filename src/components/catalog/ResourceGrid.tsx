import { useState } from "react";
import { Plus, RotateCcw, SearchX } from "lucide-react";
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
  emptyTitle = "Không tìm thấy học liệu phù hợp",
  emptyDescription = "Hãy thử bỏ bớt bộ lọc hoặc nhập từ khóa ngắn gọn hơn (có dấu hoặc không dấu đều được).",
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
      <Card className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary-soft-foreground">
          <SearchX className="size-7" />
        </div>
        <h3 className="font-display text-lg font-bold text-foreground">{emptyTitle}</h3>
        <p className="max-w-md text-sm text-muted-foreground">{emptyDescription}</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
          {onResetFilters && (
            <Button variant="outline" onClick={onResetFilters} className="rounded-full">
              <RotateCcw className="size-4" /> Đặt lại bộ lọc
            </Button>
          )}
          {onCreateFirst && (
            <Button onClick={onCreateFirst} className="rounded-full">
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
    <div className="flex flex-col gap-6">
      <div
        data-testid="resource-grid"
        className={
          viewMode === "grid"
            ? "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            : "flex flex-col gap-4"
        }
      >
        {sliced.map((resource, idx) => (
          <ResourceCard
            key={resource.id}
            resource={resource}
            viewMode={viewMode}
            priority={idx < 4}
            liked={likedIds.has(resource.id)}
            onOpen={onOpen}
            onToggleLike={onToggleLike}
            onBookmark={onBookmark}
            ownerActions={ownerActions}
          />
        ))}
      </div>

      {remaining > 0 && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="lg"
            className="rounded-full px-8"
            onClick={() => setVisibleCount((n) => n + siteConfig.pageSize)}
          >
            Xem thêm ({remaining} học liệu nữa)
          </Button>
        </div>
      )}
    </div>
  );
}
