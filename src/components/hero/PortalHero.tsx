import { ArrowDown, BookOpenCheck, Download, Plus, Sparkles, Upload } from "lucide-react";
import { siteConfig } from "@/config/site";
import { Button } from "@/components/ui/button";
import { FacebookIcon } from "@/components/ui/brand-icons";
import { Hero3DCanvas } from "@/components/hero/Hero3DCanvas";

interface PublicPortalHeroProps {
  totalPublic: number;
  onExplore: () => void;
  onOpenUpload: () => void;
}

export function PublicPortalHero({ totalPublic, onExplore, onOpenUpload }: PublicPortalHeroProps) {
  return (
    <section
      aria-label="Giới thiệu Kho Học Liệu Số Thầy Khang Tiểu Học"
      data-testid="public-portal-hero"
      className="relative overflow-hidden rounded-3xl border border-border bg-card/95 dark:bg-card/90 p-5 sm:p-6 lg:px-8 lg:py-6 card-3d"
    >
      {/* Điểm sáng lam – xám nhạt dịu trang trí góc */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 -top-20 size-56 rounded-full bg-[#00B0F0]/16 dark:bg-[#00B0F0]/14 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/3 size-56 rounded-full bg-[#D8D8D8]/45 dark:bg-slate-400/10 blur-3xl"
      />

      <div className="relative grid grid-cols-1 items-center gap-5 lg:grid-cols-[1.35fr_0.95fr] lg:gap-8">
        {/* Cột nội dung sư phạm & CTA */}
        <div className="flex flex-col gap-3 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-3 py-1 text-xs font-bold text-primary-soft-foreground">
              <BookOpenCheck className="size-3.5 text-primary" />
              {siteConfig.scopeBadge}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/70 dark:border-amber-500/30 bg-amber-soft/80 px-3 py-1 text-xs font-semibold text-amber-foreground dark:text-amber-300">
              <Sparkles className="size-3.5" />
              Miễn phí duyệt &amp; dạy ngay trên lớp
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-[28px] lg:text-[31px] font-extrabold tracking-tight text-foreground leading-[1.28] text-balance">
            Kho học liệu số Tiểu học chuẩn{" "}
            <span className="text-primary">Kết nối tri thức</span>
          </h1>

          <p className="max-w-2xl text-sm sm:text-[15px] text-muted-foreground leading-relaxed">
            Mở dạy ngay trên lớp, tải miễn phí hoặc lưu bộ sưu tập cá nhân — đầy đủ{" "}
            <strong className="font-semibold text-foreground/90">
              Web App, Trò chơi, Tranh ảnh, KHBD &amp; Phiếu học tập
            </strong>{" "}
            cho Lớp 1–5.
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-2.5 sm:gap-3">
            <Button onClick={onExplore} variant="amber" className="rounded-full px-5 font-bold">
              <ArrowDown className="size-4" />
              Khám phá ngay
            </Button>
            <Button onClick={onOpenUpload} className="rounded-full px-5 font-bold">
              <Plus className="size-4" />
              Đăng học liệu
            </Button>
            <a
              href={siteConfig.fanpageUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="hero-fanpage-link"
              aria-label="Theo dõi Fanpage Facebook Thầy Khang Tiểu Học nhận học liệu mới"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#D8D8D8] dark:border-white/15 bg-white/75 dark:bg-white/5 px-4 py-2 text-xs sm:text-sm font-semibold text-foreground shadow-2xs backdrop-blur-md transition-[transform,background-color,border-color,color] duration-150 hover:border-[#00B0F0]/65 hover:bg-accent hover:text-primary active:scale-[0.98]"
            >
              <FacebookIcon className="size-4 text-[#1877F2] dark:text-[#38BDF8]" />
              <span>Theo dõi Fanpage nhận học liệu mới</span>
            </a>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground tabular-nums">
            <span className="size-2 rounded-full bg-[#00B0F0] shadow-[0_0_8px_rgba(0,176,240,0.6)]" />
            <span>
              <strong className="text-foreground">{totalPublic}</strong> học liệu công khai ·{" "}
              <strong className="text-foreground">6</strong> định dạng chuẩn KNTT
            </span>
          </div>
        </div>

        {/* Cột khung 3D tương tác gọn gàng (~215px-240px trên desktop, 170px trên mobile) */}
        <Hero3DCanvas
          variant="public"
          className="h-[168px] sm:h-[205px] lg:h-[232px] w-full shadow-inner"
        />
      </div>
    </section>
  );
}

interface WorkspaceHeroBannerProps {
  userName: string;
  isDemoMode: boolean;
  onExport?: () => void;
  onImportClick?: () => void;
  onOpenUpload: () => void;
}

export function WorkspaceHeroBanner({
  userName,
  isDemoMode,
  onExport,
  onImportClick,
  onOpenUpload,
}: WorkspaceHeroBannerProps) {
  return (
    <section
      aria-label="Không gian cá nhân"
      className="relative overflow-hidden rounded-3xl border border-border bg-card/95 dark:bg-card/90 p-5 sm:p-6 card-3d"
    >
      <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[1.45fr_0.75fr] lg:gap-6">
        <div className="flex flex-col gap-2.5 min-w-0">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-3 py-0.5 text-xs font-bold text-primary-soft-foreground">
            <BookOpenCheck className="size-3.5 text-primary" />
            Không gian cá nhân • {siteConfig.scopeBadge}
          </div>
          <h1 className="font-display text-2xl sm:text-[26px] font-extrabold text-foreground leading-tight">
            Kho học liệu của tôi
          </h1>
          <p className="text-sm text-muted-foreground">
            Quản lý toàn bộ học liệu Công khai và bản nháp Riêng tư của{" "}
            <strong className="font-semibold text-foreground">{userName}</strong>.
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <Button onClick={onOpenUpload} className="rounded-full px-5 font-bold">
              <Plus className="size-4" /> Đăng học liệu mới
            </Button>
            {isDemoMode && onExport && onImportClick && (
              <>
                <Button variant="outline" size="sm" onClick={onExport} className="rounded-full">
                  <Download className="size-4" /> Xuất JSON
                </Button>
                <Button variant="outline" size="sm" onClick={onImportClick} className="rounded-full">
                  <Upload className="size-4" /> Nhập JSON
                </Button>
              </>
            )}
          </div>
        </div>

        <Hero3DCanvas
          variant="workspace"
          className="hidden sm:block h-[156px] lg:h-[168px] w-full shadow-inner"
        />
      </div>
    </section>
  );
}
