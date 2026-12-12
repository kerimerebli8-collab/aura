from pathlib import Path
p = Path('/home/ubuntu/orbit-ai-workspace/client/src/pages/Home.tsx')
s = p.read_text()

s = s.replace('type { ChangeEvent, type CSSProperties, type KeyboardEvent }', 'type { ChangeEvent, type CSSProperties, type KeyboardEvent }') if False else s
# Add the fade preference to the appearance contract and defaults.
s = s.replace('  launchSound: boolean;\n};\nconst defaultAppearance:', '  launchSound: boolean;\n  fadeEdges: boolean;\n};\nconst defaultAppearance:')
s = s.replace('launchAnimationSpeed: "normal", launchSound: true };', 'launchAnimationSpeed: "normal", launchSound: true, fadeEdges: true };')
# Add code wrapping preference to each artifact card, defaulting to the previous behavior.
s = s.replace('  const [isFullscreen, setIsFullscreen] = useState(false);\n  const [isTesting, setIsTesting] = useState(false);', '  const [isFullscreen, setIsFullscreen] = useState(false);\n  const [wrapLines, setWrapLines] = useState(() => { try { return window.localStorage.getItem("orbit-code-wrap") !== "false"; } catch { return true; } });\n  const [isTesting, setIsTesting] = useState(false);', 1)
s = s.replace('  const runCodeTests = () => {', '  const toggleWrapLines = () => { setWrapLines((value) => { const next = !value; window.localStorage.setItem("orbit-code-wrap", String(next)); return next; }); };\n  const runCodeTests = () => {', 1)
# Add the wrap toggle beside preview/fullscreen controls.
old = '<div className="mb-2 flex items-center justify-between"><span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Canlı redaktor + preview</span><div className="flex gap-1"><button type="button" onClick={previewInTab}'
new = '<div className="mb-2 flex items-center justify-between"><span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Canlı redaktor + preview</span><div className="flex flex-wrap justify-end gap-1"><button type="button" onClick={toggleWrapLines} className={`rounded-md px-2 py-1 text-[10px] ${wrapLines ? "bg-violet-400/15 text-violet-200" : "text-zinc-400"}`} title="Uzun kod sətirlərini avtomatik sarı"><span className="mr-1">↩</span>{wrapLines ? "Sətirləri sar" : "Sətirləri aç"}</button><button type="button" onClick={previewInTab}'
if old not in s: raise SystemExit('preview controls anchor not found')
s = s.replace(old, new, 1)
# Let the artifact editor visibly reflect the chosen wrapping mode.
s = s.replace('className="min-h-64 w-full resize-y rounded-xl border border-white/[0.1] bg-[#151820] p-3 font-mono text-xs leading-5 text-sky-100 outline-none focus:border-violet-300/50" /><iframe title="Canlı kod önizləməsi"', 'className={`min-h-64 w-full resize-y rounded-xl border border-white/[0.1] bg-[#151820] p-3 font-mono text-xs leading-5 text-sky-100 outline-none focus:border-violet-300/50 ${wrapLines ? "code-wrap" : "code-nowrap"}`} /><iframe title="Canlı kod önizləməsi"', 1)
# Root class gets the user-controlled fade preference.
s = s.replace('className={`orbit-shell ${resolvedTheme === "light" ? "orbit-shell-light" : ""} flex h-dvh', 'className={`orbit-shell ${resolvedTheme === "light" ? "orbit-shell-light" : ""} ${appearance.fadeEdges ? "fade-edges" : ""} flex h-dvh', 1)
# Add touch swipe refs and handlers near existing feed refs.
s = s.replace('  const feedRef = useRef<HTMLDivElement>(null);\n  const streamTimerRef', '  const feedRef = useRef<HTMLDivElement>(null);\n  const touchStartXRef = useRef<number | null>(null);\n  const streamTimerRef', 1)
anchor = '  function handleFeedScroll() {\n'
insert = '''  function handleTouchStart(event: ReactTouchEvent<HTMLDivElement>) {\n    touchStartXRef.current = event.touches[0]?.clientX ?? null;\n  }\n  function handleTouchEnd(event: ReactTouchEvent<HTMLDivElement>) {\n    const startX = touchStartXRef.current;\n    const endX = event.changedTouches[0]?.clientX;\n    touchStartXRef.current = null;\n    if (startX == null || endX == null || window.innerWidth >= 1024) return;\n    const deltaX = endX - startX;\n    if (Math.abs(deltaX) < 64) return;\n    if (deltaX > 0 && startX < 48 && !mobileSidebarOpen) setMobileSidebarOpen(true);\n    if (deltaX < 0 && mobileSidebarOpen) setMobileSidebarOpen(false);\n  }\n'''
if anchor not in s: raise SystemExit('feed handler anchor not found')
s = s.replace(anchor, insert + anchor, 1)
# Add handlers to the shell.
s = s.replace('<div style={appearanceStyle} className={`orbit-shell', '<div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} style={appearanceStyle} className={`orbit-shell', 1)
# Add the appearance toggle next to compact view.
old = '<SettingsToggle label="Kompakt görünüş" description="Söhbət aralıqlarını azalt." enabled={compactMode} onChange={() => setCompactMode((value) => !value)} />'
new = '<SettingsToggle label="Kompakt görünüş" description="Söhbət aralıqlarını azalt." enabled={compactMode} onChange={() => setCompactMode((value) => !value)} /><SettingsToggle label="Scroll kənar fade effekti" description="Kaydırılabilir alanların üst ve alt kenarlarında hafif solma göster." enabled={appearance.fadeEdges} onChange={() => setAppearance((current) => ({ ...current, fadeEdges: !current.fadeEdges }))} />'
if old not in s: raise SystemExit('appearance toggle anchor not found')
s = s.replace(old, new, 1)
# Ensure reset explicitly restores fade.
s = s.replace('setAppearance(defaultAppearance); setSidebarCollapsed(false);', 'setAppearance(defaultAppearance); setSidebarCollapsed(false);', 1)
p.write_text(s)
