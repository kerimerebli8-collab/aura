import { describe, expect, it } from "vitest";
import { missingAnswers, secondsRemaining, workspaceIssue, type WorkspaceInput } from "./workspace";

const base: WorkspaceInput = { kind: "task", title: "Plan", description: "", content: "", steps: ["Prepare"], durationSeconds: null, timezone: null };
describe("AURA required-information rules", () => {
  it("requires every missing answer before proceeding to the work window", () => {
    expect(missingAnswers({ title: "Details", description: "", questions: [{ id: "goal", label: "Goal", options: [] }, { id: "duration", label: "Duration", options: [] }] }, { goal: "Study", duration: " " })).toEqual(["duration"]);
  });
  it("does not start a timer when duration was not supplied", () => {
    expect(workspaceIssue({ ...base, kind: "timer" })).not.toBeNull();
    expect(workspaceIssue({ ...base, kind: "timer", durationSeconds: 60 })).toBeNull();
  });
  it("requires a real timezone for a clock", () => {
    expect(workspaceIssue({ ...base, kind: "clock" })).not.toBeNull();
    expect(workspaceIssue({ ...base, kind: "clock", timezone: "Asia/Baku" })).toBeNull();
    expect(workspaceIssue({ ...base, kind: "clock", timezone: "invented" })).not.toBeNull();
  });
  it("counts down to zero without going negative", () => {
    expect(secondsRemaining(61000, 1000)).toBe(60);
    expect(secondsRemaining(61000, 62000)).toBe(0);
  });
});