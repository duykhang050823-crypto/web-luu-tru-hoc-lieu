import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { Toaster, toast } from "sonner";
import { siteConfig } from "@/config/site";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";
import type { Resource } from "@/types";
import { Header } from "@/components/layout/Header";
import { DemoBanner } from "@/components/layout/DemoBanner";
import { Button } from "@/components/ui/button";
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
  const { resolved } = useTheme();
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
    <div className="flex min-h-dvh flex-col">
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

      <footer className="mt-10 border-t border-border/80 bg-white/70 dark:bg-card/75 backdrop-blur-md">
        <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
          <div className="flex flex-col gap-5 rounded-2xl border border-border/80 bg-card/90 p-5 sm:p-6 shadow-xs lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <BrandLogo size="lg" className="p-0.5" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base sm:text-lg font-extrabold text-foreground">
                    {siteConfig.name}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-[#00B0F0]/35 bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-primary-soft-foreground">
                    {siteConfig.scopeBadge}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-semibold text-primary">{siteConfig.tagline}</p>
                <p className="mt-1 max-w-xl text-xs text-muted-foreground leading-relaxed">
                  Theo dõi Fanpage để nhận phiếu bài tập, trò chơi lớp học và web app Tiểu học KNTT mới mỗi tuần hoặc nhắn góp ý học liệu.
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
              <Button asChild className="rounded-full px-5 font-bold">
                <a
                  href={siteConfig.fanpageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-fanpage-link"
                  aria-label="Kết nối Fanpage Facebook Thầy Khang Tiểu Học"
                >
                  <FacebookIcon className="size-4" />
                  Kết nối Fanpage Thầy Khang Tiểu Học
                </a>
              </Button>
              <span className="text-[11px] text-muted-foreground">
                Bộ sách Kết nối tri thức với cuộc sống (Lớp 1–5) · {siteConfig.contactEmail}
              </span>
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
