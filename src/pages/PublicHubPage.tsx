import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { applyFilters, DEFAULT_FILTERS, facetOptions, filtersToParams, parseFilters, type FilterState } from "@/lib/filters";
import { useLikedIds, usePublicResources, useToggleLike } from "@/hooks/useCatalog";
import { repo } from "@/repositories";
import type { Resource } from "@/types";
import { PublicPortalHero } from "@/components/hero/PortalHero";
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
  const catalogRef = useRef<HTMLDivElement>(null);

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
      setSearchParams((prev) => filtersToParams(next, prev), { replace: true });
    },
    [setSearchParams],
  );

  const handleOpen = useCallback(
    (r: Resource) => {
      setSelected(r);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set("xem", r.slug);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const handleCloseViewer = useCallback(
    (open: boolean) => {
      if (!open) {
        setSelected(null);
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            next.delete("xem");
            return next;
          },
          { replace: true },
        );
      }
    },
    [setSearchParams],
  );

  const handleExplore = useCallback(() => {
    catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleToggleLike = useCallback((id: string) => toggleLike.mutate(id), [toggleLike]);

  const filtered = useMemo(() => applyFilters(resources, filters), [resources, filters]);
  const facets = useMemo(() => facetOptions(resources, filters), [resources, filters]);

  const activeResource = useMemo(
    () => (selected ? resources.find((r) => r.id === selected.id) ?? selected : null),
    [selected, resources],
  );

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <PublicPortalHero
        totalPublic={resources.length}
        onExplore={handleExplore}
        onOpenUpload={onOpenUpload}
      />

      <div ref={catalogRef} id="kho-hoc-lieu" className="scroll-mt-20 flex flex-col gap-5">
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
      </div>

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
