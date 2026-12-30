export function isBillingSandboxOrigin(value?: string): value is string {
  return value === "https://billing-sandbox.aiotfy.com";
}

export function consumeBillingReturn(url: URL) {
  if (url.searchParams.get("billing") !== "return") return false;
  url.searchParams.delete("billing");
  return true;
}

export async function pollOrder(
  check: () => Promise<string>,
  signal: AbortSignal,
) {
  for (let attempt = 0; attempt < 10 && !signal.aborted; attempt++) {
    if (attempt) await new Promise(resolve => setTimeout(resolve, 2000));
    if (signal.aborted) return;
    const status = await check();
    if (signal.aborted) return;
    if (["paid", "expired", "failed", "refunded"].includes(status)) return status;
  }
  return "pending";
}

export async function billingResponse(response: Response, path: string, reset: () => void) {
  if (response.status === 401) {
    reset();
    throw Error("Please verify your email again.");
  }
  if (!response.ok) {
    if (response.status === 404 && path === "order-status") throw Error("Unknown order");
    if (response.status === 403) throw Error("Check your code or request a new one.");
    throw Error("Unable to complete this request. Please try again later.");
  }
  const value = await response.json();
  if (value.sandbox !== true) throw Error("Invalid billing response.");
  return value;
}

const prefix = "sandbox:memorialcard:";
type Slot = { id: string; workspace: string };
export function versionKey(slot: Slot) {
  return prefix + slot.id + ":" + slot.workspace;
}

export function clearVersions(storage: Storage) {
  for (let i = storage.length - 1; i >= 0; i -= 1) {
    const key = storage.key(i);
    if (key?.startsWith(prefix)) storage.removeItem(key);
  }
}

// Keep export-only identities local without persisting the full memorial text.
async function identity(workspace: string, name: string) {
  const normalized = name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  if (!normalized) throw Error("Enter a full name for this program first.");
  const bytes = new TextEncoder().encode(workspace + ":" + normalized);
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))));
}

export async function bindProject(storage: Storage, slot: Slot, name: string) {
  const key = versionKey(slot);
  const fingerprint = await identity(slot.workspace, name);
  const bindingKey = key + ":project";
  const existing = storage.getItem(bindingKey);
  if (existing) {
    const project = JSON.parse(existing);
    return project.fingerprint === fingerprint ? project.id as string : null;
  }
  // Versions saved before project binding already identify their memorial.
  const saved = storage.getItem(key);
  if (saved && await identity(slot.workspace, JSON.parse(saved).program.name) !== fingerprint)
    return null;
  const id = crypto.randomUUID();
  storage.setItem(bindingKey, JSON.stringify({ id, fingerprint }));
  return id;
}

export type Access = Slot & {
  sku: string;
  verify: () => Promise<void>;
  activateNew: () => Promise<Access>;
};

export async function projectForWrite(
  access: Access | null, name: string, storage: Storage,
  getAccess: () => Access | null,
) {
  if (!access) throw Error("Open a purchased workspace first.");
  await access.verify();
  let slot = access;
  let projectId = await bindProject(storage, slot, name);
  if (!projectId) {
    if (!confirm("This name belongs to a different memorial. Use a new workspace slot?"))
      throw Error("Workspace unchanged.");
    slot = await access.activateNew();
    projectId = await bindProject(storage, slot, name);
  }
  if (!projectId || getAccess() !== slot) throw Error("Reopen your workspace.");
  return { key: versionKey(slot), projectId };
}

