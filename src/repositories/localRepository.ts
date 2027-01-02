import { siteConfig } from "@/config/site";
import { GMAIL_INVALID_MESSAGE, isValidGmail, normalizeGmail } from "@/lib/auth";
import { FIXED_LEVEL, FIXED_TEXTBOOK_SERIES, normalizeGrades, normalizeSubjects } from "@/lib/curriculum";
import { normalizeResourceType } from "@/lib/resource-types";
import {
  DEMO_USER_ID,
  SEED_COLLECTION_ITEMS,
  SEED_COLLECTIONS,
  SEED_DEMO_PROFILE,
  SEED_RESOURCES,
} from "@/data/seed";
import {
  blobToDataUrl,
  createThumbnail,
  dataUrlToBlob,
  effectiveMime,
  validateImage,
  validateMaterial,
} from "@/lib/files";
import {
  idbClear,
  idbDelete,
  idbGet,
  idbGetAll,
  idbGetAllByIndex,
  idbGetByIndex,
  idbPut,
  idbPutMany,
} from "@/lib/idb";
import { slugify } from "@/lib/vietnamese";
import { uid } from "@/lib/utils";
import { buildSearchText } from "@/repositories/searchText";
import { RepoError, type AuthUser, type CounterKind, type Repository } from "@/repositories/types";
import type {
  BackupPayload,
  Collection,
  CollectionItem,
  Profile,
  Resource,
  ResourceInput,
  ResourceUploadFiles,
} from "@/types";

const SESSION_KEY = "khls-demo-session";
const SEED_VERSION = 5;

function normalizeResourceRecord(r: Resource): Resource {
  const grades = normalizeGrades(r.grades, Number(r.grade) || 3);
  const subjects = normalizeSubjects(r.subjects, r.subject);
  return {
    ...r,
    resource_type: normalizeResourceType(String(r.resource_type)),
    level: FIXED_LEVEL,
    textbook_series: FIXED_TEXTBOOK_SERIES,
    grade: grades[0],
    grades,
    subject: subjects[0],
    subjects,
  };
}

interface StoredUser extends Profile {
  password_hash: string;
}

interface StoredFile {
  id: string;
  name: string;
  type: string;
  blob: Blob;
}

interface StoredCollection {
  id: string;
  user_id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

interface StoredLike {
  user_id: string;
  resource_id: string;
  created_at: string;
}

interface ResetToken {
  key: string;
  email: string;
  expires_at: number;
}

async function hashPassword(raw: string): Promise<string> {
  const data = new TextEncoder().encode(`khls-v1:${raw}`);
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Fallback cực hiếm khi chạy trong ngữ cảnh không có WebCrypto
  let h = 2166136261;
  for (const byte of data) h = Math.imul(h ^ byte, 16777619);
  return (h >>> 0).toString(16);
}

const DEFAULT_THUMB_BY_TYPE: Record<Resource["resource_type"], string> = {
  web_app: "/seed/covers/bang-cuu-chuong-vui-nhon.svg",
  game: "/seed/covers/rung-chuong-vang-tieng-viet-3.svg",
  image: "/seed/covers/cac-bo-phan-cua-cay.svg",
  khbd: "/seed/covers/khbd-toan-3-bang-nhan-6.svg",
  worksheet: "/seed/covers/phieu-bai-tap-tu-chi-su-vat-tieng-viet-2.svg",
  other: "/seed/covers/the-chu-cai-va-van-tieng-viet-1.svg",
};

export class LocalRepository implements Repository {
  readonly mode = "local" as const;
  private seeded: Promise<void> | null = null;
  private listeners = new Set<(user: AuthUser | null) => void>();
  private blobUrlCache = new Map<string, string>();

  private ensureSeeded(): Promise<void> {
    if (!this.seeded) {
      this.seeded = this.runSeed().catch((err) => {
        this.seeded = null;
        throw err;
      });
    }
    return this.seeded;
  }

