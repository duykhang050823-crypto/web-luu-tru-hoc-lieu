import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  BookOpen,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  HardDrive,
  Heart,
  Lock,
  Maximize2,
  Minimize2,
  Package,
  RefreshCw,
  Share2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { levelLabel, seriesLabel, subjectColor, subjectLabel } from "@/lib/curriculum";
import {
  drivePreviewUrl,
  fileExtension,
  friendlyDownloadName,
  isSafeHttpUrl,
  officeViewerUrl,
  triggerDownload,
  youtubeEmbedUrl,
} from "@/lib/files";
import { formatBytes, formatCount, formatDate } from "@/lib/format";
import { typeDef } from "@/lib/resource-types";
import { cn } from "@/lib/utils";
import { repo } from "@/repositories";
import { useResolvedUrl } from "@/hooks/useResolvedUrl";
import type { Resource } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/primitives";
import { ImageLightboxStage } from "@/components/viewer/ImageLightboxStage";

interface ResourceViewerModalProps {
  resource: Resource | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  liked: boolean;
  onToggleLike: (resourceId: string) => void;
  onBookmark: (resource: Resource) => void;
}

export function ResourceViewerModal({
  resource,
  open,
  onOpenChange,
  liked,
  onToggleLike,
  onBookmark,
}: ResourceViewerModalProps) {
  const [iframeKey, setIframeKey] = useState(0);
  const [iframeFull, setIframeFull] = useState(false);
  const iframeWrapRef = useRef<HTMLDivElement>(null);
  const viewedRef = useRef<string | null>(null);

  const fileUrl = useResolvedUrl(resource?.file_url);
  const thumbUrl = useResolvedUrl(resource?.thumbnail_url);

  // Ghi nhận lượt xem 1 lần mỗi khi mở học liệu
  useEffect(() => {
    if (open && resource && viewedRef.current !== resource.id) {
      viewedRef.current = resource.id;
      void repo.incrementCounter(resource.id, "views");
    }
    if (!open) {
      viewedRef.current = null;
      setIframeFull(false);
    }
  }, [open, resource]);

  useEffect(() => {
    const onFs = () => setIframeFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  if (!resource) return null;

  const def = typeDef(resource.resource_type);
  const TypeIcon = def.icon;
  const ext = fileExtension(resource.file_name || resource.file_url);

  const handleDownload = async () => {
    const target = fileUrl || resource.external_url;
    if (!target) {
      toast.info("Học liệu này không có tệp tải trực tiếp.");
      return;
    }
    void repo.incrementCounter(resource.id, "downloads");
    if (fileUrl) {
      const name = resource.file_name || friendlyDownloadName(resource.title, fileUrl);
      await triggerDownload(fileUrl, name);
      toast.success(`Đang tải về “${name}”`);
    } else if (isSafeHttpUrl(resource.external_url)) {
      window.open(resource.external_url, "_blank", "noopener,noreferrer");
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/?xem=${encodeURIComponent(resource.slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Đã sao chép liên kết học liệu!");
    } catch {
      toast.info(url);
    }
  };

  const toggleAppFullscreen = async () => {
    const el = iframeWrapRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIframeFull(true);
      } else {
        await document.exitFullscreen();
        setIframeFull(false);
      }
    } catch {
      setIframeFull((v) => !v);
    }
  };

  const renderStage = () => {
    /* 1. WEB APP / MÔ PHỎNG TƯƠNG TÁC */
    if (resource.resource_type === "web_app") {
      const appUrl = resource.external_url || fileUrl;
      const validUrl = appUrl.startsWith("/") || isSafeHttpUrl(appUrl);
      return (
        <div
          ref={iframeWrapRef}
          className={cn(
            "flex flex-col overflow-hidden rounded-2xl border border-border bg-slate-950",
            iframeFull && !document.fullscreenElement && "fixed inset-0 z-[70] rounded-none border-0",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-3 py-2 text-white">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-300 truncate">
              <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="truncate">Khung chạy thử an toàn (Sandbox)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIframeKey((k) => k + 1)}
                className="text-white hover:bg-white/15 hover:text-white"
              >
                <RefreshCw className="size-3.5" /> Tải lại
              </Button>
              {validUrl && (
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="text-white hover:bg-white/15 hover:text-white"
                >
                  <a href={appUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="size-3.5" /> Mở tab mới
                  </a>
                </Button>
              )}
              <Button
                variant="amber"
                size="sm"
                onClick={toggleAppFullscreen}
                data-testid="webapp-fullscreen-btn"
                className="rounded-lg font-bold"
              >
                {iframeFull ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
                {iframeFull ? "Thu nhỏ" : "Toàn màn hình"}
              </Button>
            </div>
          </div>

          {validUrl ? (
            <iframe
              key={iframeKey}
              src={appUrl}
              title={resource.title}
              data-testid="webapp-iframe"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock allow-downloads"
              referrerPolicy="no-referrer"
              allowFullScreen
              className={cn("w-full border-0 bg-white", iframeFull ? "flex-1" : "h-[430px] sm:h-[520px]")}
            />
          ) : (
            <div className="flex h-64 flex-col items-center justify-center gap-2 text-slate-300 p-6 text-center">
              <p className="text-sm">Chưa có đường dẫn Web App hợp lệ để chạy thử.</p>
            </div>
          )}
        </div>
      );
    }

    /* 2. HÌNH ẢNH / TRANH MINH HỌA / INFOGRAPHIC */
    if (resource.resource_type === "image") {
      const imgs =
        resource.gallery_urls.length > 0
          ? resource.gallery_urls
          : [resource.file_url || resource.thumbnail_url].filter(Boolean);
      return (
        <ImageLightboxStage
          title={resource.title}
          imageRefs={imgs}
          onDownload={() => void repo.incrementCounter(resource.id, "downloads")}
        />
      );
    }

    /* 3. TRÒ CHƠI POWERPOINT */
    if (resource.resource_type === "pptx_game") {
      const screenshots =
        resource.gallery_urls.length > 0 ? resource.gallery_urls : [resource.thumbnail_url].filter(Boolean);
      return (
        <div className="flex flex-col gap-4">
          <ImageLightboxStage
            title={resource.title}
            imageRefs={screenshots}
            compact
            onDownload={() => void repo.incrementCounter(resource.id, "downloads")}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-200/80 dark:border-orange-900/50 bg-orange-50/70 dark:bg-orange-950/30 p-4">
            <div className="min-w-0">
              <div className="text-sm font-bold text-foreground truncate">
                {resource.file_name || "Tệp trò chơi PowerPoint (.pptx)"}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {resource.file_size > 0 ? `Dung lượng: ${formatBytes(resource.file_size)} · ` : ""}
                Mở trực tiếp bằng Microsoft PowerPoint hoặc Google Slides để trình chiếu trên lớp.
              </div>
            </div>
            <div className="flex items-center gap-2">
              {fileUrl && (
                <Button onClick={handleDownload} data-testid="download-material-btn" className="rounded-full">
                  <Download className="size-4" /> Tải tệp PPTX gốc
                </Button>
              )}
              {isSafeHttpUrl(resource.external_url) && (
                <Button variant="outline" asChild className="rounded-full">
                  <a href={resource.external_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="size-4" /> Mở liên kết chia sẻ
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      );
    }

    /* 4. KẾ HOẠCH BÀI DẠY / PHIẾU BÀI TẬP */
    if (resource.resource_type === "khbd") {
      const isPdf = ext === "pdf" || fileUrl.endsWith(".pdf");
      const driveEmbed = resource.external_url ? drivePreviewUrl(resource.external_url) : null;
      const canOfficeView =
        !isPdf &&
        ["docx", "doc", "xlsx", "xls", "pptx"].includes(ext) &&
        fileUrl.startsWith("https://") &&
        !fileUrl.includes("localhost");

      return (
        <div className="flex flex-col gap-4">
          {isPdf && fileUrl ? (
            <div className="overflow-hidden rounded-2xl border border-border bg-muted">
              <div className="flex items-center justify-between bg-muted/90 px-3.5 py-2 text-xs font-semibold text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <FileText className="size-3.5 text-primary" /> Xem trước PDF trực tiếp
                </span>
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  Mở toàn trang <ExternalLink className="size-3" />
                </a>
              </div>
              <iframe
                src={`${fileUrl}#view=FitH`}
                title={`Xem trước ${resource.title}`}
                className="h-[460px] w-full border-0 bg-white"
              />
            </div>
          ) : driveEmbed ? (
            <iframe
              src={driveEmbed}
              title={resource.title}
              className="h-[460px] w-full rounded-2xl border border-border bg-white"
            />
          ) : canOfficeView ? (
            <iframe
              src={officeViewerUrl(fileUrl)}
              title={resource.title}
              className="h-[460px] w-full rounded-2xl border border-border bg-white"
            />
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl border border-border bg-muted/40 p-5">
              {thumbUrl && (
                <img
                  src={thumbUrl}
                  alt={resource.title}
                  className="h-36 w-56 rounded-xl object-cover shadow-sm shrink-0"
                />
              )}
              <div className="min-w-0 flex-1 text-center sm:text-left">
                <Badge variant="soft" className="mb-2">
                  Tài liệu {ext ? `.${ext.toUpperCase()}` : "KHBD"}
                </Badge>
                <div className="font-display text-base font-bold text-foreground">
                  {resource.file_name || resource.title}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Tải tệp về máy để chỉnh sửa bằng Word/Excel hoặc in khổ A4 phát cho học sinh.
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200/80 dark:border-blue-900/50 bg-blue-50/70 dark:bg-blue-950/30 p-4">
            <div className="min-w-0 text-xs text-muted-foreground">
              <div className="text-sm font-bold text-foreground truncate">{resource.file_name || "Tệp giáo án / phiếu"}</div>
              {resource.file_size > 0 && <span>Dung lượng: {formatBytes(resource.file_size)}</span>}
            </div>
            <div className="flex items-center gap-2">
              {fileUrl && (
                <Button onClick={handleDownload} data-testid="download-material-btn" className="rounded-full">
                  <Download className="size-4" /> Tải về sử dụng
                </Button>
              )}
              {isSafeHttpUrl(resource.external_url) && (
                <Button variant="outline" asChild className="rounded-full">
                  <a href={resource.external_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="size-4" /> Mở link tài liệu
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      );
    }

    /* 5. TÀI LIỆU KHÁC (Video YouTube/MP4, Âm thanh, ZIP) */
    const yt = resource.external_url ? youtubeEmbedUrl(resource.external_url) : null;
    const isVideo = ["mp4", "webm"].includes(ext);
    const isAudio = ["mp3", "wav", "m4a"].includes(ext);

    return (
      <div className="flex flex-col gap-4">
        {yt ? (
          <div className="aspect-video w-full overflow-hidden rounded-2xl border border-border bg-black">
            <iframe
              src={yt}
              title={resource.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="size-full border-0"
            />
          </div>
        ) : isVideo && fileUrl ? (
          <video controls src={fileUrl} className="max-h-[460px] w-full rounded-2xl border border-border bg-black" />
        ) : isAudio && fileUrl ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-muted/40 p-6">
            {thumbUrl && <img src={thumbUrl} alt={resource.title} className="h-44 rounded-xl object-cover shadow-sm" />}
            <audio controls src={fileUrl} className="w-full max-w-lg" />
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl border border-border bg-muted/40 p-5">
            {thumbUrl && (
              <img src={thumbUrl} alt={resource.title} className="h-40 w-64 rounded-xl object-cover shadow-sm shrink-0" />
            )}
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-bold mb-2">
                <Package className="size-3.5" /> Gói tài liệu {ext ? `.${ext.toUpperCase()}` : ""}
              </div>
              <div className="font-display text-base font-bold text-foreground">
                {resource.file_name || resource.title}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {resource.file_size > 0 ? `Dung lượng ${formatBytes(resource.file_size)}. ` : ""}
                Tải trọn gói về máy để giải nén và in ấn / trình chiếu trên lớp.
              </p>
            </div>
          </div>
        )}

        {(fileUrl || isSafeHttpUrl(resource.external_url)) && (
          <div className="flex justify-end gap-2">
            {fileUrl && (
              <Button onClick={handleDownload} data-testid="download-material-btn" className="rounded-full">
                <Download className="size-4" /> Tải tệp về máy
              </Button>
            )}
            {isSafeHttpUrl(resource.external_url) && (
              <Button variant="outline" asChild className="rounded-full">
                <a href={resource.external_url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-4" /> Mở nguồn gốc
                </a>
              </Button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="resource-viewer-modal"
        className="max-w-5xl p-4 sm:p-6 gap-5"
      >
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold", def.badgeClass)}>
              <TypeIcon className="size-3.5" /> {def.label}
            </span>
            {resource.visibility === "private" && (
              <Badge variant="secondary" className="gap-1">
                <Lock className="size-3" /> Chỉ mình tôi
              </Badge>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <span className="size-2 rounded-full" style={{ backgroundColor: subjectColor(resource.subject) }} />
              {levelLabel(resource.level)} · Lớp {resource.grade} · {subjectLabel(resource.subject)} ·{" "}
              {seriesLabel(resource.textbook_series, true)}
            </span>
          </div>
          <DialogTitle className="text-xl sm:text-2xl mt-1">{resource.title}</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">{resource.description}</DialogDescription>
        </DialogHeader>

        {/* Khu vực trình chiếu / xem trước đa định dạng */}
        {renderStage()}

        {/* Hàng tương tác nhanh */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={liked ? "default" : "outline"}
              size="sm"
              onClick={() => onToggleLike(resource.id)}
              className={cn("rounded-full", liked && "bg-rose-600 hover:bg-rose-700 text-white")}
            >
              <Heart className={cn("size-4", liked && "fill-current")} />
              <span>{liked ? "Đã thích" : "Thích"}</span>
              <span className="font-bold">({formatCount(resource.likes_count)})</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onBookmark(resource)}
              data-testid="viewer-bookmark-btn"
              className="rounded-full"
            >
              <Bookmark className="size-4" /> Lưu vào bộ sưu tập
            </Button>

            <Button variant="outline" size="sm" onClick={handleShare} className="rounded-full">
              <Share2 className="size-4" /> Sao chép liên kết
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Eye className="size-3.5" /> {formatCount(resource.views_count)} lượt xem
            </span>
            {resource.downloads_count > 0 && (
              <span className="inline-flex items-center gap-1">
                <Download className="size-3.5" /> {formatCount(resource.downloads_count)} lượt tải
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <User className="size-3.5" /> {resource.author_name}
            </span>
            <span>Đăng {formatDate(resource.created_at)}</span>
          </div>
        </div>

        <Separator />

        {/* Thông tin sư phạm & chương trình */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2 rounded-2xl bg-accent/60 p-4 border border-primary/15">
            <h4 className="flex items-center gap-1.5 font-display text-sm font-bold text-primary mb-1.5">
              <BookOpen className="size-4" />
              {resource.resource_type === "pptx_game"
                ? "Luật chơi & Hướng dẫn tổ chức trên lớp"
                : resource.resource_type === "khbd"
                  ? "Mục tiêu bài học & Lưu ý sư phạm"
                  : "Gợi ý khai thác trên lớp"}
            </h4>
            <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
              {resource.pedagogical_notes || "Chưa có ghi chú sư phạm bổ sung cho học liệu này."}
            </p>
          </div>

          <div className="rounded-2xl bg-muted/60 p-4 text-xs flex flex-col gap-2 border border-border/60">
            <div className="font-display text-sm font-bold text-foreground mb-0.5">Thông tin bài học</div>
            {resource.chapter && (
              <div>
                <span className="text-muted-foreground">Chương/Chủ đề:</span>{" "}
                <strong className="text-foreground">{resource.chapter}</strong>
              </div>
            )}
            {resource.lesson && (
              <div>
                <span className="text-muted-foreground">Bài học:</span>{" "}
                <strong className="text-foreground">{resource.lesson}</strong>
              </div>
            )}
            <div>
              <span className="text-muted-foreground">Bộ sách:</span>{" "}
              <strong className="text-foreground">{seriesLabel(resource.textbook_series)}</strong>
            </div>
            {resource.duration_minutes > 0 && (
              <div className="inline-flex items-center gap-1">
                <Clock className="size-3.5 text-muted-foreground" /> Gợi ý thời lượng:{" "}
                <strong className="text-foreground">{resource.duration_minutes} phút</strong>
              </div>
            )}
            {resource.file_size > 0 && (
              <div className="inline-flex items-center gap-1">
                <HardDrive className="size-3.5 text-muted-foreground" /> Dung lượng:{" "}
                <strong className="text-foreground">{formatBytes(resource.file_size)}</strong>
              </div>
            )}
            {resource.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {resource.tags.map((t) => (
                  <Badge key={t} variant="secondary" className="text-[11px] font-medium">
                    #{t}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
