import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BookOpen,
  FolderHeart,
  HelpCircle,
  Layers,
  LogIn,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Palette,
  Plus,
  Sun,
  User,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme, type ThemeMode } from "@/contexts/ThemeContext";
import { useResolvedUrl } from "@/hooks/useResolvedUrl";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { BrandLogo, FacebookIcon } from "@/components/ui/brand-icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/primitives";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "sonner";

interface HeaderProps {
  onOpenAuth: (mode?: "signin" | "signup") => void;
  onOpenUpload: () => void;
}

const NAV_SPRING = { type: "spring" as const, stiffness: 420, damping: 32 };

export function Header({ onOpenAuth, onOpenUpload }: HeaderProps) {
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const avatarUrl = useResolvedUrl(user?.profile.avatar_url);

  // Đồng bộ chiều cao thực tế của Header vào biến CSS --header-height cho thanh lọc sticky
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const syncHeight = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty("--header-height", `${h}px`);
      }
    };
    syncHeight();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(syncHeight);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const navItems = [
    { to: "/", label: "Kho công khai", icon: BookOpen, show: true },
    { to: "/kho-cua-toi", label: "Kho của tôi", icon: Layers, show: Boolean(user) },
    { to: "/bo-suu-tap", label: "Bộ sưu tập", icon: FolderHeart, show: true },
    { to: "/huong-dan", label: "Hướng dẫn", icon: HelpCircle, show: true },
  ].filter((item) => item.show);

  const handleUploadClick = () => {
    setMobileOpen(false);
    if (!user) {
      toast.info("Đăng nhập bằng Gmail để tải lên và quản lý học liệu của bạn.");
      onOpenAuth("signin");
      return;
    }
    onOpenUpload();
  };

  const handleSignOut = async () => {
    await signOut();
    toast.success("Đã đăng xuất tài khoản.");
    navigate("/");
  };

  const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: "light", label: "Sáng", icon: Sun },
    { value: "dark", label: "Tối", icon: Moon },
    { value: "system", label: "Hệ thống", icon: Monitor },
  ];

  return (
    <header ref={headerRef} className="sticky top-0 z-40 w-full border-b surface-glass">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-2 lg:gap-3 px-2.5 sm:px-5 lg:px-6">
        {/* Cụm Thương hiệu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden shrink-0"
            aria-label="Mở menu điều hướng"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" />
          </Button>

          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0 group">
            <BrandLogo
              size="sm"
              className="w-10 h-10 transition-transform duration-200 group-hover:scale-105"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 xl:gap-2">
                <span
                  data-testid="header-brand-name"
                  className="hidden sm:block whitespace-nowrap font-display text-[15px] xl:text-base font-extrabold tracking-tight text-foreground"
                >
                  {siteConfig.name}
                </span>
                <span className="sm:hidden flex flex-col leading-[1.15]">
                  <span className="font-display text-[13.5px] font-extrabold tracking-tight text-foreground whitespace-nowrap">
                    Thầy Khang
                  </span>
                  <span className="font-display text-[11px] font-bold text-primary whitespace-nowrap">
                    Tiểu Học
                  </span>
                </span>
                <span
                  data-testid="scope-badge"
                  className="hidden min-[1360px]:inline-flex items-center rounded-full border border-[#00B0F0]/35 bg-primary-soft px-2 py-0.5 text-[10.5px] font-bold text-primary-soft-foreground shrink-0 whitespace-nowrap shadow-2xs"
                >
                  {siteConfig.scopeBadge}
                </span>
              </div>
              <span className="hidden sm:block whitespace-nowrap text-[11px] font-medium text-muted-foreground -mt-0.5">
                {siteConfig.tagline}
              </span>
            </div>
          </Link>
        </div>

        {/* Thanh pill điều hướng 1 dòng gọn đẹp với active pill trượt lò xo layoutId */}
        <nav
          aria-label="Điều hướng chính"
          data-testid="header-main-nav"
          className="hidden lg:inline-flex h-10 shrink-0 items-center gap-0.5 rounded-full bg-white/80 dark:bg-card/85 p-1 border border-border/80 shadow-xs"
        >
          {navItems.map((item) => {
            const isActive = item.to === "/" ? location.pathname === "/" : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={cn(
                  "relative inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 xl:px-3.5 py-1.5 text-[13.5px] xl:text-sm font-medium transition-colors",
                  isActive
                    ? "text-primary-soft-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="main-nav-pill"
                    transition={NAV_SPRING}
                    className="absolute inset-0 rounded-full bg-primary-soft border border-[#00B0F0]/25 shadow-2xs"
                    aria-hidden="true"
                  />
                )}
                <item.icon className="relative z-10 w-4 h-4 shrink-0" />
                <span className="relative z-10">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Cụm hành động phải (gọn sạch, nút Giao diện chuyển vào Dropdown tài khoản & Footer) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <a
            href={siteConfig.fanpageUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="header-fanpage-link"
            aria-label="Theo dõi Fanpage Facebook Thầy Khang Tiểu Học"
            title="Theo dõi Fanpage Thầy Khang Tiểu Học"
            className="inline-flex shrink-0 whitespace-nowrap items-center justify-center gap-1.5 rounded-full border border-border bg-card text-foreground shadow-2xs transition-[transform,background-color,border-color,color] duration-150 hover:border-[#00B0F0]/60 hover:bg-accent hover:text-primary active:scale-[0.98] size-11 sm:h-9 sm:w-auto sm:px-3 text-[13.5px] font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <FacebookIcon className="w-4 h-4 text-[#1877F2] dark:text-[#38BDF8]" />
            <span className="hidden sm:inline">Fanpage</span>
          </a>

          <Button
            onClick={handleUploadClick}
            aria-label="Đăng học liệu mới"
            className="rounded-full shrink-0 whitespace-nowrap size-11 p-0 sm:h-9 sm:w-auto sm:px-3.5 text-[13.5px]"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Đăng học liệu</span>
          </Button>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  data-testid="account-menu-trigger"
                  aria-label="Menu tài khoản cá nhân"
                  className="flex shrink-0 items-center gap-2 rounded-full border border-border bg-card p-1 sm:h-9 sm:pr-3 shadow-2xs hover:bg-accent/50 hover:border-[#00B0F0]/50 transition-colors cursor-pointer min-h-[44px] sm:min-h-0"
                >
                  <Avatar className="size-8 sm:size-7">
                    {avatarUrl ? <AvatarImage src={avatarUrl} alt={user.profile.full_name} /> : null}
                    <AvatarFallback className="text-xs">{initials(user.profile.full_name)}</AvatarFallback>
                  </Avatar>
                  <span className="hidden md:block max-w-[96px] xl:max-w-[116px] truncate text-[13.5px] font-semibold text-foreground">
                    {user.profile.full_name}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[276px]" data-testid="account-dropdown-content">
                <DropdownMenuLabel className="font-normal">
                  <div className="font-semibold text-foreground truncate">{user.profile.full_name}</div>
                  <div className="text-xs text-muted-foreground truncate">{user.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate("/kho-cua-toi")}>
                  <Layers className="size-4" /> Kho của tôi
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/bo-suu-tap")}>
                  <FolderHeart className="size-4" /> Bộ sưu tập đã lưu
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/ho-so")}>
                  <User className="size-4" /> Hồ sơ &amp; Thống kê
                </DropdownMenuItem>

                {/* Mục đổi Giao diện nằm trong Dropdown tài khoản */}
                <div
                  data-testid="account-theme-section"
                  onClick={(e) => e.stopPropagation()}
                  className="mt-1 rounded-xl px-2.5 py-2"
                >
                  <div className="flex items-center justify-between gap-2 text-sm font-medium text-foreground">
                    <span className="inline-flex items-center gap-2">
                      <Palette className="size-4 text-primary" />
                      <span>Giao diện</span>
                    </span>
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      {theme === "light" ? "Sáng" : theme === "dark" ? "Tối" : "Hệ thống"}
                    </span>
                  </div>
                  <div
                    role="group"
                    aria-label="Chế độ giao diện"
                    className="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-muted/80 p-1"
                  >
                    {themeOptions.map((opt) => {
                      const active = theme === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          data-testid={`account-theme-${opt.value}`}
                          aria-pressed={active}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setTheme(opt.value);
                          }}
                          className={cn(
                            "inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer",
                            active
                              ? "bg-card text-primary shadow-2xs ring-1 ring-[#00B0F0]/40"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <opt.icon className="size-3.5 shrink-0" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                  <LogOut className="size-4" /> Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              variant="outline"
              aria-label="Đăng nhập"
              className="rounded-full shrink-0 whitespace-nowrap size-11 p-0 sm:h-9 sm:w-auto sm:px-3.5 text-[13.5px]"
              onClick={() => onOpenAuth("signin")}
            >
              <LogIn className="w-4 h-4" />
              <span className="hidden sm:inline">Đăng nhập</span>
            </Button>
          )}
        </div>
      </div>

      {/* Menu di động */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="max-w-xs p-0">
          <SheetHeader>
            <div className="flex items-center gap-3">
              <BrandLogo size="sm" />
              <div className="min-w-0">
                <SheetTitle className="truncate text-base">{siteConfig.name}</SheetTitle>
                <p className="text-[11px] font-medium text-muted-foreground truncate">{siteConfig.tagline}</p>
              </div>
            </div>
            <span className="mt-1 inline-flex w-fit items-center rounded-full border border-[#00B0F0]/35 bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-primary-soft-foreground">
              {siteConfig.scopeBadge}
            </span>
          </SheetHeader>
          <div className="flex flex-col gap-1 p-4">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors",
                    isActive ? "bg-primary-soft text-primary-soft-foreground" : "text-foreground hover:bg-muted",
                  )
                }
              >
                <item.icon className="size-4" />
                {item.label}
              </NavLink>
            ))}
            {user && (
              <NavLink
                to="/ho-so"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors",
                    isActive ? "bg-primary-soft text-primary-soft-foreground" : "text-foreground hover:bg-muted",
                  )
                }
              >
                <User className="size-4" />
                Hồ sơ &amp; Thống kê
              </NavLink>
            )}
            <a
              href={siteConfig.fanpageUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Theo dõi Fanpage Facebook Thầy Khang Tiểu Học"
              onClick={() => setMobileOpen(false)}
              className="mt-2 flex min-h-[44px] items-center gap-3 rounded-xl border border-[#00B0F0]/30 bg-primary-soft/60 px-3.5 py-3 text-sm font-semibold text-primary-soft-foreground hover:bg-primary-soft transition-colors"
            >
              <FacebookIcon className="size-4 text-[#1877F2] dark:text-[#38BDF8]" />
              Fanpage Thầy Khang Tiểu Học
            </a>

            <div className="mt-3 border-t border-border pt-3">
              <div className="flex items-center gap-1.5 px-1 pb-2 text-xs font-semibold text-muted-foreground">
                <Palette className="size-3.5 text-primary" />
                <span>Giao diện</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {themeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTheme(opt.value)}
                    className={cn(
                      "flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition-colors cursor-pointer",
                      theme === opt.value
                        ? "border-[#00B0F0]/60 bg-primary-soft text-primary-soft-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <opt.icon className="size-4" />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