  private async runSeed(): Promise<void> {
    const meta = await idbGet<{ key: string; version: number }>("meta", "seed_version");
    if (meta && meta.version >= SEED_VERSION) return;

    const existing = await idbGetAll<Resource>("resources");
    if (existing.length === 0) {
      await idbPutMany("resources", SEED_RESOURCES);
    } else {
      // Nâng cấp bản ghi mẫu & chuẩn hóa dữ liệu cũ sang Tiểu học KNTT + 6 loại mới
      const seedIds = new Set(SEED_RESOURCES.map((s) => s.id));
      const userCreated = existing
        .filter((r) => !seedIds.has(r.id))
        .map((r) => {
          const normalized = normalizeResourceRecord(r);
          return { ...normalized, search_text: buildSearchText(normalized, normalized.author_name) };
        });
      await idbPutMany("resources", [...SEED_RESOURCES, ...userCreated]);
    }

    const demoUser = await idbGet<StoredUser>("users", DEMO_USER_ID);
    if (!demoUser) {
      const password_hash = await hashPassword(siteConfig.demoAccount.password);
      await idbPut<StoredUser>("users", { ...SEED_DEMO_PROFILE, password_hash });
    } else if (demoUser.email !== siteConfig.demoAccount.email) {
      demoUser.email = siteConfig.demoAccount.email;
      await idbPut<StoredUser>("users", demoUser);
    }

    const existingCols = await idbGetAll<StoredCollection>("collections");
    if (existingCols.length === 0) {
      await idbPutMany("collections", SEED_COLLECTIONS);
      await idbPutMany("collection_items", SEED_COLLECTION_ITEMS);
    }

    await idbPut("meta", { key: "seed_version", version: SEED_VERSION });
  }

  private emitAuth(user: AuthUser | null) {
    this.listeners.forEach((cb) => cb(user));
  }

  private readSessionUserId(): string | null {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  }

