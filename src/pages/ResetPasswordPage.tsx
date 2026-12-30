import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { translateAuthError } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { isDemoMode, repo } from "@/repositories";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const demoToken = params.get("token") ?? undefined;
  const pkceCode = params.get("code") ?? undefined;

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkingSession, setCheckingSession] = useState(!isDemoMode);
  const [ready, setReady] = useState(isDemoMode);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isDemoMode || !supabase) {
      setCheckingSession(false);
      setReady(true);
      return;
    }

    const sb = supabase;
    let cancelled = false;

    const verifyRecovery = async () => {
      try {
        // 1. Hỗ trợ PKCE (?code=...) nếu Supabase gửi dạng PKCE
        if (pkceCode) {
          const { error: exErr } = await sb.auth.exchangeCodeForSession(pkceCode);
          if (exErr) throw exErr;
        }

        // 2. Kiểm tra phiên khôi phục (từ hash #access_token=...&type=recovery hoặc sau khi exchange code)
        const { data, error: sessErr } = await sb.auth.getSession();
        if (sessErr) throw sessErr;

        if (!cancelled) {
          if (data.session) {
            setReady(true);
          } else {
            // Đợi sự kiện PASSWORD_RECOVERY từ hash URL trong giây lát
            window.setTimeout(async () => {
              if (cancelled) return;
              const { data: retry } = await sb.auth.getSession();
              if (!cancelled) {
                if (retry.session) {
                  setReady(true);
                } else {
                  setError(
                    "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng quay lại và gửi yêu cầu Quên mật khẩu mới.",
                  );
                }
                setCheckingSession(false);
              }
            }, 600);
            return;
          }
          setCheckingSession(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(translateAuthError(err));
          setCheckingSession(false);
        }
      }
    };

    const { data: listener } = sb.auth.onAuthStateChange((event, session) => {
      if (!cancelled && (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session))) {
        setError(null);
        setReady(true);
        setCheckingSession(false);
      }
    });

    void verifyRecovery();

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, [pkceCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("Mật khẩu cần có ít nhất 6 ký tự.");
      return;
    }
    if (password !== confirm) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    setSubmitting(true);
    try {
      await repo.updatePassword(password, demoToken);
      toast.success("Đặt lại mật khẩu thành công! Hãy đăng nhập bằng mật khẩu mới.");
      navigate("/");
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="mx-auto max-w-md p-6 sm:p-8">
      <h1 className="font-display text-xl font-bold text-foreground">Đặt lại mật khẩu mới</h1>
      <p className="mt-1 text-sm text-muted-foreground">Nhập mật khẩu mới cho tài khoản Gmail của bạn.</p>

      {checkingSession ? (
        <div className="mt-6 flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-primary" />
          Đang xác thực liên kết khôi phục…
        </div>
      ) : (
        <>
          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
              {error}
            </div>
          )}

          {ready && (
            <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rp-pw">Mật khẩu mới (tối thiểu 6 ký tự)</Label>
                <div className="relative">
                  <Input
                    id="rp-pw"
                    type={showPw ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Nhập mật khẩu mới"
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
                <Label htmlFor="rp-confirm">Nhập lại mật khẩu mới</Label>
                <Input
                  id="rp-confirm"
                  type={showPw ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Nhập lại mật khẩu mới"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>

              <Button type="submit" disabled={submitting} className="mt-1 w-full">
                {submitting ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                Xác nhận mật khẩu mới
              </Button>
            </form>
          )}
        </>
      )}

      <div className="mt-4 text-center">
        <Link to="/" className="text-xs font-semibold text-primary hover:underline">
          ← Quay về Kho công khai
        </Link>
      </div>
    </Card>
  );
}
