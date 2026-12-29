import { siteConfig } from "@/config/site";
import { IMAGE_MIME, MATERIAL_MIME } from "@/lib/resource-types";
import { slugify } from "@/lib/vietnamese";
import { uid } from "@/lib/utils";

export function fileExtension(name: string): string {
  const m = /\.([a-z0-9]{1,6})$/i.exec(name);
  return m ? m[1].toLowerCase() : "";
}

/** Tên file an toàn ASCII: <uuid>.<ext> — tránh lỗi mã hoá URL với dấu tiếng Việt */
export function safeStorageName(original: string): string {
  const ext = fileExtension(original);
  return ext ? `${uid()}.${ext}` : uid();
}

/** Tên file hiển thị khi tải về: giữ chữ dễ đọc nhưng bỏ dấu */
export function friendlyDownloadName(title: string, original: string): string {
  const ext = fileExtension(original);
  const base = slugify(title) || "hoc-lieu";
  return ext ? `${base}.${ext}` : base;
}

const EXT_MIME: Record<string, string> = {
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ppsx: "application/vnd.openxmlformats-officedocument.presentationml.slideshow",
  ppt: "application/vnd.ms-powerpoint",
  pps: "application/vnd.ms-powerpoint",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  doc: "application/msword",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xls: "application/vnd.ms-excel",
  pdf: "application/pdf",
  zip: "application/zip",
  rar: "application/vnd.rar",
  "7z": "application/x-7z-compressed",
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  html: "text/html",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
  gif: "image/gif",
};

/** Một số trình duyệt trả MIME rỗng cho .pptx/.docx → suy ra theo phần mở rộng */
export function effectiveMime(file: File): string {
  return file.type || EXT_MIME[fileExtension(file.name)] || "application/octet-stream";
}

export function validateImage(file: File): string | null {
  const mime = effectiveMime(file);
  if (!IMAGE_MIME.includes(mime)) return `“${file.name}” không phải ảnh hợp lệ (chỉ nhận PNG, JPG, WebP, SVG, GIF).`;
  if (file.size > siteConfig.maxUploadMB.image * 1024 * 1024)
    return `Ảnh “${file.name}” vượt quá ${siteConfig.maxUploadMB.image} MB.`;
  return null;
}

export function validateMaterial(file: File): string | null {
  const mime = effectiveMime(file);
  if (!MATERIAL_MIME.includes(mime)) return `Định dạng “${file.name}” chưa được hỗ trợ.`;
  if (file.size > siteConfig.maxUploadMB.material * 1024 * 1024)
    return `Tệp “${file.name}” vượt quá ${siteConfig.maxUploadMB.material} MB.`;
  return null;
}

/**
 * Tạo thumbnail WebP nhẹ (~640px, chất lượng 0.8) phía trình duyệt.
 * SVG được rasterize; nếu lỗi trả về null để dùng ảnh gốc.
 */
export async function createThumbnail(file: Blob, maxWidth = 640, quality = 0.8): Promise<Blob | null> {
  try {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("decode"));
        el.src = url;
      });
      const w0 = img.naturalWidth || 1280;
      const h0 = img.naturalHeight || 800;
      const scale = Math.min(1, maxWidth / w0);
      const w = Math.max(1, Math.round(w0 * scale));
      const h = Math.max(1, Math.round(h0 * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      return await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), "image/webp", quality));
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

/** Kích hoạt tải file về máy (hoạt động với blob: và URL cùng nguồn) */
export async function triggerDownload(url: string, filename: string): Promise<void> {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  // URL khác nguồn: thuộc tính download bị bỏ qua → mở tab mới
  try {
    const u = new URL(url, window.location.href);
    if (u.origin !== window.location.origin && u.protocol !== "blob:" && u.protocol !== "data:") a.target = "_blank";
  } catch {
    /* ignore */
  }
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function isSafeHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** Nhận diện YouTube để nhúng bằng youtube-nocookie */
export function youtubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    let id = "";
    if (u.hostname.includes("youtu.be")) id = u.pathname.slice(1);
    else if (u.hostname.includes("youtube.com")) id = u.searchParams.get("v") ?? u.pathname.split("/").pop() ?? "";
    if (!/^[\w-]{6,20}$/.test(id)) return null;
    return `https://www.youtube-nocookie.com/embed/${id}`;
  } catch {
    return null;
  }
}

/** Link Google Drive/Docs → chế độ preview nhúng được */
export function drivePreviewUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (!/(drive|docs)\.google\.com$/.test(u.hostname)) return null;
    const m = /\/d\/([\w-]+)/.exec(u.pathname);
    if (!m) return null;
    if (u.hostname.startsWith("docs")) {
      const kind = u.pathname.split("/")[1];
      return `https://docs.google.com/${kind}/d/${m[1]}/preview`;
    }
    return `https://drive.google.com/file/d/${m[1]}/preview`;
  } catch {
    return null;
  }
}

/** Office Online viewer cho file .docx/.pptx/.xlsx có URL công khai */
export function officeViewerUrl(publicUrl: string): string {
  return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(publicUrl)}`;
}
