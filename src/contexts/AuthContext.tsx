import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { repo, type AuthUser } from "@/repositories";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const qc = useQueryClient();

  const lastUserIdRef = useRef<string | null | undefined>(undefined);
  const seqRef = useRef(0);

  const clearPrivateCaches = useCallback(() => {
    qc.removeQueries({ queryKey: ["my-resources"] });
    qc.removeQueries({ queryKey: ["collections"] });
    qc.removeQueries({ queryKey: ["collection-items"] });
    qc.removeQueries({ queryKey: ["liked-ids"] });
  }, [qc]);

  const applyUser = useCallback(
    (next: AuthUser | null) => {
      const nextId = next?.id ?? null;
      const prevId = lastUserIdRef.current;
      lastUserIdRef.current = nextId;

      setUser(next);
      setLoading(false);

      // Bỏ qua lần khởi tạo đầu tiên để tránh loop gọi API khi F5 tải lại trang
      if (prevId === undefined || prevId === nextId) return;

      if (!nextId) {
        clearPrivateCaches();
        void qc.invalidateQueries({ queryKey: ["public-resources"] });
      } else {
        void qc.invalidateQueries({ queryKey: ["my-resources"] });
        void qc.invalidateQueries({ queryKey: ["liked-ids"] });
        void qc.invalidateQueries({ queryKey: ["collections"] });
        void qc.invalidateQueries({ queryKey: ["public-resources"] });
      }
    },
    [clearPrivateCaches, qc],
  );

  const refreshUser = useCallback(async () => {
    const seq = ++seqRef.current;
    try {
      const current = await repo.getCurrentUser();
      if (seq === seqRef.current) {
        applyUser(current);
      }
    } catch {
      if (seq === seqRef.current) {
        applyUser(null);
      }
    }
  }, [applyUser]);

  useEffect(() => {
    let active = true;
    void refreshUser();

    const unsubscribe = repo.onAuthChange((next) => {
      if (!active) return;
      seqRef.current += 1;
      applyUser(next);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [applyUser, refreshUser]);

  const signOut = useCallback(async () => {
    seqRef.current += 1;
    await repo.signOut();
    lastUserIdRef.current = null;
    setUser(null);
    setLoading(false);
    clearPrivateCaches();
    await qc.invalidateQueries({ queryKey: ["public-resources"] });
  }, [clearPrivateCaches, qc]);

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
