import { useState } from "react";
import { RotateCw } from "lucide-react";
import { useResolvedUrl } from "@/hooks/useResolvedUrl";
import { cn } from "@/lib/utils";
import type { ResourceType } from "@/types";
import { DefaultResourceCover } from "@/components/catalog/DefaultResourceCover";

interface ResolvedImageProps {
  src: string;
  alt: string;
  resourceType?: ResourceType;
  className?: string;
  priority?: boolean;
  sizes?: string;
}

export function ResolvedImage({
  src,
  alt,
  resourceType,
  className,
  priority = false,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw",
}: ResolvedImageProps) {
  const url = useResolvedUrl(src);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  if (!url || failed) {
    return (
      <div className={cn("relative size-full overflow-hidden", className)}>
        <DefaultResourceCover resourceType={resourceType} />
        {failed && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
            className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full border border-border bg-card/90 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-sm hover:bg-accent cursor-pointer"
          >
            <RotateCw className="size-3" /> Tải lại ảnh
          </button>
        )}
      </div>
    );
  }

  return (
    <img
      key={`${url}-${attempt}`}
      src={url}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding={priority ? "sync" : "async"}
      fetchPriority={priority ? "high" : "auto"}
      sizes={sizes}
      onError={() => setFailed(true)}
      className={cn("size-full object-cover", className)}
    />
  );
}
