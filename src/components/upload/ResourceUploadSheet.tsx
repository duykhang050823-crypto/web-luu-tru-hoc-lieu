import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  FileUp,
  Globe,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { gradesForLevel, LEVELS, subjectsFor, TEXTBOOK_SERIES } from "@/lib/curriculum";
import { isSafeHttpUrl, validateImage, validateMaterial } from "@/lib/files";
import { formatBytes } from "@/lib/format";
import { ACCEPT_MAIN_FILE, RESOURCE_TYPES } from "@/lib/resource-types";
import { cn } from "@/lib/utils";
import { repo } from "@/repositories";
import type { Level, Resource, ResourceInput, ResourceType, TextbookSeries, Visibility } from "@/types";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

interface ResourceUploadSheetProps {
  open: boolean;
  editing?: Resource | null;
  onOpenChange: (open: boolean) => void;
  onSaved?: (resource: Resource) => void;
}

const emptyInput = (): ResourceInput => ({
  title: "",
  description: "",
  pedagogical_notes: "",
  resource_type: "web_app",
  visibility: "public",
  level: "tieu-hoc",
  grade: 3,
  subject: "toan",
  textbook_series: "kntt",
  chapter: "",
  lesson: "",
  external_url: "",
  duration_minutes: 35,
  tags: [],
  is_free: true,
});

