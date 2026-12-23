import { describe, expect, it } from "vitest";
import { legalRequestError } from "./legalRequests";

describe("legal request form", () => {
  it("accepts a named requester with a contact and a 10+ character demand", () => {
    expect(legalRequestError("Dadaeva G.", "+998901234567", "Profilimni olib tashlang")).toBe("");
  });
  it("rejects a missing name, a too-short contact and a demand under 10 characters", () => {
    expect(legalRequestError(" ", "+998901234567", "Profilimni olib tashlang")).not.toBe("");
    expect(legalRequestError("Dadaeva G.", "998", "Profilimni olib tashlang")).not.toBe("");
    expect(legalRequestError("Dadaeva G.", "+998901234567", "o‘chir")).not.toBe("");
    expect(legalRequestError("Dadaeva G.", "+998901234567", "a".repeat(2001))).not.toBe("");
  });
});
