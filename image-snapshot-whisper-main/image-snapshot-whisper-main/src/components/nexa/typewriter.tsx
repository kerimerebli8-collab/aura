export function TypewriterLoader({ label = "Düşünürəm…" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex items-center gap-4 py-2">
      <div className="typewriter scale-75 origin-left">
        <div className="slide"><i></i></div>
        <div className="paper"></div>
        <div className="keyboard"></div>
      </div>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
  );
}
