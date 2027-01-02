import {
  AppWindow,
  BookOpenText,
  ClipboardList,
  Gamepad2,
  Images,
  Package,
  type LucideIcon,
} from "lucide-react";
import type { ResourceType } from "@/types";

export interface ResourceTypeDef {
  value: ResourceType;
  label: string;
  /** Nhãn ngắn hiển thị trên badge góc ảnh bìa */
  badge: string;
  description: string;
  icon: LucideIcon;
  /** Nút hành động chính ở chân thẻ */
  action: string;
  /** Màu badge nổi bật trên ảnh bìa */
  badgeClass: string;
  /** Màu badge pastel dịu khi hiển thị trên nền thẻ sáng/tối */
  softClass: string;
}

export const RESOURCE_TYPES: ResourceTypeDef[] = [
  {
    value: "web_app",
    label: "Web App",
    badge: "Web App",
    description: "Ứng dụng web, mô phỏng tương tác (Vercel, HTML5, GeoGebra…) chạy trực tiếp.",
    icon: AppWindow,
    action: "Chạy ngay",
    badgeClass: "bg-[#0077B6] text-white",
    softClass: "bg-sky-50 text-[#005F92] border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800",
  },
  {
    value: "game",
    label: "Trò chơi",
    badge: "Trò chơi",
    description:
      "Trò chơi tương tác chơi trực tiếp trong khung Sandbox an toàn (Vercel, HTML5, Wordwall, Canva…), hỗ trợ tải lại, mở tab mới và toàn màn hình trên lớp.",
    icon: Gamepad2,
    action: "Chơi ngay",
    badgeClass: "bg-orange-600 text-white",
    softClass: "bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-800",
  },
  {
    value: "image",
    label: "Tranh ảnh",
    badge: "Tranh ảnh",
    description: "Tranh minh họa, sơ đồ tư duy, infographic, bộ thẻ hình phóng to trình chiếu.",
    icon: Images,
    action: "Xem ảnh",
    badgeClass: "bg-violet-700 text-white",
    softClass: "bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-800",
  },
  {
    value: "khbd",
    label: "KHBD",
    badge: "KHBD",
    description: "Kế hoạch bài dạy chuẩn Công văn 2345 (.docx, .pdf hoặc link chia sẻ).",
    icon: BookOpenText,
    action: "Xem & Tải",
    badgeClass: "bg-indigo-700 text-white",
    softClass: "bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800",
  },
  {
    value: "worksheet",
    label: "Phiếu học tập",
    badge: "Phiếu học tập",
    description: "Phiếu bài tập, phiếu cuối tuần khổ A4 (.pdf, .docx, ảnh in A4 hoặc link tạo phiếu).",
    icon: ClipboardList,
    action: "Tải phiếu",
    badgeClass: "bg-rose-600 text-white",
    softClass: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800",
  },
  {
    value: "other",
    label: "Khác",
    badge: "Khác",
    description: "Video bài giảng, âm thanh, tài liệu tham khảo, gói đồ dùng dạy học (.zip).",
    icon: Package,
    action: "Xem & Tải",
    badgeClass: "bg-slate-700 text-white",
    softClass: "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-700",
  },
];

export const TYPE_FILTER_LABELS: Record<ResourceType, string> = {
  web_app: "Web App",
  game: "Trò chơi",
  image: "Tranh ảnh",
  khbd: "KHBD",
  worksheet: "Phiếu học tập",
  other: "Khác",
};

/** Chuẩn hoá giá trị loại cũ (pptx_game -> game) nếu gặp trong bản sao lưu */
export function normalizeResourceType(raw: string): ResourceType {
  if (raw === "pptx_game") return "game";
  if (RESOURCE_TYPES.some((t) => t.value === raw)) return raw as ResourceType;
  return "other";
}

export function typeDef(value: ResourceType): ResourceTypeDef {
  return RESOURCE_TYPES.find((t) => t.value === value) ?? RESOURCE_TYPES[5];
}

/** Định dạng tệp chấp nhận theo từng loại học liệu */
export const ACCEPT_MAIN_FILE: Record<ResourceType, string> = {
  web_app: ".zip,.html",
  game: ".pptx,.ppsx,.ppt,.pps,.zip,.html",
  image: "",
  khbd: ".pdf,.docx,.doc,.xlsx,.xls",
  worksheet: ".pdf,.docx,.doc,.xlsx,.xls,.png,.jpg,.jpeg,.webp",
  other: ".mp4,.webm,.mp3,.wav,.m4a,.zip,.rar,.7z,.pdf",
};

export const IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/svg+xml", "image/gif"];

export const MATERIAL_MIME = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.openxmlformats-officedocument.presentationml.slideshow",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "application/zip",
  "application/x-zip-compressed",
  "application/vnd.rar",
  "application/x-7z-compressed",
  "video/mp4",
  "video/webm",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "text/html",
  ...IMAGE_MIME,
];
