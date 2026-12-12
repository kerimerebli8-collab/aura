import { describe, expect, it } from "vitest";

describe("ElevenLabs credentials", () => {
  it("accepts the configured API key", async () => {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    expect(apiKey, "ELEVENLABS_API_KEY must be configured").toBeTruthy();
    const response = await fetch("https://api.elevenlabs.io/v1/user", {
      headers: { "xi-api-key": apiKey as string },
    });
    expect(response.ok, `ElevenLabs returned ${response.status}`).toBe(true);
  }, 20_000);
});
