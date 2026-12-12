import { Link, useNavigate } from "@tanstack/react-router";
import { isAfter, subDays } from "date-fns";
import {
  ChevronDown,
  FileJson,
  FileText,
  FolderPlus,
  Folder as FolderIcon,
  LogOut,
  MoreHorizontal,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings,
  Star,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { BrandLockup } from "@/components/nexa/brand";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { supabase } from "@/integrations/supabase/client";
import {
  useChats,
  useCreateFolder,
  useDeleteChat,
  useDeleteFolder,
  useFolders,
  useMessageSearch,
  useProfile,
  useUpdateChat,
  type ChatRow,
} from "@/lib/chat-data";
import { cn } from "@/lib/utils";

const GROUPS = ["Today", "Yesterday", "Previous 7 Days", "Previous 30 Days", "Older"] as const;

function groupFor(date: Date) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (isAfter(date, startOfToday)) return "Today";
  if (isAfter(date, subDays(startOfToday, 1))) return "Yesterday";
  if (isAfter(date, subDays(startOfToday, 7))) return "Previous 7 Days";
  if (isAfter(date, subDays(startOfToday, 30))) return "Previous 30 Days";
  return "Older";
}

async function fetchChatExport(chat: ChatRow) {
  const { data } = await supabase
    .from("messages")
    .select("role, parts, created_at, model")
    .eq("chat_id", chat.id)
    .order("created_at", { ascending: true });
  return { chat, messages: data ?? [] };
}

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function ChatSidebar({
  activeChatId,
  onNewChat,
  onOpenSettings,
  onNavigate,
}: {
  activeChatId?: string;
  onNewChat: () => void;
  onOpenSettings: () => void;
  onNavigate?: () => void;
}) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const profile = useProfile(user?.id);
  const chatsQuery = useChats(user?.id);
  const foldersQuery = useFolders(user?.id);
  const updateChat = useUpdateChat(user?.id);
  const deleteChat = useDeleteChat(user?.id);
  const createFolder = useCreateFolder(user?.id);
  const deleteFolder = useDeleteFolder(user?.id);

  const [search, setSearch] = useState("");
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});
  const contentMatches = useMessageSearch(search);

  const chats = chatsQuery.data ?? [];
  const folders = foldersQuery.data ?? [];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return chats;
    return chats.filter(
      (chat) =>
        chat.title.toLowerCase().includes(term) ||
        (contentMatches.data?.has(chat.id) ?? false),
    );
  }, [chats, search, contentMatches.data]);

  const pinned = filtered.filter((chat) => chat.pinned);
  const loose = filtered.filter((chat) => !chat.pinned && !chat.folder_id);

  const grouped = useMemo(() => {
    const map = new Map<string, ChatRow[]>();
    for (const chat of loose) {
      const key = groupFor(new Date(chat.updated_at));
      map.set(key, [...(map.get(key) ?? []), chat]);
    }
    return map;
  }, [loose]);

  const rename = async (chat: ChatRow) => {
    const title = window.prompt("Rename conversation", chat.title);
    if (!title?.trim()) return;
    await updateChat.mutateAsync({ id: chat.id, patch: { title: title.trim() } });
  };

  const remove = async (chat: ChatRow) => {
    await deleteChat.mutateAsync(chat.id);
    toast.success("Conversation deleted");
    if (chat.id === activeChatId) navigate({ to: "/" });
  };

  const exportChat = async (chat: ChatRow, format: "json" | "md") => {
    const data = await fetchChatExport(chat);
    const safe = chat.title.replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase();
    if (format === "json") {
      download(`${safe || "chat"}.json`, JSON.stringify(data, null, 2), "application/json");
      return;
    }
    const lines = [`# ${chat.title}`, ""];
    for (const message of data.messages) {
      const text = (Array.isArray(message.parts) ? message.parts : [])
        .map((part) =>
          part && typeof part === "object" && "text" in part ? String(part.text ?? "") : "",
        )
        .join("\n");
      lines.push(`## ${message.role === "user" ? "You" : "Nexa"}`, "", text, "");
    }
    download(`${safe || "chat"}.md`, lines.join("\n"), "text/markdown");
  };

  const ChatItem = ({ chat }: { chat: ChatRow }) => (
    <div
      className={cn(
        "group flex items-center gap-1 rounded-lg pr-1 transition-colors",
        chat.id === activeChatId ? "bg-sidebar-accent" : "hover:bg-sidebar-accent/60",
      )}
    >
      <Link
        to="/chat/$chatId"
        params={{ chatId: chat.id }}
        onClick={onNavigate}
        className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-sm"
      >
        {chat.pinned ? <Pin className="size-3 shrink-0 text-primary" /> : null}
        {chat.favorite ? <Star className="size-3 shrink-0 fill-primary text-primary" /> : null}
        <span className="truncate">{chat.title}</span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
            aria-label={`Actions for ${chat.title}`}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onClick={() => rename(chat)}>
            <Pencil className="size-4" /> Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              updateChat.mutate({ id: chat.id, patch: { pinned: !chat.pinned } })
            }
          >
            <Pin className="size-4" /> {chat.pinned ? "Unpin" : "Pin to top"}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              updateChat.mutate({ id: chat.id, patch: { favorite: !chat.favorite } })
            }
          >
            <Star className="size-4" /> {chat.favorite ? "Remove favourite" : "Favourite"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <FolderIcon className="size-4" /> Move to folder
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem
                onClick={() => updateChat.mutate({ id: chat.id, patch: { folder_id: null } })}
              >
                No folder
              </DropdownMenuItem>
              {folders.map((folder) => (
                <DropdownMenuItem
                  key={folder.id}
                  onClick={() =>
                    updateChat.mutate({ id: chat.id, patch: { folder_id: folder.id } })
                  }
                >
                  {folder.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem onClick={() => exportChat(chat, "json")}>
            <FileJson className="size-4" /> Export JSON
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => exportChat(chat, "md")}>
            <FileText className="size-4" /> Export Markdown
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => remove(chat)}>
            <Trash2 className="size-4" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center justify-between px-4 pt-4">
        <BrandLockup />
      </div>

      <div className="space-y-2 px-3 pt-4">
        <Button className="w-full justify-between" onClick={onNewChat}>
          <span className="flex items-center gap-2">
            <Plus className="size-4" /> New chat
          </span>
          <span className="rounded border border-primary-foreground/25 px-1.5 py-0.5 font-mono text-[10px] opacity-80">
            ⌘K
          </span>
        </Button>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search chats"
            className="h-9 pl-8"
          />
        </div>
      </div>

      <div className="scroll-slim mt-3 min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {pinned.length > 0 ? (
          <Section label="Pinned">
            {pinned.map((chat) => (
              <ChatItem key={chat.id} chat={chat} />
            ))}
          </Section>
        ) : null}

        <div>
          <div className="flex items-center justify-between px-1 pb-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Folders
            </p>
            <Button
              variant="ghost"
              size="icon"
              className="size-6"
              aria-label="New folder"
              onClick={async () => {
                const name = window.prompt("Folder name", "Work");
                if (!name?.trim()) return;
                await createFolder.mutateAsync(name.trim());
              }}
            >
              <FolderPlus className="size-4" />
            </Button>
          </div>
          {folders.length === 0 ? (
            <p className="px-1 text-xs text-muted-foreground">
              Group chats into Work, Coding, Personal…
            </p>
          ) : (
            <div className="space-y-1">
              {folders.map((folder) => {
                const items = filtered.filter(
                  (chat) => chat.folder_id === folder.id && !chat.pinned,
                );
                const isOpen = openFolders[folder.id] ?? true;
                return (
                  <div key={folder.id}>
                    <div className="group flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenFolders((previous) => ({ ...previous, [folder.id]: !isOpen }))
                        }
                        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm hover:bg-sidebar-accent/60"
                      >
                        <ChevronDown
                          className={cn("size-3.5 transition-transform", !isOpen && "-rotate-90")}
                        />
                        <FolderIcon className="size-3.5 text-muted-foreground" />
                        <span className="truncate">{folder.name}</span>
                        <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                          {items.length}
                        </span>
                      </button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6 opacity-0 group-hover:opacity-100"
                        aria-label={`Delete folder ${folder.name}`}
                        onClick={() => deleteFolder.mutate(folder.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                    {isOpen ? (
                      <div className="ml-3 space-y-0.5 border-l border-sidebar-border pl-1.5">
                        {items.map((chat) => (
                          <ChatItem key={chat.id} chat={chat} />
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {GROUPS.map((group) => {
          const items = grouped.get(group) ?? [];
          if (items.length === 0) return null;
          return (
            <Section key={group} label={group}>
              {items.map((chat) => (
                <ChatItem key={chat.id} chat={chat} />
              ))}
            </Section>
          );
        })}

        {chatsQuery.isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="h-9 animate-pulse rounded-lg bg-sidebar-accent/70" />
            ))}
          </div>
        ) : null}

        {!chatsQuery.isLoading && filtered.length === 0 ? (
          <p className="px-1 text-xs text-muted-foreground">
            {search ? "Nothing matched that search." : "No conversations yet."}
          </p>
        ) : null}
      </div>

      <div className="border-t border-sidebar-border p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-sidebar-accent"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {(profile.data?.full_name ?? user?.email ?? "?").slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  {profile.data?.full_name ?? user?.email?.split("@")[0]}
                </span>
                <span className="block truncate text-xs text-muted-foreground">{user?.email}</span>
              </span>
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                  profile.data?.plan === "pro"
                    ? "border-primary/50 bg-primary/15 text-primary"
                    : "border-border text-muted-foreground",
                )}
              >
                {profile.data?.plan === "pro" ? "Pro" : "Free"}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-60">
            <DropdownMenuLabel className="truncate">{user?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
              Theme
            </DropdownMenuLabel>
            {(["dark", "light", "system"] as const).map((option) => (
              <DropdownMenuItem key={option} onClick={() => setTheme(option)}>
                <span className={cn("capitalize", theme === option && "font-semibold text-primary")}>
                  {option}
                </span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onOpenSettings}>
              <Settings className="size-4" /> Settings
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={async () => {
                await signOut();
                navigate({ to: "/auth" });
              }}
            >
              <LogOut className="size-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}
