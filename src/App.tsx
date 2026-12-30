import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { Monitor, Moon, Palette, Sun } from "lucide-react";
import { Toaster, toast } from "sonner";
import { siteConfig } from "@/config/site";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider, useTheme, type ThemeMode } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import type { Resource } from "@/types";
import { Header } from "@/components/layout/Header";
import { DemoBanner } from "@/components/layout/DemoBanner";
import { BrandLogo, FacebookIcon } from "@/components/ui/brand-icons";
import { AuthModal } from "@/components/auth/AuthModal";
import { BookmarkDialog } from "@/components/collections/BookmarkDialog";
import { ResourceUploadSheet } from "@/components/upload/ResourceUploadSheet";
import { PublicHubPage } from "@/pages/PublicHubPage";
import { MyWorkspacePage } from "@/pages/MyWorkspacePage";
import { CollectionsPage } from "@/pages/CollectionsPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { ResetPasswordPage } from "@/pages/ResetPasswordPage";
import { GuidePage } from "@/pages/GuidePage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppShell() {
  const { user } = useAuth();
  const { theme, resolved, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const prevUserIdRef = useRef<string | null>(null);

  // Khi đang đăng nhập mà đăng xuất ở trang cá nhân -> chuyển ngay về Kho công khai
  useEffect(() => {
    const prevId = prevUserIdRef.current;
    const curId = user?.id ?? null;
    prevUserIdRef.current = curId;
    if (prevId && !curId) {
      if (["/kho-cua-toi", "/bo-suu-tap", "/ho-so"].includes(location.pathname)) {
        navigate("/", { replace: true });
      }
    }
  }, [user, location.pathname, navigate]);

  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const [bookmarkResource, setBookmarkResource] = useState<Resource | null>(null);

  const openAuth = (tab: "signin" | "signup" = "signin") => {
    setAuthTab(tab);
    setAuthOpen(true);
  };

  const openUpload = (editing?: Resource) => {
    if (!user) {
      toast.info("Đăng nhập để tải lên và quản lý học liệu của bạn.");
      openAuth("signin");
      return;
    }
    setEditingResource(editing ?? null);
    setUploadOpen(true);
  };

  const openBookmark = (resource: Resource) => {
    if (!user) {
      toast.info("Đăng nhập để lưu học liệu vào Bộ sưu tập cá nhân.");
      openAuth("signin");
      return;
    }
    setBookmarkResource(resource);
  };

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <Header onOpenAuth={openAuth} onOpenUpload={() => openUpload()} />
      <DemoBanner />

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-5 sm:px-6 sm:py-6">
        <Routes>
          <Route
            path="/"
            element={
              <PublicHubPage
                onRequireAuth={() => openAuth("signin")}
                onBookmark={openBookmark}
                onOpenUpload={() => openUpload()}
              />
            }
          />
          <Route
            path="/kho-cua-toi"
            element={
              <MyWorkspacePage
                onOpenAuth={() => openAuth("signin")}
                onOpenUpload={openUpload}
                onBookmark={openBookmark}
              />
            }
          />
          <Route
            path="/bo-suu-tap"
            element={<CollectionsPage onOpenAuth={() => openAuth("signin")} onBookmark={openBookmark} />}
          />
          <Route path="/ho-so" element={<ProfilePage onOpenAuth={() => openAuth("signin")} />} />
          <Route path="/dat-lai-mat-khau" element={<ResetPasswordPage />} />
          <Route path="/huong-dan" element={<GuidePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="mt-10 border-t border-border/75 bg-white/60 dark:bg-card/65 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
          <div
            data-testid="footer-card"
            className="flex flex-col gap-5 rounded-2xl border border-[#D8E3EC] dark:border-border bg-card/95 px-5 py-4 sm:px-7 sm:py-5 card-3d lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <BrandLogo size="lg" className="p-0.5" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base sm:text-lg font-extrabold text-[#182E45] dark:text-foreground">
                    {siteConfig.name}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-[#CBE8FA] bg-[#EAF6FD] px-2.5 py-0.5 text-[11px] font-semibold text-[#0369A1] dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-200">
                    {siteConfig.scopeBadge}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-semibold text-primary">{siteConfig.tagline}</p>
                <p className="mt-1 max-w-md text-[13px] leading-relaxed text-[#52677D] dark:text-slate-400">
                  Theo dõi Fanpage để nhận phiếu bài tập, trò chơi lớp học và web app Tiểu học KNTT mới mỗi tuần hoặc nhắn góp ý học liệu.
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-2.5 shrink-0">
              <a
                href={siteConfig.fanpageUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-fanpage-link"
                aria-label="Kết nối Fanpage Facebook Thầy Khang Tiểu Học"
                className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-b from-[#0095D9] to-[#0077B6] px-4 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_2px_0_#00517D,0_6px_14px_-4px_rgba(0,119,182,0.32)] transition-[transform,background-image,box-shadow] duration-150 hover:from-[#0086C4] hover:to-[#006296] active:translate-y-[1px] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:from-[#38BDF8] dark:to-[#00B0F0] dark:text-[#051828] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_2px_0_#00669E,0_6px_14px_-4px_rgba(0,176,240,0.35)]"
              >
                <FacebookIcon className="size-4" />
                <span>Kết nối Fanpage Thầy Khang Tiểu Học</span>
              </a>

              <div
                data-testid="footer-theme-switcher"
                className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
              >
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground/85">
                  <Palette className="size-3.5 text-primary" />
                  Giao diện
                </span>
                <div
                  role="group"
                  aria-label="Chọn giao diện hiển thị"
                  className="inline-flex items-center gap-0.5 rounded-full border border-border bg-muted/75 p-0.5"
                >
                  {(
                    [
                      { value: "light", label: "Sáng", icon: Sun },
                      { value: "dark", label: "Tối", icon: Moon },
                      { value: "system", label: "Hệ thống", icon: Monitor },
                    ] as { value: ThemeMode; label: string; icon: typeof Sun }[]
                  ).map((opt) => {
                    const active = theme === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        data-testid={`footer-theme-${opt.value}`}
                        onClick={() => setTheme(opt.value)}
                        aria-pressed={active}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                          active
                            ? "bg-card text-primary shadow-2xs ring-1 ring-[#00B0F0]/35"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <opt.icon className="size-3" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>

      <AuthModal open={authOpen} initialTab={authTab} onOpenChange={setAuthOpen} />

      <ResourceUploadSheet
        open={uploadOpen}
        editing={editingResource}
        onOpenChange={(open) => {
          setUploadOpen(open);
          if (!open) setEditingResource(null);
        }}
      />

      <BookmarkDialog
        resource={bookmarkResource}
        open={Boolean(bookmarkResource)}
        onOpenChange={(open) => !open && setBookmarkResource(null)}
      />

      <Toaster position="bottom-right" richColors closeButton theme={resolved} />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <BrowserRouter>
              <AppShell />
            </BrowserRouter>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
