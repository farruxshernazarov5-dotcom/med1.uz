import { describe, it, expect } from "vitest";
import { csvCell } from "./csvSafe";
describe("csvCell", () => {
  it("neutralises formulas", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe(`"'=HYPERLINK(1)"`);
    expect(csvCell("@cmd")).toBe(`"'@cmd"`);
  });
  it("keeps negative numbers and escapes quotes", () => {
    expect(csvCell(-5)).toBe(`"-5"`);
    expect(csvCell('a"b')).toBe(`"a""b"`);
  });
});
