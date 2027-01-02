import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, Gamepad2, Loader2, Maximize2, Minimize2, RotateCw } from "lucide-react";
import { isSafeHttpUrl } from "@/lib/files";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface InteractiveSandboxViewerProps {
  title: string;
  url: string;
  kind: "web_app" | "game";
  thumbnailUrl?: string;
}

/**
 * Khung chạy thử Sandbox (iframe) dùng chung cho cả Web App và Trò chơi tương tác:
 * - Thanh tiêu đề tối đồng bộ với 3 nút: Tải lại, Mở tab mới, Toàn màn hình (có fallback iOS/trình duyệt không hỗ trợ Fullscreen API)
 * - Thuộc tính sandbox & allow tối ưu cho Game 3D, WebGL, âm thanh và bàn phím
 * - Không bao giờ render <iframe src=""> khi thiếu đường dẫn hợp lệ
 */
export function InteractiveSandboxViewer({
  title,
  url,
  kind,
  thumbnailUrl,
}: InteractiveSandboxViewerProps) {
  const [iframeKey, setIframeKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const wrapRef = useRef<HTMLDivElement>(null);

  const cleanUrl = url.trim();
  const validUrl = Boolean(cleanUrl && (cleanUrl.startsWith("/") || isSafeHttpUrl(cleanUrl)));
  const headerLabel =
    kind === "game"
      ? "Khung chơi thử Trò chơi an toàn (Sandbox)"
      : "Khung chạy thử Web App an toàn (Sandbox)";

  // Reset trạng thái loading mỗi khi đổi URL hoặc bấm Tải lại
  useEffect(() => {
    if (!validUrl) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const safetyTimer = window.setTimeout(() => setIsLoading(false), 6000);
    return () => window.clearTimeout(safetyTimer);
  }, [cleanUrl, iframeKey, validUrl]);

  // Đồng bộ trạng thái Fullscreen API chuẩn
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Hỗ trợ phím Esc để thoát chế độ toàn màn hình fallback (trên thiết bị không hỗ trợ Fullscreen API)
  useEffect(() => {
    if (!isFullscreen || document.fullscreenElement) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [isFullscreen]);

  const handleReload = useCallback(() => {
    if (!validUrl) return;
    setIsLoading(true);
    setIframeKey((k) => k + 1);
  }, [validUrl]);

  const toggleFullscreen = useCallback(async () => {
    const el = wrapRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        if (typeof el.requestFullscreen === "function") {
          await el.requestFullscreen();
          setIsFullscreen(true);
        } else {
          setIsFullscreen((v) => !v);
        }
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fallback mượt cho Safari/iOS hoặc ngữ cảnh hạn chế Fullscreen API
      setIsFullscreen((v) => !v);
    }
  }, []);

  return (
    <div
      ref={wrapRef}
      data-testid="interactive-sandbox-viewer"
      data-sandbox-kind={kind}
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-border bg-slate-950",
        isFullscreen && !document.fullscreenElement && "fixed inset-0 z-[70] h-[100dvh] w-[100vw] rounded-none border-0",
      )}
    >
      {/* Thanh tiêu đề tối đồng bộ cho cả Web App & Trò chơi */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-3 py-2 text-white shrink-0">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#38BDF8] min-w-0">
          <span className="size-2 shrink-0 rounded-full bg-emerald-400 animate-pulse" />
          <span className="truncate" data-testid="sandbox-header-label">
            {headerLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!validUrl}
            onClick={handleReload}
            data-testid="sandbox-reload-btn"
            className="h-8 px-2 sm:px-3 text-xs sm:text-[13px] text-white hover:bg-white/15 hover:text-white"
          >
            <RotateCw className="size-3.5" />
            <span>Tải lại</span>
          </Button>

          {validUrl && (
            <Button
              variant="ghost"
              size="sm"
              asChild
              data-testid="sandbox-open-tab-btn"
              className="h-8 px-2 sm:px-3 text-xs sm:text-[13px] text-white hover:bg-white/15 hover:text-white"
            >
              <a href={cleanUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-3.5" />
                <span>Mở tab mới</span>
              </a>
            </Button>
          )}

          <Button
            type="button"
            variant="amber"
            size="sm"
            disabled={!validUrl}
            onClick={toggleFullscreen}
            data-testid="webapp-fullscreen-btn"
            className="h-8 px-2.5 sm:px-3 text-xs sm:text-[13px] rounded-lg font-bold"
          >
            {isFullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
            <span>{isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}</span>
          </Button>
        </div>
      </div>

      {/* Khung nhúng iframe hoặc trạng thái trống an toàn */}
      {validUrl ? (
        <div
          className={cn(
            "relative w-full bg-slate-950",
            isFullscreen ? "flex-1 min-h-0 h-full" : "h-[480px] sm:h-[560px] max-h-[68vh]",
          )}
        >
          {isLoading && (
            <div
              aria-live="polite"
              className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-slate-950/85 text-slate-200 backdrop-blur-xs"
            >
              <Loader2 className="size-7 animate-spin text-[#38BDF8]" />
              <span className="text-xs font-medium tracking-wide">
                {kind === "game" ? "Đang tải trò chơi…" : "Đang tải Web App…"}
              </span>
            </div>
          )}

          <iframe
            key={iframeKey}
            src={cleanUrl}
            title={title}
            data-testid="webapp-iframe"
            loading="eager"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-pointer-lock allow-modals"
            allow="autoplay; fullscreen; microphone; accelerometer; gyroscope; clipboard-write"
            referrerPolicy="no-referrer"
            allowFullScreen
            onLoad={() => setIsLoading(false)}
            className="size-full border-0 bg-white"
          />
        </div>
      ) : (
        <div
          data-testid="sandbox-empty-state"
          className="flex min-h-[260px] flex-col items-center justify-center gap-3.5 p-6 text-center text-slate-300"
        >
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt={title}
              className="h-36 w-56 rounded-xl object-cover opacity-85 ring-1 ring-white/15 shadow-lg"
            />
          ) : (
            <div className="flex size-14 items-center justify-center rounded-2xl bg-white/10 text-[#38BDF8]">
              <Gamepad2 className="size-7" />
            </div>
          )}
          <div className="space-y-1">
            <p className="text-sm font-semibold text-white">
              {kind === "game" ? "Chưa có đường dẫn trò chơi" : "Chưa có đường dẫn Web App hợp lệ"}
            </p>
            <p className="max-w-md text-xs text-slate-400">
              {kind === "game"
                ? "Hãy cập nhật đường dẫn trò chơi (Vercel, HTML5, Wordwall, Canva…) trong phần Chỉnh sửa để chơi trực tiếp trong khung Sandbox."
                : "Hãy cập nhật đường dẫn Web App hợp lệ bắt đầu bằng https:// để chạy thử trực tiếp."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
