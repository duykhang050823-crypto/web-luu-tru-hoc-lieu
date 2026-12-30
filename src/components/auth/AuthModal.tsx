import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Mail, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { siteConfig } from "@/config/site";
import { GMAIL_INVALID_MESSAGE, isValidGmail, normalizeGmail, translateAuthError } from "@/lib/auth";
import { isDemoMode, repo } from "@/repositories";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/ui/brand-icons";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/primitives";

interface AuthModalProps {
  open: boolean;
  initialTab?: "signin" | "signup";
  onOpenChange: (open: boolean) => void;
}

export function AuthModal({ open, initialTab = "signin", onOpenChange }: AuthModalProps) {
  const [tab, setTab] = useState<"signin" | "signup" | "forgot">(initialTab);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [demoResetLink, setDemoResetLink] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setError(null);
      setNotice(null);
      setDemoResetLink(null);
      setSubmitting(false);
      setPassword("");
      setConfirmPassword("");
      setShowPw(false);
      setShowConfirmPw(false);
    }
  }, [open, initialTab]);

  const switchTab = (next: "signin" | "signup" | "forgot") => {
    setTab(next);
    setError(null);
    setNotice(null);
    setDemoResetLink(null);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanEmail = normalizeGmail(email);
    setEmail(cleanEmail);
    if (!isValidGmail(cleanEmail)) {
      setError(GMAIL_INVALID_MESSAGE);
      return;
    }
    if (!password) {
      setError("Vui lòng nhập mật khẩu.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await repo.signIn({ email: cleanEmail, password });
      toast.success(`Chào mừng ${user.profile.full_name} quay trở lại!`);
      onOpenChange(false);
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanName = fullName.trim();
    const cleanEmail = normalizeGmail(email);
    setEmail(cleanEmail);

    if (!cleanName) {
      setError("Vui lòng nhập họ và tên hiển thị.");
      return;
    }
    if (!isValidGmail(cleanEmail)) {
      setError(GMAIL_INVALID_MESSAGE);
      return;
    }
    if (password.length < 6) {
      setError("Mật khẩu cần có ít nhất 6 ký tự.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp. Vui lòng kiểm tra lại.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await repo.signUp({ email: cleanEmail, password, fullName: cleanName });
      if (res.needsEmailConfirm) {
        setNotice(
          `Đăng ký thành công cho ${cleanEmail}! Vui lòng mở hộp thư đến (và kiểm tra cả mục Thư rác / Spam) của Gmail để bấm vào liên kết xác nhận tài khoản trước khi đăng nhập.`,
        );
        setPassword("");
        setConfirmPassword("");
      } else {
        toast.success(`Tạo tài khoản thành công! Chào mừng ${res.user?.profile.full_name ?? cleanName}.`);
        onOpenChange(false);
      }
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setDemoResetLink(null);

    const cleanEmail = normalizeGmail(email);
    setEmail(cleanEmail);
    if (!isValidGmail(cleanEmail)) {
      setError(GMAIL_INVALID_MESSAGE);
      return;
    }

    setSubmitting(true);
    try {
      const res = await repo.requestPasswordReset(cleanEmail);
      if (res.demoLink) {
        setDemoResetLink(res.demoLink);
        toast.success("Đã tạo liên kết đặt lại mật khẩu (Chế độ Demo).");
      } else {
        setNotice(
          `Đã gửi liên kết đặt lại mật khẩu tới ${cleanEmail}. Hãy kiểm tra hộp thư đến (kể cả mục Thư rác / Spam) và bấm vào liên kết để tạo mật khẩu mới.`,
        );
      }
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setEmail(siteConfig.demoAccount.email);
    setPassword(siteConfig.demoAccount.password);
    setError(null);
    setNotice(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="auth-modal">
        <DialogHeader>
          <div className="flex items-center gap-3.5 mb-1">
            <BrandLogo size="md" className="p-0.5" />
            <div className="min-w-0 text-left">
              <DialogTitle className="leading-snug">
                {tab === "forgot" ? "Quên mật khẩu" : `Tài khoản ${siteConfig.name}`}
              </DialogTitle>
              <p className="mt-0.5 text-xs font-medium text-muted-foreground">
                {siteConfig.tagline} • {siteConfig.scopeBadge}
              </p>
            </div>
          </div>
          <DialogDescription>
            {tab === "forgot"
              ? "Nhập địa chỉ Gmail đã đăng ký để nhận liên kết đặt lại mật khẩu mới."
              : "Đăng nhập bằng Gmail để tải lên học liệu Công khai/Riêng tư và lưu Bộ sưu tập cá nhân."}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div
            role="alert"
            data-testid="auth-error"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            role="status"
            data-testid="auth-notice"
            className="flex items-start gap-2.5 rounded-xl border border-primary/30 bg-primary-soft/60 px-3.5 py-3 text-sm text-primary-soft-foreground"
          >
            <CheckCircle2 className="size-4 shrink-0 mt-0.5 text-primary" />
            <span>{notice}</span>
          </div>
        )}

        {tab === "forgot" ? (
          <form onSubmit={handleForgot} noValidate className="flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="forgot-email">Địa chỉ Gmail tài khoản</Label>
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder="tenban@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {demoResetLink && (
              <div className="rounded-xl border border-primary/25 bg-primary-soft/60 p-3 text-xs text-primary-soft-foreground">
                <p className="font-semibold">Chế độ Demo (không gửi mail thật):</p>
                <Link
                  to={demoResetLink}
                  onClick={() => onOpenChange(false)}
                  className="mt-1 inline-block font-bold underline"
                >
                  Bấm vào đây để đặt lại mật khẩu ngay →
                </Link>
              </div>
            )}

            <Button type="submit" disabled={submitting} data-testid="forgot-submit" className="w-full">
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
              Gửi liên kết đặt lại mật khẩu
            </Button>

            <Button type="button" variant="ghost" size="sm" onClick={() => switchTab("signin")}>
              ← Quay lại đăng nhập
            </Button>
          </form>
        ) : (
          <Tabs value={tab} onValueChange={(v) => switchTab(v as "signin" | "signup")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Đăng nhập</TabsTrigger>
              <TabsTrigger value="signup">Đăng ký</TabsTrigger>
            </TabsList>

            {/* ĐĂNG NHẬP BẰNG GMAIL */}
            <TabsContent value="signin" className="flex flex-col gap-3.5">
              {isDemoMode && (
                <div className="rounded-xl border border-primary/20 bg-primary-soft/55 p-3 text-xs text-primary-soft-foreground">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-bold">
                      <Sparkles className="size-3.5" /> Tài khoản Demo (ngoại tuyến)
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
                    Gmail: <strong>{siteConfig.demoAccount.email}</strong> · MK:{" "}
                    <strong>{siteConfig.demoAccount.password}</strong>
                  </div>
                </div>
              )}

              <form onSubmit={handleSignIn} noValidate className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="signin-email">Gmail</Label>
                  <Input
                    id="signin-email"
                    type="email"
                    autoComplete="email"
                    placeholder="tenban@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="signin-password">Mật khẩu</Label>
                    <button
                      type="button"
                      onClick={() => switchTab("forgot")}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                  <div className="relative">
                    <Input
                      id="signin-password"
                      type={showPw ? "text" : "password"}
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
                  Đăng nhập bằng Gmail
                </Button>
              </form>
            </TabsContent>

            {/* ĐĂNG KÝ BẰNG GMAIL */}
            <TabsContent value="signup" className="flex flex-col gap-3.5">
              <form onSubmit={handleSignUp} noValidate className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="signup-name">Họ và tên hiển thị</Label>
                  <Input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Ví dụ: Cô Nguyễn Thị Minh"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="signup-email">Gmail</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    placeholder="tenban@gmail.com"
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

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="signup-confirm-password">Xác nhận lại mật khẩu</Label>
                  <div className="relative">
                    <Input
                      id="signup-confirm-password"
                      type={showConfirmPw ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Nhập lại mật khẩu"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      aria-label={showConfirmPw ? "Ẩn mật khẩu xác nhận" : "Hiện mật khẩu xác nhận"}
                      onClick={() => setShowConfirmPw((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {showConfirmPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" disabled={submitting} data-testid="signup-submit" className="w-full mt-1">
                  {submitting ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
                  Đăng ký bằng Gmail
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
