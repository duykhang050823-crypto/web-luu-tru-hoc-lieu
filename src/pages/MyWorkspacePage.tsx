import { useCallback, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Globe,
  Heart,
  Layers,
  Lock,
  LogIn,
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
import { WorkspaceHeroBanner } from "@/components/hero/PortalHero";
import { FilterBar } from "@/components/catalog/FilterBar";
import { ResourceGrid } from "@/components/catalog/ResourceGrid";
import { ResourceViewerModal } from "@/components/viewer/ResourceViewerModal";

interface MyWorkspacePageProps {
  onOpenAuth: () => void;
  onOpenUpload: (editing?: Resource) => void;
  onBookmark: (resource: Resource) => void;
}

const PILL_SPRING = { type: "spring" as const, stiffness: 420, damping: 32 };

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
            grade: resource.grade,
            grades: resource.grades,
            subject: resource.subject,
            subjects: resource.subjects,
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
        <div className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00B0F0] to-[#0077B6] text-white clay-icon">
          <Layers className="size-8" />
        </div>
        <h1 className="font-display text-2xl font-bold">Không gian cá nhân của bạn</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Đăng nhập bằng Gmail để tải lên, lưu trữ KHBD, Phiếu học tập, Trò chơi, Web App Tiểu học (KNTT) ở chế độ{" "}
          <strong>Công khai</strong> hoặc <strong>Riêng tư</strong> chỉ mình bạn xem.
        </p>
        <Button size="lg" onClick={onOpenAuth} className="rounded-full px-6 font-bold">
          <LogIn className="size-4" /> Đăng nhập / Đăng ký
        </Button>
      </Card>
    );
  }

  const statCards = [
    {
      label: "Tổng học liệu",
      value: String(stats.total),
      sub: "Học liệu trong kho cá nhân",
      icon: Layers,
      iconBg: "from-[#00B0F0] to-[#0077B6]",
      tint: "hover:border-[#00B0F0]/60 dark:hover:border-[#00B0F0]/45",
      labelColor: "text-[#0077B6] dark:text-[#38BDF8]",
    },
    {
      label: "Công khai",
      value: String(stats.pub),
      sub: "Đang chia sẻ cho giáo viên",
      icon: Globe,
      iconBg: "from-sky-400 to-blue-600",
      tint: "hover:border-sky-300/80 dark:hover:border-sky-500/45",
      labelColor: "text-sky-700 dark:text-sky-300",
    },
    {
      label: "Riêng tư",
      value: String(stats.priv),
      sub: "Bản nháp chỉ mình bạn xem",
      icon: Lock,
      iconBg: "from-amber-400 to-orange-500",
      tint: "hover:border-amber-300/80 dark:hover:border-amber-500/40",
      labelColor: "text-amber-700 dark:text-amber-300",
    },
    {
      label: "Thích · Tải về",
      value: `${formatCount(stats.likes)} / ${formatCount(stats.downloads)}`,
      sub: "Lượt yêu thích & lượt tải",
      icon: Heart,
      iconBg: "from-rose-400 to-rose-600",
      tint: "hover:border-rose-300/80 dark:hover:border-rose-500/40",
      labelColor: "text-rose-600 dark:text-rose-300",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <WorkspaceHeroBanner
        userName={user.profile.full_name}
        isDemoMode={isDemoMode}
        onExport={handleExport}
        onImportClick={() => importRef.current?.click()}
        onOpenUpload={() => onOpenUpload()}
      />

      {isDemoMode && (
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
      )}

      {/* 4 Thẻ thống kê 3D Clay nổi khối (xóa cảm giác hộp trắng trống trải) */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4" data-testid="workspace-stats">
        {statCards.map((item) => (
          <Card
            key={item.label}
            className={cn(
              "group relative overflow-hidden p-4 sm:p-5 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:shadow-card-hover",
              item.tint,
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className={cn("text-xs font-bold uppercase tracking-wide", item.labelColor)}>
                  {item.label}
                </div>
                <motion.div
                  key={item.value}
                  initial={{ opacity: 0.4, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-2 font-display text-3xl font-extrabold tracking-tight text-foreground tabular-nums"
                >
                  {item.value}
                </motion.div>
                <p className="mt-1 text-xs text-muted-foreground truncate">{item.sub}</p>
              </div>
              <div
                className={cn(
                  "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white clay-icon transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3",
                  item.iconBg,
                )}
              >
                <item.icon className="relative z-10 size-5" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Tab lọc quyền hiển thị trượt lò xo layoutId */}
      <div
        role="tablist"
        aria-label="Lọc theo quyền hiển thị"
        className="inline-flex w-fit flex-wrap items-center gap-1 rounded-full border border-border/80 bg-card/85 p-1 shadow-xs"
      >
        {(
          [
            { key: "all", label: `Tất cả (${stats.total})` },
            { key: "public", label: `Công khai (${stats.pub})` },
            { key: "private", label: `Riêng tư (${stats.priv})` },
          ] as const
        ).map((t) => {
          const active = visTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setVisTab(t.key)}
              className={cn(
                "relative min-h-[38px] rounded-full px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer tabular-nums",
                active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {active && (
                <motion.span
                  layoutId="workspace-vis-pill"
                  transition={PILL_SPRING}
                  className="absolute inset-0 rounded-full bg-primary shadow-xs"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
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
        emptyTitle="Chưa có học liệu Tiểu học nào trong mục này"
        emptyDescription="Tải lên Web App, Trò chơi, Tranh ảnh, KHBD hoặc Phiếu học tập đầu tiên của bạn — chọn Công khai để chia sẻ hoặc Riêng tư để lưu trữ cá nhân."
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
