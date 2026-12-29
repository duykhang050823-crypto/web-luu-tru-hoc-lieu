import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Edit3,
  FolderHeart,
  FolderPlus,
  LogIn,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useCollections, useLikedIds, useToggleLike } from "@/hooks/useCatalog";
import { cn } from "@/lib/utils";
import { repo } from "@/repositories";
import type { Collection, Resource } from "@/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { ResolvedImage } from "@/components/catalog/ResolvedImage";
import { ResourceCard } from "@/components/catalog/ResourceCard";
import { ResourceViewerModal } from "@/components/viewer/ResourceViewerModal";

interface CollectionsPageProps {
  onOpenAuth: () => void;
  onBookmark: (resource: Resource) => void;
}

export function CollectionsPage({ onOpenAuth, onBookmark }: CollectionsPageProps) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: collections = [], isLoading } = useCollections();
  const { data: likedList = [] } = useLikedIds();
  const toggleLike = useToggleLike(onOpenAuth);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCol, setEditingCol] = useState<Collection | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!activeId && collections.length > 0) setActiveId(collections[0].id);
    if (activeId && !collections.some((c) => c.id === activeId)) setActiveId(collections[0]?.id ?? null);
  }, [collections, activeId]);

  const activeCol = collections.find((c) => c.id === activeId) ?? null;

  const { data: colResources = [], isLoading: itemsLoading } = useQuery({
    queryKey: ["collection-items", activeId],
    queryFn: () => (activeId ? repo.listCollectionResources(activeId) : Promise.resolve([])),
    enabled: Boolean(user && activeId),
  });

  const likedSet = useMemo(() => new Set(likedList), [likedList]);

  const openCreate = () => {
    setEditingCol(null);
    setName("");
    setDescription("");
    setFormOpen(true);
  };

  const openEdit = (col: Collection) => {
    setEditingCol(col);
    setName(col.name);
    setDescription(col.description);
    setFormOpen(true);
  };

  const handleSaveCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      if (editingCol) {
        await repo.updateCollection(editingCol.id, { name, description });
        toast.success(`Đã đổi tên bộ sưu tập thành “${name.trim()}”.`);
      } else {
        const created = await repo.createCollection(name, description);
        setActiveId(created.id);
        toast.success(`Đã tạo bộ sưu tập “${created.name}”!`);
      }
      await qc.invalidateQueries({ queryKey: ["collections"] });
      setFormOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể lưu bộ sưu tập.");
    }
  };

  const handleDeleteCollection = async (col: Collection) => {
    if (!window.confirm(`Xóa bộ sưu tập “${col.name}”? (Các học liệu bên trong không bị xóa.)`)) return;
    await repo.deleteCollection(col.id);
    await qc.invalidateQueries({ queryKey: ["collections"] });
    toast.success("Đã xóa bộ sưu tập.");
  };

  const handleRemoveItem = async (resource: Resource) => {
    if (!activeCol) return;
    await repo.removeFromCollection(activeCol.id, resource.id);
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["collections"] }),
      qc.invalidateQueries({ queryKey: ["collection-items", activeCol.id] }),
    ]);
    toast.info(`Đã gỡ “${resource.title}” khỏi bộ sưu tập.`);
  };

  if (!user) {
    return (
      <Card className="mx-auto max-w-lg flex flex-col items-center gap-4 p-10 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary-soft-foreground">
          <FolderHeart className="size-7" />
        </div>
        <h1 className="font-display text-2xl font-bold">Bộ sưu tập bài dạy cá nhân</h1>
        <p className="text-sm text-muted-foreground">
          Đăng nhập để gom bất kỳ học liệu công khai nào vào các thư mục theo tuần/chủ đề như{" "}
          <em>“Toán 3 - Tuần 10”</em>, <em>“Trò chơi khởi động”</em> hay <em>“KHBD Học kì 2”</em>.
        </p>
        <Button size="lg" onClick={onOpenAuth} className="rounded-full px-6">
          <LogIn className="size-4" /> Đăng nhập để dùng Bộ sưu tập
        </Button>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-foreground">Bộ sưu tập cá nhân</h1>
          <p className="text-sm text-muted-foreground">
            Lưu trữ và sắp xếp học liệu theo tuần học, môn học hoặc hoạt động trên lớp.
          </p>
        </div>
        <Button onClick={openCreate} className="rounded-full" data-testid="new-collection-page-btn">
          <FolderPlus className="size-4" /> Tạo bộ sưu tập mới
        </Button>
      </div>

      {isLoading ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">Đang tải bộ sưu tập…</Card>
      ) : collections.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 p-12 text-center">
          <FolderHeart className="size-10 text-primary" />
          <h2 className="font-display text-lg font-bold">Bạn chưa có bộ sưu tập nào</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Tạo bộ sưu tập đầu tiên rồi bấm biểu tượng đánh dấu trên bất kỳ học liệu nào để lưu vào đây.
          </p>
          <Button onClick={openCreate} className="rounded-full mt-1">
            <FolderPlus className="size-4" /> Tạo bộ sưu tập đầu tiên
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
          {/* Danh sách bộ sưu tập */}
          <aside className="flex flex-col gap-2.5">
            {collections.map((col) => {
              const active = col.id === activeId;
              return (
                <Card
                  key={col.id}
                  onClick={() => setActiveId(col.id)}
                  className={cn(
                    "p-3.5 transition-all cursor-pointer",
                    active ? "border-primary ring-2 ring-primary/20 bg-primary-soft/35" : "hover:bg-accent/40",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display font-bold text-foreground truncate">{col.name}</div>
                      {col.description && (
                        <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{col.description}</p>
                      )}
                      <div className="mt-1.5 text-xs font-semibold text-primary">{col.item_count} học liệu</div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Đổi tên ${col.name}`}
                        onClick={() => openEdit(col)}
                        className="size-7"
                      >
                        <Edit3 className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Xóa ${col.name}`}
                        onClick={() => void handleDeleteCollection(col)}
                        className="size-7 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                  {col.preview_thumbnails.length > 0 && (
                    <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                      {col.preview_thumbnails.map((src, i) => (
                        <div key={`${src}-${i}`} className="aspect-[16/10] overflow-hidden rounded-md bg-muted">
                          <ResolvedImage src={src} alt="" />
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </aside>

          {/* Học liệu trong bộ sưu tập đang chọn */}
          <div className="flex flex-col gap-4">
            {activeCol && (
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-foreground">{activeCol.name}</h2>
                  {activeCol.description && <p className="text-sm text-muted-foreground">{activeCol.description}</p>}
                </div>
              </div>
            )}

            {itemsLoading ? (
              <Card className="p-10 text-center text-sm text-muted-foreground">Đang tải học liệu trong bộ sưu tập…</Card>
            ) : colResources.length === 0 ? (
              <Card className="p-12 text-center text-sm text-muted-foreground">
                Bộ sưu tập này chưa có học liệu nào. Hãy duyệt <strong>Kho công khai</strong> và bấm biểu tượng{" "}
                <strong>Lưu</strong> để thêm vào đây.
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {colResources.map((r) => (
                  <div key={r.id} className="relative">
                    <ResourceCard
                      resource={r}
                      viewMode="grid"
                      liked={likedSet.has(r.id)}
                      onOpen={setSelectedResource}
                      onToggleLike={(id) => toggleLike.mutate(id)}
                      onBookmark={onBookmark}
                    />
                    <button
                      type="button"
                      aria-label={`Gỡ ${r.title} khỏi bộ sưu tập`}
                      title="Gỡ khỏi bộ sưu tập"
                      onClick={() => void handleRemoveItem(r)}
                      className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm hover:bg-destructive hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hộp thoại tạo/sửa bộ sưu tập */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCol ? "Sửa bộ sưu tập" : "Tạo bộ sưu tập mới"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveCollection} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="col-name">Tên bộ sưu tập *</Label>
              <Input
                id="col-name"
                required
                placeholder="VD: Toán 3 - Tuần 10"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="col-desc">Mô tả ngắn</Label>
              <Textarea
                id="col-desc"
                rows={2}
                placeholder="Ghi chú nội dung hoặc tuần dạy…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Hủy
              </Button>
              <Button type="submit">Lưu bộ sưu tập</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ResourceViewerModal
        resource={selectedResource}
        open={Boolean(selectedResource)}
        onOpenChange={(open) => !open && setSelectedResource(null)}
        liked={selectedResource ? likedSet.has(selectedResource.id) : false}
        onToggleLike={(id) => toggleLike.mutate(id)}
        onBookmark={onBookmark}
      />
    </div>
  );
}
