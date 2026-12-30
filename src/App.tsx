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

      <footer className="mt-8 border-t border-white/60 dark:border-border/70 bg-white/50 dark:bg-card/40 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:px-6">
          <span>
            <strong>{siteConfig.name}</strong> · {siteConfig.tagline}
          </span>
          <span>Bộ sách Kết nối tri thức với cuộc sống (Lớp 1–5) · Liên hệ: {siteConfig.contactEmail}</span>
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
