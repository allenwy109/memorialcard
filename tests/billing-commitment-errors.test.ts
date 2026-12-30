import { expect, it } from "vitest";
import { billingResponse } from "../src/lib/billingSandbox";

// S2-P2-01: commitment_* and historical manual_reissue_required map to readable messages.
const readable: Record<string, string> = {
  commitment_mismatch:
    "This workspace belongs to different material. Activate a new slot or contact support for audited reissue.",
  manual_reissue_required:
    "This historical workspace cannot be restored automatically. Contact support for audited reissue or retirement.",
  commitment_required: "Material commitment required to activate this workspace.",
};

const res = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });

for (const [code, status] of [
  ["commitment_mismatch", 403],
  ["manual_reissue_required", 409],
  ["commitment_required", 400],
] as const) {
  it(`maps ${code} to a readable message`, async () => {
    await expect(
      billingResponse(res(status, { error: code }), "account/activate", () => {}),
    ).rejects.toThrow(readable[code]);
  });
}

it("keeps the existing messages for other failures", async () => {
  await expect(
    billingResponse(res(404, { error: "order_not_found" }), "order-status", () => {}),
  ).rejects.toThrow("Unknown order");
  await expect(
    billingResponse(res(403, { error: "inactive_or_limit" }), "account/activate", () => {}),
  ).rejects.toThrow("Check your code or request a new one.");
  await expect(
    billingResponse(res(500, {}), "account/activate", () => {}),
  ).rejects.toThrow("Unable to complete this request. Please try again later.");
});
