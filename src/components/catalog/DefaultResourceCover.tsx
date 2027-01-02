import type { ResourceType } from "@/types";
import { cn } from "@/lib/utils";

interface DefaultResourceCoverProps {
  resourceType?: ResourceType;
  className?: string;
}

/**
 * Bộ 6 ảnh bìa 3D isometric SVG mặc định (tông Lam – Xám bạc – Vàng ấm)
 * giúp học liệu chưa có ảnh bìa riêng vẫn sắc nét, đồng bộ thẩm mỹ studio.
 */
export function DefaultResourceCover({ resourceType = "other", className }: DefaultResourceCoverProps) {
  const palette: Record<ResourceType, { bg1: string; bg2: string; accent: string; accent2: string; label: string }> = {
    web_app: { bg1: "#DCF1FC", bg2: "#E6ECF2", accent: "#00B0F0", accent2: "#0077B6", label: "WEB APP" },
    game: { bg1: "#FEF3C7", bg2: "#E8EEF4", accent: "#F59E0B", accent2: "#EA580C", label: "TRÒ CHƠI" },
    image: { bg1: "#E4F4FD", bg2: "#EAE8F6", accent: "#00B0F0", accent2: "#6D28D9", label: "TRANH ẢNH" },
    khbd: { bg1: "#E0F2FE", bg2: "#E7ECF3", accent: "#0077B6", accent2: "#3730A3", label: "KHBD" },
    worksheet: { bg1: "#E5F5FD", bg2: "#F1E8EE", accent: "#00B0F0", accent2: "#E11D48", label: "PHIẾU A4" },
    other: { bg1: "#E4F0F8", bg2: "#E5E8EC", accent: "#0077B6", accent2: "#475569", label: "HỌC LIỆU" },
  };
  const p = palette[resourceType];
  const uid = `cov-${resourceType}`;

  return (
    <div
      aria-hidden="true"
      data-testid={`default-cover-${resourceType}`}
      className={cn("relative flex size-full items-center justify-center overflow-hidden select-none", className)}
      style={{ background: `linear-gradient(135deg, ${p.bg1} 0%, ${p.bg2} 100%)` }}
    >
      <svg viewBox="0 0 320 200" className="size-full" fill="none">
        <defs>
          <linearGradient id={`${uid}-main`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={p.accent} />
            <stop offset="100%" stopColor={p.accent2} />
          </linearGradient>
          <linearGradient id={`${uid}-white`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E6EDF4" />
          </linearGradient>
          <linearGradient id={`${uid}-amber`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <radialGradient id={`${uid}-studio-glow`} cx="22%" cy="16%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="55%" stopColor={p.accent} stopOpacity="0.08" />
            <stop offset="100%" stopColor={p.accent} stopOpacity="0" />
          </radialGradient>
          <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#0F2A42" floodOpacity="0.16" />
          </filter>
        </defs>

        {/* Vòng sáng ambient mềm & ánh specular studio góc trên-trái */}
        <rect x="0" y="0" width="320" height="200" fill={`url(#${uid}-studio-glow)`} />
        <circle cx="72" cy="40" r="56" fill={p.accent} opacity="0.12" />
        <circle cx="268" cy="170" r="64" fill="#D8D8D8" opacity="0.45" />
        {/* Bệ studio tiếp đất mềm hai tầng */}
        <ellipse cx="160" cy="166" rx="92" ry="15" fill="#FFFFFF" opacity="0.58" stroke="#00B0F0" strokeOpacity="0.18" strokeWidth="1" />
        <ellipse cx="160" cy="165" rx="70" ry="10" fill="#0F2A42" opacity="0.13" />

        {resourceType === "web_app" && (
          <g filter={`url(#${uid}-shadow)`}>
            {/* Khung cửa sổ ứng dụng 3D */}
            <rect x="74" y="42" width="172" height="108" rx="16" fill={`url(#${uid}-white)`} stroke="#D8D8D8" strokeWidth="1.5" />
            <rect x="74" y="42" width="172" height="24" rx="16" fill={`url(#${uid}-main)`} />
            <rect x="74" y="54" width="172" height="12" fill={`url(#${uid}-main)`} />
            <circle cx="90" cy="54" r="3.5" fill="#FDE68A" />
            <circle cx="102" cy="54" r="3.5" fill="#FFFFFF" opacity="0.85" />
            <circle cx="114" cy="54" r="3.5" fill="#FFFFFF" opacity="0.6" />
            <rect x="92" y="80" width="70" height="50" rx="10" fill="#E0F5FE" />
            <polygon points="120,95 140,105 120,115" fill={`url(#${uid}-amber)`} />
            <rect x="174" y="82" width="54" height="10" rx="5" fill="#00B0F0" opacity="0.7" />
            <rect x="174" y="100" width="44" height="8" rx="4" fill="#CBD5E1" />
            <rect x="174" y="116" width="50" height="8" rx="4" fill="#CBD5E1" />
          </g>
        )}

        {resourceType === "game" && (
          <g filter={`url(#${uid}-shadow)`}>
            {/* Mảnh ghép & khối trò chơi 3D */}
            <rect x="96" y="54" width="66" height="66" rx="16" fill={`url(#${uid}-main)`} transform="rotate(-8 129 87)" />
            <circle cx="164" cy="84" r="14" fill="#F59E0B" />
            <rect x="156" y="64" width="66" height="66" rx="16" fill={`url(#${uid}-white)`} stroke="#D8D8D8" strokeWidth="1.5" transform="rotate(8 189 97)" />
            <path d="M188 76 L193 88 L206 89 L196 97 L199 110 L188 103 L177 110 L180 97 L170 89 L183 88 Z" fill={`url(#${uid}-amber)`} />
            <circle cx="118" cy="76" r="6" fill="#FFFFFF" opacity="0.45" />
          </g>
        )}

        {resourceType === "image" && (
          <g filter={`url(#${uid}-shadow)`}>
            {/* Bộ khung tranh nổi đa lớp */}
            <rect x="96" y="42" width="142" height="98" rx="14" fill="#D8D8D8" opacity="0.8" transform="rotate(6 167 91)" />
            <rect x="82" y="48" width="148" height="102" rx="14" fill={`url(#${uid}-white)`} stroke="#D8D8D8" strokeWidth="1.5" />
            <rect x="94" y="60" width="124" height="72" rx="9" fill="#E0F5FE" />
            <circle cx="122" cy="82" r="11" fill={`url(#${uid}-amber)`} />
            <path d="M98 128 L134 96 L160 116 L184 92 L214 128 Z" fill={`url(#${uid}-main)`} opacity="0.85" />
          </g>
        )}

        {resourceType === "khbd" && (
          <g filter={`url(#${uid}-shadow)`}>
            {/* Quyển giáo án / KHBD mở 3D */}
            <path d="M84 68 L158 82 L158 148 L84 134 Z" fill={`url(#${uid}-main)`} />
            <path d="M236 68 L162 82 L162 148 L236 134 Z" fill={`url(#${uid}-main)`} />
            <path d="M90 60 L158 74 L158 138 L90 124 Z" fill={`url(#${uid}-white)`} />
            <path d="M230 60 L162 74 L162 138 L230 124 Z" fill={`url(#${uid}-white)`} />
            <path d="M104 82 L144 90 M104 96 L142 104 M104 110 L136 116" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
            <path d="M216 82 L176 90 M216 96 L178 104" stroke="#00B0F0" strokeWidth="4" strokeLinecap="round" />
            <path d="M168 74 L177 74 L177 114 L172.5 109 L168 114 Z" fill={`url(#${uid}-amber)`} />
          </g>
        )}

        {resourceType === "worksheet" && (
          <g filter={`url(#${uid}-shadow)`}>
            {/* Tờ phiếu bài tập A4 kèm kẹp giấy & bút chì */}
            <rect x="106" y="38" width="108" height="122" rx="14" fill={`url(#${uid}-white)`} stroke="#D8D8D8" strokeWidth="1.5" />
            <rect x="134" y="30" width="52" height="16" rx="8" fill={`url(#${uid}-main)`} />
            <rect x="122" y="62" width="76" height="9" rx="4.5" fill="#00B0F0" opacity="0.75" />
            <rect x="122" y="82" width="14" height="14" rx="4" fill={`url(#${uid}-amber)`} />
            <rect x="144" y="85" width="52" height="8" rx="4" fill="#CBD5E1" />
            <rect x="122" y="106" width="14" height="14" rx="4" fill="#E0F5FE" stroke="#00B0F0" strokeWidth="2" />
            <rect x="144" y="109" width="46" height="8" rx="4" fill="#CBD5E1" />
            <rect x="122" y="130" width="66" height="8" rx="4" fill="#CBD5E1" />
          </g>
        )}

        {resourceType === "other" && (
          <g filter={`url(#${uid}-shadow)`}>
            {/* Hộp đồ dùng dạy học 3D isometric */}
            <polygon points="160,44 224,74 160,104 96,74" fill="#38BDF8" />
            <polygon points="96,74 160,104 160,152 96,122" fill={`url(#${uid}-main)`} />
            <polygon points="224,74 160,104 160,152 224,122" fill="#D8D8D8" />
            <polygon points="146,50 174,64 160,71 132,57" fill={`url(#${uid}-amber)`} />
          </g>
        )}
      </svg>
    </div>
  );
}
