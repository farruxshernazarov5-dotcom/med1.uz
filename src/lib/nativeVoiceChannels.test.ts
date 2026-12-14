import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { pushVoiceChannelId } from "./nativePush";
import { VOICE_OPTIONS } from "./voiceNotify";

describe("closed-app spoken notification channels", () => {
  it("has a packaged MP3 and matching v2 channel for every selectable voice and spoken kind", () => {
    for (const voice of VOICE_OPTIONS) for (const kind of ["message", "transfer", "wallet", "ai", "coin"]) {
      expect(pushVoiceChannelId(voice.id, kind)).toBe(`medall_voice_v2_${voice.id}_${kind}`);
      expect(existsSync(`resources/android/raw/medall_${voice.id}_${kind}.mp3`)).toBe(true);
    }
  });

  it("uses the same v2 channel naming in the server push payload", () => {
    const source = readFileSync("supabase/functions/emedinfo-bot/index.ts", "utf8");
    expect(source).toContain("channel_id: `medall_voice_v2_${v}_${kind}`");
  });
});
