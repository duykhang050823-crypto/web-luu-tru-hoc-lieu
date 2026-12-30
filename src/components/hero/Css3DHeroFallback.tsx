import { cn } from "@/lib/utils";

interface Css3DHeroFallbackProps {
  variant?: "public" | "workspace";
  className?: string;
}

/**
 * Minh họa 3D CSS/SVG isometric đa lớp đồng bộ các biểu tượng Diorama Thầy Khang Tiểu Học:
 * Sách mở trang cong + ruy-băng vàng, mảnh ghép trò chơi 3D, máy bay giấy gấp, bút chì 3D,
 * bóng đèn phát sáng, cầu acrylic mờ, ngôi sao vát cạnh và đĩa nền sáng mờ.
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
      {/* Đĩa ánh sáng môi trường studio */}
      <div className="pointer-events-none absolute size-48 rounded-full bg-[#00B0F0]/22 dark:bg-[#00B0F0]/22 blur-2xl" />
      <div className="pointer-events-none absolute -right-4 top-2 size-32 rounded-full bg-[#D8D8D8]/50 dark:bg-sky-400/18 blur-2xl" />

      <svg
        viewBox="0 0 380 240"
        className={cn("relative z-10 w-full h-full max-w-[360px]", compact && "max-w-[270px]")}
        fill="none"
      >
        <defs>
          <linearGradient id="stBluePrimary" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00B0F0" />
            <stop offset="100%" stopColor="#0077B6" />
          </linearGradient>
          <linearGradient id="stSkyGlass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="45%" stopColor="#BAE6FD" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#00B0F0" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="stAmber" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id="stPage" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E4EDF5" />
          </linearGradient>
          <linearGradient id="stPedestal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#D8D8D8" stopOpacity="0.65" />
          </linearGradient>
          <filter id="stShadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#0B385C" floodOpacity="0.18" />
          </filter>
        </defs>

        {/* Bệ đĩa sáng 3D mờ phía dưới */}
        <ellipse cx="190" cy="204" rx="124" ry="18" fill="url(#stPedestal)" stroke="#00B0F0" strokeOpacity="0.35" strokeWidth="1.5" />
        <ellipse cx="190" cy="206" rx="94" ry="11" fill="#0B385C" opacity="0.12" />

        {/* Quyển sách mở trang cong + ruy-băng vàng hổ phách */}
        <g className="animate-float-slow" filter="url(#stShadow)">
          <path d="M84 134 L186 156 L186 186 L80 164 C74 162 74 136 84 134 Z" fill="url(#stBluePrimary)" />
          <path d="M296 134 L194 156 L194 186 L300 164 C306 162 306 136 296 134 Z" fill="url(#stBluePrimary)" />
          <rect x="184" y="154" width="12" height="33" rx="5" fill="#005F92" />

          <path d="M90 124 C126 110 160 120 188 144 L188 172 C160 150 126 144 88 150 Z" fill="url(#stPage)" />
          <path d="M290 124 C254 110 220 120 192 144 L192 172 C220 150 254 144 292 150 Z" fill="url(#stPage)" />
          <path d="M110 132 L158 138" stroke="#00B0F0" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M110 144 L154 149 M270 134 L218 140 M270 144 L224 149" stroke="#94A3B8" strokeWidth="3.2" strokeLinecap="round" opacity="0.6" />
          <path d="M198 144 L208 144 L208 192 L203 185 L198 192 Z" fill="url(#stAmber)" />
        </g>

        {/* Mảnh ghép trò chơi 3D (Puzzle Piece lam sáng) */}
        <g className="animate-float-mid" filter="url(#stShadow)">
          <rect x="52" y="76" width="44" height="44" rx="11" fill="url(#stBluePrimary)" transform="rotate(-12 74 98)" />
          <circle cx="96" cy="94" r="9.5" fill="#00B0F0" />
          <circle cx="70" cy="74" r="9.5" fill="#38BDF8" />
          <circle cx="66" cy="88" r="4.5" fill="#FFFFFF" opacity="0.45" />
        </g>

        {/* Bóng đèn tri thức phát sáng nhẹ */}
        <g className="animate-float-slow" style={{ animationDelay: "0.4s" }} filter="url(#stShadow)">
          <circle cx="122" cy="54" r="15" fill="url(#stAmber)" />
          <circle cx="117" cy="49" r="4.5" fill="#FFFFFF" opacity="0.65" />
          <rect x="116" y="68" width="12" height="7" rx="3" fill="#D8D8D8" />
        </g>

        {/* Hình cầu Acrylic bán trong suốt */}
        <g className="animate-float-slow" style={{ animationDelay: "0.7s" }} filter="url(#stShadow)">
          <circle cx="304" cy="92" r="24" fill="url(#stSkyGlass)" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.5" />
          <circle cx="304" cy="92" r="9" fill="#00B0F0" opacity="0.72" />
          <circle cx="295" cy="82" r="6.5" fill="#FFFFFF" opacity="0.75" />
        </g>

        {/* Máy bay giấy gấp sắc nét */}
        <g className="animate-float-mid" style={{ animationDelay: "0.2s" }} filter="url(#stShadow)">
          <polygon points="246,48 294,38 264,72" fill="#FFFFFF" stroke="#D8D8D8" strokeWidth="1" />
          <polygon points="294,38 264,72 272,56" fill="#BAE6FD" />
        </g>

        {/* Bút chì 3D Tiểu học góc dưới phải */}
        <g className="animate-float-mid" style={{ animationDelay: "0.9s" }} filter="url(#stShadow)" transform="translate(296 156) rotate(-36)">
          <rect x="-24" y="-6" width="38" height="12" rx="3" fill="#FBBF24" />
          <polygon points="14,-6 28,0 14,6" fill="#FDE68A" />
          <polygon points="23,-2.2 28,0 23,2.2" fill="#0F1E2E" />
          <rect x="-29" y="-6" width="6" height="12" fill="#D8D8D8" />
          <rect x="-36" y="-6" width="8" height="12" rx="3" fill="#FB7185" />
        </g>

        {/* Ngôi sao 5 cánh vát cạnh lơ lửng trung tâm */}
        <g className="animate-float-mid" style={{ animationDelay: "0.35s" }} filter="url(#stShadow)">
          <path
            d="M190 28 L199 49 L222 51 L204 66 L210 88 L190 76 L170 88 L176 66 L158 51 L181 49 Z"
            fill="url(#stAmber)"
            stroke="#FFFBEB"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}
