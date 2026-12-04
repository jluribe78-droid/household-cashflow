export function budgetCloud(config, fetcher = fetch) {
  const url = new URL(config.url);
  if (url.protocol !== "https:" || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname) ||
      url.username || url.password || url.port || url.pathname !== "/" || url.search || url.hash ||
      !config.publishableKey?.startsWith("sb_publishable_")) {
    throw Error("Use a Supabase project URL and publishable key.");
  }

  async function request(path, { method = "GET", token, data, signal } = {}) {
    const response = await fetcher(new URL(path, url), {
      method, signal: signal ?? AbortSignal.timeout(15_000),
      headers: {
        apikey: config.publishableKey,
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...(data ? { "Content-Type": "application/json", Prefer: "return=representation" } : {})
      },
      ...(data ? { body: JSON.stringify(data) } : {}),
      cache: "no-store"
    });
    if (!response.ok) throw Object.assign(Error("Cloud request failed."), { status: response.status });
    return response.status === 204 ? null : response.json();
  }

  const table = "/rest/v1/household_budget";
  const select = "select=revision,budget";
  return {
    signIn: (email, password) => request("/auth/v1/token?grant_type=password", { method: "POST", data: { email, password } }),
    refresh: refreshToken => request("/auth/v1/token?grant_type=refresh_token", { method: "POST", data: { refresh_token: refreshToken } }),
    signOut: token => request("/auth/v1/logout?scope=local", { method: "POST", token }),
    async load(token) {
      const [row] = await request(table + "?" + select, { token });
      return row ?? null;
    },
    async write(token, revision, budget) {
      try {
        const [saved] = await request(table + "?" + select + (revision === null ? "" : "&revision=eq." + revision), {
          method: revision === null ? "POST" : "PATCH", token, data: { budget }
        });
        return saved ?? null;
      } catch (error) {
        if (error.status === 409) return null;
        throw error;
      }
    }
  };
}
