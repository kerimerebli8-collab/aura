import { describe, expect, it, vi } from "vitest";
import type { InvokeResult } from "./_core/llm";
import { invokeWithFallback } from "./routers";

const completion = (model: string, content = "fallback response"): InvokeResult => ({
  id: `test-${model}`,
  created: 0,
  model,
  choices: [{
    index: 0,
    message: { role: "assistant", content },
    finish_reason: "stop",
  }],
});

const params = {
  messages: [{ role: "user" as const, content: "Say hello" }],
};

describe("AI model fallback", () => {
  it("returns the primary model response without invoking fallbacks", async () => {
    const invoker = vi.fn(async ({ model }: { model?: string }) => completion(model ?? "unknown", "primary"));

    const result = await invokeWithFallback("gpt-5", params, invoker);

    expect(result.usedModel).toBe("gpt-5");
    expect(result.fallbackUsed).toBe(false);
    expect(result.completion.choices[0]?.message.content).toBe("primary");
    expect(invoker).toHaveBeenCalledTimes(1);
  });

  it("tries gpt-5-mini and then succeeds after the primary model fails", async () => {
    const invoker = vi.fn(async ({ model }: { model?: string }) => {
      if (model === "gpt-5") throw new Error("primary unavailable");
      return completion(model ?? "unknown");
    });

    const result = await invokeWithFallback("gpt-5", params, invoker);

    expect(invoker.mock.calls.map(([call]) => call.model)).toEqual(["gpt-5", "gpt-5-mini"]);
    expect(result.usedModel).toBe("gpt-5-mini");
    expect(result.fallbackUsed).toBe(true);
  });

  it("continues through the second fallback and reports all failures", async () => {
    const invoker = vi.fn(async ({ model }: { model?: string }) => {
      throw new Error(`${model} unavailable`);
    });

    await expect(invokeWithFallback("gpt-5", params, invoker)).rejects.toThrow(
      "All AI models failed: gpt-5: gpt-5 unavailable | gpt-5-mini: gpt-5-mini unavailable | gpt-5-nano: gpt-5-nano unavailable",
    );
    expect(invoker.mock.calls.map(([call]) => call.model)).toEqual(["gpt-5", "gpt-5-mini", "gpt-5-nano"]);
  });
});
