import { BookOpenCheck, Download, Plus, Upload } from "lucide-react";
import { siteConfig } from "@/config/site";
import { Button } from "@/components/ui/button";
import { FacebookIcon } from "@/components/ui/brand-icons";
import { Hero3DCanvas } from "@/components/hero/Hero3DCanvas";

interface PublicPortalHeroProps {
  totalPublic: number;
}

export function PublicPortalHero({ totalPublic }: PublicPortalHeroProps) {
  return (
    <section
      aria-label="Giới thiệu Kho Học Liệu Số Thầy Khang Tiểu Học"
      data-testid="public-portal-hero"
      className="relative overflow-hidden rounded-2xl border border-[#D8E3EC] dark:border-sky-400/16 bg-gradient-to-r from-white via-[#F8FBFE] to-[#F0F7FC] dark:from-[#111C2C] dark:via-[#132134] dark:to-[#16253A] px-5 py-3.5 sm:px-7 sm:py-4 card-3d"
    >
      {/* Điểm sáng lam – xám cực dịu trang trí góc */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 -top-16 size-44 rounded-full bg-[#00B0F0]/10 dark:bg-[#00B0F0]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 right-1/3 size-44 rounded-full bg-[#D8E3EC]/45 dark:bg-slate-400/8 blur-3xl"
      />

      <div className="relative grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] items-center gap-5 lg:gap-10">
        {/* Cột nội dung dịu mắt, nhịp nhàng 3 tầng — chỉ giữ nút Theo dõi Fanpage */}
        <div className="space-y-2 min-w-0">
          {/* Tầng 1: Badge phạm vi + Pill thống kê dịu nhẹ */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE8FA] bg-[#EAF6FD] px-2.5 py-0.5 text-xs font-medium text-[#0369A1] dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-200">
              <BookOpenCheck className="size-3.5 text-[#0284C7] dark:text-sky-300" />
              {siteConfig.scopeBadge}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F1F5F9]/90 px-2.5 py-0.5 text-xs font-medium text-[#475569] dark:border-slate-700/80 dark:bg-slate-800/75 dark:text-slate-300 tabular-nums">
              <span className="size-1.5 rounded-full bg-[#00B0F0] shadow-[0_0_6px_rgba(0,176,240,0.55)]" />
              <span>
                <span className="font-semibold text-[#2A435C] dark:text-slate-100">{totalPublic}</span> học liệu công khai ·{" "}
                <span className="font-semibold text-[#2A435C] dark:text-slate-100">6</span> định dạng
              </span>
            </span>
          </div>

          {/* Tầng 2: Tiêu đề H1 xanh than mềm + mô tả êm mắt */}
          <div className="space-y-1 min-w-0">
            <h1 className="font-display text-xl sm:text-[24px] lg:text-[26px] font-semibold sm:font-bold leading-[1.3] tracking-[-0.015em] text-[#182E45] dark:text-[#F1F5F9]">
              Kho học liệu số Tiểu học chuẩn{" "}
              <span className="bg-gradient-to-r from-[#0284C7] to-[#0099DB] dark:from-[#38BDF8] dark:to-[#7DD3FC] bg-clip-text text-transparent">
                Kết nối tri thức
              </span>
            </h1>
            <p className="text-[13.5px] sm:text-sm leading-relaxed text-[#4E647A] dark:text-[#94A3B8]">
              Mở dạy trực tiếp hoặc tải miễn phí{" "}
              <span className="font-medium text-[#2A435C] dark:text-slate-200">
                Web App, Trò chơi, Tranh ảnh, KHBD &amp; Phiếu học tập
              </span>{" "}
              (Lớp 1–5).
            </p>
          </div>

          {/* Tầng 3: Duy nhất nút Theo dõi Fanpage thanh lịch */}
          <div className="pt-0.5 flex flex-wrap items-center gap-2.5">
            <a
              href={siteConfig.fanpageUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="hero-fanpage-link"
              aria-label="Theo dõi Fanpage Facebook Thầy Khang Tiểu Học"
              className="inline-flex h-10 sm:h-9 items-center gap-1.5 rounded-full border border-[#BAE6FD] bg-[#EEF7FD] px-4 text-sm font-medium text-[#0369A1] shadow-[0_2px_8px_-2px_rgba(3,105,161,0.14)] transition-[transform,background-color,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:bg-[#DFF1FC] hover:border-[#7DD3FC] active:translate-y-0 active:scale-[0.98] dark:border-sky-400/25 dark:bg-sky-500/12 dark:text-sky-200 dark:hover:bg-sky-500/20"
            >
              <FacebookIcon className="size-4 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>Theo dõi Fanpage</span>
            </a>
          </div>
        </div>

        {/* Khung cảnh 3D hòa nền mượt với thẻ Hero (giữ tổng chiều cao Hero desktop <= 172px) */}
        <Hero3DCanvas
          variant="public"
          className="h-[106px] md:h-[122px] lg:h-[130px] w-full lg:w-[310px] shrink-0 !border-[#DCE8F2]/80 dark:!border-sky-400/14 !bg-gradient-to-br !from-[#EAF5FC]/70 !via-[#F3F8FC]/65 !to-[#E8F2FA]/75 dark:!from-[#0F1E32]/75 dark:!via-[#122236]/70 dark:!to-[#16283E]/75 !shadow-none"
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
