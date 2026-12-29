import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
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

  const refreshUser = useCallback(async () => {
    try {
      const current = await repo.getCurrentUser();
      setUser(current);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
    return repo.onAuthChange((next) => {
      setUser(next);
      setLoading(false);
      // Làm mới dữ liệu liên quan người dùng (kho cá nhân, lượt thích, bộ sưu tập)
      void qc.invalidateQueries({ queryKey: ["my-resources"] });
      void qc.invalidateQueries({ queryKey: ["liked-ids"] });
      void qc.invalidateQueries({ queryKey: ["collections"] });
      void qc.invalidateQueries({ queryKey: ["public-resources"] });
    });
  }, [qc, refreshUser]);

  const signOut = useCallback(async () => {
    await repo.signOut();
    setUser(null);
    qc.removeQueries({ queryKey: ["my-resources"] });
    qc.removeQueries({ queryKey: ["collections"] });
    qc.removeQueries({ queryKey: ["liked-ids"] });
    await qc.invalidateQueries({ queryKey: ["public-resources"] });
  }, [qc]);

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
