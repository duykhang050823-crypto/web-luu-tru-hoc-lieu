import { useEffect, useState } from "react";
import { repo } from "@/repositories";

/** Giải mã tham chiếu nội bộ (`idb://...` hoặc `storage://...`) thành URL hiển thị được */
export function useResolvedUrl(ref: string | undefined): string {
  const needsResolve = Boolean(ref && (ref.startsWith("idb://") || ref.startsWith("storage://")));
  const [url, setUrl] = useState<string>(() => (needsResolve ? "" : ref || ""));

  useEffect(() => {
    if (!ref) {
      setUrl("");
      return;
    }
    if (!ref.startsWith("idb://") && !ref.startsWith("storage://")) {
      setUrl(ref);
      return;
    }
    let cancelled = false;
    void repo.resolveFileUrl(ref).then((resolved) => {
      if (!cancelled) setUrl(resolved);
    });
    return () => {
      cancelled = true;
    };
  }, [ref]);

  return url;
}

export function useResolvedUrls(refs: string[]): string[] {
  const key = refs.join("|");
  const [urls, setUrls] = useState<string[]>(() =>
    refs.map((r) => (r.startsWith("idb://") || r.startsWith("storage://") ? "" : r)),
  );

  useEffect(() => {
    let cancelled = false;
    void Promise.all(refs.map((r) => repo.resolveFileUrl(r))).then((resolved) => {
      if (!cancelled) setUrls(resolved);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return urls;
}
