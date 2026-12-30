import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn("size-4 shrink-0", className)}
    >
      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.1 0 2.24.2 2.24.2v2.47H15.2c-1.25 0-1.64.78-1.64 1.58v1.87h2.79l-.45 2.91h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94Z" />
    </svg>
  );
}

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "w-10 h-10 sm:w-11 sm:h-11",
  md: "w-12 h-12",
  lg: "w-14 h-14 sm:w-16 sm:h-16",
} as const;

/**
 * Logo tròn chuẩn thương hiệu Thầy Khang Tiểu Học.
 * Có nền trắng tròn và viền lam #00B0F0/35 giúp nổi bật sạch sẽ trên cả nền Sáng (xám-lam) và nền Tối.
 */
export function BrandLogo({ size = "sm", className }: BrandLogoProps) {
  const px = size === "lg" ? 64 : size === "md" ? 48 : 44;
  return (
    <img
      src={siteConfig.logoSrc}
      alt={siteConfig.name}
      width={px}
      height={px}
      decoding="async"
      className={cn(
        "rounded-full object-cover bg-white ring-2 ring-[#00B0F0]/35 shadow-sm shrink-0 select-none",
        SIZE_CLASSES[size],
        className,
      )}
    />
  );
}
