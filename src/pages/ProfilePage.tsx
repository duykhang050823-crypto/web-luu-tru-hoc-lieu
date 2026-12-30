import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, Download, Eye, Heart, KeyRound, Layers, Loader2, LogIn, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useCollections, useMyResources } from "@/hooks/useCatalog";
import { useResolvedUrl } from "@/hooks/useResolvedUrl";
import { formatCount, initials } from "@/lib/format";
import { isDemoMode, repo } from "@/repositories";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage, Separator } from "@/components/ui/primitives";

export function ProfilePage({ onOpenAuth }: { onOpenAuth: () => void }) {
  const { user, refreshUser } = useAuth();
  const qc = useQueryClient();
  const { data: myResources = [] } = useMyResources();
  const { data: collections = [] } = useCollections();

  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [saving, setSaving] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [changingPw, setChangingPw] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const resolvedAvatar = useResolvedUrl(user?.profile.avatar_url);

  useEffect(() => {
    if (user) {
      setFullName(user.profile.full_name);
      setBio(user.profile.bio);
    }
  }, [user]);

  if (!user) {
    return (
      <Card className="mx-auto max-w-lg flex flex-col items-center gap-4 p-10 text-center">
        <h1 className="font-display text-2xl font-bold">Hồ sơ cá nhân</h1>
        <p className="text-sm text-muted-foreground">Vui lòng đăng nhập để quản lý hồ sơ và xem thống kê học liệu.</p>
        <Button size="lg" onClick={onOpenAuth} className="rounded-full px-6">
          <LogIn className="size-4" /> Đăng nhập
        </Button>
      </Card>
    );
  }

  const totalLikes = myResources.reduce((s, r) => s + r.likes_count, 0);
  const totalViews = myResources.reduce((s, r) => s + r.views_count, 0);
  const totalDownloads = myResources.reduce((s, r) => s + r.downloads_count, 0);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await repo.updateProfile({ full_name: fullName, bio }, avatarFile);
      await refreshUser();
      setAvatarFile(null);
      toast.success("Đã cập nhật hồ sơ cá nhân.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể lưu hồ sơ.");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPw(true);
    try {
      await repo.updatePassword(newPassword);
      setNewPassword("");
      toast.success("Đã đổi mật khẩu thành công.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể đổi mật khẩu.");
    } finally {
      setChangingPw(false);
    }
  };

  const handleResetDemo = async () => {
    if (!repo.resetDemo) return;
    if (!window.confirm("Khôi phục toàn bộ dữ liệu Demo về trạng thái ban đầu? Các học liệu bạn tự thêm sẽ bị xóa.")) return;
    await repo.resetDemo();
    await qc.invalidateQueries();
    toast.success("Đã khôi phục dữ liệu mẫu ban đầu.");
  };

  return (
    <div className="mx-auto max-w-4xl flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-foreground">Hồ sơ & Thống kê</h1>
        <p className="text-sm text-muted-foreground">Cập nhật thông tin hiển thị và theo dõi mức độ lan tỏa học liệu của bạn.</p>
      </div>

      {/* Thống kê tổng hợp dạng 3D Clay */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-[#0077B6] dark:text-[#38BDF8]">Học liệu đã đăng</div>
            <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums">{myResources.length}</div>
            <div className="text-xs text-muted-foreground tabular-nums">{collections.length} bộ sưu tập</div>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#00B0F0] to-[#0077B6] text-white clay-icon">
            <Layers className="relative z-10 size-5" />
          </div>
        </Card>
        <Card className="p-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-blue-700 dark:text-blue-300">Tổng lượt xem</div>
            <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums">{formatCount(totalViews)}</div>
            <div className="text-xs text-muted-foreground">Lượt mở xem trước</div>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 text-white clay-icon">
            <Eye className="relative z-10 size-5" />
          </div>
        </Card>
        <Card className="p-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-rose-600 dark:text-rose-300">Tổng lượt thích</div>
            <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums">{formatCount(totalLikes)}</div>
            <div className="text-xs text-muted-foreground">Giáo viên yêu thích</div>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-400 to-rose-600 text-white clay-icon">
            <Heart className="relative z-10 size-5" />
          </div>
        </Card>
        <Card className="p-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Tổng lượt tải</div>
            <div className="mt-1.5 font-display text-2xl font-extrabold tabular-nums">{formatCount(totalDownloads)}</div>
            <div className="text-xs text-muted-foreground">Lượt tải về sử dụng</div>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-500 to-slate-700 text-white clay-icon">
            <Download className="relative z-10 size-5" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Thông tin hồ sơ */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold mb-4">Thông tin tài khoản</h2>
          <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <Avatar className="size-16">
                {avatarPreview || resolvedAvatar ? (
                  <AvatarImage src={avatarPreview || resolvedAvatar} alt={fullName} />
                ) : null}
                <AvatarFallback className="text-lg">{initials(fullName || user.email)}</AvatarFallback>
              </Avatar>
              <div>
                <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                  <Camera className="size-4" /> Đổi ảnh đại diện
                </Button>
                <p className="mt-1 text-xs text-muted-foreground">{user.email}</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setAvatarFile(f);
                    setAvatarPreview(URL.createObjectURL(f));
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prof-name">Tên hiển thị</Label>
              <Input id="prof-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="prof-bio">Giới thiệu ngắn</Label>
              <Textarea
                id="prof-bio"
                rows={3}
                placeholder="Môn dạy, cấp học, trường công tác…"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={saving} className="self-start rounded-full px-5">
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              Lưu thay đổi
            </Button>
          </form>
        </Card>

        {/* Đổi mật khẩu & Quản lý chế độ demo */}
        <div className="flex flex-col gap-6">
          <Card className="p-6">
            <h2 className="font-display text-lg font-bold mb-4">Đổi mật khẩu</h2>
            <form onSubmit={handleChangePassword} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-pw">Mật khẩu mới (tối thiểu 6 ký tự)</Label>
                <Input
                  id="new-pw"
                  type="password"
                  required
                  minLength={6}
                  placeholder="Nhập mật khẩu mới"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <Button type="submit" variant="outline" disabled={changingPw} className="self-start rounded-full">
                {changingPw ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                Cập nhật mật khẩu
              </Button>
            </form>
          </Card>

          {isDemoMode && (
            <Card className="p-6 border-amber-300/60 dark:border-amber-800/60">
              <h2 className="font-display text-base font-bold mb-1.5">Quản lý dữ liệu Demo cục bộ</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Bạn đang chạy ở chế độ Demo cục bộ (IndexedDB). Bạn có thể khôi phục bộ 16 học liệu mẫu ban đầu nếu muốn làm sạch dữ liệu thử nghiệm.
              </p>
              <Separator className="my-3.5" />
              <Button variant="outline" size="sm" onClick={handleResetDemo} className="text-destructive hover:text-destructive">
                <RotateCcw className="size-4" /> Khôi phục dữ liệu mẫu ban đầu
              </Button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
