import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getSiteBaseUrl,
  GMAIL_INVALID_MESSAGE,
  isValidGmail,
  normalizeGmail,
  translateAuthError,
} from "@/lib/auth";
import { FIXED_LEVEL, FIXED_TEXTBOOK_SERIES, normalizeGrades, normalizeSubjects } from "@/lib/curriculum";
import { createThumbnail, effectiveMime, safeStorageName, validateImage, validateMaterial } from "@/lib/files";
import { normalizeResourceType } from "@/lib/resource-types";
import { slugify } from "@/lib/vietnamese";
import { uid } from "@/lib/utils";
import { buildSearchText } from "@/repositories/searchText";
import { RepoError, type AuthUser, type CounterKind, type Repository } from "@/repositories/types";
import type { Collection, Profile, Resource, ResourceInput, ResourceUploadFiles } from "@/types";

const DEFAULT_THUMB_BY_TYPE: Record<Resource["resource_type"], string> = {
  web_app: "/seed/covers/bang-cuu-chuong-vui-nhon.svg",
  game: "/seed/covers/rung-chuong-vang-tieng-viet-3.svg",
  image: "/seed/covers/cac-bo-phan-cua-cay.svg",
  khbd: "/seed/covers/khbd-toan-3-bang-nhan-6.svg",
  worksheet: "/seed/covers/phieu-bai-tap-tu-chi-su-vat-tieng-viet-2.svg",
  other: "/seed/covers/the-chu-cai-va-van-tieng-viet-1.svg",
};

interface ResourceRow extends Omit<Resource, "author_name" | "grades" | "subjects"> {
  grades?: number[] | null;
  subjects?: string[] | null;
  profiles?: { full_name: string } | { full_name: string }[] | null;
}

function mapResource(row: ResourceRow): Resource {
  const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  const { profiles: _p, ...rest } = row;
  const grades = normalizeGrades(rest.grades, Number(rest.grade) || 3);
  const subjects = normalizeSubjects(rest.subjects, rest.subject);
  return {
    ...rest,
    resource_type: normalizeResourceType(String(rest.resource_type)),
    level: FIXED_LEVEL,
    grade: grades[0],
    grades,
    subject: subjects[0],
    subjects,
    textbook_series: FIXED_TEXTBOOK_SERIES,
    author_name: prof?.full_name || "Giáo viên",
    gallery_urls: Array.isArray(rest.gallery_urls) ? rest.gallery_urls : [],
    tags: Array.isArray(rest.tags) ? rest.tags : [],
    file_url: rest.file_url ?? "",
    external_url: rest.external_url ?? "",
    file_name: rest.file_name ?? "",
    pedagogical_notes: rest.pedagogical_notes ?? "",
    chapter: rest.chapter ?? "",
    lesson: rest.lesson ?? "",
  };
}

export class SupabaseRepository implements Repository {
  readonly mode = "supabase" as const;
  private signedCache = new Map<string, { url: string; exp: number }>();

  constructor(private sb: SupabaseClient) {}

  private async loadProfile(userId: string, email = ""): Promise<Profile> {
    const { data } = await this.sb.from("profiles").select("*").eq("id", userId).maybeSingle();
    if (data) return data as Profile;
    return {
      id: userId,
      email,
      full_name: email.split("@")[0] || "Giáo viên",
      avatar_url: "",
      role: "teacher",
      bio: "",
      created_at: new Date().toISOString(),
    };
  }

  private async requireUser(): Promise<AuthUser> {
    const u = await this.getCurrentUser();
    if (!u) throw new RepoError("Vui lòng đăng nhập để thực hiện thao tác này.", "auth");
    return u;
  }

  /* ==================== XÁC THỰC (CHỈ GMAIL + MẬT KHẨU) ==================== */
  async getCurrentUser(): Promise<AuthUser | null> {
    const { data, error } = await this.sb.auth.getUser();
    if (error || !data.user) return null;
    const profile = await this.loadProfile(data.user.id, data.user.email ?? "");
    return { id: data.user.id, email: data.user.email ?? "", profile };
  }

