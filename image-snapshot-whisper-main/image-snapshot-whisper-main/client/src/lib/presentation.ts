export type PresentationSlide = { eyebrow: string; title: string; subtitle: string; bullets: string[] };

export function buildPresentationSlides(sourceContent: string): PresentationSlide[] {
  const cleaned = sourceContent.replace(/```[\s\S]*?```/g, "").trim();
  if (!cleaned) return [];
  const lines = cleaned.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const sections: Array<{ title: string; lines: string[] }> = [];
  let current: { title: string; lines: string[] } | null = null;
  for (const line of lines) {
    const heading = line.match(/^#{1,3}\s+(.+)$/);
    if (heading) {
      current = { title: heading[1].replace(/[*_`]/g, ""), lines: [] };
      sections.push(current);
    } else if (current) current.lines.push(line);
  }
  if (sections.length === 0) {
    const chunks = cleaned.split(/\n\s*\n/).map((chunk) => chunk.replace(/[*_`]/g, "").replace(/\s+/g, " ").trim()).filter(Boolean);
    const title = chunks[0]?.slice(0, 72) || "ORBİT təqdimatı";
    const contentChunks = chunks.length > 1 ? chunks.slice(1, 7) : chunks.slice(0, 1);
    return contentChunks.map((chunk, index) => ({ eyebrow: index === 0 ? "TƏQDİMAT" : `${index} / MƏZMUN`, title: chunk.split(/[.!?]/)[0].slice(0, 72) || title, subtitle: chunk.slice(0, 180), bullets: [] }));
  }
  return sections.slice(0, 7).map((section, index) => ({
    eyebrow: index === 0 ? "TƏQDİMAT" : `${index} / SLAYD`,
    title: section.title.slice(0, 72),
    subtitle: section.lines.find((line) => !/^[-*•]\s+/.test(line))?.replace(/[*_`]/g, "").slice(0, 180) || "ORBİT tərəfindən hazırlanmış məzmun",
    bullets: section.lines.filter((line) => /^[-*•]\s+/.test(line)).map((line) => line.replace(/^[-*•]\s+/, "")).slice(0, 4),
  }));
}
