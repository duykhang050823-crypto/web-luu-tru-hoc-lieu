export type ResourceType = "web_app" | "game" | "image" | "khbd" | "worksheet" | "other";
export type Visibility = "public" | "private";
export type Level = "Tiểu học";
export type Grade = 1 | 2 | 3 | 4 | 5;
export type TextbookSeries = "Kết nối tri thức với cuộc sống";
export type UserRole = "teacher" | "admin";

export interface Resource {
  id: string;
  owner_id: string;
  author_name: string;
  title: string;
  slug: string;
  description: string;
  /** Gợi ý khai thác trên lớp / luật chơi / mục tiêu bài học (CV 2345) */
  pedagogical_notes: string;
  resource_type: ResourceType;
  visibility: Visibility;
  level: Level;
  grade: Grade;
  grades: Grade[];
  subject: string;
  subjects: string[];
  textbook_series: TextbookSeries;
  chapter: string;
  lesson: string;
  thumbnail_url: string;
  file_url: string;
  external_url: string;
  gallery_urls: string[];
  file_name: string;
  file_size: number;
  duration_minutes: number;
  tags: string[];
  search_text: string;
  is_featured: boolean;
  is_free: boolean;
  likes_count: number;
  views_count: number;
  downloads_count: number;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string;
  role: UserRole;
  bio: string;
  created_at: string;
}

export interface Collection {
  id: string;
  user_id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
  item_count: number;
  /** Ảnh bìa của tối đa 4 học liệu đầu tiên */
  preview_thumbnails: string[];
}

export interface CollectionItem {
  collection_id: string;
  resource_id: string;
  user_id: string;
  added_at: string;
}

/** Dữ liệu nhập khi tạo/sửa học liệu (cấp học & bộ sách cố định Tiểu học – KNTTVCS) */
export interface ResourceInput {
  title: string;
  description: string;
  pedagogical_notes: string;
  resource_type: ResourceType;
  visibility: Visibility;
  grade: Grade;
  grades: Grade[];
  subject: string;
  subjects: string[];
  chapter: string;
  lesson: string;
  external_url: string;
  duration_minutes: number;
  tags: string[];
  is_free: boolean;
}

/** File người dùng chọn khi đăng học liệu */
export interface ResourceUploadFiles {
  /** Ảnh bìa (nếu không có sẽ lấy ảnh đầu tiên của gallery) */
  thumbnail?: File | null;
  /** File chính: pptx, pdf, docx, ảnh phiếu A4, zip, mp4... */
  mainFile?: File | null;
  /** Nhiều ảnh (tranh ảnh / ảnh chụp màn hình trò chơi) */
  gallery?: File[];
  /** Giữ lại các ảnh gallery cũ khi sửa */
  keepGalleryUrls?: string[];
  /** Xoá file chính hiện có khi sửa */
  removeMainFile?: boolean;
}

export interface BackupPayload {
  app: "kho-hoc-lieu-so";
  version: number;
  exported_at: string;
  user: Pick<Profile, "id" | "email" | "full_name">;
  resources: Resource[];
  collections: Omit<Collection, "item_count" | "preview_thumbnails">[];
  collection_items: CollectionItem[];
  files: Record<string, { name: string; type: string; dataUrl: string }>;
}
