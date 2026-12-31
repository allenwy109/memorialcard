import { billingOrigin, sandboxApi } from "./billingOrigin.mjs";
import { workspaceId } from "./workspaceId";
import { sample } from "./templates";
export function isBillingSandboxOrigin(value?: string): value is string {
  return !!billingOrigin(value);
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
    if (["paid", "expired", "failed", "refunded", "suspended"].includes(status)) return status;
  }
  return "pending";
}

export async function billingResponse(response: Response, path: string, reset: () => void, api = sandboxApi) {
  if (response.status === 401) {
    reset();
    throw Error("Please verify your email again.");
  }
  if (!response.ok) {
    const failure = await response.json().catch(() => ({}));
    const code = typeof failure?.error === "string" ? failure.error : "";
    if (code === "commitment_mismatch") throw Error("This workspace belongs to different material. Activate a new slot or contact support for audited reissue.");
    if (code === "manual_reissue_required") throw Error("This historical workspace cannot be restored automatically. Contact support for audited reissue or retirement.");
    if (code === "commitment_required") throw Error("Material commitment required to activate this workspace.");
    if (response.status === 404 && path === "order-status") throw Error("Unknown order");
    if (response.status === 403) throw Error("Check your code or request a new one.");
    throw Error("Unable to complete this request. Please try again later.");
  }
  const value = await response.json();
  if (value.sandbox !== (api === sandboxApi)) throw Error("Invalid billing response.");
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
    if (key?.startsWith(prefix) && !key.endsWith(":project")) storage.removeItem(key);
  }
}

// Keep export-only identities local without persisting the full memorial text.
export async function memorialWorkspace(order: string, name: string) {
  return workspaceId(order, await identity("memorialcard", name));
}

async function identity(workspace: string, name: string) {
  const normalized = name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  if (normalized === sample.name.toLowerCase()) throw Error("Enter your own memorial name.");
  if (!normalized) throw Error("Enter a full name for this program first.");
  const bytes = new TextEncoder().encode(workspace + ":" + normalized);
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))));
}

const sessionKey = "aiotfy-billing-project";
let currentProject: { name: string; ready: Promise<string | undefined> } | undefined;

// Keep the name in memory only. Ignore hashes completed after an edit or unmount.
export function trackProject(name: string) {
  const project = {
    name,
    ready: identity("memorialcard", name).then(key => {
      if (currentProject !== project) return;
      sessionStorage.setItem(sessionKey, key);
      return key;
    }).catch(() => undefined),
  };
  currentProject = project;
  return () => {
    if (currentProject !== project) return;
    currentProject = undefined;
    try { sessionStorage.removeItem(sessionKey); } catch { /* Storage disabled. */ }
  };
}

export async function activeProject() {
  const project = currentProject;
  if (!project) throw Error("Open the editor and enter a full name first.");
  const key = await project.ready;
  if (!key || currentProject !== project || sessionStorage.getItem(sessionKey) !== key)
    throw Error("Project unavailable or changed. Try again.");
  return project.name;
}

export async function bindProject(storage: Storage, slot: Slot, name: string, mode: "lookup" | "activate" = "lookup") {
  const key = versionKey(slot);
  const fingerprint = await identity(slot.workspace, name);
  const bindingKey = key + ":project";
  const existing = storage.getItem(bindingKey);
  if (existing) {
    const project = JSON.parse(existing);
    return project.fingerprint === fingerprint ? project.id as string : null;
  }
  // A saved version cannot prove ownership of an unbound workspace.
  if (mode !== "activate" && slot.workspace !== await memorialWorkspace(slot.id, name)) return null;
  if (storage.getItem(key) !== null) return null;
  const id = crypto.randomUUID();
  storage.setItem(bindingKey, JSON.stringify({ id, fingerprint }));
  return id;
}

type VerifiedProject = { key: string; projectId: string };
export type Access = Slot & {
  sku: string;
  verify: (name?: string) => Promise<VerifiedProject | void>;
  activateNew: () => Promise<Access>;
};

export async function projectForWrite(
  access: Access, name: string, storage: Storage,
  getAccess: () => Access | null, verifySession: () => Promise<void>,
) {
  await verifySession();
  if (await activeProject() !== name || getAccess() !== access)
    throw Error("Reopen your workspace.");
  let slot = access;
  let projectId = await bindProject(storage, slot, name);
  if (!projectId) {
    if (!confirm("This workspace cannot verify this memorial. Use a new workspace slot?"))
      throw Error("Workspace unchanged.");
    slot = await access.activateNew();
    projectId = await bindProject(storage, slot, name);
  }
  if (!projectId || await activeProject() !== name || getAccess() !== slot)
    throw Error("Reopen your workspace.");
  return { key: versionKey(slot), projectId };
}
