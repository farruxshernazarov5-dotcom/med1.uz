import { describe, expect, it } from "vitest";
import { beginExternalFlow, consumeExternalFlow, hasUnsavedInput, shouldReturnHome } from "./resumeHome";

const base = { path: "/mobile-profile", awayMs: 60_000, busy: false, editing: false, explicitNavigation: false };

describe("opening Home when the app is entered again", () => {
  it("opens Home after the app was left on another screen", () => {
    expect(shouldReturnHome(base)).toBe(true);
    expect(shouldReturnHome({ ...base, path: "/ai-orchestrator" })).toBe(true);
  });

  it("keeps the screen for a notification or deep link destination", () => {
    expect(shouldReturnHome({ ...base, explicitNavigation: true })).toBe(false);
  });

  it("keeps the screen during payment, sign-in, camera and unsent input", () => {
    expect(shouldReturnHome({ ...base, busy: true })).toBe(false);
    expect(shouldReturnHome({ ...base, editing: true })).toBe(false);
    expect(shouldReturnHome({ ...base, path: "/auth" })).toBe(false);
    expect(shouldReturnHome({ ...base, path: "/click/profile" })).toBe(false);
  });

  it("keeps the screen for a glance at another app shorter than 20 seconds", () => {
    expect(shouldReturnHome({ ...base, awayMs: 19_000 })).toBe(false);
    expect(shouldReturnHome({ ...base, awayMs: 20_000 })).toBe(true);
  });

  it("counts an app-started external flow once", () => {
    beginExternalFlow();
    expect(consumeExternalFlow()).toBe(true);
    expect(consumeExternalFlow()).toBe(false);
  });

  it("detects unsent text but ignores search boxes", () => {
    document.body.innerHTML = '<input type="search" /><textarea></textarea>';
    const search = document.querySelector("input")!; search.value = "bosh og‘rig‘i"; search.focus();
    expect(hasUnsavedInput()).toBe(false);
    document.querySelector("textarea")!.value = "Shikoyatim...";
    expect(hasUnsavedInput()).toBe(true);
    document.body.innerHTML = "";
  });
});
