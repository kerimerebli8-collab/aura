import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UIMessage } from "ai";

import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_MODEL } from "@/lib/models";

export type ChatRow = {
  id: string;
  user_id: string;
  folder_id: string | null;
  title: string;
  model: string;
  system_role: string;
  pinned: boolean;
  favorite: boolean;
  created_at: string;
  updated_at: string;
};

export type FolderRow = { id: string; name: string; created_at: string };

export type SettingsRow = {
  user_id: string;
  theme: string;
  compact_mode: boolean;
  sound_effects: boolean;
  temperature: number;
  top_p: number;
  max_tokens: number;
  custom_instructions: string;
};

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ["profile", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, email, full_name, avatar_url, plan")
        .eq("id", userId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useChats(userId: string | undefined) {
  return useQuery({
    queryKey: ["chats", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chats")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ChatRow[];
    },
  });
}

export function useFolders(userId: string | undefined) {
  return useQuery({
    queryKey: ["folders", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("folders")
        .select("id, name, created_at")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as FolderRow[];
    },
  });
}

export function useSettings(userId: string | undefined) {
  return useQuery({
    queryKey: ["settings", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_settings")
        .select("*")
        .eq("user_id", userId!)
        .maybeSingle();
      if (error) throw error;
      if (data) return data as SettingsRow;
      const { data: created, error: insertError } = await supabase
        .from("user_settings")
        .insert({ user_id: userId! })
        .select("*")
        .single();
      if (insertError) throw insertError;
      return created as SettingsRow;
    },
  });
}

export function useUpdateSettings(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<Omit<SettingsRow, "user_id">>) => {
      const { data, error } = await supabase
        .from("user_settings")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("user_id", userId!)
        .select("*")
        .single();
      if (error) throw error;
      return data as SettingsRow;
    },
    onSuccess: (data) => queryClient.setQueryData(["settings", userId], data),
  });
}

export function useChatMessages(chatId: string | undefined) {
  return useQuery({
    queryKey: ["messages", chatId],
    enabled: Boolean(chatId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, client_id, role, parts, model, created_at")
        .eq("chat_id", chatId!)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.client_id ?? row.id,
        role: row.role as UIMessage["role"],
        parts: (row.parts ?? []) as UIMessage["parts"],
        metadata: { createdAt: row.created_at },
      })) as UIMessage[];
    },
  });
}

export function useCreateChat(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input?: { folderId?: string | null; model?: string; systemRole?: string }) => {
      const { data, error } = await supabase
        .from("chats")
        .insert({
          user_id: userId!,
          folder_id: input?.folderId ?? null,
          model: input?.model ?? DEFAULT_MODEL,
          system_role: input?.systemRole ?? "default",
        })
        .select("*")
        .single();
      if (error) throw error;
      return data as ChatRow;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["chats", userId] }),
  });
}

export function useUpdateChat(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<ChatRow> }) => {
      const { error } = await supabase.from("chats").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["chats", userId] }),
  });
}

export function useDeleteChat(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("chats").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["chats", userId] }),
  });
}

export function useClearChatMessages(chatId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("messages").delete().eq("chat_id", chatId!);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["messages", chatId] }),
  });
}

export function useCreateFolder(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await supabase
        .from("folders")
        .insert({ user_id: userId!, name })
        .select("id, name, created_at")
        .single();
      if (error) throw error;
      return data as FolderRow;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["folders", userId] }),
  });
}

export function useDeleteFolder(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("folders").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["folders", userId] });
      queryClient.invalidateQueries({ queryKey: ["chats", userId] });
    },
  });
}

/** Chat ids whose message text matches the search term. */
export function useMessageSearch(term: string) {
  const trimmed = term.trim();
  return useQuery({
    queryKey: ["message-search", trimmed.toLowerCase()],
    enabled: trimmed.length >= 3,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("chat_id, parts")
        .order("created_at", { ascending: false })
        .limit(600);
      if (error) throw error;
      const needle = trimmed.toLowerCase();
      const matches = new Set<string>();
      for (const row of data ?? []) {
        if (JSON.stringify(row.parts ?? "").toLowerCase().includes(needle)) {
          matches.add(row.chat_id);
        }
      }
      return matches;
    },
  });
}

export async function exportAllChats() {
  const [{ data: chats }, { data: messages }] = await Promise.all([
    supabase.from("chats").select("*"),
    supabase.from("messages").select("*"),
  ]);
  return { exportedAt: new Date().toISOString(), chats: chats ?? [], messages: messages ?? [] };
}

export async function deleteAllChats() {
  const { error } = await supabase.from("chats").delete().not("id", "is", null);
  if (error) throw error;
}
