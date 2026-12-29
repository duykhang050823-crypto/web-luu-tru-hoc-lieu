import type {
  BackupPayload,
  Collection,
  Profile,
  Resource,
  ResourceInput,
  ResourceUploadFiles,
} from "@/types";

export type RepoMode = "local" | "supabase";

export interface AuthUser {
  id: string;
  email: string;
  profile: Profile;
}

export type CounterKind = "views" | "downloads";

/**
 * Repository Pattern (Dual-Mode): giao diện chung cho
 * – LocalRepository (IndexedDB, chạy ngay không cần cấu hình)
 * – SupabaseRepository (Postgres + Auth + Storage, tự bật khi có biến môi trường)
 * Mọi quy tắc phân quyền (RLS) được mô phỏng y hệt ở chế độ cục bộ.
 */
export interface Repository {
  readonly mode: RepoMode;

  /* ---------- Xác thực ---------- */
  getCurrentUser(): Promise<AuthUser | null>;
  onAuthChange(cb: (user: AuthUser | null) => void): () => void;
  signUp(input: { email: string; password: string; fullName: string }): Promise<{ user: AuthUser | null; needsEmailConfirm: boolean }>;
  signIn(input: { email: string; password: string }): Promise<AuthUser>;
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;
  /** Trả về link đặt lại (chỉ chế độ demo) để mô phỏng email */
  requestPasswordReset(email: string): Promise<{ demoLink?: string }>;
  updatePassword(newPassword: string, token?: string): Promise<void>;
  updateProfile(patch: Partial<Pick<Profile, "full_name" | "bio" | "avatar_url">>, avatarFile?: File | null): Promise<Profile>;

  /* ---------- Học liệu ---------- */
  /** Học liệu công khai (mọi người đều xem được) */
  listPublicResources(): Promise<Resource[]>;
  /** Toàn bộ học liệu của người dùng hiện tại (cả công khai lẫn riêng tư) */
  listMyResources(): Promise<Resource[]>;
  /** Lấy theo slug; trả null nếu không tồn tại hoặc không có quyền (riêng tư của người khác) */
  getResourceBySlug(slug: string): Promise<Resource | null>;
  createResource(input: ResourceInput, files: ResourceUploadFiles): Promise<Resource>;
  updateResource(id: string, input: ResourceInput, files: ResourceUploadFiles): Promise<Resource>;
  deleteResource(id: string): Promise<void>;
  incrementCounter(id: string, kind: CounterKind): Promise<void>;
  /** Chuyển tham chiếu nội bộ (idb://, storage://) thành URL dùng được trong trình duyệt */
  resolveFileUrl(ref: string): Promise<string>;

  /* ---------- Yêu thích ---------- */
  listLikedIds(): Promise<string[]>;
  toggleLike(resourceId: string): Promise<{ liked: boolean; likes_count: number }>;

  /* ---------- Bộ sưu tập ---------- */
  listCollections(): Promise<Collection[]>;
  createCollection(name: string, description?: string): Promise<Collection>;
  updateCollection(id: string, patch: { name?: string; description?: string }): Promise<void>;
  deleteCollection(id: string): Promise<void>;
  listCollectionResources(collectionId: string): Promise<Resource[]>;
  /** Danh sách id bộ sưu tập đang chứa học liệu */
  listCollectionIdsForResource(resourceId: string): Promise<string[]>;
  addToCollection(collectionId: string, resourceId: string): Promise<void>;
  removeFromCollection(collectionId: string, resourceId: string): Promise<void>;

  /* ---------- Sao lưu (chế độ demo) ---------- */
  exportBackup?(): Promise<BackupPayload>;
  importBackup?(payload: BackupPayload): Promise<{ resources: number; collections: number }>;
  resetDemo?(): Promise<void>;
}

export class RepoError extends Error {
  constructor(
    message: string,
    public code: "auth" | "forbidden" | "not_found" | "validation" | "network" | "unknown" = "unknown",
  ) {
    super(message);
    this.name = "RepoError";
  }
}
