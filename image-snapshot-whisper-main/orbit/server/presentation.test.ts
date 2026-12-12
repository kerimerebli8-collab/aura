import { describe, expect, it } from "vitest";
import { buildPresentationSlides } from "../client/src/lib/presentation";

describe("buildPresentationSlides", () => {
  it("turns Markdown headings and bullets into slides", () => {
    const slides = buildPresentationSlides("## Giriş\nMəqsəd\n- Birinci maddə\n- İkinci maddə\n\n## Nəticə\nYekun");
    expect(slides).toHaveLength(2);
    expect(slides[0]).toMatchObject({ title: "Giriş", subtitle: "Məqsəd", bullets: ["Birinci maddə", "İkinci maddə"] });
    expect(slides[1].title).toBe("Nəticə");
  });

  it("removes code blocks and keeps plain text fallback usable", () => {
    const slides = buildPresentationSlides("Mövzu haqqında qısa mətn.\n\n```tsx\nconst hidden = true;\n```");
    expect(slides).toHaveLength(1);
    expect(JSON.stringify(slides)).not.toContain("hidden");
  });

  it("returns an empty list for empty content", () => {
    expect(buildPresentationSlides("   ")).toEqual([]);
  });
});
