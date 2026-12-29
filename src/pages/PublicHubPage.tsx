import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { applyFilters, DEFAULT_FILTERS, facetOptions, filtersToParams, parseFilters, type FilterState } from "@/lib/filters";
import { useLikedIds, usePublicResources, useToggleLike } from "@/hooks/useCatalog";
import { repo } from "@/repositories";
import type { Resource } from "@/types";
import { FilterBar } from "@/components/catalog/FilterBar";
import { ResourceGrid } from "@/components/catalog/ResourceGrid";
import { ResourceViewerModal } from "@/components/viewer/ResourceViewerModal";

interface PublicHubPageProps {
  onRequireAuth: () => void;
  onBookmark: (resource: Resource) => void;
  onOpenUpload: () => void;
}

export function PublicHubPage({ onRequireAuth, onBookmark, onOpenUpload }: PublicHubPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: resources = [], isLoading } = usePublicResources();
  const { data: likedList = [] } = useLikedIds();
  const toggleLike = useToggleLike(onRequireAuth);

  const [selected, setSelected] = useState<Resource | null>(null);
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const likedSet = useMemo(() => new Set(likedList), [likedList]);

  // Đồng bộ URL ?xem=<slug> để chia sẻ liên kết trực tiếp
  const xemSlug = searchParams.get("xem");
  useEffect(() => {
    if (!xemSlug) {
      setSelected(null);
      return;
    }
    const found = resources.find((r) => r.slug === xemSlug);
    if (found) {
      setSelected(found);
      return;
    }
    let cancelled = false;
    void repo.getResourceBySlug(xemSlug).then((item) => {
      if (!cancelled && item) setSelected(item);
    });
    return () => {
      cancelled = true;
    };
  }, [xemSlug, resources]);

  const handleFiltersChange = useCallback(
    (next: FilterState) => {
      setSearchParams(filtersToParams(next, searchParams), { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleOpen = useCallback(
    (r: Resource) => {
      setSelected(r);
      const next = new URLSearchParams(searchParams);
      next.set("xem", r.slug);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleCloseViewer = useCallback(
    (open: boolean) => {
      if (!open) {
        setSelected(null);
        const next = new URLSearchParams(searchParams);
        next.delete("xem");
        setSearchParams(next, { replace: true });
      }
    },
    [searchParams, setSearchParams],
  );

  const handleToggleLike = useCallback((id: string) => toggleLike.mutate(id), [toggleLike]);

  const filtered = useMemo(() => applyFilters(resources, filters), [resources, filters]);
  const facets = useMemo(() => facetOptions(resources, filters), [resources, filters]);

  // Cập nhật bản đang mở nếu likes_count thay đổi
  const activeResource = useMemo(
    () => (selected ? resources.find((r) => r.id === selected.id) ?? selected : null),
    [selected, resources],
  );

  return (
    <div className="flex flex-col gap-5">
      <FilterBar
        filters={filters}
        onChange={handleFiltersChange}
        chapters={facets.chapters}
        lessons={facets.lessons}
        resultCount={filtered.length}
      />

      <ResourceGrid
        resources={filtered}
        loading={isLoading}
        viewMode={filters.view}
        likedIds={likedSet}
        onOpen={handleOpen}
        onToggleLike={handleToggleLike}
        onBookmark={onBookmark}
        onResetFilters={() => handleFiltersChange({ ...DEFAULT_FILTERS, sort: filters.sort, view: filters.view })}
        onCreateFirst={onOpenUpload}
      />

      <ResourceViewerModal
        resource={activeResource}
        open={Boolean(activeResource)}
        onOpenChange={handleCloseViewer}
        liked={activeResource ? likedSet.has(activeResource.id) : false}
        onToggleLike={handleToggleLike}
        onBookmark={onBookmark}
      />
    </div>
  );
}