  onAuthChange(cb: (user: AuthUser | null) => void): () => void {
    let seq = 0;
    const { data } = this.sb.auth.onAuthStateChange((_event, session) => {
      const currentSeq = ++seq;
      if (!session?.user) {
        cb(null);
        return;
      }
      const userId = session.user.id;
      const email = session.user.email ?? "";
      // Tách truy vấn profiles khỏi callback đồng bộ để tránh deadlock lock nội bộ của supabase-js
      window.setTimeout(() => {
        void this.loadProfile(userId, email).then((profile) => {
          if (currentSeq === seq) {
            cb({ id: userId, email, profile });
          }
        });
      }, 0);
    });
    return () => {
      seq++;
      data.subscription.unsubscribe();
    };
  }

  async signUp(input: { email: string; password: string; fullName: string }) {
    const email = normalizeGmail(input.email);
    if (!isValidGmail(email)) throw new RepoError(GMAIL_INVALID_MESSAGE, "validation");
    if (input.password.length < 6) throw new RepoError("Mật khẩu cần có ít nhất 6 ký tự.", "validation");

    const fullName = input.fullName.trim() || email.split("@")[0];
    const { data, error } = await this.sb.auth.signUp({
      email,
      password: input.password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${getSiteBaseUrl()}/kho-cua-toi`,
      },
    });
    if (error) throw new RepoError(translateAuthError(error), "auth");

    // Khi Supabase bật Confirm email, đăng ký trùng email trả user có identities = []
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new RepoError(
        "Địa chỉ Gmail này đã được đăng ký. Vui lòng chuyển sang tab Đăng nhập hoặc Quên mật khẩu.",
        "validation",
      );
    }

    if (!data.user || !data.session) {
      return { user: null, needsEmailConfirm: true };
    }
    const profile = await this.loadProfile(data.user.id, data.user.email ?? email);
    return { user: { id: data.user.id, email: data.user.email ?? email, profile }, needsEmailConfirm: false };
  }

  async signIn(input: { email: string; password: string }): Promise<AuthUser> {
    const email = normalizeGmail(input.email);
    if (!isValidGmail(email)) throw new RepoError(GMAIL_INVALID_MESSAGE, "validation");
    if (!input.password) throw new RepoError("Vui lòng nhập mật khẩu.", "validation");

    // Dọn phiên cục bộ cũ/bị treo (nếu có) trước khi đăng nhập mới
    await this.sb.auth.signOut({ scope: "local" }).catch(() => {});

    const { data, error } = await this.sb.auth.signInWithPassword({
      email,
      password: input.password,
    });
    if (error || !data.user) {
      throw new RepoError(
        translateAuthError(error ?? "Invalid login credentials"),
        "auth",
      );
    }
    const profile = await this.loadProfile(data.user.id, data.user.email ?? email);
    return { id: data.user.id, email: data.user.email ?? email, profile };
  }

  async signOut(): Promise<void> {
    const { error } = await this.sb.auth.signOut();
    if (error) {
      // Fallback dọn phiên cục bộ nếu token đã hết hạn trên server
      await this.sb.auth.signOut({ scope: "local" }).catch(() => {});
    }
  }

  async requestPasswordReset(emailRaw: string): Promise<{ demoLink?: string }> {
    const email = normalizeGmail(emailRaw);
    if (!isValidGmail(email)) throw new RepoError(GMAIL_INVALID_MESSAGE, "validation");

    const { error } = await this.sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${getSiteBaseUrl()}/dat-lai-mat-khau`,
    });
    if (error) throw new RepoError(translateAuthError(error), "network");
    return {};
  }

  async updatePassword(newPassword: string): Promise<void> {
    if (newPassword.length < 6) throw new RepoError("Mật khẩu cần có ít nhất 6 ký tự.", "validation");
    const { error } = await this.sb.auth.updateUser({ password: newPassword });
    if (error) throw new RepoError(translateAuthError(error), "auth");
  }

  async updateProfile(
    patch: Partial<Pick<Profile, "full_name" | "bio" | "avatar_url">>,
    avatarFile?: File | null,
  ): Promise<Profile> {
    const cur = await this.requireUser();
    const updates: Partial<Profile> = { ...patch };
    if (avatarFile) {
      const err = validateImage(avatarFile);
      if (err) throw new RepoError(err, "validation");
      const thumb = (await createThumbnail(avatarFile, 256, 0.85)) ?? avatarFile;
      const path = `${cur.id}/avatar-${Date.now()}.webp`;
      const { error } = await this.sb.storage.from("thumbnails").upload(path, thumb, {
        contentType: "image/webp",
        upsert: true,
      });
      if (error) throw new RepoError(error.message, "network");
      updates.avatar_url = this.sb.storage.from("thumbnails").getPublicUrl(path).data.publicUrl;
    }
    const { data, error } = await this.sb
      .from("profiles")
      .update(updates)
      .eq("id", cur.id)
      .select()
      .single();
    if (error) throw new RepoError(error.message, "network");
    return data as Profile;
  }

