(() => {
  const loginLink = document.getElementById("account-link");
  const name = document.getElementById("account-name");
  const logout = document.getElementById("logout-button");
  const status = document.getElementById("account-status");
  if (!loginLink || !name || !logout || !status) return;
  if (!["http:", "https:"].includes(location.protocol)) return;

  function showUser(user) {
    loginLink.hidden = Boolean(user);
    name.hidden = !user;
    logout.hidden = !user;
    name.textContent = user?.login || "";
    status.hidden = true;
  }

  async function refresh() {
    try {
      const response = await fetch("/auth-api/session", {cache: "no-store", credentials: "same-origin"});
      if (!response.ok) return;
      const result = await response.json();
      showUser(result.user);
    } catch { /* При недоступном сервере остаётся обычная ссылка входа. */ }
  }

  logout.addEventListener("click", async () => {
    logout.disabled = true;
    status.hidden = true;
    try {
      const response = await fetch("/auth-api/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: {"Content-Type": "application/json"},
        body: "{}"
      });
      if (!response.ok) throw new Error();
      showUser(null);
      loginLink.focus();
    } catch {
      status.textContent = "Не удалось выйти. Попробуй ещё раз.";
      status.hidden = false;
    } finally {
      logout.disabled = false;
    }
  });
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
})();
