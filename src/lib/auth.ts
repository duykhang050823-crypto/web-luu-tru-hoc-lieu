/**
 * Quy tắc chuẩn hoá, kiểm tra Gmail và Việt hoá lỗi xác thực Supabase Auth.
 */
export const GMAIL_REGEX = /^[^\s@]+@gmail\.com$/i;

export const GMAIL_INVALID_MESSAGE =
  "Vui lòng sử dụng địa chỉ Gmail hợp lệ (kết thúc bằng @gmail.com).";

export function normalizeGmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidGmail(raw: string): boolean {
  return GMAIL_REGEX.test(normalizeGmail(raw));
}

export function getSiteBaseUrl(): string {
  const fromEnv = import.meta.env.VITE_SITE_URL?.trim();
  const base = fromEnv || (typeof window !== "undefined" ? window.location.origin : "");
  return base.replace(/\/$/, "");
}

/**
 * Chuyển đổi mã/thông báo lỗi từ Supabase Auth sang tiếng Việt rõ ràng.
 * Ghi nhận ngắn vào console khi gặp lỗi kết nối/cấu hình (không lộ khóa).
 */
export function translateAuthError(err: unknown): string {
  const raw =
    typeof err === "string"
      ? err
      : err && typeof err === "object" && "message" in err
        ? String((err as { message?: unknown }).message ?? "")
        : "";
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code?: unknown }).code ?? "")
      : "";
  const combined = `${code} ${raw}`.toLowerCase();

  if (combined.includes("invalid login credentials") || combined.includes("invalid_credentials")) {
    return "Gmail hoặc mật khẩu chưa đúng. Nếu bạn chưa có tài khoản, hãy chuyển sang tab Đăng ký.";
  }
  if (combined.includes("email not confirmed") || combined.includes("email_not_confirmed")) {
    return "Gmail này chưa được xác nhận. Hãy mở hộp thư (kể cả mục Thư rác) bấm vào liên kết xác nhận.";
  }
  if (
    combined.includes("user already registered") ||
    combined.includes("already been registered") ||
    combined.includes("user_already_exists")
  ) {
    return "Địa chỉ Gmail này đã được đăng ký. Vui lòng chuyển sang tab Đăng nhập hoặc Quên mật khẩu.";
  }
  if (
    combined.includes("password should be at least 6 characters") ||
    combined.includes("weak_password") ||
    combined.includes("at least 6")
  ) {
    return "Mật khẩu cần có ít nhất 6 ký tự.";
  }
  if (
    combined.includes("over_email_send_rate_limit") ||
    combined.includes("over_request_rate_limit") ||
    combined.includes("rate limit") ||
    combined.includes("too many requests") ||
    combined.includes("for security purposes")
  ) {
    return "Bạn thao tác gửi mail quá nhanh. Vui lòng đợi vài phút rồi thử lại.";
  }
  if (combined.includes("same_password") || combined.includes("different from the old password")) {
    return "Mật khẩu mới cần khác mật khẩu hiện tại.";
  }
  if (
    combined.includes("auth session missing") ||
    combined.includes("otp_expired") ||
    combined.includes("flow_state_expired")
  ) {
    return "Liên kết đặt lại mật khẩu đã hết hạn hoặc không hợp lệ. Vui lòng gửi lại yêu cầu mới.";
  }
  if (
    combined.includes("invalid api key") ||
    combined.includes("failed to fetch") ||
    combined.includes("networkerror") ||
    combined.includes("load failed") ||
    combined.includes("network")
  ) {
    console.error("[Auth] Lỗi kết nối máy chủ xác thực:", code || raw.slice(0, 120));
    return "Không thể kết nối tới máy chủ xác thực. Vui lòng kiểm tra kết nối mạng hoặc cấu hình Supabase.";
  }

  return raw || "Đã xảy ra lỗi xác thực. Vui lòng thử lại.";
}
