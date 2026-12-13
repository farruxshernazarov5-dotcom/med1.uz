import { describe, expect, it } from "vitest";
import { homeSymptomDraft, reelProfilePath } from "@/lib/homeEngagement";

describe("home engagement rules", () => {
  it("keeps a symptom draft editable and bounded, without inventing one", () => {
    expect(homeSymptomDraft({ homeSymptomDraft: "  Isitma. Kechadan beri  " })).toBe("Isitma. Kechadan beri");
    expect(homeSymptomDraft(null)).toBe("");
    expect(homeSymptomDraft({ homeSymptomDraft: 42 })).toBe("");
    expect(homeSymptomDraft({ homeSymptomDraft: "a".repeat(1200) })).toHaveLength(1000);
  });
  it("only links a material to its real supported profile", () => {
    const id = "11111111-2222-3333-4444-555555555555";
    expect(reelProfilePath("doctor", id)).toBe(`/doctors/${id}`);
    expect(reelProfilePath("clinic", id)).toBe(`/clinics/${id}`);
    expect(reelProfilePath("doctor_ext", id)).toBeNull();
    expect(reelProfilePath("doctor", null)).toBeNull();
    expect(reelProfilePath("doctor", "https://example.com")).toBeNull();
  });
});