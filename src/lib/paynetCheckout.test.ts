import { describe, expect, it } from "vitest";
import { isNewPaynetPayment, PAYNET_PAY_URL, paynetSuccessPath } from "./paynetCheckout";

describe("Paynet checkout return", () => {
  it("opens the official Paynet service", () => {
    expect(PAYNET_PAY_URL).toBe("https://app.paynet.uz/?m=55564");
  });

  it("opens the canonical success page with the confirmed Paynet payment", () => {
    expect(paynetSuccessPath("7953efcb-0922-4f4f-93f3-23b368b3ac2b")).toBe(
      "/payment/success?payment_id=7953efcb-0922-4f4f-93f3-23b368b3ac2b&provider=paynet",
    );
  });

  it("rejects a malformed payment id instead of showing another payment", () => {
    expect(() => paynetSuccessPath("another-payment")).toThrow();
  });

  it("does not mistake a pre-existing payment for the new transaction", () => {
    expect(isNewPaynetPayment("old-id", "old-id")).toBe(false);
    expect(isNewPaynetPayment("new-id", "old-id")).toBe(true);
    expect(isNewPaynetPayment(null, null)).toBe(false);
  });
});
