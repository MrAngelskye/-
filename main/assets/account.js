(() => {
  const loginLink = document.getElementById("account-link");
  const name = document.getElementById("account-name");
  const logout = document.getElementById("logout-button");
  const status = document.getElementById("account-status");
  if (!loginLink || !name || !logout || !status) return;
  if (!["http:", "https:"].includes(location.protocol)) return;
  let sessionVersion = 0;

  function showUser(user) {
    loginLink.hidden = Boolean(user);
    name.hidden = !user;
    logout.hidden = !user;
    name.textContent = user?.login || "";
    status.hidden = true;
  }

  async function refresh() {
    if (logout.disabled) return;
    const version = ++sessionVersion;
    try {
      const response = await fetch("/auth-api/session", {cache: "no-store", credentials: "same-origin"});
      if (!response.ok) return;
      const result = await response.json();
      if (version === sessionVersion) showUser(result.user);
    } catch {}
  }

  logout.addEventListener("click", async () => {
    if (logout.disabled) return;
    const version = ++sessionVersion;
    logout.disabled = true;
    status.hidden = true;
    try {
      const response = await fetch("/auth-api/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: {"Content-Type": "application/json"},
        body: "{}"
      });
      if (version !== sessionVersion) return;
      if (!response.ok) throw new Error();
      showUser(null);
      window.StackPhraseActivity?.sessionChanged();
      loginLink.focus();
    } catch {
      if (version !== sessionVersion) return;
      status.textContent = "Не удалось выйти. Попробуй ещё раз.";
      status.hidden = false;
    } finally {
      logout.disabled = false;
      if (version !== sessionVersion && !document.hidden) refresh();
    }
  });
  window.addEventListener("pagehide", () => {
    ++sessionVersion;
    showUser(null);
  });
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
})();
