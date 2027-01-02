import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize2,
  Minimize2,
  Moon,
  RotateCcw,
  Sun,
  ZoomIn,
  ZoomOut,
  Grid2x2,
} from "lucide-react";
import { useResolvedUrls } from "@/hooks/useResolvedUrl";
import { friendlyDownloadName, triggerDownload } from "@/lib/files";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ImageLightboxStageProps {
  title: string;
  imageRefs: string[];
  onDownload?: () => void;
  /** Chế độ rút gọn cho ảnh xem trước trò chơi */
  compact?: boolean;
  /** Hiển thị nút Tải ảnh (mặc định true; ẩn ở học liệu loại Trò chơi) */
  showDownload?: boolean;
  /** Hiển thị nút Trình chiếu toàn màn hình (mặc định true; ẩn ở học liệu loại Trò chơi) */
  showSlideshow?: boolean;
}

type BoardBg = "dark" | "light" | "grid";

export function ImageLightboxStage({
  title,
  imageRefs,
  onDownload,
  compact = false,
  showDownload = true,
  showSlideshow = true,
}: ImageLightboxStageProps) {
  const urls = useResolvedUrls(imageRefs);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [bg, setBg] = useState<BoardBg>("dark");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const safeIndex = Math.min(index, Math.max(0, urls.length - 1));
  const currentUrl = urls[safeIndex] || "";

  const resetView = useCallback(() => {
    setZoom(100);
    setOffset({ x: 0, y: 0 });
  }, []);

  const prev = useCallback(() => {
    setIndex((i) => (i > 0 ? i - 1 : Math.max(0, urls.length - 1)));
    resetView();
  }, [urls.length, resetView]);

  const next = useCallback(() => {
    setIndex((i) => (i < urls.length - 1 ? i + 1 : 0));
    resetView();
  }, [urls.length, resetView]);

  const zoomIn = useCallback(() => setZoom((z) => Math.min(300, z + 25)), []);
  const zoomOut = useCallback(() => {
    setZoom((z) => {
      const nextZ = Math.max(50, z - 25);
      if (nextZ <= 100) setOffset({ x: 0, y: 0 });
      return nextZ;
    });
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fallback nếu Fullscreen API bị hạn chế
      setIsFullscreen((v) => !v);
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Phím mũi tên chuyển slide, + / - phóng to thu nhỏ, F trình chiếu toàn màn hình
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowLeft" && urls.length > 1) {
        e.preventDefault();
        prev();
      } else if (e.key === "ArrowRight" && urls.length > 1) {
        e.preventDefault();
        next();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomIn();
      } else if (e.key === "-") {
        e.preventDefault();
        zoomOut();
      } else if (e.key === "0") {
        e.preventDefault();
        resetView();
      } else if (showSlideshow && (e.key === "f" || e.key === "F") && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        void toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [urls.length, prev, next, zoomIn, zoomOut, resetView, toggleFullscreen, showSlideshow]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (zoom <= 100) return;
    if ((e.target as HTMLElement | null)?.closest("button")) return;
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setOffset({
      x: dragStart.current.ox + (e.clientX - dragStart.current.x),
      y: dragStart.current.oy + (e.clientY - dragStart.current.y),
    });
  };

  const handleDownloadCurrent = async () => {
    if (!currentUrl) return;
    onDownload?.();
    const suffix = urls.length > 1 ? `-${safeIndex + 1}` : "";
    await triggerDownload(currentUrl, friendlyDownloadName(`${title}${suffix}`, currentUrl));
  };

  const bgClass =
    bg === "light" ? "bg-white" : bg === "grid" ? "bg-slate-100 dark:bg-slate-800 checkerboard" : "bg-slate-950";

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-border bg-slate-950",
        isFullscreen && !document.fullscreenElement && "fixed inset-0 z-[70] rounded-none border-0",
      )}
    >
      {/* Thanh công cụ Lightbox & Trình chiếu lớp học */}
      <div
        className={cn(
          "flex flex-wrap items-center gap-2 bg-slate-900 px-3 py-2 text-white",
          !showDownload && !showSlideshow && urls.length <= 1 ? "justify-center sm:justify-between" : "justify-between",
        )}
      >
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Thu nhỏ ảnh"
            title="Thu nhỏ (-)"
            disabled={zoom <= 50}
            onClick={zoomOut}
            className="text-white hover:bg-white/15 hover:text-white"
          >
            <ZoomOut className="size-4" />
          </Button>
          <span
            data-testid="lightbox-zoom-level"
            className="min-w-12 text-center font-mono text-xs font-bold text-[#38BDF8]"
          >
            {zoom}%
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Phóng to ảnh"
            title="Phóng to (+)"
            disabled={zoom >= 300}
            onClick={zoomIn}
            className="text-white hover:bg-white/15 hover:text-white"
          >
            <ZoomIn className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Đặt lại tỷ lệ 100%"
            title="Đặt lại 100% (0)"
            onClick={resetView}
            className="text-white hover:bg-white/15 hover:text-white"
          >
            <RotateCcw className="size-3.5" />
          </Button>
        </div>

        <div className="flex items-center gap-1.5">
          {urls.length > 1 && (
            <span className="mr-1 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold">
              {safeIndex + 1} / {urls.length}
            </span>
          )}

          {/* Đổi màu nền bảng (Tối / Sáng / Kẻ ô) */}
          <div className="hidden sm:inline-flex items-center rounded-lg bg-white/10 p-0.5">
            <button
              type="button"
              aria-label="Nền bảng tối"
              title="Nền bảng tối"
              onClick={() => setBg("dark")}
              className={cn("rounded-md p-1.5 cursor-pointer", bg === "dark" && "bg-white/20")}
            >
              <Moon className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label="Nền bảng trắng"
              title="Nền bảng trắng"
              onClick={() => setBg("light")}
              className={cn("rounded-md p-1.5 cursor-pointer", bg === "light" && "bg-white/20")}
            >
              <Sun className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label="Nền kẻ ô trong suốt"
              title="Nền kẻ ô"
              onClick={() => setBg("grid")}
              className={cn("rounded-md p-1.5 cursor-pointer", bg === "grid" && "bg-white/20")}
            >
              <Grid2x2 className="size-3.5" />
            </button>
          </div>

          {showDownload && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDownloadCurrent}
              data-testid="lightbox-download-btn"
              className="text-white hover:bg-white/15 hover:text-white"
            >
              <Download className="size-3.5" />
              <span className="hidden sm:inline">Tải ảnh</span>
            </Button>
          )}

          {showSlideshow && (
            <Button
              variant="amber"
              size="sm"
              onClick={toggleFullscreen}
              data-testid="lightbox-slideshow-btn"
              title="Chế độ trình chiếu lớp học (phím F)"
              className="rounded-lg font-bold"
            >
              {isFullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? "Thoát chiếu" : "Trình chiếu"}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Khung ảnh có zoom & kéo, nổi khối tinh tế trên nền tối mờ */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onDoubleClick={() => (zoom > 100 ? resetView() : setZoom(175))}
        className={cn(
          "relative flex items-center justify-center overflow-hidden select-none p-3 sm:p-5",
          bgClass,
          isFullscreen ? "flex-1 min-h-0" : compact ? "h-[300px] sm:h-[360px]" : "h-[360px] sm:h-[480px]",
          zoom > 100 ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in",
        )}
      >
        {currentUrl ? (
          <img
            key={currentUrl}
            src={currentUrl}
            alt={`${title} – hình ${safeIndex + 1}`}
            draggable={false}
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom / 100})`,
              transition: dragging ? "none" : "transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease",
            }}
            className="max-h-full max-w-full rounded-xl object-contain ring-1 ring-white/15 shadow-[0_22px_50px_-14px_rgba(0,0,0,0.65)] animate-fade-up"
          />
        ) : (
          <span className="text-sm text-slate-400">Đang tải ảnh…</span>
        )}

        {urls.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Ảnh trước"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              className="absolute left-3 top-1/2 -translate-y-1/2 flex size-10 items-center justify-center rounded-full bg-slate-900/75 text-white shadow-lg hover:bg-slate-900 cursor-pointer"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Ảnh tiếp theo"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 flex size-10 items-center justify-center rounded-full bg-slate-900/75 text-white shadow-lg hover:bg-slate-900 cursor-pointer"
            >
              <ChevronRight className="size-5" />
            </button>
          </>
        )}
      </div>

      {/* Dải thumbnail chuyển nhanh khi có nhiều ảnh */}
      {urls.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto bg-slate-900/95 px-3 py-2 scrollbar-thin">
          {urls.map((u, idx) => (
            <button
              key={`${u}-${idx}`}
              type="button"
              aria-label={`Xem hình ${idx + 1}`}
              onClick={() => {
                setIndex(idx);
                resetView();
              }}
              className={cn(
                "relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer",
                idx === safeIndex ? "border-amber ring-2 ring-amber/40" : "border-transparent opacity-65 hover:opacity-100",
              )}
            >
              {u ? <img src={u} alt="" className="size-full object-cover" /> : null}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
