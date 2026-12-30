import { cn } from "@/lib/utils";

interface Css3DHeroFallbackProps {
  variant?: "public" | "workspace";
  className?: string;
}

/**
 * Minh họa 3D CSS/SVG nhiều lớp đồng bộ tông Lam (#00B0F0) – Xám bạc (#D8D8D8) – Trắng sứ (#F8FAFC)
 * kèm điểm nhấn vàng ấm nhỏ. Hiển thị tức thì khi chunk 3D đang lazy-load, hoặc tự động thay thế
 * khi thiết bị không có WebGL / bật prefers-reduced-motion.
 */
export function Css3DHeroFallback({ variant = "public", className }: Css3DHeroFallbackProps) {
  const compact = variant === "workspace";

  return (
    <div
      aria-hidden="true"
      data-testid="hero-3d-fallback"
      className={cn(
        "relative flex size-full items-center justify-center overflow-hidden select-none",
        className,
      )}
    >
      {/* Đĩa ánh sáng môi trường mềm tông lam – xám bạc */}
      <div className="pointer-events-none absolute size-44 rounded-full bg-[#00B0F0]/22 dark:bg-[#00B0F0]/20 blur-2xl" />
      <div className="pointer-events-none absolute -right-4 top-2 size-28 rounded-full bg-[#D8D8D8]/45 dark:bg-sky-400/18 blur-2xl" />

      <svg
        viewBox="0 0 360 240"
        className={cn("relative z-10 w-full h-full max-w-[340px]", compact && "max-w-[260px]")}
        fill="none"
      >
        <defs>
          <linearGradient id="clayBluePrimary" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00B0F0" />
            <stop offset="100%" stopColor="#0077B6" />
          </linearGradient>
          <linearGradient id="claySkyVivid" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#00B0F0" />
          </linearGradient>
          <linearGradient id="claySilver" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="100%" stopColor="#C8CFD8" />
          </linearGradient>
          <linearGradient id="clayAmber" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id="clayPage" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E6EFF6" />
          </linearGradient>
          <filter id="clayShadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#0F2A42" floodOpacity="0.16" />
          </filter>
        </defs>

        {/* Bóng tiếp đất mềm */}
        <ellipse cx="180" cy="204" rx="108" ry="15" fill="#0077B6" opacity="0.15" />

        {/* Quyển sách Tiểu học mở 3D ở giữa */}
        <g className="animate-float-slow" filter="url(#clayShadow)">
          {/* Bìa sách xanh lam thương hiệu */}
          <path
            d="M78 134 L176 154 L176 184 L74 162 C68 160 68 136 78 134 Z"
            fill="url(#clayBluePrimary)"
          />
          <path
            d="M282 134 L184 154 L184 184 L286 162 C292 160 292 136 282 134 Z"
            fill="url(#clayBluePrimary)"
          />
          <rect x="174" y="152" width="12" height="33" rx="5" fill="#005F92" />

          {/* Trang sách trắng sứ bo cong */}
          <path
            d="M84 124 C118 112 152 120 178 144 L178 172 C152 150 118 144 82 150 Z"
            fill="url(#clayPage)"
          />
          <path
            d="M276 124 C242 112 208 120 182 144 L182 172 C208 150 242 144 278 150 Z"
            fill="url(#clayPage)"
          />
          {/* Đường chữ minh họa nhẹ */}
          <path d="M104 134 L154 140 M104 144 L148 149" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
          <path d="M256 134 L206 140 M256 144 L212 149" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
          {/* Dải ruy-băng đánh dấu trang màu vàng hổ phách */}
          <path d="M188 144 L198 144 L198 190 L193 184 L188 190 Z" fill="url(#clayAmber)" />
        </g>

        {/* Khối lập phương Toán bo tròn màu lam sáng #00B0F0 */}
        <g className="animate-float-mid" filter="url(#clayShadow)">
          <rect x="64" y="64" width="44" height="44" rx="13" fill="url(#claySkyVivid)" transform="rotate(-12 86 86)" />
          <circle cx="78" cy="76" r="5" fill="#FFFFFF" opacity="0.48" />
        </g>

        {/* Khối cầu xám bạc sáng #D8D8D8 */}
        <g className="animate-float-slow" style={{ animationDelay: "0.7s" }} filter="url(#clayShadow)">
          <circle cx="278" cy="86" r="24" fill="url(#claySilver)" />
          <circle cx="270" cy="77" r="7" fill="#FFFFFF" opacity="0.65" />
        </g>

        {/* Ngôi sao tri thức vàng ấm lơ lửng trên trang sách */}
        <g className="animate-float-mid" style={{ animationDelay: "0.35s" }} filter="url(#clayShadow)">
          <path
            d="M180 34 L189 55 L212 57 L194 72 L200 94 L180 82 L160 94 L166 72 L148 57 L171 55 Z"
            fill="url(#clayAmber)"
            stroke="#FFFBEB"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </g>

        {/* Các chấm hạt tri thức nhỏ */}
        <circle cx="128" cy="54" r="6" fill="#00B0F0" opacity="0.85" />
        <circle cx="236" cy="52" r="5" fill="#D8D8D8" opacity="0.95" />
        <circle cx="240" cy="116" r="4" fill="#FBBF24" opacity="0.9" />
      </svg>
    </div>
  );
}
