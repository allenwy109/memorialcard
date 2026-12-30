import { afterEach, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  type Access,
  activeProject,
  trackProject,
  billingResponse,
  bindProject,
  clearVersions,
  consumeBillingReturn,
  isBillingSandboxOrigin,
  pollOrder,
  projectForWrite,
  versionKey,
} from "../src/lib/billingSandbox";

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    key: i => Array.from(values.keys())[i] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
    removeItem: key => { values.delete(key); },
    clear: () => values.clear(),
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("accepts only the literal sandbox Hub origin", () => {
  const api = "https://billing-sandbox.aiotfy.com";
  expect(isBillingSandboxOrigin(api)).toBe(true);
  for (const invalid of [
    undefined, "", "https://billing.aiotfy.com", "http://billing-sandbox.aiotfy.com",
    api + "/", api + ":443", api + ".example.org", api + "@example.org", api + "\n",
  ]) expect(isBillingSandboxOrigin(invalid)).toBe(false);
});

it("resets the session on unauthorized responses even without a JSON body", async () => {
  const reset = vi.fn();
  for (const status of [403, 401]) {
    await expect(billingResponse(new Response(null, { status }), "account/activate", reset))
      .rejects.toThrow(status === 401 ? /email/ : /code/);
    expect(reset).toHaveBeenCalledTimes(status === 401 ? 1 : 0);
  }
});

it("consumes the checkout return once and preserves other URL state", () => {
  const url = new URL("https://example.org/editor?x=1&billing=return#preview");
  expect(consumeBillingReturn(url)).toBe(true);
  expect(url.href).toBe("https://example.org/editor?x=1#preview");
  expect(consumeBillingReturn(url)).toBe(false);
});

it.each(["paid", "pending", "refunded"])("bounds return polling for %s", async status => {
  vi.useFakeTimers();
  const check = vi.fn().mockResolvedValueOnce("pending").mockResolvedValue(status);
  const result = pollOrder(check, new AbortController().signal);
  await vi.runAllTimersAsync();
  expect(await result).toBe(status);
  expect(check).toHaveBeenCalledTimes(status === "pending" ? 10 : 2);
});

it("only accepts the current tab’s project fingerprint and clears it on unmount", async () => {
  const session = memoryStorage();
  vi.stubGlobal("sessionStorage", session);
  const key = "aiotfy-billing-project";
  const stop = trackProject("Ada Test");
  expect(await activeProject()).toBe("Ada Test");
  const first = session.getItem(key);
  expect(first).toBeTruthy();
  expect(first).not.toContain("Ada Test");
  stop();
  expect(session.getItem(key)).toBeNull();
  const cleanup = trackProject("  ADA   test ");
  await activeProject();
  expect(session.getItem(key)).toBe(first);
  session.removeItem(key);
  await expect(activeProject()).rejects.toThrow(/unavailable/);
  cleanup();
  await expect(activeProject()).rejects.toThrow(/editor/);
});

it.each(["family", "shop"])("checks each %s action and requires a new activation for a changed name", async sku => {
  const storage = memoryStorage();
  const verify = vi.fn(async () => {});
  const activateNew = vi.fn(async (): Promise<Access> => {
    active = { ...active, workspace: crypto.randomUUID() };
    return active;
  });
  let active: Access = { id: "order", workspace: crypto.randomUUID(), sku, verify, activateNew };
  vi.stubGlobal("sessionStorage", memoryStorage());
  const write = async (name: string) => {
    const stop = trackProject(name);
    try {
      return await projectForWrite(active, name, storage, () => active, verify);
    } finally {
      stop();
    }
  };
  const first = await write("Ada Test");
  expect(await write("  ADA   test ")).toEqual(first);
  expect(storage.getItem(first.key + ":project")).not.toContain("Ada");
  const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
  vi.stubGlobal("confirm", confirm);
  await expect(write("Bea Test")).rejects.toThrow(/unchanged/);
  expect(activateNew).not.toHaveBeenCalled();
  const next = await write("Bea Test");
  expect(confirm).toHaveBeenCalledTimes(2);
  expect(activateNew.mock.calls).toEqual([[]]);
  expect(verify.mock.calls).toEqual([[], [], [], []]);
  expect(next.projectId).not.toBe(first.projectId);
  expect(next.key).not.toBe(first.key);
  verify.mockRejectedValueOnce(Error("revoked"));
  await expect(write("Bea Test")).rejects.toThrow("revoked");
  expect(activateNew).toHaveBeenCalledTimes(1);
});

it("respects legacy memorials and clears only this product's data without access", async () => {
  const storage = memoryStorage();
  const slot = { id: "order", workspace: "slot" };
  storage.setItem(versionKey(slot), JSON.stringify({ program: { name: "Ada" } }));
  storage.setItem("other", "keep");
  expect(await bindProject(storage, slot, "Bea")).toBeNull();
  expect(await bindProject(storage, slot, "Ada")).toBeTruthy();
  clearVersions(storage);
  expect(storage.length).toBe(1);
  expect(storage.getItem("other")).toBe("keep");
});

it("guards program export and clears the current portrait on verified load", () => {
  const editor = readFileSync("src/app/editor.tsx", "utf8");
  expect(editor).toMatch(/<DownloadButton generate=\{async [^]*?await access\.verify\(program\.name\)[^]*?return generate\(\)/);
  expect(editor).toMatch(/await access\.verify\(\);\s*const raw = localStorage\.getItem/);
  expect(editor).toMatch(/setPhoto\(noPhoto\);\s*setProgram\(saved.program\)/);
});
