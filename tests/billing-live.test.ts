import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import BillingSandbox from "../src/app/BillingSandbox";
import { buyerKey, currentReceipt } from "../src/lib/liveCheckout";

const live = "https://billing.aiotfy.com";
const sandbox = "https://billing-sandbox.aiotfy.com";

it.each([
  [live, undefined, live], [sandbox, undefined, sandbox], [undefined, sandbox, sandbox],
  [live, sandbox, live], [sandbox, live, sandbox], [undefined, undefined, ""],
  ["", sandbox, ""], [live + "/", sandbox, ""], [live + ":443", undefined, ""],
  [live + "@example.org", sandbox, ""], [sandbox + ".example.org", live, ""],
  ["http://billing.aiotfy.com", undefined, ""], [live + "?x", undefined, ""],
])("builds with origin %s and legacy %s", async (origin, legacy, expected) => {
  vi.stubEnv("NEXT_PUBLIC_BILLING_ORIGIN", origin);
  vi.stubEnv("NEXT_PUBLIC_BILLING_SANDBOX", legacy);
  vi.resetModules();
  const { default: config } = await import("../next.config");
  expect(config.env!.NEXT_PUBLIC_BILLING_ORIGIN).toBe(expected);
});

// Keep hook state across manual renders without a browser DOM.
const slots: unknown[] = [];
let cursor = 0;
vi.mock("react", async (original) => ({
  ...(await original<typeof React>()),
  useState(initial: unknown) {
    const i = cursor++;
    slots[i] ??= initial;
    return [slots[i], (value: unknown) => (slots[i] = value)];
  },
  useRef(initial: unknown) { return (slots[cursor++] ??= { current: initial }); },
  useEffect(effect: () => void, deps: unknown[]) {
    const i = cursor++;
    const prev = slots[i] as unknown[] | undefined;
    slots[i] = deps;
    if (!prev || deps.some((v, j) => v !== prev[j])) effect();
  },
}));

afterEach(() => {
  slots.length = 0;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it.each([
  { scenario: "a delayed webhook", failAt: 0 },
  { scenario: "an initial 503", failAt: 1 },
  { scenario: "pending followed by a 503", failAt: 2 },
])("keeps processing and allows a fresh checkout after $scenario", async ({ failAt }) => {
  vi.useFakeTimers();
  vi.stubEnv("NEXT_PUBLIC_BILLING_ORIGIN", live);
  vi.stubGlobal("React", React);
  const product = "memorialcard";
  const origin = "https://" + product + ".aiotfy.com";
  const location = Object.assign(new URL(origin + "/?billing=return"), { assign: vi.fn() });
  vi.stubGlobal("window", { location, addEventListener: vi.fn() });
  vi.stubGlobal("location", location);
  vi.stubGlobal("history", { replaceState: vi.fn() });
  const email = "buyer@example.org";
  const receipt = { id: "old", claim: "claim", sku: "family" };
  const key = await buyerKey(product, receipt.sku, email);
  const current = currentReceipt(product);
  const items = new Map([[key, JSON.stringify(receipt)], [current, key]]);
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => items.set(k, v),
    removeItem: (k: string) => items.delete(k),
  });
  let status = "pending";
  const ok = (body: object) => Response.json({ sandbox: false, ...body });
  const lookup = vi.fn((_hasReceipt: boolean, _hasPointer: boolean): Response => {
    if (lookup.mock.calls.length === failAt) return new Response(null, { status: 503 });
    return ok({ status });
  });
  const checkout = vi.fn(({ id }) => id === receipt.id
    ? Response.json({ error: "checkout_not_open" }, { status: 409 })
    : ok({ id, url: "https://checkout.stripe.com/new" }));
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (url === live + "/v1/order-status") return lookup(items.has(key), items.has(current));
    if (url === live + "/v1/checkout") return checkout(JSON.parse(String(init.body)));
    if (url.endsWith("/account/history")) return ok({ orders: [{ ...receipt, status, active: true,
      workspace_ids: [], created_at: "2026-01-01", currency: "usd", amount_minor: 1900 }] });
    return ok({ token: "verified" });
  });
  function render() {
    cursor = 0;
    return BillingSandbox({ product, origin });
  }
  function find(type: string, tree: React.ReactNode = render()): any {
    for (const child of React.Children.toArray(tree)) {
      if (!React.isValidElement<any>(child)) continue;
      if (type === "status" && (child.props as React.HTMLAttributes<HTMLElement>).role === "status") return child.props;
      if (child.type === type && (type !== "button" || child.key?.endsWith(receipt.sku))) return child.props;
      const match = find(type, (child.props as React.PropsWithChildren).children ?? null);
      if (match) return match;
    }
  }
  render();
  render();
  await vi.advanceTimersByTimeAsync(0);
  expect(lookup).toHaveBeenCalledTimes(1);
  expect(lookup).toHaveBeenNthCalledWith(1, false, false);
  expect(items.has(key)).toBe(false);
  expect(items.has(current)).toBe(false);
  const processing = "Your payment is processing. Check your purchases again shortly.";
  expect(find("status").children).toBe(processing);
  await vi.advanceTimersByTimeAsync(2000);
  expect(lookup).toHaveBeenCalledTimes(2);
  expect(find("status").children).toBe(processing);
  await vi.advanceTimersByTimeAsync(7000);
  expect(lookup).toHaveBeenCalledTimes(5);
  expect(find("status").children).toBe(processing);
  expect(items.has(key)).toBe(false);
  expect(items.has(current)).toBe(false);
  if (!failAt) status = "paid";
  find("input").onChange({ target: { value: email } });
  for (let i = 0; i < 2; i++) {
    find("form").onSubmit({ preventDefault() {} });
    await vi.advanceTimersByTimeAsync(0);
  }
  await find("button").onClick();
  expect(checkout.mock.results[0].value.status).toBe(200);
  expect(checkout).toHaveBeenCalledWith(expect.objectContaining({ email, token: "verified", sku: receipt.sku }));
  expect(location.assign).toHaveBeenCalledWith("https://checkout.stripe.com/new");
  expect(items.get(current)).toBe(key);
});