  /* ==================== LƯU TRỮ STORAGE ==================== */
  private async uploadThumbnail(ownerId: string, file: Blob): Promise<string> {
    const thumb = (await createThumbnail(file, 640, 0.82)) ?? file;
    const path = `${ownerId}/${uid()}.webp`;
    const { error } = await this.sb.storage.from("thumbnails").upload(path, thumb, {
      contentType: thumb.type || "image/webp",
      upsert: false,
    });
    if (error) throw new RepoError(`Lỗi tải ảnh bìa: ${error.message}`, "network");
    return this.sb.storage.from("thumbnails").getPublicUrl(path).data.publicUrl;
  }

  private async uploadMaterial(ownerId: string, visibility: Resource["visibility"], file: File): Promise<string> {
    const prefix = visibility === "public" ? "public" : "private";
    const path = `${prefix}/${ownerId}/${safeStorageName(file.name)}`;
    const { error } = await this.sb.storage.from("materials").upload(path, file, {
      contentType: effectiveMime(file),
      upsert: false,
    });
    if (error) throw new RepoError(`Lỗi tải tệp lên: ${error.message}`, "network");
    return `storage://materials/${path}`;
  }

  async resolveFileUrl(ref: string): Promise<string> {
    if (!ref) return "";
    if (!ref.startsWith("storage://")) return ref;
    const rest = ref.slice("storage://".length);
    const slash = rest.indexOf("/");
    const bucket = rest.slice(0, slash);
    const path = rest.slice(slash + 1);
    const cached = this.signedCache.get(ref);
    if (cached && cached.exp > Date.now() + 60_000) return cached.url;
    const { data, error } = await this.sb.storage.from(bucket).createSignedUrl(path, 3600);
    if (error || !data?.signedUrl) {
      return this.sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    }
    this.signedCache.set(ref, { url: data.signedUrl, exp: Date.now() + 3600 * 1000 });
    return data.signedUrl;
  }

  /* ==================== HỌC LIỆU ==================== */
  async listPublicResources(): Promise<Resource[]> {
    const { data, error } = await this.sb
      .from("resources")
      .select("*, profiles!owner_id(full_name)")
      .eq("visibility", "public")
      .order("created_at", { ascending: false });
    if (error) throw new RepoError(error.message, "network");
    return (data as ResourceRow[]).map(mapResource);
  }

