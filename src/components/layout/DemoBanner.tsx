import { useState } from "react";
import { Link } from "react-router-dom";
import { Database, X } from "lucide-react";
import { isDemoMode } from "@/repositories";

export function DemoBanner() {
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem("khls-demo-banner-hidden") === "1";
    } catch {
      return false;
    }
  });

  if (!isDemoMode || hidden) return null;

  const dismiss = () => {
    setHidden(true);
    try {
      sessionStorage.setItem("khls-demo-banner-hidden", "1");
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="border-b border-primary/15 bg-primary-soft/65 text-primary-soft-foreground">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
        <div className="flex items-center gap-2 min-w-0">
          <Database className="size-3.5 shrink-0" />
          <p className="truncate sm:whitespace-normal">
            <strong>Chế độ Demo cục bộ:</strong> Học liệu tải lên &amp; bộ sưu tập được lưu an toàn trong{" "}
            <code className="rounded bg-white/60 dark:bg-black/25 px-1 py-0.5 font-mono text-[11px]">IndexedDB</code> trình duyệt.{" "}
            <Link to="/huong-dan#supabase" className="underline font-semibold hover:opacity-80">
              Xem cách kết nối Supabase thật →
            </Link>
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Ẩn thông báo chế độ demo"
          className="rounded-md p-1 hover:bg-black/10 transition-colors cursor-pointer shrink-0"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
