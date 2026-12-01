import { describe, it, expect } from "vitest";
import {
  NASIYA_SANDBOX_URL,
  NASIYA_TEST_PHONE,
  eligibleNasiyaBuyer,
  extractNasiyaConfirmResult,
  extractNasiyaContractStatus,
  extractNasiyaOrderIds,
  extractProviderError,
  nasiyaSandboxCallbackUrl,
  nasiyaWebview,
  parseNasiyaContractId,
  parseNasiyaId,
  sandboxExtOrderId,
  sandboxProduct,
  sandboxTariff,
} from "../../supabase/functions/_shared/nasiya-sandbox";
import {
  clearNasiyaHistory,
  formatNasiyaTelegramReply,
  getNasiyaContractStatusMeta,
  loadNasiyaAutoconfirm,
  loadNasiyaHistory,
  saveNasiyaAutoconfirm,
  saveNasiyaHistory,
  type NasiyaHistoryItem,
} from "./nasiyaSandboxHistory";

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
  it("reads contract_id and order_id whether returned as number or string", () => {
    expect(parseNasiyaId(990017957)).toBe(990017957);
    expect(parseNasiyaId(" 990017957 ")).toBe("990017957");
    expect(parseNasiyaId("ORD-42")).toBe("ORD-42");
    expect(parseNasiyaId("")).toBeNull();
    expect(parseNasiyaId(Number.NaN)).toBeNull();
    expect(extractNasiyaOrderIds({ paymart_client: { contract_id: 990017957, order: 55123 } })).toEqual({
      contract_id: 990017957,
      order_id: 55123,
    });
    expect(extractNasiyaOrderIds({ paymart_client: { contract_id: "990017958", order: "55124" } })).toEqual({
      contract_id: "990017958",
      order_id: "55124",
    });
    expect(extractNasiyaOrderIds({ contract_id: "C-100", order_id: "O-200" })).toEqual({
      contract_id: "C-100",
      order_id: "O-200",
    });
  });
  it("persists sandbox contract history in storage and formats Russian Telegram reply", () => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    };
    const item: NasiyaHistoryItem = {
      id: "req-1",
      created_at: "2026-12-01T07:36:00.000Z",
      contract_id: "990017957",
      order_id: 441122,
      ext_order_id: 123456789,
      tariff: "003",
      period_months: 3,
      sent_price: 1120000,
      total: 1120000,
      webview_url: "https://auth.unfintech.uz/sign",
    };
    saveNasiyaHistory([item], mockStorage);
    expect(loadNasiyaHistory(mockStorage)).toEqual([item]);
    const reply = formatNasiyaTelegramReply(item);
    expect(reply).toContain("Добрый день! Тестовый contract_id: 990017957, order_id: 441122");
    expect(reply).toContain("тариф: 003");
    expect(reply).toContain("срок: 3 мес.");
    clearNasiyaHistory(mockStorage);
    expect(loadNasiyaHistory(mockStorage)).toEqual([]);
  });
  it("parses contract_id, check-status responses and confirm act PDF URLs", () => {
    expect(parseNasiyaContractId(990017957)).toBe(990017957);
    expect(parseNasiyaContractId(" 990017957 ")).toBe(990017957);
    expect(parseNasiyaContractId("abc")).toBeNull();
    expect(parseNasiyaContractId(0)).toBeNull();
    expect(extractNasiyaContractStatus({ contract_status: 2, status: 50, is_signed: true, type: "mfo", updated_at: "2026-12-01T09:00:00Z" })).toEqual({
      contract_status: 2,
      is_signed: true,
      updated_at: "2026-12-01T09:00:00Z",
      type: "mfo",
    });
    expect(extractNasiyaContractStatus({ contract_status: "1", is_signed: true }).contract_status).toBe(1);
    expect(extractNasiyaConfirmResult({ client_act_pdf: "https://ari.paymart.uz/storage/contract/968.pdf" }).client_act_pdf)
      .toBe("https://ari.paymart.uz/storage/contract/968.pdf");
    expect(extractNasiyaConfirmResult({ client_act_pdf: "https://evil.example/act.pdf" }).client_act_pdf).toBeNull();
  });
  it("maps Uzum Nasiya contract statuses 0, 2 and 1 accurately and persists autoconfirm", () => {
    expect(getNasiyaContractStatusMeta(0)).toMatchObject({ code: 0, canConfirm: false, canCancel: true });
    expect(getNasiyaContractStatusMeta(2)).toMatchObject({ code: 2, canConfirm: true, canCancel: true });
    expect(getNasiyaContractStatusMeta(1)).toMatchObject({ code: 1, canConfirm: false, canCancel: true });
    expect(getNasiyaContractStatusMeta(5)).toMatchObject({ code: 5, canConfirm: false, canCancel: false });
    expect(getNasiyaContractStatusMeta(9)).toMatchObject({ code: 9, canConfirm: false, canCancel: false });
    expect(getNasiyaContractStatusMeta(null)).toMatchObject({ code: null, canConfirm: false, canCancel: true });
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
    };
    expect(loadNasiyaAutoconfirm(mockStorage)).toBe(true);
    saveNasiyaAutoconfirm(false, mockStorage);
    expect(loadNasiyaAutoconfirm(mockStorage)).toBe(false);
    saveNasiyaAutoconfirm(true, mockStorage);
    expect(loadNasiyaAutoconfirm(mockStorage)).toBe(true);
  });
  it("builds safe callback URL with nasiya_return params and rejects untrusted return_url", () => {
    expect(nasiyaSandboxCallbackUrl("https://admin.med1.uz/admin/payment-sandbox", "req-123"))
      .toBe("https://admin.med1.uz/admin/payment-sandbox?nasiya_return=1&nasiya_request_id=req-123");
    expect(nasiyaSandboxCallbackUrl("https://evil.example/admin/payment-sandbox", "req-123"))
      .toBe("https://admin.med1.uz/admin/payment-sandbox?nasiya_return=1&nasiya_request_id=req-123");
  });
});