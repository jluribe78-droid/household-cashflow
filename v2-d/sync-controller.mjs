const canonical = value => {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
};
async function fingerprint(budget) {
  const bytes = new TextEncoder().encode(JSON.stringify(canonical(budget)));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(hash, byte => byte.toString(16).padStart(2, "0")).join("");
}

export function budgetSync({ cloud, currentBudget, replaceBudget, validateBudget, editing, onStatus,
  storage = localStorage, sessionStorage = window.sessionStorage, online = () => navigator.onLine }) {
  const sessionKey = "household-budget-sync-session";
  let session = read(sessionStorage, sessionKey);
  let base = null;
  let busy = false;
  let queue = false;
  let conflict = null;
  const metaKey = user => "household-budget-sync-base:" + user;
  const status = (state, detail = "") => onStatus({ state, detail, signedIn: Boolean(session) });

  function read(target, key) {
    try { return JSON.parse(target.getItem(key)); } catch { return null; }
  }

  function setSession(next) {
    session = next;
    try {
      if (next) sessionStorage.setItem(sessionKey, JSON.stringify(next));
      else sessionStorage.removeItem(sessionKey);
    } catch {
      // The current open tab can still sync when storage is unavailable.
    }
  }

  async function acknowledge(revision, budget) {
    base = { revision, digest: await fingerprint(budget) };
    try { storage.setItem(metaKey(session.user.id), JSON.stringify(base)); } catch {}
  }

  async function accessToken() {
    if (session.expires_at * 1000 > Date.now() + 60_000) return session.access_token;
    try {
      const refreshed = await cloud.refresh(session.refresh_token);
      setSession(refreshed);
      return refreshed.access_token;
    } catch (error) {
      if (error.status === 400 || error.status === 401) setSession(null);
      throw error;
    }
  }

  async function receive(remote) {
    if (editing()) return;
    const validated = validateBudget(remote.budget);
    if (!replaceBudget(validated)) {
      status("error", "This browser couldn’t save the online budget.");
      return;
    }
    await acknowledge(remote.revision, currentBudget());
    status("synced");
  }

  async function upload(token, revision, budget) {
    // A failed conditional write means another device wrote first.
    const saved = await cloud.write(token, revision, budget);
    if (!saved) {
      conflict = await cloud.load(token);
      status("conflict");
      return;
    }
    await acknowledge(saved.revision, budget);
    status("synced");
  }

  async function reconcile(choice) {
    if (!session) return status("local");
    if (!online()) return status("offline");
    if (editing()) return;
    if (busy) { queue = true; return; }
    if (conflict && !choice) return;
    busy = true;
    try {
      const token = await accessToken();
      const remote = await cloud.load(token);
      const local = currentBudget();
      const hasLocal = Object.keys(local.months).length > 0;
      const digest = await fingerprint(local);
      if (editing()) return;
      if (choice === "cloud" && remote) {
        await receive(remote);
        conflict = null;
      } else if (choice === "local") {
        if (remote?.revision !== conflict?.revision) {
          conflict = remote;
          status("conflict", "The online budget changed again. Review your choice.");
        } else {
          conflict = null;
          status("saving");
          await upload(token, remote?.revision ?? null, local);
        }
      } else if (!remote) {
        if (base) status("error", "The online budget is unavailable. Your local copy is still here.");
        else if (hasLocal) status("ready");
        else status("empty");
      } else if (digest === await fingerprint(remote.budget)) {
        if (!base || remote.revision !== base.revision) await acknowledge(remote.revision, local);
        status("synced");
      } else if (!hasLocal && !base || base && digest === base.digest && remote.revision !== base.revision) {
        await receive(remote);
      } else if (base && remote.revision === base.revision) {
        status("saving");
        await upload(token, base.revision, local);
      } else {
        conflict = remote;
        status("conflict");
      }
    } catch (error) {
      if (!session) status("local", "Sign in again to resume sync.");
      else if (error.status === 401 || error.status === 403) status("error", "This account doesn’t have access to the online budget.");
      else status("error", "Sync couldn’t finish. Changes are still on this device.");
    } finally {
      busy = false;
      if (queue) { queue = false; void reconcile(); }
    }
  }

  if (session) base = read(storage, metaKey(session.user.id));
  return {
    reconcile,
    async signIn(email, password) {
      const signedIn = await cloud.signIn(email, password);
      setSession(signedIn);
      base = read(storage, metaKey(session.user.id));
    },
    async signOut() {
      if (busy) throw Error("Wait for sync to finish before signing out.");
      const token = session?.access_token;
      setSession(null);
      base = null;
      conflict = null;
      status("local");
      if (token && online()) await cloud.signOut(token).catch(() => {});
    }
  };
}
