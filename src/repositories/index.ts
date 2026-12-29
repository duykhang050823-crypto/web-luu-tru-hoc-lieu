import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { LocalRepository } from "@/repositories/localRepository";
import { SupabaseRepository } from "@/repositories/supabaseRepository";
import type { Repository } from "@/repositories/types";

export const repo: Repository =
  isSupabaseConfigured && supabase ? new SupabaseRepository(supabase) : new LocalRepository();

export const isDemoMode = repo.mode === "local";
export * from "@/repositories/types";
