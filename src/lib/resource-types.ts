import {
  AppWindow,
  Presentation,
  Images,
  FileText,
  Package,
  type LucideIcon,
} from "lucide-react";
import type { ResourceType } from "@/types";

export interface ResourceTypeDef {
  value: ResourceType;
  label: string;
  /** Nhãn ngắn trên badge của ảnh bìa */
  badge: string;
  description: string;
  icon: LucideIcon;
  /** Nút hành động chính ở chân thẻ */
  action: string;
  /** Lớp màu badge (dùng được cả 2 chế độ sáng/tối vì nằm trên ảnh) */
  badgeClass: string;
}

export const RESOURCE_TYPES: ResourceTypeDef[] = [
  {
    value: "web_app",
    label: "Web App / Mô phỏng",
    badge: "Web App",
    description: "Ứng dụng web, mô phỏng tương tác, HTML5, Scratch, GeoGebra…",
    icon: AppWindow,
    action: "Chạy ngay",
    badgeClass: "bg-teal-700 text-white",
  },
  {
    value: "pptx_game",
    label: "Trò chơi PowerPoint",
    badge: "PPTX",
    description: "Trò chơi khởi động, ôn tập bằng PowerPoint (.pptx, .ppsx)",
    icon: Presentation,
    action: "Tải PPTX",
    badgeClass: "bg-orange-600 text-white",
  },
  {
    value: "image",
    label: "Tranh ảnh / Infographic",
    badge: "Ảnh HD",
    description: "Tranh minh họa, ảnh tư liệu, sơ đồ, infographic",
    icon: Images,
    action: "Xem ảnh",
    badgeClass: "bg-violet-700 text-white",
  },
  {
    value: "khbd",
    label: "KHBD & Phiếu bài tập",
    badge: "KHBD",
    description: "Kế hoạch bài dạy, giáo án, phiếu bài tập (.docx, .pdf, .xlsx)",
    icon: FileText,
    action: "Xem & Tải",
    badgeClass: "bg-blue-700 text-white",
  },
  {
    value: "other",
    label: "Khác (Video, âm thanh, ZIP)",
    badge: "Khác",
    description: "Video bài giảng, âm thanh, gói đồ dùng dạy học",
    icon: Package,
    action: "Xem & Tải",
    badgeClass: "bg-slate-700 text-white",
  },
];

/** Nhãn ngắn dùng trong dropdown bộ lọc */
export const TYPE_FILTER_LABELS: Record<ResourceType, string> = {
  web_app: "Web App",
  pptx_game: "Trò chơi PPTX",
  image: "Tranh ảnh",
  khbd: "KHBD & Phiếu",
  other: "Khác",
};

export function typeDef(value: ResourceType): ResourceTypeDef {
  return RESOURCE_TYPES.find((t) => t.value === value) ?? RESOURCE_TYPES[4];
}

/** Định dạng file chấp nhận cho từng loại (thuộc tính accept của input) */
export const ACCEPT_MAIN_FILE: Record<ResourceType, string> = {
  web_app: ".zip,.html",
  pptx_game: ".pptx,.ppsx,.ppt,.pps",
  image: "",
  khbd: ".pdf,.docx,.doc,.xlsx,.xls,.pptx",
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
