import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Loader2, Mail, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { siteConfig } from "@/config/site";
import { isDemoMode, repo } from "@/repositories";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Separator, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/primitives";

interface AuthModalProps {
  open: boolean;
  initialTab?: "signin" | "signup";
  onOpenChange: (open: boolean) => void;
}

export function AuthModal({ open, initialTab = "signin", onOpenChange }: AuthModalProps) {
  const [tab, setTab] = useState<"signin" | "signup" | "forgot">(initialTab);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoResetLink, setDemoResetLink] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setError(null);
      setDemoResetLink(null);
    }
  }, [open, initialTab]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await repo.signIn({ email, password });
      toast.success(`Chào mừng ${user.profile.full_name} quay trở lại!`);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng nhập thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await repo.signUp({ email, password, fullName });
      if (res.needsEmailConfirm) {
        toast.success("Đăng ký thành công! Vui lòng kiểm tra hộp thư để xác nhận email.");
      } else {
        toast.success(`Tạo tài khoản thành công! Chào mừng ${res.user?.profile.full_name ?? "bạn"}.`);
      }
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể đăng ký tài khoản.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDemoResetLink(null);
    setSubmitting(true);
    try {
      const res = await repo.requestPasswordReset(email);
      if (res.demoLink) {
        setDemoResetLink(res.demoLink);
        toast.success("Đã tạo liên kết đặt lại mật khẩu (Chế độ Demo).");
      } else {
        toast.success("Đã gửi email hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.");
        onOpenChange(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể gửi yêu cầu.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    try {
      await repo.signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể đăng nhập bằng Google.");
    }
  };

  const fillDemo = () => {
    setEmail(siteConfig.demoAccount.email);
    setPassword(siteConfig.demoAccount.password);
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="auth-modal">
        <DialogHeader>
          <DialogTitle>{tab === "forgot" ? "Quên mật khẩu" : `Tài khoản ${siteConfig.name}`}</DialogTitle>
          <DialogDescription>
            {tab === "forgot"
              ? "Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu mới."
              : "Đăng nhập để tải lên học liệu Công khai/Riêng tư và lưu Bộ sưu tập cá nhân."}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
            {error}
          </div>
        )}

        {tab === "forgot" ? (
          <form onSubmit={handleForgot} className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="forgot-email">Email tài khoản</Label>
              <Input
                id="forgot-email"
                type="email"
                required
                placeholder="giaovien@truonghoc.edu.vn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {demoResetLink && (
              <div className="rounded-xl border border-primary/25 bg-primary-soft/60 p-3 text-xs text-primary-soft-foreground">
                <p className="font-semibold">Chế độ Demo (không gửi email thật):</p>
                <Link
                  to={demoResetLink}
                  onClick={() => onOpenChange(false)}
                  className="mt-1 inline-block font-bold underline"
                >
                  Bấm vào đây để đặt lại mật khẩu ngay →
                </Link>
              </div>
            )}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
              Gửi liên kết đặt lại mật khẩu
            </Button>

            <Button type="button" variant="ghost" size="sm" onClick={() => setTab("signin")}>
              ← Quay lại đăng nhập
            </Button>
          </form>
        ) : (
          <Tabs value={tab} onValueChange={(v) => { setTab(v as "signin" | "signup"); setError(null); }}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Đăng nhập</TabsTrigger>
              <TabsTrigger value="signup">Đăng ký</TabsTrigger>
            </TabsList>

            {/* ĐĂNG NHẬP */}
            <TabsContent value="signin" className="flex flex-col gap-3.5">
              {isDemoMode && (
                <div className="rounded-xl border border-primary/20 bg-primary-soft/55 p-3 text-xs text-primary-soft-foreground">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-bold">
                      <Sparkles className="size-3.5" /> Tài khoản Demo có sẵn
                    </span>
                    <button
                      type="button"
                      onClick={fillDemo}
                      data-testid="fill-demo-btn"
                      className="rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground hover:bg-primary-hover cursor-pointer"
                    >
                      Điền nhanh
                    </button>
                  </div>
                  <div className="mt-1.5 font-mono text-[11px]">
                    Email: <strong>{siteConfig.demoAccount.email}</strong> · MK:{" "}
                    <strong>{siteConfig.demoAccount.password}</strong>
                  </div>
                </div>
              )}

              <form onSubmit={handleSignIn} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="signin-email">Email</Label>
                  <Input
                    id="signin-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="giaovien@demo.vn"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="signin-password">Mật khẩu</Label>
                    <button
                      type="button"
                      onClick={() => setTab("forgot")}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                  <div className="relative">
                    <Input
                      id="signin-password"
                      type={showPw ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="Nhập mật khẩu"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" disabled={submitting} data-testid="signin-submit" className="w-full mt-1">
                  {submitting ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
                  Đăng nhập bằng Email
                </Button>
              </form>
            </TabsContent>

            {/* ĐĂNG KÝ */}
            <TabsContent value="signup" className="flex flex-col gap-3.5">
              <form onSubmit={handleSignUp} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="signup-name">Họ và tên giáo viên</Label>
                  <Input
                    id="signup-name"
                    type="text"
                    required
                    placeholder="Ví dụ: Cô Nguyễn Thị Minh"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="minh@truonghoc.edu.vn"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="signup-password">Mật khẩu (tối thiểu 6 ký tự)</Label>
                  <div className="relative">
                    <Input
                      id="signup-password"
                      type={showPw ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Nhập mật khẩu"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>
                <Button type="submit" disabled={submitting} data-testid="signup-submit" className="w-full mt-1">
                  {submitting && <Loader2 className="size-4 animate-spin" />}
                  Tạo tài khoản miễn phí
                </Button>
              </form>
            </TabsContent>

            <div className="relative my-3 flex items-center">
              <Separator className="flex-1" />
              <span className="px-3 text-xs text-muted-foreground">hoặc</span>
              <Separator className="flex-1" />
            </div>

            <Button type="button" variant="outline" onClick={handleGoogle} className="w-full">
              <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.3c1.9-1.8 3-4.4 3-7.5z" />
                <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.9v2.7A10 10 0 0 0 12 22z" />
                <path fill="#FBBC05" d="M6.3 13.8a6 6 0 0 1 0-3.6V7.5H2.9a10 10 0 0 0 0 9l3.4-2.7z" />
                <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9A10 10 0 0 0 2.9 7.5l3.4 2.7C7.1 7.8 9.4 6 12 6z" />
              </svg>
              Tiếp tục với Google {isDemoMode ? "(khi bật Supabase)" : ""}
            </Button>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
