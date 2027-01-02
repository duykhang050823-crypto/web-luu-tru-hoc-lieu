import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  BookOpenCheck,
  Check,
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
import {
  FIXED_LEVEL,
  FIXED_TEXTBOOK_SERIES,
  normalizeGrades,
  normalizeSubjects,
  PRIMARY_GRADES,
  subjectColor,
  subjectLabel,
  subjectsForGrades,
} from "@/lib/curriculum";
import { isSafeHttpUrl, validateImage, validateMaterial } from "@/lib/files";
import { formatBytes } from "@/lib/format";
import { ACCEPT_MAIN_FILE, RESOURCE_TYPES } from "@/lib/resource-types";
import { cn } from "@/lib/utils";
import { repo } from "@/repositories";
import type { Grade, Resource, ResourceInput, ResourceType, Visibility } from "@/types";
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
  grade: 3,
  grades: [3],
  subject: "toan",
  subjects: ["toan"],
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
      const editGrades = normalizeGrades(editing.grades, editing.grade);
      const editSubjects = normalizeSubjects(editing.subjects, editing.subject);
      setForm({
        title: editing.title,
        description: editing.description,
        pedagogical_notes: editing.pedagogical_notes,
        resource_type: editing.resource_type,
        visibility: editing.visibility,
        grade: editGrades[0],
        grades: editGrades,
        subject: editSubjects[0],
        subjects: editSubjects,
        chapter: editing.chapter,
        lesson: editing.lesson,
        external_url: editing.external_url,
        duration_minutes: editing.duration_minutes,
        tags: editing.tags,
        is_free: editing.is_free,
      });
      setTagsText(editing.tags.join(", "));
      setKeepGalleryUrls(editing.gallery_urls);
      setThumbPreview(
        editing.thumbnail_url.startsWith("/") || editing.thumbnail_url.startsWith("http")
          ? editing.thumbnail_url
          : "",
      );
    } else {
      setForm(emptyInput());
      setTagsText("");
      setKeepGalleryUrls([]);
      setThumbPreview("");
    }
  }, [open, editing]);

  useEffect(() => {
    return () => {
      if (thumbPreview.startsWith("blob:")) URL.revokeObjectURL(thumbPreview);
      galleryPreviews.forEach((u) => {
        if (u.startsWith("blob:")) URL.revokeObjectURL(u);
      });
    };
  }, [thumbPreview, galleryPreviews]);

  const availableSubjects = subjectsForGrades(form.grades);
  const availableSubjectValues = new Set(availableSubjects.map((s) => s.value));
  const outOfScopeSubjects =
    form.grades.length > 0 ? form.subjects.filter((s) => !availableSubjectValues.has(s)) : [];

  const handleToggleGrade = (grade: Grade) => {
    setForm((f) => {
      const exists = f.grades.includes(grade);
      const nextGrades = exists
        ? f.grades.filter((g) => g !== grade)
        : [...f.grades, grade].sort((a, b) => a - b);
      return {
        ...f,
        grades: nextGrades,
        grade: nextGrades[0] ?? f.grade,
      };
    });
  };

  const handleSelectAllGrades = () => {
    setForm((f) => ({ ...f, grades: [...PRIMARY_GRADES], grade: 1 }));
  };

  const handleClearGrades = () => {
    setForm((f) => ({ ...f, grades: [] }));
  };

  const handleToggleSubject = (subjectValue: string) => {
    setForm((f) => {
      const exists = f.subjects.includes(subjectValue);
      const nextSubjects = exists
        ? f.subjects.filter((s) => s !== subjectValue)
        : [...f.subjects, subjectValue];
      return {
        ...f,
        subjects: nextSubjects,
        subject: nextSubjects[0] ?? f.subject,
      };
    });
  };

  const handleClearSubjects = () => {
    setForm((f) => ({ ...f, subjects: [] }));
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

  const isInteractiveLinkType = form.resource_type === "web_app" || form.resource_type === "game";

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;
    if (form.resource_type === "image") {
      addGalleryFiles(files);
    } else if (isInteractiveLinkType) {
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
    if (form.grades.length === 0) {
      setError("Vui lòng chọn tối thiểu 1 lớp Tiểu học (Lớp 1–5).");
      return;
    }
    if (form.subjects.length === 0) {
      setError("Vui lòng chọn tối thiểu 1 môn học.");
      return;
    }
    if (
      isInteractiveLinkType &&
      form.external_url.trim() &&
      !form.external_url.trim().startsWith("/") &&
      !isSafeHttpUrl(form.external_url.trim())
    ) {
      setError(
        form.resource_type === "game"
          ? "Đường dẫn Trò chơi phải bắt đầu bằng https:// hoặc http://."
          : "Đường dẫn Web App phải bắt đầu bằng https:// hoặc http://.",
      );
      return;
    }

    const sortedGrades = normalizeGrades(form.grades, form.grade);
    const cleanSubjects = normalizeSubjects(form.subjects, form.subject);
    const payload: ResourceInput = {
      ...form,
      grade: sortedGrades[0],
      grades: sortedGrades,
      subject: cleanSubjects[0],
      subjects: cleanSubjects,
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

  const uploadHint =
    form.resource_type === "image"
      ? "PNG, JPG, WebP, SVG (tối đa 10 MB/ảnh · tự động tạo thumbnail nhẹ)"
      : form.resource_type === "khbd"
        ? "Nhận .pdf, .docx, .xlsx chuẩn Công văn 2345 (tối đa 50 MB)"
        : form.resource_type === "worksheet"
          ? "Nhận .pdf, .docx hoặc ảnh phiếu A4 PNG/JPG/WebP (tối đa 50 MB)"
          : "Nhận MP4, MP3, WAV, ZIP, PDF (tối đa 50 MB)";

  const externalLinkLabel =
    form.resource_type === "worksheet"
      ? "Hoặc gắn link phiếu học tập / công cụ sinh phiếu (tùy chọn)"
      : form.resource_type === "khbd"
        ? "Hoặc gắn link Google Drive / Docs chia sẻ KHBD (tùy chọn)"
        : "Hoặc gắn link YouTube / Google Drive / OneDrive (tùy chọn)";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="p-0 flex flex-col" data-testid="upload-sheet">
        <SheetHeader>
          <SheetTitle>{editing ? "Chỉnh sửa học liệu" : "Đăng học liệu Tiểu học mới"}</SheetTitle>
          <SheetDescription>
            Hỗ trợ 6 định dạng: Web App, Trò chơi, Tranh ảnh, KHBD, Phiếu học tập và Tài liệu khác.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5 scrollbar-thin">
            {error && (
              <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
                {error}
              </div>
            )}

            {/* Nhãn phạm vi cố định (chỉ đọc) */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/20 bg-primary-soft/45 px-3.5 py-2.5 text-xs text-primary-soft-foreground">
              <BookOpenCheck className="size-4 shrink-0 text-primary" />
              <span>
                Phạm vi áp dụng cố định: <strong>{FIXED_LEVEL} (Lớp 1–5)</strong> • Bộ sách{" "}
                <strong>{FIXED_TEXTBOOK_SERIES}</strong>
              </span>
            </div>

            {/* 1. Loại học liệu (6 loại) & Quyền hiển thị */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>Loại học liệu *</Label>
                <Select
                  value={form.resource_type}
                  onValueChange={(v) => setForm((f) => ({ ...f, resource_type: v as ResourceType }))}
                >
                  <SelectTrigger
                    aria-label="Chọn loại học liệu"
                    className="h-10 w-full"
                    data-testid="upload-type-select"
                  >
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
                placeholder="VD: Phiếu học tập Toán 3 – Bảng nhân 6 (Khổ A4)"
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

            {/* 3. Tệp / liên kết theo loại học liệu */}
            <div className="rounded-2xl border border-border bg-muted/35 p-4 flex flex-col gap-3.5">
              {isInteractiveLinkType && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="up-url" className="inline-flex items-center gap-1.5">
                    <Link2 className="size-4 text-primary" />
                    {form.resource_type === "game"
                      ? "Đường dẫn Trò chơi (Vercel, HTML5, Cloudflare, Wordwall, Canva…)"
                      : "Đường dẫn Web App (Vercel, HTML5, GeoGebra…)"}
                  </Label>
                  <Input
                    id="up-url"
                    data-testid="upload-interactive-url"
                    placeholder={
                      form.resource_type === "game"
                        ? "https://... (VD: link trò chơi Vercel, Wordwall, Canva, HTML5)"
                        : "https://... hoặc /demo-apps/bang-cuu-chuong.html"
                    }
                    value={form.external_url}
                    onChange={(e) => setForm((f) => ({ ...f, external_url: e.target.value }))}
                  />
                  {editing &&
                    form.resource_type === "game" &&
                    !form.external_url.trim() &&
                    editing.file_name && (
                      <p className="text-xs text-muted-foreground">
                        Bản ghi cũ đang đính kèm tệp <strong>{editing.file_name}</strong> — nhập đường dẫn Trò chơi ở trên để chạy trực tiếp trong khung Sandbox.
                      </p>
                    )}
                </div>
              )}

              {!isInteractiveLinkType && (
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
                      ? "Kéo thả nhiều tranh ảnh vào đây hoặc bấm để chọn"
                      : "Kéo thả tệp học liệu vào đây hoặc bấm để chọn"}
                  </div>
                  <div className="text-xs text-muted-foreground">{uploadHint}</div>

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

              {!isInteractiveLinkType && form.resource_type !== "image" && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="up-ext" className="text-xs text-muted-foreground">
                    {externalLinkLabel}
                  </Label>
                  <Input
                    id="up-ext"
                    placeholder="https://drive.google.com/... hoặc https://www.canva.com/..."
                    value={form.external_url}
                    onChange={(e) => setForm((f) => ({ ...f, external_url: e.target.value }))}
                  />
                </div>
              )}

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

            {/* 4. Phân loại Tiểu học KNTTVCS — Multi-select Lớp 1–5 & Nhiều Môn học */}
            <div className="flex flex-col gap-4 rounded-2xl border border-border/90 bg-muted/25 p-4">
              {/* Chọn nhiều Lớp (Lớp 1–5) */}
              <div className="flex flex-col gap-2" data-testid="upload-grades-picker">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Lớp (Tiểu học) *</Label>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={handleSelectAllGrades}
                      data-testid="grades-select-all"
                      className="font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Chọn tất cả
                    </button>
                    <span className="text-border">·</span>
                    <button
                      type="button"
                      onClick={handleClearGrades}
                      data-testid="grades-clear-all"
                      className="font-medium text-muted-foreground hover:text-foreground hover:underline cursor-pointer"
                    >
                      Bỏ chọn
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn nhiều lớp Tiểu học">
                  {PRIMARY_GRADES.map((g) => {
                    const selected = form.grades.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        aria-pressed={selected}
                        data-testid={`grade-chip-${g}`}
                        onClick={() => handleToggleGrade(g)}
                        className={cn(
                          "inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-all cursor-pointer",
                          selected
                            ? "border-[#0099D6] bg-primary-soft text-primary-soft-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_2px_6px_-2px_rgba(0,119,182,0.28)] dark:border-sky-400/60"
                            : "border-input bg-card text-foreground/80 hover:border-primary/50 hover:bg-muted/70",
                        )}
                      >
                        {selected && <Check className="size-3.5 text-primary shrink-0" />}
                        <span>Lớp {g}</span>
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-muted-foreground" data-testid="grades-summary">
                  {form.grades.length > 0 ? (
                    <>
                      Đã chọn:{" "}
                      <strong className="font-semibold text-foreground">
                        {form.grades.map((g) => `Lớp ${g}`).join(", ")}
                      </strong>
                    </>
                  ) : (
                    <span className="font-medium text-destructive">
                      Chưa chọn lớp nào — vui lòng chọn ít nhất 1 lớp.
                    </span>
                  )}
                </p>
              </div>

              {/* Chọn nhiều Môn học (Hợp các môn theo các lớp đang chọn) */}
              <div className="flex flex-col gap-2 pt-2 border-t border-border/60" data-testid="upload-subjects-picker">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Môn học *</Label>
                  {form.subjects.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearSubjects}
                      data-testid="subjects-clear-all"
                      className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline cursor-pointer"
                    >
                      Bỏ chọn ({form.subjects.length})
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn nhiều môn học Tiểu học">
                  {availableSubjects.map((s) => {
                    const selected = form.subjects.includes(s.value);
                    return (
                      <button
                        key={s.value}
                        type="button"
                        aria-pressed={selected}
                        data-testid={`subject-chip-${s.value}`}
                        onClick={() => handleToggleSubject(s.value)}
                        className={cn(
                          "inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer",
                          selected
                            ? "border-[#0099D6] bg-primary-soft text-primary-soft-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_2px_6px_-2px_rgba(0,119,182,0.28)] dark:border-sky-400/60"
                            : "border-input bg-card text-foreground/80 hover:border-primary/50 hover:bg-muted/70",
                        )}
                      >
                        <span
                          className="size-2 rounded-full shrink-0"
                          style={{ backgroundColor: s.color }}
                          aria-hidden="true"
                        />
                        <span>{s.label}</span>
                        {selected && <Check className="size-3.5 text-primary shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {/* Cảnh báo nhẹ khi đổi lớp làm môn đã chọn nằm ngoài chương trình của các lớp mới (không tự xóa ngầm) */}
                {outOfScopeSubjects.length > 0 && (
                  <div
                    role="status"
                    data-testid="out-of-scope-subjects-notice"
                    className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300/80 bg-amber-50/80 dark:border-amber-700/60 dark:bg-amber-950/35 px-3 py-2 text-xs text-amber-900 dark:text-amber-200"
                  >
                    <AlertCircle className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>Môn đang chọn nằm ngoài chương trình của các lớp vừa chọn (bấm để bỏ):</span>
                    {outOfScopeSubjects.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handleToggleSubject(val)}
                        className="inline-flex items-center gap-1 rounded-full border border-amber-400/80 bg-white dark:bg-amber-900/50 px-2.5 py-0.5 font-semibold text-amber-900 dark:text-amber-100 hover:bg-amber-100 cursor-pointer"
                      >
                        <span
                          className="size-1.5 rounded-full"
                          style={{ backgroundColor: subjectColor(val) }}
                        />
                        {subjectLabel(val)}
                        <X className="size-3" />
                      </button>
                    ))}
                  </div>
                )}

                <p className="text-xs text-muted-foreground" data-testid="subjects-summary">
                  {form.subjects.length > 0 ? (
                    <>
                      Đã chọn ({form.subjects.length}):{" "}
                      <strong className="font-semibold text-foreground">
                        {form.subjects.map(subjectLabel).join(", ")}
                      </strong>
                    </>
                  ) : (
                    <span className="font-medium text-destructive">
                      Chưa chọn môn nào — vui lòng chọn ít nhất 1 môn.
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Chương / Bài / Thời lượng / Từ khóa */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">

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
                  placeholder="VD: Bài 8: Bảng nhân 6, bảng chia 6"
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
                  placeholder="toán 3, kntt, bảng nhân 6"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
              </div>
            </div>

            {/* 5. Ghi chú sư phạm */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="up-notes">
                {form.resource_type === "game"
                  ? "Luật chơi & Hướng dẫn tổ chức trên lớp"
                  : form.resource_type === "khbd"
                    ? "Mục tiêu & Tiến trình tiết dạy (CV 2345)"
                    : form.resource_type === "worksheet"
                      ? "Gợi ý sử dụng & Hướng dẫn in phiếu A4"
                      : "Gợi ý khai thác trên lớp"}
              </Label>
              <Textarea
                id="up-notes"
                rows={3}
                placeholder="Gợi ý cách tổ chức hoạt động, câu hỏi dẫn dắt cho học sinh Tiểu học…"
                value={form.pedagogical_notes}
                onChange={(e) => setForm((f) => ({ ...f, pedagogical_notes: e.target.value }))}
              />
            </div>
          </div>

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