  private writeSessionUserId(userId: string | null) {
    try {
      if (userId) localStorage.setItem(SESSION_KEY, userId);
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
  }

  private toAuthUser(u: StoredUser): AuthUser {
    const { password_hash: _p, ...profile } = u;
    return { id: profile.id, email: profile.email, profile };
  }

  private async requireUser(): Promise<AuthUser> {
    const u = await this.getCurrentUser();
    if (!u) throw new RepoError("Vui lòng đăng nhập để thực hiện thao tác này.", "auth");
    return u;
  }

  private async saveBlob(file: Blob, name: string, type?: string): Promise<string> {
    const id = uid();
    await idbPut<StoredFile>("files", { id, name, type: type || file.type || "application/octet-stream", blob: file });
    return `idb://${id}`;
  }

  /* ==================== XÁC THỰC ==================== */
  async getCurrentUser(): Promise<AuthUser | null> {
    await this.ensureSeeded();
    const id = this.readSessionUserId();
    if (!id) return null;
    const u = await idbGet<StoredUser>("users", id);
    if (!u) {
      this.writeSessionUserId(null);
      return null;
    }
    return this.toAuthUser(u);
  }

  onAuthChange(cb: (user: AuthUser | null) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  async signUp(input: { email: string; password: string; fullName: string }) {
    await this.ensureSeeded();
    const email = normalizeGmail(input.email);
    if (!isValidGmail(email)) throw new RepoError(GMAIL_INVALID_MESSAGE, "validation");
    if (input.password.length < 6) throw new RepoError("Mật khẩu cần có ít nhất 6 ký tự.", "validation");
    const fullName = input.fullName.trim() || email.split("@")[0];

    const dup = await idbGetByIndex<StoredUser>("users", "email", email);
    if (dup) {
      throw new RepoError(
        "Địa chỉ Gmail này đã được đăng ký. Vui lòng chuyển sang tab Đăng nhập hoặc Quên mật khẩu.",
        "validation",
      );
    }

    const user: StoredUser = {
      id: uid(),
      email,
      full_name: fullName,
      avatar_url: "",
      role: "teacher",
      bio: "",
      created_at: new Date().toISOString(),
      password_hash: await hashPassword(input.password),
    };
    await idbPut("users", user);
    this.writeSessionUserId(user.id);
    const auth = this.toAuthUser(user);
    this.emitAuth(auth);
    return { user: auth, needsEmailConfirm: false };
  }

  async signIn(input: { email: string; password: string }): Promise<AuthUser> {
    await this.ensureSeeded();
    const email = normalizeGmail(input.email);
    if (!isValidGmail(email)) throw new RepoError(GMAIL_INVALID_MESSAGE, "validation");
    const user = await idbGetByIndex<StoredUser>("users", "email", email);
    if (!user) {
      throw new RepoError(
        "Gmail hoặc mật khẩu chưa đúng. Nếu bạn chưa có tài khoản, hãy chuyển sang tab Đăng ký.",
        "auth",
      );
    }
    const hash = await hashPassword(input.password);
    if (user.password_hash !== hash) {
      throw new RepoError(
        "Gmail hoặc mật khẩu chưa đúng. Nếu bạn chưa có tài khoản, hãy chuyển sang tab Đăng ký.",
        "auth",
      );
    }
    this.writeSessionUserId(user.id);
    const auth = this.toAuthUser(user);
    this.emitAuth(auth);
    return auth;
  }

  async signOut(): Promise<void> {
    this.writeSessionUserId(null);
    this.emitAuth(null);
  }

  async requestPasswordReset(emailRaw: string): Promise<{ demoLink?: string }> {
    await this.ensureSeeded();
    const email = normalizeGmail(emailRaw);
    if (!isValidGmail(email)) throw new RepoError(GMAIL_INVALID_MESSAGE, "validation");
    const user = await idbGetByIndex<StoredUser>("users", "email", email);
    if (!user) throw new RepoError("Không tìm thấy tài khoản với địa chỉ Gmail này.", "not_found");
    const token = uid();
    await idbPut<ResetToken>("meta", {
      key: `reset:${token}`,
      email,
      expires_at: Date.now() + 30 * 60 * 1000,
    });
    return { demoLink: `/dat-lai-mat-khau?token=${encodeURIComponent(token)}` };
  }

  async updatePassword(newPassword: string, token?: string): Promise<void> {
    await this.ensureSeeded();
    if (newPassword.length < 6) throw new RepoError("Mật khẩu mới cần tối thiểu 6 ký tự.", "validation");
    let user: StoredUser | undefined;
    if (token) {
      const rec = await idbGet<ResetToken>("meta", `reset:${token}`);
      if (!rec || rec.expires_at < Date.now()) {
        throw new RepoError("Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.", "validation");
      }
      user = await idbGetByIndex<StoredUser>("users", "email", rec.email);
      await idbDelete("meta", `reset:${token}`);
    } else {
      const cur = await this.requireUser();
      user = await idbGet<StoredUser>("users", cur.id);
    }
    if (!user) throw new RepoError("Không tìm thấy tài khoản.", "not_found");
    user.password_hash = await hashPassword(newPassword);
    await idbPut("users", user);
  }

  async updateProfile(
    patch: Partial<Pick<Profile, "full_name" | "bio" | "avatar_url">>,
    avatarFile?: File | null,
  ): Promise<Profile> {
    const cur = await this.requireUser();
    const stored = await idbGet<StoredUser>("users", cur.id);
    if (!stored) throw new RepoError("Không tìm thấy hồ sơ.", "not_found");

    if (avatarFile) {
      const err = validateImage(avatarFile);
      if (err) throw new RepoError(err, "validation");
      const thumb = (await createThumbnail(avatarFile, 256, 0.85)) ?? avatarFile;
      stored.avatar_url = await this.saveBlob(thumb, "avatar.webp", "image/webp");
    } else if (patch.avatar_url !== undefined) {
      stored.avatar_url = patch.avatar_url;
    }

    if (patch.full_name !== undefined && patch.full_name.trim()) {
      stored.full_name = patch.full_name.trim();
      // Đồng bộ tên tác giả trên các học liệu của mình
      const mine = await idbGetAllByIndex<Resource>("resources", "owner_id", stored.id);
      for (const r of mine) {
        r.author_name = stored.full_name;
        r.search_text = buildSearchText(r, stored.full_name);
      }
      await idbPutMany("resources", mine);
    }
    if (patch.bio !== undefined) stored.bio = patch.bio.trim();

    await idbPut("users", stored);
    const auth = this.toAuthUser(stored);
    this.emitAuth(auth);
    return auth.profile;
  }

  /* ==================== HỌC LIỆU ==================== */
  async listPublicResources(): Promise<Resource[]> {
    await this.ensureSeeded();
    const all = await idbGetAll<Resource>("resources");
    return all
      .filter((r) => r.visibility === "public")
      .map(normalizeResourceRecord)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async listMyResources(): Promise<Resource[]> {
    const user = await this.requireUser();
    const mine = await idbGetAllByIndex<Resource>("resources", "owner_id", user.id);
    return mine.map(normalizeResourceRecord).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async getResourceBySlug(slug: string): Promise<Resource | null> {
    await this.ensureSeeded();
    const item = await idbGetByIndex<Resource>("resources", "slug", slug);
    if (!item) return null;
    if (item.visibility === "public") return normalizeResourceRecord(item);
    const cur = await this.getCurrentUser();
    if (cur && cur.id === item.owner_id) return normalizeResourceRecord(item);
    return null;
  }

  private async ensureUniqueSlug(title: string, excludeId?: string): Promise<string> {
    const base = slugify(title) || "hoc-lieu";
    let candidate = base;
    let i = 2;
    while (true) {
      const hit = await idbGetByIndex<Resource>("resources", "slug", candidate);
      if (!hit || hit.id === excludeId) return candidate;
      candidate = `${base}-${i++}`;
    }
  }

  private async processUploads(
    input: ResourceInput,
    files: ResourceUploadFiles,
    existing?: Resource,
  ): Promise<Pick<Resource, "thumbnail_url" | "file_url" | "gallery_urls" | "file_name" | "file_size">> {
    let thumbnail_url = existing?.thumbnail_url ?? "";
    let file_url = existing?.file_url ?? "";
    let file_name = existing?.file_name ?? "";
    let file_size = existing?.file_size ?? 0;
    const gallery_urls = files.keepGalleryUrls ? [...files.keepGalleryUrls] : existing ? [...existing.gallery_urls] : [];

    // 1. Thư viện ảnh (lưu gốc + tạo thumbnail nhẹ nếu chưa có ảnh bìa)
    if (files.gallery && files.gallery.length > 0) {
      for (const img of files.gallery) {
        const err = validateImage(img);
        if (err) throw new RepoError(err, "validation");
        const ref = await this.saveBlob(img, img.name, effectiveMime(img));
        gallery_urls.push(ref);
      }
    }

    // 2. Ảnh bìa
    if (files.thumbnail) {
      const err = validateImage(files.thumbnail);
      if (err) throw new RepoError(err, "validation");
      const thumb = (await createThumbnail(files.thumbnail, 640, 0.82)) ?? files.thumbnail;
      thumbnail_url = await this.saveBlob(thumb, "thumb.webp", thumb.type || "image/webp");
    } else if (!thumbnail_url && files.gallery && files.gallery.length > 0) {
      const first = files.gallery[0];
      const thumb = (await createThumbnail(first, 640, 0.82)) ?? first;
      thumbnail_url = await this.saveBlob(thumb, "thumb.webp", thumb.type || "image/webp");
    } else if (!thumbnail_url && gallery_urls[0]) {
      thumbnail_url = gallery_urls[0];
    }

    // 3. Tệp chính
    if (files.removeMainFile) {
      file_url = "";
      file_name = "";
      file_size = 0;
    }
    if (files.mainFile) {
      const err = validateMaterial(files.mainFile);
      if (err) throw new RepoError(err, "validation");
      file_url = await this.saveBlob(files.mainFile, files.mainFile.name, effectiveMime(files.mainFile));
      file_name = files.mainFile.name;
      file_size = files.mainFile.size;
    } else if (input.resource_type === "image" && !file_url && gallery_urls[0]) {
      file_url = gallery_urls[0];
      file_name = files.gallery?.[0]?.name || "anh-hoc-lieu.png";
      file_size = files.gallery?.[0]?.size || 0;
    }

    if (!thumbnail_url) thumbnail_url = DEFAULT_THUMB_BY_TYPE[input.resource_type];
    return { thumbnail_url, file_url, gallery_urls, file_name, file_size };
  }

  async createResource(input: ResourceInput, files: ResourceUploadFiles): Promise<Resource> {
    const user = await this.requireUser();
    if (!input.title.trim()) throw new RepoError("Vui lòng nhập tiêu đề học liệu.", "validation");
    const grades = normalizeGrades(input.grades, input.grade);
    const subjects = normalizeSubjects(input.subjects, input.subject);
    const normalizedInput: ResourceInput = {
      ...input,
      grade: grades[0],
      grades,
      subject: subjects[0],
      subjects,
    };
    const media = await this.processUploads(normalizedInput, files);
    const now = new Date().toISOString();
    const res: Resource = {
      id: uid(),
      owner_id: user.id,
      author_name: user.profile.full_name,
      title: input.title.trim(),
      slug: await this.ensureUniqueSlug(input.title),
      description: input.description.trim(),
      pedagogical_notes: input.pedagogical_notes.trim(),
      resource_type: input.resource_type,
      visibility: input.visibility,
      level: FIXED_LEVEL,
      grade: grades[0],
      grades,
      subject: subjects[0],
      subjects,
      textbook_series: FIXED_TEXTBOOK_SERIES,
      chapter: input.chapter.trim(),
      lesson: input.lesson.trim(),
      external_url: input.external_url.trim(),
      duration_minutes: Math.max(0, Number(input.duration_minutes) || 0),
      tags: input.tags.map((t) => t.trim()).filter(Boolean),
      is_featured: false,
      is_free: input.is_free,
      likes_count: 0,
      views_count: 0,
      downloads_count: 0,
      created_at: now,
      updated_at: now,
      ...media,
      search_text: buildSearchText(normalizedInput, user.profile.full_name),
    };
    await idbPut("resources", res);
    return res;
  }

  async updateResource(id: string, input: ResourceInput, files: ResourceUploadFiles): Promise<Resource> {
    const user = await this.requireUser();
    const existing = await idbGet<Resource>("resources", id);
    if (!existing) throw new RepoError("Không tìm thấy học liệu.", "not_found");
    if (existing.owner_id !== user.id) throw new RepoError("Bạn không có quyền sửa học liệu này.", "forbidden");

    const grades = normalizeGrades(input.grades, input.grade);
    const subjects = normalizeSubjects(input.subjects, input.subject);
    const normalizedInput: ResourceInput = {
      ...input,
      grade: grades[0],
      grades,
      subject: subjects[0],
      subjects,
    };
    const media = await this.processUploads(normalizedInput, files, existing);
    const updated: Resource = {
      ...existing,
      title: input.title.trim(),
      description: input.description.trim(),
      pedagogical_notes: input.pedagogical_notes.trim(),
      resource_type: input.resource_type,
      visibility: input.visibility,
      level: FIXED_LEVEL,
      grade: grades[0],
      grades,
      subject: subjects[0],
      subjects,
      textbook_series: FIXED_TEXTBOOK_SERIES,
      chapter: input.chapter.trim(),
      lesson: input.lesson.trim(),
      external_url: input.external_url.trim(),
      duration_minutes: Math.max(0, Number(input.duration_minutes) || 0),
      tags: input.tags.map((t) => t.trim()).filter(Boolean),
      is_free: input.is_free,
      ...media,
      updated_at: new Date().toISOString(),
      search_text: buildSearchText(normalizedInput, existing.author_name),
    };
    await idbPut("resources", updated);
    return updated;
  }

  async deleteResource(id: string): Promise<void> {
    const user = await this.requireUser();
    const existing = await idbGet<Resource>("resources", id);
    if (!existing) return;
    if (existing.owner_id !== user.id) throw new RepoError("Bạn không có quyền xóa học liệu này.", "forbidden");
    await idbDelete("resources", id);
    // Dọn khỏi các bộ sưu tập
    const items = await idbGetAll<CollectionItem>("collection_items");
    for (const it of items) {
      if (it.resource_id === id) await idbDelete("collection_items", [it.collection_id, it.resource_id]);
    }
  }

  async incrementCounter(id: string, kind: CounterKind): Promise<void> {
    await this.ensureSeeded();
    const r = await idbGet<Resource>("resources", id);
    if (!r) return;
    if (kind === "views") r.views_count += 1;
    else r.downloads_count += 1;
    await idbPut("resources", r);
  }

  async resolveFileUrl(ref: string): Promise<string> {
    if (!ref) return "";
    if (!ref.startsWith("idb://")) return ref;
    const fileId = ref.slice("idb://".length);
    const cached = this.blobUrlCache.get(fileId);
    if (cached) return cached;
    const rec = await idbGet<StoredFile>("files", fileId);
    if (!rec) return "";
    const url = URL.createObjectURL(rec.blob);
    this.blobUrlCache.set(fileId, url);
    return url;
  }

  /* ==================== YÊU THÍCH ==================== */
  async listLikedIds(): Promise<string[]> {
    const user = await this.getCurrentUser();
    if (!user) return [];
    const rows = await idbGetAllByIndex<StoredLike>("likes", "user_id", user.id);
    return rows.map((r) => r.resource_id);
  }

  async toggleLike(resourceId: string): Promise<{ liked: boolean; likes_count: number }> {
    const user = await this.requireUser();
    const res = await idbGet<Resource>("resources", resourceId);
    if (!res) throw new RepoError("Không tìm thấy học liệu.", "not_found");
    const key: [string, string] = [user.id, resourceId];
    const existing = await idbGet<StoredLike>("likes", key);
    let liked: boolean;
    if (existing) {
      await idbDelete("likes", key);
      res.likes_count = Math.max(0, res.likes_count - 1);
      liked = false;
    } else {
      await idbPut<StoredLike>("likes", { user_id: user.id, resource_id: resourceId, created_at: new Date().toISOString() });
      res.likes_count += 1;
      liked = true;
    }
    await idbPut("resources", res);
    return { liked, likes_count: res.likes_count };
  }

  /* ==================== BỘ SƯU TẬP ==================== */
  async listCollections(): Promise<Collection[]> {
    const user = await this.requireUser();
    const cols = await idbGetAllByIndex<StoredCollection>("collections", "user_id", user.id);
    const items = await idbGetAllByIndex<CollectionItem>("collection_items", "user_id", user.id);
    const resources = await idbGetAll<Resource>("resources");
    const byId = new Map(resources.map((r) => [r.id, r]));

    return cols
      .map((c) => {
        const linked = items
          .filter((it) => it.collection_id === c.id)
          .sort((a, b) => b.added_at.localeCompare(a.added_at))
          .map((it) => byId.get(it.resource_id))
          .filter((r): r is Resource => Boolean(r && (r.visibility === "public" || r.owner_id === user.id)));
        return {
          ...c,
          item_count: linked.length,
          preview_thumbnails: linked.slice(0, 4).map((r) => r.thumbnail_url),
        };
      })
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  async createCollection(name: string, description = ""): Promise<Collection> {
    const user = await this.requireUser();
    if (!name.trim()) throw new RepoError("Vui lòng đặt tên bộ sưu tập.", "validation");
    const now = new Date().toISOString();
    const col: StoredCollection = {
      id: uid(),
      user_id: user.id,
      name: name.trim(),
      description: description.trim(),
      created_at: now,
      updated_at: now,
    };
    await idbPut("collections", col);
    return { ...col, item_count: 0, preview_thumbnails: [] };
  }

  async updateCollection(id: string, patch: { name?: string; description?: string }): Promise<void> {
    const user = await this.requireUser();
    const col = await idbGet<StoredCollection>("collections", id);
    if (!col || col.user_id !== user.id) throw new RepoError("Không tìm thấy bộ sưu tập.", "forbidden");
    if (patch.name !== undefined && patch.name.trim()) col.name = patch.name.trim();
    if (patch.description !== undefined) col.description = patch.description.trim();
    col.updated_at = new Date().toISOString();
    await idbPut("collections", col);
  }

  async deleteCollection(id: string): Promise<void> {
    const user = await this.requireUser();
    const col = await idbGet<StoredCollection>("collections", id);
    if (!col || col.user_id !== user.id) throw new RepoError("Không tìm thấy bộ sưu tập.", "forbidden");
    await idbDelete("collections", id);
    const items = await idbGetAllByIndex<CollectionItem>("collection_items", "collection_id", id);
    for (const it of items) await idbDelete("collection_items", [it.collection_id, it.resource_id]);
  }

  async listCollectionResources(collectionId: string): Promise<Resource[]> {
    const user = await this.requireUser();
    const col = await idbGet<StoredCollection>("collections", collectionId);
    if (!col || col.user_id !== user.id) throw new RepoError("Không có quyền xem bộ sưu tập này.", "forbidden");
    const items = await idbGetAllByIndex<CollectionItem>("collection_items", "collection_id", collectionId);
    const out: Resource[] = [];
    for (const it of items.sort((a, b) => b.added_at.localeCompare(a.added_at))) {
      const r = await idbGet<Resource>("resources", it.resource_id);
      if (r && (r.visibility === "public" || r.owner_id === user.id)) out.push(normalizeResourceRecord(r));
    }
    return out;
  }

  async listCollectionIdsForResource(resourceId: string): Promise<string[]> {
    const user = await this.getCurrentUser();
    if (!user) return [];
    const items = await idbGetAllByIndex<CollectionItem>("collection_items", "user_id", user.id);
    return items.filter((it) => it.resource_id === resourceId).map((it) => it.collection_id);
  }

  async addToCollection(collectionId: string, resourceId: string): Promise<void> {
    const user = await this.requireUser();
    const col = await idbGet<StoredCollection>("collections", collectionId);
    if (!col || col.user_id !== user.id) throw new RepoError("Không tìm thấy bộ sưu tập.", "forbidden");
    await idbPut<CollectionItem>("collection_items", {
      collection_id: collectionId,
      resource_id: resourceId,
      user_id: user.id,
      added_at: new Date().toISOString(),
    });
    col.updated_at = new Date().toISOString();
    await idbPut("collections", col);
  }

  async removeFromCollection(collectionId: string, resourceId: string): Promise<void> {
    const user = await this.requireUser();
    const col = await idbGet<StoredCollection>("collections", collectionId);
    if (!col || col.user_id !== user.id) throw new RepoError("Không tìm thấy bộ sưu tập.", "forbidden");
    await idbDelete("collection_items", [collectionId, resourceId]);
    col.updated_at = new Date().toISOString();
    await idbPut("collections", col);
  }

  /* ==================== SAO LƯU & KHÔI PHỤC JSON ==================== */
  async exportBackup(): Promise<BackupPayload> {
    const user = await this.requireUser();
    const resources = await idbGetAllByIndex<Resource>("resources", "owner_id", user.id);
    const collections = await idbGetAllByIndex<StoredCollection>("collections", "user_id", user.id);
    const collection_items = await idbGetAllByIndex<CollectionItem>("collection_items", "user_id", user.id);

    const fileIds = new Set<string>();
    const collect = (ref: string) => {
      if (ref && ref.startsWith("idb://")) fileIds.add(ref.slice("idb://".length));
    };
    resources.forEach((r) => {
      collect(r.thumbnail_url);
      collect(r.file_url);
      r.gallery_urls.forEach(collect);
    });

    const files: BackupPayload["files"] = {};
    for (const id of fileIds) {
      const f = await idbGet<StoredFile>("files", id);
      if (f) files[id] = { name: f.name, type: f.type, dataUrl: await blobToDataUrl(f.blob) };
    }

    return {
      app: "kho-hoc-lieu-so",
      version: 1,
      exported_at: new Date().toISOString(),
      user: { id: user.id, email: user.email, full_name: user.profile.full_name },
      resources,
      collections,
      collection_items,
      files,
    };
  }

  async importBackup(payload: BackupPayload): Promise<{ resources: number; collections: number }> {
    const user = await this.requireUser();
    if (!payload || payload.app !== "kho-hoc-lieu-so" || !Array.isArray(payload.resources)) {
      throw new RepoError("Tệp JSON sao lưu không đúng định dạng Kho Học Liệu Số.", "validation");
    }
    for (const [id, f] of Object.entries(payload.files ?? {})) {
      const blob = await dataUrlToBlob(f.dataUrl);
      await idbPut<StoredFile>("files", { id, name: f.name, type: f.type, blob });
    }
    const remappedRes = payload.resources.map((r) => {
      const norm = normalizeResourceRecord(r);
      return {
        ...norm,
        owner_id: user.id,
        author_name: user.profile.full_name,
        search_text: buildSearchText(norm, user.profile.full_name),
      };
    });
    await idbPutMany("resources", remappedRes);
    const remappedCols = (payload.collections ?? []).map((c) => ({ ...c, user_id: user.id }));
    await idbPutMany("collections", remappedCols);
    const remappedItems = (payload.collection_items ?? []).map((it) => ({ ...it, user_id: user.id }));
    await idbPutMany("collection_items", remappedItems);
    return { resources: remappedRes.length, collections: remappedCols.length };
  }

  async resetDemo(): Promise<void> {
    this.blobUrlCache.forEach((u) => URL.revokeObjectURL(u));
    this.blobUrlCache.clear();
    await Promise.all([
      idbClear("resources"),
      idbClear("users"),
      idbClear("collections"),
      idbClear("collection_items"),
      idbClear("likes"),
      idbClear("files"),
      idbClear("meta"),
    ]);
    this.writeSessionUserId(null);
    this.seeded = null;
    await this.ensureSeeded();
    this.emitAuth(null);
  }
}
