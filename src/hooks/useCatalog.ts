import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { repo } from "@/repositories";
import { useAuth } from "@/contexts/AuthContext";
import type { Resource } from "@/types";

export function usePublicResources() {
  return useQuery({
    queryKey: ["public-resources"],
    queryFn: () => repo.listPublicResources(),
    staleTime: 30_000,
  });
}

export function useMyResources() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-resources", user?.id],
    queryFn: () => repo.listMyResources(),
    enabled: Boolean(user),
    staleTime: 15_000,
  });
}

export function useLikedIds() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["liked-ids", user?.id],
    queryFn: () => repo.listLikedIds(),
    enabled: Boolean(user),
    staleTime: 15_000,
  });
}

export function useCollections() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["collections", user?.id],
    queryFn: () => repo.listCollections(),
    enabled: Boolean(user),
    staleTime: 15_000,
  });
}

export function useToggleLike(onRequireAuth?: () => void) {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (resourceId: string) => {
      if (!user) {
        onRequireAuth?.();
        throw new Error("AUTH_REQUIRED");
      }
      return repo.toggleLike(resourceId);
    },
    onSuccess: (result, resourceId) => {
      const updateList = (old: Resource[] | undefined) =>
        old?.map((r) => (r.id === resourceId ? { ...r, likes_count: result.likes_count } : r));
      qc.setQueryData<Resource[]>(["public-resources"], updateList);
      qc.setQueryData<Resource[]>(["my-resources", user?.id], updateList);
      qc.setQueryData<string[]>(["liked-ids", user?.id], (old) => {
        const set = new Set(old ?? []);
        if (result.liked) set.add(resourceId);
        else set.delete(resourceId);
        return [...set];
      });
    },
    onError: (err) => {
      if (err instanceof Error && err.message === "AUTH_REQUIRED") return;
      toast.error(err instanceof Error ? err.message : "Không thể cập nhật lượt thích.");
    },
  });
}
