import { describe, expect, it } from "vitest";
import { connectorCatalog } from "../client/src/data/connectorCatalog";

describe("connector catalog", () => {
  it("contains the full catalog without exposing credentials", () => {
    expect(connectorCatalog).toHaveLength(420);
    expect(connectorCatalog.filter((item) => item.uid.startsWith("orbit-ms365-"))).toHaveLength(10);
    expect(connectorCatalog.filter((item) => item.uid.startsWith("orbit-platform-"))).toHaveLength(10);
    expect(connectorCatalog.every((item) => !("apiKey" in item) && !("token" in item))).toBe(true);
  });

  it("preserves the three currently enabled connector statuses", () => {
    const enabled = connectorCatalog.filter((item) => item.enabled).map((item) => item.name).sort();
    expect(enabled).toEqual(["ElevenLabs", "Higgsfield", "Meta Ads Manager"].sort());
  });
});
