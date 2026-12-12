import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { BrandMark } from "@/components/nexa/brand";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_MODEL } from "@/lib/models";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nexa — AI chat assistant" },
      { name: "description", content: "Chat with leading AI models, with saved history and folders." },
      { property: "og:title", content: "Nexa — AI chat assistant" },
      { property: "og:description", content: "Chat with leading AI models, with saved history and folders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const started = useRef(false);

  useEffect(() => {
    if (!user || started.current) return;
    started.current = true;
    (async () => {
      // Reuse an empty "New chat" if one exists, otherwise create one.
      const { data: existing } = await supabase
        .from("chats").select("id").eq("user_id", user.id).eq("title", "New chat")
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      let id = existing?.id;
      if (!id) {
        const { data, error } = await supabase
          .from("chats").insert({ user_id: user.id, model: DEFAULT_MODEL, system_role: "default" })
          .select("id").single();
        if (error) { started.current = false; return; }
        id = data.id;
      }
      navigate({ to: "/chat/$chatId", params: { chatId: id }, replace: true });
    })();
  }, [user, navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center text-foreground">
      <BrandMark />
      <h1 className="font-display text-3xl font-semibold">How can I help you today?</h1>
      {!loading && !user && (
        <Link to="/auth" className="text-primary underline">Sign in to start chatting</Link>
      )}
    </div>
  );
}
