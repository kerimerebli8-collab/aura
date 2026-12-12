import { describe, expect, it } from "vitest";
import { restoreWindowDraft, windowDraftKey, type WindowDraft } from "./window-draft";

const draft: WindowDraft = { version: 1, input: "long-task", answers: { goal: "Səfər", days: "10" }, checked: [0, 8, 19], remaining: 42, started: true, scrollTop: 920 };
describe("window continuity", () => {
  it("restores every answer from a multi-question draft", () => {
    expect(restoreWindowDraft(JSON.stringify(draft), "long-task")?.answers).toEqual({ goal: "Səfər", days: "10" });
  });
  it("restores partial progress in a long task", () => {
    expect(restoreWindowDraft(JSON.stringify(draft), "long-task")?.checked).toEqual([0, 8, 19]);
  });
  it("retains remaining timer time without advancing it during absence", () => {
    expect(restoreWindowDraft(JSON.stringify(draft), "long-task")?.remaining).toBe(42);
  });
  it("restores the reading position", () => {
    expect(restoreWindowDraft(JSON.stringify(draft), "long-task")?.scrollTop).toBe(920);
  });
  it("isolates accounts, chats, and windows", () => {
    const key = windowDraftKey("user1", "chat1", "tool1");
    expect(key).not.toBe(windowDraftKey("user2", "chat1", "tool1"));
    expect(key).not.toBe(windowDraftKey("user1", "chat2", "tool1"));
    expect(key).not.toBe(windowDraftKey("user1", "chat1", "tool2"));
  });
  it("rejects corrupt, obsolete, and different-input drafts", () => {
    expect(restoreWindowDraft("broken", "long-task")).toBeNull();
    expect(restoreWindowDraft(JSON.stringify({ ...draft, version: 2 }), "long-task")).toBeNull();
    expect(restoreWindowDraft(JSON.stringify(draft), "another-task")).toBeNull();
  });
});