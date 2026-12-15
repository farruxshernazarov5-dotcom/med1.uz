import { describe, expect, it, vi } from "vitest";
import { createInterruptionController, isForeignCall } from "./interruptionSecurity";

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

describe("which calls lock the app", () => {
  const free = { ownMic: false, ownCall: false };
  it("locks while the phone rings or a phone call is active", () => {
    expect(isForeignCall("ringing", free)).toBe(true);
    expect(isForeignCall("call", free)).toBe(true);
    expect(isForeignCall("call", { ownMic: true, ownCall: true })).toBe(true);
  });
  it("locks for a video/internet call from another app", () => {
    expect(isForeignCall("voip", free)).toBe(true);
  });
  it("stays open for the app's own microphone and Med1 video visit", () => {
    expect(isForeignCall("voip", { ownMic: true, ownCall: false })).toBe(false);
    expect(isForeignCall("voip", { ownMic: false, ownCall: true })).toBe(false);
  });
  it("stays open when there is no call", () => {
    expect(isForeignCall("idle", free)).toBe(false);
  });
});