  async listMyResources(): Promise<Resource[]> {
    const user = await this.requireUser();
    const { data, error } = await this.sb
      .from("resources")
      .select("*, profiles!owner_id(full_name)")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false });
    if (error) throw new RepoError(error.message, "network");
    return (data as ResourceRow[]).map(mapResource);
  }

  async getResourceBySlug(slug: string): Promise<Resource | null> {
    const { data, error } = await this.sb
      .from("resources")
      .select("*, profiles!owner_id(full_name)")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw new RepoError(error.message, "network");
    return data ? mapResource(data as ResourceRow) : null;
  }

  async createResource(input: ResourceInput, files: ResourceUploadFiles): Promise<Resource> {
    const user = await this.requireUser();
    let thumbnail_url = "";
    let file_url = "";
    let file_name = "";
    let file_size = 0;
    const gallery_urls: string[] = [];

    if (files.gallery?.length) {
      for (const img of files.gallery) {
        const err = validateImage(img);
        if (err) throw new RepoError(err, "validation");
        gallery_urls.push(await this.uploadMaterial(user.id, input.visibility, img));
      }
    }
    if (files.thumbnail) {
      const err = validateImage(files.thumbnail);
      if (err) throw new RepoError(err, "validation");
      thumbnail_url = await this.uploadThumbnail(user.id, files.thumbnail);
    } else if (files.gallery?.[0]) {
      thumbnail_url = await this.uploadThumbnail(user.id, files.gallery[0]);
    } else {
      thumbnail_url = DEFAULT_THUMB_BY_TYPE[input.resource_type];
    }

    if (files.mainFile) {
      const err = validateMaterial(files.mainFile);
      if (err) throw new RepoError(err, "validation");
      file_url = await this.uploadMaterial(user.id, input.visibility, files.mainFile);
      file_name = files.mainFile.name;
      file_size = files.mainFile.size;
    } else if (input.resource_type === "image" && gallery_urls[0]) {
      file_url = gallery_urls[0];
      file_name = files.gallery?.[0]?.name || "anh-hoc-lieu.png";
      file_size = files.gallery?.[0]?.size || 0;
    }

    const grades = normalizeGrades(input.grades, input.grade);
    const subjects = normalizeSubjects(input.subjects, input.subject);
    const normalizedInput: ResourceInput = {
      ...input,
      grade: grades[0],
      grades,
      subject: subjects[0],
      subjects,
    };

    const slug = `${slugify(input.title) || "hoc-lieu"}-${uid().slice(0, 6)}`;
    const payload = {
      owner_id: user.id,
      title: input.title.trim(),
      slug,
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
      thumbnail_url,
      file_url,
      external_url: input.external_url.trim(),
      gallery_urls,
      file_name,
      file_size,
      duration_minutes: Math.max(0, Number(input.duration_minutes) || 0),
      tags: input.tags.map((t) => t.trim()).filter(Boolean),
      is_free: input.is_free,
      search_text: buildSearchText(normalizedInput, user.profile.full_name),
    };
    const { data, error } = await this.sb.from("resources").insert(payload).select("*, profiles!owner_id(full_name)").single();
    if (error) throw new RepoError(error.message, "network");
    return mapResource(data as ResourceRow);
  }

  async updateResource(id: string, input: ResourceInput, files: ResourceUploadFiles): Promise<Resource> {
    const user = await this.requireUser();
    const { data: existing, error: e0 } = await this.sb.from("resources").select("*").eq("id", id).single();
    if (e0 || !existing) throw new RepoError("Không tìm thấy học liệu.", "not_found");

    let thumbnail_url = existing.thumbnail_url as string;
    let file_url = (existing.file_url as string) || "";
    let file_name = (existing.file_name as string) || "";
    let file_size = (existing.file_size as number) || 0;
    const gallery_urls = files.keepGalleryUrls ? [...files.keepGalleryUrls] : [...((existing.gallery_urls as string[]) || [])];

    if (files.gallery?.length) {
      for (const img of files.gallery) {
        const err = validateImage(img);
        if (err) throw new RepoError(err, "validation");
        gallery_urls.push(await this.uploadMaterial(user.id, input.visibility, img));
      }
    }
    if (files.thumbnail) {
      const err = validateImage(files.thumbnail);
      if (err) throw new RepoError(err, "validation");
      thumbnail_url = await this.uploadThumbnail(user.id, files.thumbnail);
    }
    if (files.removeMainFile) {
      file_url = "";
      file_name = "";
      file_size = 0;
    }
    if (files.mainFile) {
      const err = validateMaterial(files.mainFile);
      if (err) throw new RepoError(err, "validation");
      file_url = await this.uploadMaterial(user.id, input.visibility, files.mainFile);
      file_name = files.mainFile.name;
      file_size = files.mainFile.size;
    }

    const grades = normalizeGrades(input.grades, input.grade);
    const subjects = normalizeSubjects(input.subjects, input.subject);
    const normalizedInput: ResourceInput = {
      ...input,
      grade: grades[0],
      grades,
      subject: subjects[0],
      subjects,
    };

    const { data, error } = await this.sb
      .from("resources")
      .update({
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
        thumbnail_url,
        file_url,
        external_url: input.external_url.trim(),
        gallery_urls,
        file_name,
        file_size,
        duration_minutes: Math.max(0, Number(input.duration_minutes) || 0),
        tags: input.tags.map((t) => t.trim()).filter(Boolean),
        is_free: input.is_free,
        search_text: buildSearchText(normalizedInput, user.profile.full_name),
      })
      .eq("id", id)
      .select("*, profiles!owner_id(full_name)")
      .single();
    if (error) throw new RepoError(error.message, "network");
    return mapResource(data as ResourceRow);
  }

  async deleteResource(id: string): Promise<void> {
    await this.requireUser();
    const { error } = await this.sb.from("resources").delete().eq("id", id);
    if (error) throw new RepoError(error.message, "network");
  }

  async incrementCounter(id: string, kind: CounterKind): Promise<void> {
    await this.sb.rpc("increment_resource_counter", { p_resource_id: id, p_kind: kind });
  }

  /* ==================== YÊU THÍCH ==================== */
  async listLikedIds(): Promise<string[]> {
    const user = await this.getCurrentUser();
    if (!user) return [];
    const { data } = await this.sb.from("resource_likes").select("resource_id").eq("user_id", user.id);
    return (data ?? []).map((r) => r.resource_id as string);
  }

  async toggleLike(resourceId: string): Promise<{ liked: boolean; likes_count: number }> {
    const user = await this.requireUser();
    const { data: ex } = await this.sb
      .from("resource_likes")
      .select("resource_id")
      .eq("user_id", user.id)
      .eq("resource_id", resourceId)
      .maybeSingle();

    let liked: boolean;
    if (ex) {
      await this.sb.from("resource_likes").delete().eq("user_id", user.id).eq("resource_id", resourceId);
      liked = false;
    } else {
      await this.sb.from("resource_likes").insert({ user_id: user.id, resource_id: resourceId });
      liked = true;
    }
    const { data: row } = await this.sb.from("resources").select("likes_count").eq("id", resourceId).single();
    return { liked, likes_count: (row?.likes_count as number) ?? 0 };
  }

  /* ==================== BỘ SƯU TẬP ==================== */
  async listCollections(): Promise<Collection[]> {
    const user = await this.requireUser();
    const { data, error } = await this.sb
      .from("collections")
      .select("*, collection_items(resource_id, added_at, resources(thumbnail_url))")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });
    if (error) throw new RepoError(error.message, "network");
    return (data ?? []).map((c) => {
      const items = (c.collection_items as { resources?: { thumbnail_url?: string } | null }[] | null) ?? [];
      return {
        id: c.id as string,
        user_id: c.user_id as string,
        name: c.name as string,
        description: (c.description as string) || "",
        created_at: c.created_at as string,
        updated_at: c.updated_at as string,
        item_count: items.length,
        preview_thumbnails: items
          .map((it) => it.resources?.thumbnail_url)
          .filter((u): u is string => Boolean(u))
          .slice(0, 4),
      };
    });
  }

  async createCollection(name: string, description = ""): Promise<Collection> {
    const user = await this.requireUser();
    const { data, error } = await this.sb
      .from("collections")
      .insert({ user_id: user.id, name: name.trim(), description: description.trim() })
      .select()
      .single();
    if (error) throw new RepoError(error.message, "network");
    return { ...(data as Collection), item_count: 0, preview_thumbnails: [] };
  }

  async updateCollection(id: string, patch: { name?: string; description?: string }): Promise<void> {
    await this.requireUser();
    const { error } = await this.sb.from("collections").update(patch).eq("id", id);
    if (error) throw new RepoError(error.message, "network");
  }

  async deleteCollection(id: string): Promise<void> {
    await this.requireUser();
    const { error } = await this.sb.from("collections").delete().eq("id", id);
    if (error) throw new RepoError(error.message, "network");
  }

  async listCollectionResources(collectionId: string): Promise<Resource[]> {
    await this.requireUser();
    const { data, error } = await this.sb
      .from("collection_items")
      .select("added_at, resources(*, profiles!owner_id(full_name))")
      .eq("collection_id", collectionId)
      .order("added_at", { ascending: false });
    if (error) throw new RepoError(error.message, "network");
    return (data ?? [])
      .map((row) => row.resources as unknown as ResourceRow | null)
      .filter((r): r is ResourceRow => Boolean(r))
      .map(mapResource);
  }

  async listCollectionIdsForResource(resourceId: string): Promise<string[]> {
    const user = await this.getCurrentUser();
    if (!user) return [];
    const { data } = await this.sb.from("collection_items").select("collection_id").eq("resource_id", resourceId);
    return (data ?? []).map((r) => r.collection_id as string);
  }

  async addToCollection(collectionId: string, resourceId: string): Promise<void> {
    const user = await this.requireUser();
    const { error } = await this.sb
      .from("collection_items")
      .upsert({ collection_id: collectionId, resource_id: resourceId, user_id: user.id });
    if (error) throw new RepoError(error.message, "network");
  }

  async removeFromCollection(collectionId: string, resourceId: string): Promise<void> {
    await this.requireUser();
    const { error } = await this.sb
      .from("collection_items")
      .delete()
      .eq("collection_id", collectionId)
      .eq("resource_id", resourceId);
    if (error) throw new RepoError(error.message, "network");
  }
}
