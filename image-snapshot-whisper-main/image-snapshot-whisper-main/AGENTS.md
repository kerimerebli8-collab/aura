<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Chat streams via POST /api/chat (useChat + DefaultChatTransport with Supabase bearer); each conversation lives at /chat/$chatId — keeps model calls server-side and threads reloadable.
- Interactive work uses schema-defined client tools with question and workspace dialogs; persist tool results into the original assistant message before model continuation so completed work reloads consistently.
- Task/time execution stays in the work window and timers use an absolute end timestamp; no external execution or background notification is implied.
- Unfinished window drafts are versioned browser storage scoped to user, chat, and tool call; finalized tool output remains authoritative, and restored timers resume paused to avoid implying background execution.
- Answers must arrive as fast as possible: keep the model's reasoning budget at the lowest setting that still produces correct tool calls, batch per-turn database writes into one parallel round trip before the model call, and meet latency goals through request design rather than switching models.