export function ResourceUploadSheet({ open, editing, onOpenChange, onSaved }: ResourceUploadSheetProps) {
  const qc = useQueryClient();
  const [form, setForm] = useState<ResourceInput>(emptyInput);
  const [tagsText, setTagsText] = useState("");
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [thumbPreview, setThumbPreview] = useState<string>("");
  const [mainFile, setMainFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
  const [keepGalleryUrls, setKeepGalleryUrls] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mainInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setThumbFile(null);
    setMainFile(null);
    setGalleryFiles([]);
    setGalleryPreviews([]);
    if (editing) {
      setForm({
        title: editing.title,
        description: editing.description,
        pedagogical_notes: editing.pedagogical_notes,
        resource_type: editing.resource_type,
        visibility: editing.visibility,
        level: editing.level,
        grade: editing.grade,
        subject: editing.subject,
        textbook_series: editing.textbook_series,
        chapter: editing.chapter,
        lesson: editing.lesson,
        external_url: editing.external_url,
        duration_minutes: editing.duration_minutes,
        tags: editing.tags,
        is_free: editing.is_free,
      });
      setTagsText(editing.tags.join(", "));
      setKeepGalleryUrls(editing.gallery_urls);
      setThumbPreview(editing.thumbnail_url.startsWith("/") || editing.thumbnail_url.startsWith("http") ? editing.thumbnail_url : "");
    } else {
      setForm(emptyInput());
      setTagsText("");
      setKeepGalleryUrls([]);
      setThumbPreview("");
    }
  }, [open, editing]);

  // Dọn URL preview tạm tránh rò rỉ bộ nhớ
  useEffect(() => {
    return () => {
      if (thumbPreview.startsWith("blob:")) URL.revokeObjectURL(thumbPreview);
      galleryPreviews.forEach((u) => {
        if (u.startsWith("blob:")) URL.revokeObjectURL(u);
      });
    };
  }, [thumbPreview, galleryPreviews]);

  const grades = gradesForLevel(form.level);
  const subjects = subjectsFor(form.level, form.grade);

  const handleLevelChange = (level: Level) => {
    const nextGrades = gradesForLevel(level);
    const grade = nextGrades.includes(form.grade) ? form.grade : nextGrades[0];
    const nextSubjects = subjectsFor(level, grade);
    const subject = nextSubjects.some((s) => s.value === form.subject) ? form.subject : nextSubjects[0].value;
    setForm((f) => ({ ...f, level, grade, subject }));
  };

  const handleGradeChange = (grade: number) => {
    const nextSubjects = subjectsFor(form.level, grade);
    const subject = nextSubjects.some((s) => s.value === form.subject) ? form.subject : nextSubjects[0].value;
    setForm((f) => ({ ...f, grade, subject }));
  };

  const addGalleryFiles = (files: FileList | File[]) => {
    const valid: File[] = [];
    const previews: string[] = [];
    for (const file of Array.from(files)) {
      const err = validateImage(file);
      if (err) {
        toast.error(err);
        continue;
      }
      valid.push(file);
      previews.push(URL.createObjectURL(file));
    }
    if (valid.length > 0) {
      setGalleryFiles((prev) => [...prev, ...valid]);
      setGalleryPreviews((prev) => [...prev, ...previews]);
    }
  };

  const handlePickThumb = (file?: File | null) => {
    if (!file) return;
    const err = validateImage(file);
    if (err) {
      toast.error(err);
      return;
    }
    if (thumbPreview.startsWith("blob:")) URL.revokeObjectURL(thumbPreview);
    setThumbFile(file);
    setThumbPreview(URL.createObjectURL(file));
  };

  const handlePickMainFile = (file?: File | null) => {
    if (!file) return;
    const err = validateMaterial(file);
    if (err) {
      toast.error(err);
      return;
    }
    setMainFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;
    if (form.resource_type === "image") {
      addGalleryFiles(files);
    } else if (form.resource_type === "web_app") {
      handlePickThumb(files[0]);
    } else {
      handlePickMainFile(files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.title.trim()) {
      setError("Vui lòng nhập tiêu đề học liệu.");
      return;
    }
    if (
      form.resource_type === "web_app" &&
      form.external_url.trim() &&
      !form.external_url.trim().startsWith("/") &&
      !isSafeHttpUrl(form.external_url.trim())
    ) {
      setError("Đường dẫn Web App phải bắt đầu bằng https:// hoặc http://.");
      return;
    }

    const payload: ResourceInput = {
      ...form,
      tags: tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };

    setSubmitting(true);
    try {
      const saved = editing
        ? await repo.updateResource(editing.id, payload, {
            thumbnail: thumbFile,
            mainFile,
            gallery: galleryFiles,
            keepGalleryUrls,
          })
        : await repo.createResource(payload, {
            thumbnail: thumbFile,
            mainFile,
            gallery: galleryFiles,
          });

      await Promise.all([
        qc.invalidateQueries({ queryKey: ["public-resources"] }),
        qc.invalidateQueries({ queryKey: ["my-resources"] }),
      ]);

      toast.success(
        editing
          ? `Đã cập nhật học liệu “${saved.title}”.`
          : saved.visibility === "private"
            ? `Đã lưu học liệu riêng tư “${saved.title}” vào Kho của tôi.`
            : `Đã đăng học liệu công khai “${saved.title}”!`,
      );
      onSaved?.(saved);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu học liệu.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="p-0 flex flex-col" data-testid="upload-sheet">
        <SheetHeader>
          <SheetTitle>{editing ? "Chỉnh sửa học liệu" : "Đăng học liệu mới"}</SheetTitle>
          <SheetDescription>
            Hỗ trợ Web App, Trò chơi PowerPoint, Tranh ảnh HD, KHBD/Phiếu bài tập và tài liệu đa định dạng.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5 scrollbar-thin">
            {error && (
              <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
                {error}
              </div>
            )}

            {/* 1. Loại học liệu & Quyền hiển thị */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>Nhóm định dạng *</Label>
                <Select
                  value={form.resource_type}
                  onValueChange={(v) => setForm((f) => ({ ...f, resource_type: v as ResourceType }))}
                >
                  <SelectTrigger className="h-10 w-full" data-testid="upload-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {RESOURCE_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Quyền hiển thị *</Label>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Quyền hiển thị học liệu">
                  {(
                    [
                      { value: "public", label: "Công khai", icon: Globe },
                      { value: "private", label: "Riêng tư", icon: Lock },
                    ] as { value: Visibility; label: string; icon: typeof Globe }[]
                  ).map((opt) => {
                    const active = form.visibility === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`visibility-${opt.value}`}
                        onClick={() => setForm((f) => ({ ...f, visibility: opt.value }))}
                        className={cn(
                          "flex h-10 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer",
                          active
                            ? "border-primary bg-primary-soft text-primary-soft-foreground shadow-2xs"
                            : "border-input bg-card text-muted-foreground hover:bg-muted",
                        )}
                      >
                        <opt.icon className="size-4" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 2. Tiêu đề & Mô tả */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="up-title">Tiêu đề học liệu *</Label>
              <Input
                id="up-title"
                required
                placeholder="VD: Trò chơi Hái táo – Ôn bảng nhân 6"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="up-desc">Mô tả ngắn</Label>
              <Textarea
                id="up-desc"
                rows={2}
                placeholder="Giới thiệu nội dung, mục đích sử dụng trong 1–2 câu…"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            {/* 3. Khu vực tệp / liên kết theo loại học liệu */}
            <div className="rounded-2xl border border-border bg-muted/35 p-4 flex flex-col gap-3.5">
              {form.resource_type === "web_app" && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="up-url" className="inline-flex items-center gap-1.5">
                    <Link2 className="size-4 text-primary" /> Đường dẫn Web App (Vercel, Scratch, HTML5, GeoGebra…)
                  </Label>
                  <Input
                    id="up-url"
                    placeholder="https://... hoặc /demo-apps/bang-cuu-chuong.html"
                    value={form.external_url}
                    onChange={(e) => setForm((f) => ({ ...f, external_url: e.target.value }))}
                  />
                </div>
              )}

              {/* Vùng kéo thả tệp chính hoặc nhiều ảnh */}
              {form.resource_type !== "web_app" && (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  onClick={() =>
                    form.resource_type === "image" ? galleryInputRef.current?.click() : mainInputRef.current?.click()
                  }
                  className={cn(
                    "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center transition-all cursor-pointer",
                    dragging
                      ? "border-primary bg-primary-soft/50 scale-[1.01]"
                      : "border-input bg-card hover:border-primary/60",
                  )}
                >
                  <UploadCloud className="size-8 text-primary" />
                  <div className="text-sm font-semibold text-foreground">
                    {form.resource_type === "image"
                      ? "Kéo thả nhiều ảnh vào đây hoặc bấm để chọn"
                      : "Kéo thả tệp học liệu vào đây hoặc bấm để chọn"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {form.resource_type === "image"
                      ? "PNG, JPG, WebP, SVG (tối đa 10 MB/ảnh · tự động tạo thumbnail nhẹ)"
                      : form.resource_type === "pptx_game"
                        ? "Nhận .pptx, .ppsx (tối đa 50 MB)"
                        : form.resource_type === "khbd"
                          ? "Nhận .pdf, .docx, .xlsx (tối đa 50 MB)"
                          : "Nhận MP4, MP3, WAV, ZIP, PDF (tối đa 50 MB)"}
                  </div>

                  <input
                    ref={mainInputRef}
                    type="file"
                    accept={ACCEPT_MAIN_FILE[form.resource_type]}
                    className="hidden"
                    onChange={(e) => handlePickMainFile(e.target.files?.[0])}
                  />
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => e.target.files && addGalleryFiles(e.target.files)}
                  />
                </div>
              )}

              {mainFile && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary-soft/40 px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold truncate">
                    <FileUp className="size-4 text-primary shrink-0" />
                    <span className="truncate">{mainFile.name}</span>
                    <span className="text-muted-foreground">({formatBytes(mainFile.size)})</span>
                  </span>
                  <button
                    type="button"
                    aria-label="Gỡ tệp đã chọn"
                    onClick={() => setMainFile(null)}
                    className="rounded p-1 hover:bg-black/10 cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              )}

              {/* Link dự phòng cho PPTX / KHBD / Video YouTube */}
              {form.resource_type !== "web_app" && form.resource_type !== "image" && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="up-ext" className="text-xs text-muted-foreground">
                    Hoặc gắn link Google Drive / OneDrive / YouTube (tùy chọn)
                  </Label>
                  <Input
                    id="up-ext"
                    placeholder="https://drive.google.com/... hoặc https://youtu.be/..."
                    value={form.external_url}
                    onChange={(e) => setForm((f) => ({ ...f, external_url: e.target.value }))}
                  />
                </div>
              )}

              {/* Xem trước nhiều ảnh đã chọn */}
              {galleryPreviews.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {galleryPreviews.map((url, idx) => (
                    <div key={url} className="relative aspect-[16/10] overflow-hidden rounded-lg border border-border">
                      <img src={url} alt="" className="size-full object-cover" />
                      <button
                        type="button"
                        aria-label="Xóa ảnh này"
                        onClick={() => {
                          setGalleryFiles((arr) => arr.filter((_, i) => i !== idx));
                          setGalleryPreviews((arr) => arr.filter((_, i) => i !== idx));
                        }}
                        className="absolute right-1 top-1 rounded-full bg-slate-900/75 p-1 text-white hover:bg-destructive cursor-pointer"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Ảnh bìa riêng (cho Web App, PPTX, KHBD, Khác) */}
              {form.resource_type !== "image" && (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-3 min-w-0">
                    {thumbPreview ? (
                      <img src={thumbPreview} alt="Xem trước ảnh bìa" className="h-12 w-20 rounded-lg object-cover border border-border shrink-0" />
                    ) : (
                      <div className="flex h-12 w-20 items-center justify-center rounded-lg border border-dashed border-input bg-card text-muted-foreground shrink-0">
                        <ImagePlus className="size-5" />
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground min-w-0">
                      <div className="font-semibold text-foreground">Ảnh bìa thẻ học liệu</div>
                      <div>Tự thu gọn WebP nhẹ. Nếu để trống sẽ dùng ảnh mặc định theo loại.</div>
                    </div>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => thumbInputRef.current?.click()}>
                    Chọn ảnh
                  </Button>
                  <input
                    ref={thumbInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePickThumb(e.target.files?.[0])}
                  />
                </div>
              )}
            </div>

            {/* 4. Phân loại chuẩn chương trình GDPT 2018 */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>Cấp học</Label>
                <Select value={form.level} onValueChange={(v) => handleLevelChange(v as Level)}>
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {LEVELS.map((l) => (
                        <SelectItem key={l.value} value={l.value}>
                          {l.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Lớp</Label>
                <Select value={String(form.grade)} onValueChange={(v) => handleGradeChange(Number(v))}>
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {grades.map((g) => (
                        <SelectItem key={g} value={String(g)}>
                          Lớp {g}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Môn học</Label>
                <Select value={form.subject} onValueChange={(v) => setForm((f) => ({ ...f, subject: v }))}>
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {subjects.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Bộ sách</Label>
                <Select
                  value={form.textbook_series}
                  onValueChange={(v) => setForm((f) => ({ ...f, textbook_series: v as TextbookSeries }))}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {TEXTBOOK_SERIES.map((tb) => (
                        <SelectItem key={tb.value} value={tb.value}>
                          {tb.short} – {tb.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="up-chapter">Chương / Chủ đề</Label>
                <Input
                  id="up-chapter"
                  placeholder="VD: Chủ đề 2: Bảng nhân, bảng chia"
                  value={form.chapter}
                  onChange={(e) => setForm((f) => ({ ...f, chapter: e.target.value }))}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="up-lesson">Tên bài</Label>
                <Input
                  id="up-lesson"
                  placeholder="VD: Bài 8: Bảng nhân 6"
                  value={form.lesson}
                  onChange={(e) => setForm((f) => ({ ...f, lesson: e.target.value }))}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="up-duration">Thời lượng gợi ý (phút)</Label>
                <Input
                  id="up-duration"
                  type="number"
                  min={0}
                  max={180}
                  value={form.duration_minutes}
                  onChange={(e) => setForm((f) => ({ ...f, duration_minutes: Number(e.target.value) || 0 }))}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="up-tags">Thẻ từ khóa (ngăn cách bằng dấu phẩy)</Label>
                <Input
                  id="up-tags"
                  placeholder="toán 3, khởi động, bảng nhân"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
              </div>
            </div>

            {/* 5. Ghi chú sư phạm */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="up-notes">
                {form.resource_type === "pptx_game"
                  ? "Luật chơi & Hướng dẫn trên lớp"
                  : form.resource_type === "khbd"
                    ? "Mục tiêu bài học & Lưu ý sư phạm"
                    : "Gợi ý khai thác trên lớp"}
              </Label>
              <Textarea
                id="up-notes"
                rows={3}
                placeholder="Gợi ý cách tổ chức hoạt động, câu hỏi dẫn dắt cho học sinh…"
                value={form.pedagogical_notes}
                onChange={(e) => setForm((f) => ({ ...f, pedagogical_notes: e.target.value }))}
              />
            </div>
          </div>

          {/* Thanh chân Drawer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-border bg-card px-6 py-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="submit" disabled={submitting} data-testid="upload-submit">
              {submitting && <Loader2 className="size-4 animate-spin" />}
              {editing ? "Lưu thay đổi" : "Đăng học liệu"}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
