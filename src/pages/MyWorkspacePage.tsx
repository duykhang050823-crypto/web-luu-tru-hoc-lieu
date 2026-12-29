import { useCallback, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Download,
  Globe,
  Heart,
  Layers,
  Lock,
  LogIn,
  Plus,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useLikedIds, useMyResources, useToggleLike } from "@/hooks/useCatalog";
import { applyFilters, DEFAULT_FILTERS, facetOptions, type FilterState } from "@/lib/filters";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import { isDemoMode, repo } from "@/repositories";
import type { BackupPayload, Resource } from "@/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterBar } from "@/components/catalog/FilterBar";
import { ResourceGrid } from "@/components/catalog/ResourceGrid";
import { ResourceViewerModal } from "@/components/viewer/ResourceViewerModal";

interface MyWorkspacePageProps {
  onOpenAuth: () => void;
  onOpenUpload: (editing?: Resource) => void;
  onBookmark: (resource: Resource) => void;
}

export function MyWorkspacePage({ onOpenAuth, onOpenUpload, onBookmark }: MyWorkspacePageProps) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: myResources = [], isLoading } = useMyResources();
  const { data: likedList = [] } = useLikedIds();
  const toggleLike = useToggleLike(onOpenAuth);

  const [visTab, setVisTab] = useState<"all" | "public" | "private">("all");
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [selected, setSelected] = useState<Resource | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const likedSet = useMemo(() => new Set(likedList), [likedList]);

  const stats = useMemo(() => {
    const pub = myResources.filter((r) => r.visibility === "public").length;
    const priv = myResources.length - pub;
    const likes = myResources.reduce((s, r) => s + r.likes_count, 0);
    const downloads = myResources.reduce((s, r) => s + r.downloads_count, 0);
    return { total: myResources.length, pub, priv, likes, downloads };
  }, [myResources]);

  const scoped = useMemo(
    () => (visTab === "all" ? myResources : myResources.filter((r) => r.visibility === visTab)),
    [myResources, visTab],
  );
  const filtered = useMemo(() => applyFilters(scoped, filters), [scoped, filters]);
  const facets = useMemo(() => facetOptions(scoped, filters), [scoped, filters]);

  const handleToggleLike = useCallback((id: string) => toggleLike.mutate(id), [toggleLike]);

  const handleToggleVisibility = useCallback(
    async (resource: Resource) => {
      const nextVis = resource.visibility === "public" ? "private" : "public";
      try {
        await repo.updateResource(
          resource.id,
          {
            title: resource.title,
            description: resource.description,
            pedagogical_notes: resource.pedagogical_notes,
            resource_type: resource.resource_type,
            visibility: nextVis,
            level: resource.level,
            grade: resource.grade,
            subject: resource.subject,
            textbook_series: resource.textbook_series,
            chapter: resource.chapter,
            lesson: resource.lesson,
            external_url: resource.external_url,
            duration_minutes: resource.duration_minutes,
            tags: resource.tags,
            is_free: resource.is_free,
          },
          {},
        );
        await Promise.all([
          qc.invalidateQueries({ queryKey: ["my-resources"] }),
          qc.invalidateQueries({ queryKey: ["public-resources"] }),
        ]);
        toast.success(
          nextVis === "public"
            ? `Đã chuyển “${resource.title}” sang Công khai.`
            : `Đã chuyển “${resource.title}” sang Riêng tư.`,
        );
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Không thể đổi quyền hiển thị.");
      }
    },
    [qc],
  );

  const handleDelete = useCallback(
    async (resource: Resource) => {
      if (!window.confirm(`Bạn chắc chắn muốn xóa học liệu “${resource.title}”?`)) return;
      try {
        await repo.deleteResource(resource.id);
        await Promise.all([
          qc.invalidateQueries({ queryKey: ["my-resources"] }),
          qc.invalidateQueries({ queryKey: ["public-resources"] }),
          qc.invalidateQueries({ queryKey: ["collections"] }),
        ]);
        toast.success("Đã xóa học liệu.");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Không thể xóa học liệu.");
      }
    },
    [qc],
  );

  const ownerActions = useMemo(
    () => ({
      onEdit: (r: Resource) => onOpenUpload(r),
      onToggleVisibility: (r: Resource) => void handleToggleVisibility(r),
      onDelete: (r: Resource) => void handleDelete(r),
    }),
    [onOpenUpload, handleToggleVisibility, handleDelete],
  );

  const handleExport = async () => {
    if (!repo.exportBackup) return;
    try {
      const data = await repo.exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sao-luu-hoc-lieu-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Đã xuất sao lưu ${data.resources.length} học liệu & ${data.collections.length} bộ sưu tập.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể xuất sao lưu.");
    }
  };

  const handleImport = async (file?: File) => {
    if (!file || !repo.importBackup) return;
    try {
      const text = await file.text();
      const payload = JSON.parse(text) as BackupPayload;
      const res = await repo.importBackup(payload);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["my-resources"] }),
        qc.invalidateQueries({ queryKey: ["public-resources"] }),
        qc.invalidateQueries({ queryKey: ["collections"] }),
      ]);
      toast.success(`Đã khôi phục ${res.resources} học liệu và ${res.collections} bộ sưu tập!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Tệp JSON không hợp lệ.");
    }
  };

  if (!user) {
    return (
      <Card className="mx-auto max-w-lg flex flex-col items-center gap-4 p-10 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary-soft-foreground">
          <Layers className="size-7" />
        </div>
        <h1 className="font-display text-2xl font-bold">Không gian cá nhân của bạn</h1>
        <p className="text-sm text-muted-foreground">
          Đăng nhập bằng Email để tải lên, lưu trữ giáo án, trò chơi PowerPoint, Web App ở chế độ{" "}
          <strong>Công khai</strong> hoặc <strong>Riêng tư</strong> chỉ mình bạn xem.
        </p>
        <Button size="lg" onClick={onOpenAuth} className="rounded-full px-6">
          <LogIn className="size-4" /> Đăng nhập / Đăng ký
        </Button>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Tiêu đề & Nút sao lưu */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-foreground">Kho học liệu của tôi</h1>
          <p className="text-sm text-muted-foreground">
            Quản lý các học liệu Công khai và bản nháp Riêng tư của <strong>{user.profile.full_name}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isDemoMode && (
            <>
              <Button variant="outline" size="sm" onClick={handleExport} className="rounded-full">
                <Download className="size-4" /> Xuất JSON
              </Button>
              <Button variant="outline" size="sm" onClick={() => importRef.current?.click()} className="rounded-full">
                <Upload className="size-4" /> Nhập JSON
              </Button>
              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  void handleImport(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </>
          )}
          <Button onClick={() => onOpenUpload()} className="rounded-full">
            <Plus className="size-4" /> Đăng học liệu mới
          </Button>
        </div>
      </div>

      {/* Thẻ thống kê nhanh */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs font-semibold text-muted-foreground">Tổng học liệu</div>
          <div className="mt-1 font-display text-2xl font-extrabold text-foreground">{stats.total}</div>
        </Card>
        <Card className="p-4">
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-300">
            <Globe className="size-3.5" /> Công khai
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold text-foreground">{stats.pub}</div>
        </Card>
        <Card className="p-4">
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
            <Lock className="size-3.5" /> Riêng tư
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold text-foreground">{stats.priv}</div>
        </Card>
        <Card className="p-4">
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
            <Heart className="size-3.5" /> Thích · Tải về
          </div>
          <div className="mt-1 font-display text-2xl font-extrabold text-foreground">
            {formatCount(stats.likes)} <span className="text-sm font-semibold text-muted-foreground">/ {formatCount(stats.downloads)}</span>
          </div>
        </Card>
      </div>

      {/* Tab Công khai / Riêng tư */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: `Tất cả (${stats.total})` },
            { key: "public", label: `Công khai (${stats.pub})` },
            { key: "private", label: `Riêng tư (${stats.priv})` },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setVisTab(t.key)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-semibold transition-all cursor-pointer",
              visTab === t.key
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-card/85 text-muted-foreground border border-border hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <FilterBar
        filters={filters}
        onChange={setFilters}
        chapters={facets.chapters}
        lessons={facets.lessons}
        resultCount={filtered.length}
      />

      <ResourceGrid
        resources={filtered}
        loading={isLoading}
        viewMode={filters.view}
        likedIds={likedSet}
        onOpen={setSelected}
        onToggleLike={handleToggleLike}
        onBookmark={onBookmark}
        ownerActions={ownerActions}
        emptyTitle="Chưa có học liệu nào trong mục này"
        emptyDescription="Tải lên giáo án, trò chơi PowerPoint, tranh ảnh hoặc Web App đầu tiên của bạn — chọn Công khai để chia sẻ hoặc Riêng tư để lưu trữ cá nhân."
        onResetFilters={() => {
          setVisTab("all");
          setFilters(DEFAULT_FILTERS);
        }}
        onCreateFirst={() => onOpenUpload()}
      />

      <ResourceViewerModal
        resource={selected ? myResources.find((r) => r.id === selected.id) ?? selected : null}
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        liked={selected ? likedSet.has(selected.id) : false}
        onToggleLike={handleToggleLike}
        onBookmark={onBookmark}
      />
    </div>
  );
}
