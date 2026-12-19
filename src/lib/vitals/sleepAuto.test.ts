import { describe, expect, it } from "vitest";
import { sleepAutoState } from "./sleepScore";

describe("sleepAutoState", () => {
  const ok = { pluginLoaded: true, status: "available", granted: ["steps", "sleep"] };
  it("is ready only when the sleep permission is granted", () => {
    expect(sleepAutoState(ok)).toBe("ready");
    expect(sleepAutoState({ ...ok, granted: ["steps", "calories"] })).toBe("no_permission");
  });
  it("explains why import cannot run", () => {
    expect(sleepAutoState({ pluginLoaded: false, status: "unsupported", granted: [], detail: "web" })).toBe("web");
    expect(sleepAutoState({ ...ok, status: "not_installed" })).toBe("not_installed");
    expect(sleepAutoState({ pluginLoaded: false, status: "unsupported", granted: [] })).toBe("error");
  });
});
