import { afterEach, describe, expect, it, vi } from "vitest";
import { testAiProvider } from "../client/src/lib/aiProviders";

describe("testAiProvider", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns false for an invalid Gemini key instead of throwing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { message: "invalid key" } }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(
      testAiProvider({ provider: "gemini", apiKey: "invalid-key" }),
    ).resolves.toBe(false);
  });

  it("uses the Gemini Interactions API and accepts output_text", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ output_text: "API bağlantısı işləyir" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      testAiProvider({ provider: "gemini", apiKey: "AIza-test" }),
    ).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledWith(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "x-goog-api-key": "AIza-test",
        }),
      }),
    );
  });
});
