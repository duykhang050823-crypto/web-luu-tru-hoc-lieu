import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Database,
  Keyboard,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { RESOURCE_TYPES } from "@/lib/resource-types";
import { siteConfig } from "@/config/site";
import { isDemoMode } from "@/repositories";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BrandLogo, FacebookIcon } from "@/components/ui/brand-icons";
import { Card } from "@/components/ui/card";

export function GuidePage() {
  const shortcuts = [
    { key: "/", desc: "Nhảy nhanh vào ô tìm kiếm (hỗ trợ cả tiếng Việt có dấu và không dấu)" },
    { key: "Esc", desc: "Đóng hộp thoại xem học liệu / Lightbox ảnh" },
    { key: "← / →", desc: "Chuyển sang ảnh trước / tiếp theo trong Lightbox" },
    { key: "+ / − / 0", desc: "Phóng to (tới 300%), thu nhỏ (50%), hoặc đặt lại 100%" },
    { key: "F", desc: "Bật / tắt Chế độ trình chiếu lớp học toàn màn hình" },
  ];

  return (
    <div data-testid="guide-page-container" className="flex flex-col gap-5 sm:gap-6">
      {/* Khối đầu trang trải rộng đồng bộ bề ngang với Hero Kho công khai / Kho của tôi */}
      <section
        aria-label="Giới thiệu trang Hướng dẫn"
        data-testid="guide-hero"
        className="relative overflow-hidden rounded-3xl border border-border bg-card/95 dark:bg-card/90 p-5 sm:p-6 lg:px-8 lg:py-7 card-3d"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 -top-20 size-56 rounded-full bg-[#00B0F0]/15 dark:bg-[#00B0F0]/14 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/4 size-56 rounded-full bg-[#D8D8D8]/45 dark:bg-slate-400/10 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
            <BrandLogo size="lg" className="p-0.5" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <Badge variant="soft">
                  <Sparkles className="size-3.5" /> Hướng dẫn sử dụng
                </Badge>
                <Badge variant="outline">{siteConfig.scopeBadge}</Badge>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground">
                Khai thác hiệu quả {siteConfig.name}
              </h1>
              <p className="mt-1.5 max-w-3xl text-sm sm:text-[15px] text-muted-foreground leading-relaxed">
                Cổng học liệu chuyên biệt cho <strong>Cấp Tiểu học (Lớp 1–5) – Bộ sách Kết nối tri thức với cuộc sống</strong> ({siteConfig.tagline}), hỗ trợ song song{" "}
                <strong>Kho công khai</strong> cho mọi giáo viên/phụ huynh và <strong>Không gian cá nhân</strong> để lưu bản nháp riêng tư cùng Bộ sưu tập bài dạy.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button asChild variant="amber" className="rounded-full px-5 font-bold">
              <Link to="/">
                <CheckCircle2 className="size-4" /> Khám phá Kho công khai
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Thẻ Cộng đồng Fanpage trải rộng đồng bộ toàn container */}
      <Card data-testid="guide-fanpage-card" className="p-5 sm:p-6 lg:px-8 border-[#00B0F0]/35">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <BrandLogo size="md" className="p-0.5" />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-foreground">
                Cộng đồng {siteConfig.fanpageName}
              </h2>
              <p className="mt-0.5 max-w-3xl text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Theo dõi Fanpage để nhận phiếu bài tập, trò chơi lớp học và web app Tiểu học mới mỗi tuần hoặc nhắn góp ý đề xuất học liệu cần làm.
              </p>
            </div>
          </div>
          <Button asChild className="rounded-full px-5 font-bold shrink-0 self-start lg:self-center">
            <a
              href={siteConfig.fanpageUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="guide-fanpage-link"
              aria-label="Kết nối Fanpage Facebook Thầy Khang Tiểu Học"
            >
              <FacebookIcon className="size-4" />
              Kết nối Fanpage Thầy Khang Tiểu Học
            </a>
          </Button>
        </div>
      </Card>

      {/* 1. Sáu định dạng học liệu — Lưới 3 cột trên Desktop */}
      <Card className="p-5 sm:p-6 lg:p-7">
        <h2 className="font-display text-lg sm:text-xl font-bold mb-4">1. Sáu nhóm học liệu Tiểu học hỗ trợ</h2>
        <div
          data-testid="guide-types-grid"
          className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3"
        >
          {RESOURCE_TYPES.map((t) => {
            const Icon = t.icon;
            return (
              <div
                key={t.value}
                className="flex items-start gap-3.5 rounded-2xl border border-border bg-card/80 p-4 chip-3d transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#00B0F0]/55 hover:shadow-md"
              >
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl clay-icon ${t.badgeClass}`}>
                  <Icon className="relative z-10 size-5" />
                </span>
                <div className="min-w-0">
                  <div className="font-display text-sm sm:text-[15px] font-bold text-foreground">{t.label}</div>
                  <p className="mt-1 text-xs sm:text-[13px] text-muted-foreground leading-relaxed">{t.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 2 & 3: Chia 2 cột cân đối trên Desktop để tận dụng bề ngang rộng gọn gàng */}
      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-[0.95fr_1.25fr] items-start">
        {/* Phím tắt lớp học */}
        <Card className="p-5 sm:p-6 lg:p-7 h-full">
          <h2 className="flex items-center gap-2 font-display text-lg sm:text-xl font-bold mb-4">
            <Keyboard className="size-5 text-primary" /> 2. Phím tắt trình chiếu trên lớp
          </h2>
          <div className="flex flex-col gap-2.5">
            {shortcuts.map((s) => (
              <div key={s.key} className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/40 px-3.5 py-3">
                <kbd className="min-w-16 rounded-lg border border-border bg-card px-2.5 py-1 text-center font-mono text-xs font-bold text-foreground shadow-2xs shrink-0">
                  {s.key}
                </kbd>
                <span className="text-xs sm:text-sm text-foreground/90 leading-snug">{s.desc}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Kết nối Supabase thật */}
        <Card id="supabase" className="p-5 sm:p-6 lg:p-7 border-[#00B0F0]/30 h-full">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="flex items-center gap-2 font-display text-lg sm:text-xl font-bold">
              <Database className="size-5 text-primary" /> 3. Kết nối Supabase thật &amp; Triển khai Vercel
            </h2>
            <Badge variant={isDemoMode ? "amber" : "soft"}>
              {isDemoMode ? "Đang chạy: Demo cục bộ (IndexedDB)" : "Đang kết nối: Supabase Production"}
            </Badge>
          </div>

          <ol className="flex flex-col gap-3 text-sm text-foreground/90 leading-relaxed list-decimal pl-5">
            <li>
              Tạo dự án miễn phí tại <strong>supabase.com</strong>, mở <strong>SQL Editor</strong> và dán toàn bộ nội dung file{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">supabase/schema.sql</code> rồi bấm <strong>Run</strong> (tự tạo đủ 5 bảng, chỉ mục, RLS bảo mật và 2 bucket Storage).
            </li>
            <li>
              Vào <strong>Project Settings → API</strong>, sao chép <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">Project URL</code> và{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">anon public key</code>.
            </li>
            <li>
              Tạo file <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">.env</code> từ{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">.env.example</code> và điền{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">VITE_SUPABASE_URL</code> +{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">VITE_SUPABASE_ANON_KEY</code>. Hệ thống sẽ tự chuyển sang chế độ Production.
            </li>
            <li>
              Xem hướng dẫn chi tiết từng bước (kèm cấu hình đăng nhập Gmail &amp; Mật khẩu, deploy Vercel) trong file{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">HUONG_DAN_KET_NOI_SUPABASE.md</code> ở thư mục gốc dự án.
            </li>
          </ol>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-accent/70 p-3.5 text-xs sm:text-[13px] text-accent-foreground">
            <ShieldCheck className="size-4 shrink-0 mt-0.5 text-primary" />
            <span>
              <strong>Bảo mật Row-Level Security (RLS):</strong> Mọi học liệu đánh dấu <em>Riêng tư</em> và toàn bộ{" "}
              <em>Bộ sưu tập cá nhân</em> đều được bảo vệ ngay tại tầng cơ sở dữ liệu Postgres — chỉ chủ sở hữu mới truy cập được.
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
}
