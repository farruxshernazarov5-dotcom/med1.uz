import { describe, it, expect } from "vitest";
import { NASIYA_SANDBOX_URL, NASIYA_TEST_PHONE, eligibleNasiyaBuyer, extractProviderError, nasiyaWebview, sandboxExtOrderId, sandboxProduct, sandboxTariff } from "../../supabase/functions/_shared/nasiya-sandbox";

describe("Nasiya sandbox restrictions", () => {
  it("uses only the supplied test server", () => expect(NASIYA_SANDBOX_URL).toBe("https://merchants-api.unfintech.uz"));
  it("uses only the supplied test buyer", () => expect(NASIYA_TEST_PHONE).toBe(998909781663));
  it("requires verified, unblocked buyers with limits", () => {
    const buyer = { status: 4, has_limit: true, is_in_black_list: false, buyer_id: 123 };
    expect(eligibleNasiyaBuyer(buyer)).toBe(true);
    for (const status of [0, 1, 2, 5, 8, 9, 10, 11, 12, 13, 14, 403]) expect(eligibleNasiyaBuyer({ ...buyer, status })).toBe(false);
    expect(eligibleNasiyaBuyer({ ...buyer, has_limit: false })).toBe(false);
    expect(eligibleNasiyaBuyer({ ...buyer, is_in_black_list: true })).toBe(false);
  });
  it("accepts an available three-month tariff with bank-calculated total and falls back to available tariff", () => {
    const tariff = { tariff: "3 Test", period_months: 3, is_available: true, total: 1120000, origin: 1120000 };
    expect(sandboxTariff([tariff], 1120000, 3)?.tariff).toBe("3 Test");
    expect(sandboxTariff([{ ...tariff, total: 1000000 }], 1000000, 3)?.total).toBe(1000000);
    expect(sandboxTariff([{ ...tariff, period_months: 6, tariff: "6 Test", total: 1240000 }], 1000000, 6)?.tariff).toBe("6 Test");
    expect(sandboxTariff([{ ...tariff, period_months: 12, tariff: "12 Test", total: 1350000 }], 1000000, 3)?.tariff).toBe("12 Test");
    expect(sandboxTariff([{ ...tariff, is_available: false }], 1000000, 3)).toBeNull();
  });
  it("sends base price, not a second markup", () => expect(sandboxProduct(1000000, 12, 1).price).toBe(1000000));
  it("converts request UUID into a positive 32-bit integer ext_order_id", () => {
    const id = sandboxExtOrderId("550e8400-e29b-41d4-a716-446655440000");
    expect(Number.isSafeInteger(id)).toBe(true);
    expect(id).toBeGreaterThanOrEqual(100_000_000);
    expect(id).toBeLessThanOrEqual(2_147_483_647);
    expect(sandboxExtOrderId("550e8400-e29b-41d4-a716-446655440000")).toBe(id);
  });
  it("extracts validation error details from HTTP 422 provider responses", () => {
    expect(extractProviderError({ message: "Validation failed", errors: { category: ["Invalid category"], unit_id: ["Required"] } }))
      .toBe("Validation failed | category: Invalid category | unit_id: Required");
    expect(extractProviderError({ error: [{ type: "danger", text: "Invalid period" }] }))
      .toBe("Invalid period");
    expect(extractProviderError(null)).toBeNull();
  });
  it("rejects external or insecure WebView destinations", () => {
    expect(nasiyaWebview("https://auth.unfintech.uz/sign")).toBe("https://auth.unfintech.uz/sign");
    for (const url of ["http://auth.unfintech.uz", "https://unfintech.uz.evil.test", "javascript:alert(1)", "https://user:pass@auth.unfintech.uz"]) expect(nasiyaWebview(url)).toBeNull();
  });
});