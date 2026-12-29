import { useState } from "react";
import { ImageOff, RotateCw } from "lucide-react";
import { useResolvedUrl } from "@/hooks/useResolvedUrl";
import { cn } from "@/lib/utils";

interface ResolvedImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}

export function ResolvedImage({
  src,
  alt,
  className,
  priority = false,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw",
}: ResolvedImageProps) {
  const url = useResolvedUrl(src);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  if (!url || failed) {
    return (
      <div
        className={cn(
          "flex size-full flex-col items-center justify-center gap-2 bg-muted/70 text-muted-foreground p-4 text-center",
          className,
        )}
      >
        <ImageOff className="size-7 opacity-60" />
        {failed && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1 text-xs font-semibold text-foreground shadow-xs hover:bg-accent cursor-pointer"
          >
            <RotateCw className="size-3" /> Thử tải lại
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
