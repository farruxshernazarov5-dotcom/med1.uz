import { describe, expect, it, vi } from "vitest";
import { createInterruptionController } from "./interruptionSecurity";

describe("phone/video call interruption security", () => {
  it("pauses once and automatically resumes the preserved screen once", () => {
    const pause = vi.fn();
    const resume = vi.fn();
    const controller = createInterruptionController(pause, resume);
    controller.pause();
    controller.pause();
    expect(pause).toHaveBeenCalledTimes(1);
    expect(resume).not.toHaveBeenCalled();
    controller.resume();
    controller.resume();
    expect(resume).toHaveBeenCalledTimes(1);
  });

  it("supports a later independent interruption", () => {
    const pause = vi.fn();
    const resume = vi.fn();
    const controller = createInterruptionController(pause, resume);
    controller.pause(); controller.resume(); controller.pause(); controller.resume();
    expect(pause).toHaveBeenCalledTimes(2);
    expect(resume).toHaveBeenCalledTimes(2);
  });
});
