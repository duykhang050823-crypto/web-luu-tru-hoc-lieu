import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import { Css3DHeroFallback } from "@/components/hero/Css3DHeroFallback";

const LazyPrimaryHero3DScene = lazy(() => import("@/components/hero/PrimaryHero3DScene"));

interface ErrorBoundaryState {
  hasError: boolean;
}

class Hero3DErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };
  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }
  componentDidCatch() {
    // Im lặng chuyển về minh họa 3D CSS sắc nét, không làm vỡ giao diện
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return false;
    // Giải phóng context kiểm tra ngay để không giữ slot WebGL thừa
    const lose = gl.getExtension("WEBGL_lose_context");
    lose?.loseContext();
    return true;
  } catch {
    return false;
  }
}

interface Hero3DCanvasProps {
  variant?: "public" | "workspace";
  className?: string;
}

export function Hero3DCanvas({ variant = "public", className }: Hero3DCanvasProps) {
  const { resolved } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false,
  );
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 768px)").matches : true,
  );
  const [webglReady, setWebglReady] = useState<boolean | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document !== "undefined" ? !document.hidden : true,
  );

  useEffect(() => {
    setWebglReady(detectWebGLSupport());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const dq = window.matchMedia("(min-width: 768px)");
    const onMq = () => setReducedMotion(mq.matches);
    const onDq = () => setIsDesktop(dq.matches);
    mq.addEventListener("change", onMq);
    dq.addEventListener("change", onDq);
    return () => {
      mq.removeEventListener("change", onMq);
      dq.removeEventListener("change", onDq);
    };
  }, []);

  // Tự động tạm dừng vòng render khi cuộn khỏi khung nhìn
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Tự động tạm dừng khi ẩn tab trình duyệt
  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerRef.current.x = Math.max(-1, Math.min(1, nx));
    pointerRef.current.y = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerLeave = () => {
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  const showWebGL = webglReady === true && !reducedMotion && !contextLost;
  const fallback = <Css3DHeroFallback variant={variant} />;

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      data-testid={`hero-3d-stage-${variant}`}
      className={cn(
        "relative overflow-hidden rounded-2xl border border-[#D8D8D8]/85 dark:border-sky-400/18 bg-gradient-to-br from-[#DCF1FC]/95 via-[#F4F8FB]/90 to-[#E3E7EC]/95 dark:from-[#0C1D30]/85 dark:via-[#111E30]/85 dark:to-[#16263A]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),inset_0_-1px_0_rgba(15,42,66,0.06)] dark:shadow-[inset_0_1px_0_rgba(56,189,248,0.16)]",
        className,
      )}
    >
      {showWebGL ? (
        <Hero3DErrorBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <LazyPrimaryHero3DScene
              variant={variant}
              isDark={resolved === "dark"}
              active={inView && tabVisible}
              enablePost={isDesktop && !reducedMotion}
              pointerRef={pointerRef}
              onContextLost={() => setContextLost(true)}
            />
          </Suspense>
        </Hero3DErrorBoundary>
      ) : (
        fallback
      )}
    </div>
  );
}
