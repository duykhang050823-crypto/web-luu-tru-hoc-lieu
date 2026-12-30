import { BookOpenCheck, Download, Plus, Upload } from "lucide-react";
import { siteConfig } from "@/config/site";
import { Button } from "@/components/ui/button";
import { FacebookIcon } from "@/components/ui/brand-icons";
import { Hero3DCanvas } from "@/components/hero/Hero3DCanvas";

interface PublicPortalHeroProps {
  totalPublic: number;
  onOpenUpload: () => void;
}

export function PublicPortalHero({ totalPublic, onOpenUpload }: PublicPortalHeroProps) {
  return (
    <section
      aria-label="Giới thiệu Kho Học Liệu Số Thầy Khang Tiểu Học"
      data-testid="public-portal-hero"
      className="relative overflow-hidden rounded-2xl border border-border bg-card/95 dark:bg-card/90 px-5 py-3.5 sm:px-6 sm:py-4 card-3d"
    >
      {/* Điểm sáng lam – xám nhạt dịu trang trí góc */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 -top-16 size-44 rounded-full bg-[#00B0F0]/15 dark:bg-[#00B0F0]/14 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 right-1/3 size-44 rounded-full bg-[#D8D8D8]/45 dark:bg-slate-400/10 blur-3xl"
      />

      <div className="relative flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-5">
        {/* Cột nội dung gọn 3 tầng: Badge+Thống kê -> Tiêu đề+Mô tả 1 dòng -> 2 nút CTA */}
        <div className="flex flex-1 flex-col gap-2 min-w-0">
          {/* Tầng 1: Badge phạm vi + Pill thống kê ngang hàng */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary-soft-foreground">
              <BookOpenCheck className="size-3.5 text-primary" />
              {siteConfig.scopeBadge}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/60 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
              <span className="size-1.5 rounded-full bg-[#00B0F0] shadow-[0_0_6px_rgba(0,176,240,0.65)]" />
              <span>
                <strong className="text-foreground">{totalPublic}</strong> học liệu công khai ·{" "}
                <strong className="text-foreground">6</strong> định dạng
              </span>
            </span>
          </div>

          {/* Tầng 2: Tiêu đề H1 + Mô tả ngắn 1 dòng */}
          <div className="flex flex-col gap-1 min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold leading-tight tracking-tight text-foreground">
              Kho học liệu số Tiểu học chuẩn{" "}
              <span className="text-primary">Kết nối tri thức</span>
            </h1>
            <p className="text-sm leading-snug text-muted-foreground">
              Mở dạy trực tiếp hoặc tải miễn phí{" "}
              <strong className="font-semibold text-foreground/90">
                Web App, Trò chơi, Tranh ảnh, KHBD &amp; Phiếu học tập
              </strong>{" "}
              (Lớp 1–5).
            </p>
          </div>

          {/* Tầng 3: 2 nút hành động chính gọn tay */}
          <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
            <Button
              onClick={onOpenUpload}
              className="h-10 sm:h-9 rounded-full px-3.5 text-sm font-bold"
            >
              <Plus className="size-4" />
              Đăng học liệu
            </Button>
            <a
              href={siteConfig.fanpageUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="hero-fanpage-link"
              aria-label="Theo dõi Fanpage Facebook Thầy Khang Tiểu Học"
              className="inline-flex h-10 sm:h-9 items-center gap-1.5 rounded-full border border-[#D8D8D8] dark:border-white/15 bg-white/80 dark:bg-white/5 px-3.5 text-sm font-semibold text-foreground chip-3d backdrop-blur-md transition-[transform,background-color,border-color,color] duration-150 hover:-translate-y-0.5 hover:border-[#00B0F0]/65 hover:bg-accent hover:text-primary active:translate-y-0 active:scale-[0.98]"
            >
              <FacebookIcon className="size-4 text-[#1877F2] dark:text-[#38BDF8]" />
              <span>Theo dõi Fanpage</span>
            </a>
          </div>
        </div>

        {/* Khung cảnh 3D thu gọn cân tỷ lệ bên phải */}
        <Hero3DCanvas
          variant="public"
          className="h-[104px] md:h-[118px] lg:h-[132px] w-full md:w-[250px] lg:w-[290px] shrink-0"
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
      data-testid="workspace-portal-hero"
      className="relative overflow-hidden rounded-2xl border border-border bg-card/95 dark:bg-card/90 px-5 py-3.5 sm:px-6 sm:py-4 card-3d"
    >
      <div className="relative flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-5">
        <div className="flex flex-1 flex-col gap-2 min-w-0">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary-soft-foreground">
            <BookOpenCheck className="size-3.5 text-primary" />
            Không gian cá nhân • {siteConfig.scopeBadge}
          </div>

          <div className="flex flex-col gap-1 min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold leading-tight tracking-tight text-foreground">
              Kho học liệu của tôi
            </h1>
            <p className="text-sm leading-snug text-muted-foreground">
              Quản lý toàn bộ học liệu Công khai và bản nháp Riêng tư của{" "}
              <strong className="font-semibold text-foreground">{userName}</strong>.
            </p>
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <Button
              onClick={onOpenUpload}
              className="h-10 sm:h-9 rounded-full px-3.5 text-sm font-bold"
            >
              <Plus className="size-4" /> Đăng học liệu mới
            </Button>
            {isDemoMode && onExport && onImportClick && (
              <>
                <Button variant="outline" size="sm" onClick={onExport} className="h-10 sm:h-9 rounded-full px-3.5">
                  <Download className="size-4" /> Xuất JSON
                </Button>
                <Button variant="outline" size="sm" onClick={onImportClick} className="h-10 sm:h-9 rounded-full px-3.5">
                  <Upload className="size-4" /> Nhập JSON
                </Button>
              </>
            )}
          </div>
        </div>

        <Hero3DCanvas
          variant="workspace"
          className="hidden md:block h-[118px] lg:h-[132px] md:w-[250px] lg:w-[290px] shrink-0"
        />
      </div>
    </section>
  );
}
