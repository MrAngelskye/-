const form = document.getElementById("login-form");
const loginInput = document.getElementById("login");
const passwordInput = document.getElementById("password");
const showPassword = document.getElementById("show-password");
const errorMessage = document.getElementById("login-error");
const submitButton = form.querySelector('button[type="submit"]');
const submitLabel = document.getElementById("submit-label");
const registration = new URLSearchParams(location.search).get("mode") === "register";
const mode = registration ? "register" : "login";
const title = registration ? "Регистрация" : "Вход";
const submitText = registration ? "Создать аккаунт" : "Войти";
let activeRequest = null;

document.title = title + " — StackPhrase";
document.getElementById("login-title").textContent = title;
document.getElementById("poster-title").innerHTML = registration
  ? 'Hello, <em>team.</em>' : 'Hello, <em>again.</em>';
document.getElementById("login-hint").hidden = !registration;
document.getElementById("password-hint").hidden = !registration;
passwordInput.autocomplete = registration ? "new-password" : "current-password";
submitLabel.textContent = submitText;
form.action = "/auth-api/" + mode;

document.querySelectorAll("[data-auth-mode]").forEach(link => {
  if (link.dataset.authMode === mode) link.setAttribute("aria-current", "page");
});

showPassword.addEventListener("change", () => {
  passwordInput.type = showPassword.checked ? "text" : "password";
});

window.addEventListener("pagehide", () => {
  document.body.classList.remove("auth-entering");
  passwordInput.type = "password";
  passwordInput.value = "";
  showPassword.checked = false;
  activeRequest?.abort();
  activeRequest = null;
  setSubmitting(false);
});

window.addEventListener("pageshow", event => {
  if (!event.persisted) return;
  // После возврата из истории браузеру нужен исходный стиль перед запуском анимации.
  document.body.getBoundingClientRect();
  document.body.classList.add("auth-entering");
  errorMessage.hidden = true;
  loginInput.removeAttribute("aria-invalid");
  passwordInput.removeAttribute("aria-invalid");
});

form.addEventListener("input", () => {
  errorMessage.hidden = true;
  loginInput.removeAttribute("aria-invalid");
  passwordInput.removeAttribute("aria-invalid");
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (submitButton.disabled) return;
  errorMessage.hidden = true;
  if (!["http:", "https:"].includes(location.protocol)) {
    showError("Для входа и регистрации открой сайт через Start-Speaking.cmd.");
    return;
  }

  const controller = new AbortController();
  activeRequest = controller;
  setSubmitting(true);
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch("/auth-api/" + mode, {
      method: "POST",
      credentials: "same-origin",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({login: loginInput.value, password: passwordInput.value}),
      signal: controller.signal
    });
    const result = await response.json().catch(() => null);
    if (activeRequest !== controller) return;
    if (!response.ok) {
      showError(result?.error || "Сервер пока не принимает вход. Перезапусти Start-Speaking.cmd.", result?.field);
      return;
    }
    if (!result?.user?.login) {
      showError("Сервер вернул неполный ответ. Попробуй ещё раз.");
      return;
    }
    window.location.assign("home.html");
  } catch (error) {
    if (activeRequest !== controller) return;
    showError(error.name === "AbortError"
      ? "Сервер долго отвечает. Попробуй ещё раз."
      : "Не удалось связаться с сервером. Проверь, запущен ли Start-Speaking.cmd.");
  } finally {
    clearTimeout(timeout);
    if (activeRequest === controller) {
      activeRequest = null;
      setSubmitting(false);
    }
  }
});

function setSubmitting(busy) {
  submitButton.disabled = busy;
  if (busy) {
    form.setAttribute("aria-busy", "true");
    submitLabel.textContent = registration ? "Создаём аккаунт…" : "Входим…";
  } else {
    form.removeAttribute("aria-busy");
    submitLabel.textContent = submitText;
  }
}

function showError(message, field) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
  if (field === "login") loginInput.setAttribute("aria-invalid", "true");
  if (field === "password") passwordInput.setAttribute("aria-invalid", "true");
}
