import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FolderPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useCollections } from "@/hooks/useCatalog";
import { repo } from "@/repositories";
import type { Resource } from "@/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Checkbox, Separator } from "@/components/ui/primitives";

interface BookmarkDialogProps {
  resource: Resource | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BookmarkDialog({ resource, open, onOpenChange }: BookmarkDialogProps) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: collections = [], isLoading } = useCollections();
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open || !resource || !user) return;
    let cancelled = false;
    void repo.listCollectionIdsForResource(resource.id).then((ids) => {
      if (!cancelled) setCheckedIds(new Set(ids));
    });
    return () => {
      cancelled = true;
    };
  }, [open, resource, user]);

  if (!resource) return null;

  const toggle = async (collectionId: string, name: string) => {
    const isIn = checkedIds.has(collectionId);
    const next = new Set(checkedIds);
    if (isIn) next.delete(collectionId);
    else next.add(collectionId);
    setCheckedIds(next);

    try {
      if (isIn) {
        await repo.removeFromCollection(collectionId, resource.id);
        toast.info(`Đã gỡ khỏi “${name}”.`);
      } else {
        await repo.addToCollection(collectionId, resource.id);
        toast.success(`Đã lưu vào bộ sưu tập “${name}”!`);
      }
      void qc.invalidateQueries({ queryKey: ["collections"] });
      void qc.invalidateQueries({ queryKey: ["collection-items", collectionId] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể cập nhật bộ sưu tập.");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const col = await repo.createCollection(newName.trim());
      await repo.addToCollection(col.id, resource.id);
      setCheckedIds((prev) => new Set(prev).add(col.id));
      setNewName("");
      toast.success(`Đã tạo bộ sưu tập “${col.name}” và lưu học liệu!`);
      void qc.invalidateQueries({ queryKey: ["collections"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể tạo bộ sưu tập.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="bookmark-dialog">
        <DialogHeader>
          <DialogTitle>Lưu vào Bộ sưu tập</DialogTitle>
          <DialogDescription className="line-clamp-2">{resource.title}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1 scrollbar-thin">
          {isLoading ? (
            <div className="flex items-center justify-center py-6 text-sm text-muted-foreground gap-2">
              <Loader2 className="size-4 animate-spin" /> Đang tải bộ sưu tập…
            </div>
          ) : collections.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Bạn chưa có bộ sưu tập nào. Hãy tạo bộ sưu tập đầu tiên ở bên dưới!
            </p>
          ) : (
            collections.map((col) => {
              const checked = checkedIds.has(col.id);
              return (
                <label
                  key={col.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5 hover:bg-accent/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => void toggle(col.id, col.name)}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground truncate">{col.name}</div>
                      <div className="text-xs text-muted-foreground">{col.item_count} học liệu</div>
                    </div>
                  </div>
                </label>
              );
            })
          )}
        </div>

        <Separator />

        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <Input
            placeholder="Tên bộ sưu tập mới (VD: Toán 3 - Tuần 10)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            data-testid="new-collection-input"
          />
          <Button type="submit" disabled={creating || !newName.trim()} data-testid="create-collection-btn">
            {creating ? <Loader2 className="size-4 animate-spin" /> : <FolderPlus className="size-4" />}
            Tạo
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
