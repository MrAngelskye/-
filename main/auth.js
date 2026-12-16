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
const captcha = document.getElementById("captcha");
const captchaInput = document.getElementById("captcha-answer");
const captchaStatus = document.getElementById("captcha-status");
const captchaImage = document.getElementById("captcha-image");
const captchaAudio = document.getElementById("captcha-audio");
const captchaListen = document.getElementById("captcha-listen");
const captchaRefresh = document.getElementById("captcha-refresh");
let challengeId = "";
let challengeRequest = null;
let challengeDeadline = 0;
let expiryTimer = 0;

document.title = title + " — StackPhrase";
document.getElementById("login-title").textContent = title;
document.getElementById("poster-title").innerHTML = registration
  ? 'Hello, <em>team.</em>' : 'Hello, <em>again.</em>';
document.getElementById("login-hint").hidden = !registration;
document.getElementById("password-hint").hidden = !registration;
document.getElementById("registration-note").hidden = !registration;
passwordInput.autocomplete = registration ? "new-password" : "current-password";
submitLabel.textContent = submitText;
form.action = "/auth-api/" + mode;

document.querySelectorAll("[data-auth-mode]").forEach(link => {
  if (link.dataset.authMode === mode) link.setAttribute("aria-current", "page");
});

function clearChallenge() {
  clearTimeout(expiryTimer);
  challengeDeadline = 0;
  challengeRequest?.abort();
  challengeRequest = null;
  challengeId = "";
  captchaInput.value = "";
  captchaInput.removeAttribute("aria-invalid");
  captchaImage.hidden = true;
  captchaImage.removeAttribute("src");
  captchaAudio.pause();
  captchaAudio.removeAttribute("src");
  captchaAudio.load();
  captchaListen.disabled = true;
  captchaListen.textContent = "Прослушать код";
}

function expireChallenge() {
  if (!challengeDeadline || activeRequest || Date.now() < challengeDeadline) return false;
  const returnFocus = document.activeElement === captchaInput || document.activeElement === captchaListen;
  clearChallenge();
  setSubmitting(false);
  captchaStatus.textContent = "Срок кода истёк. Нажми «Новый код».";
  if (returnFocus) captchaRefresh.focus();
  return true;
}

async function loadChallenge(focus = false) {
  clearChallenge();
  setSubmitting(false);
  if (!["http:", "https:"].includes(location.protocol)) {
    captchaStatus.textContent = "Для входа открой сайт через Start-Speaking.cmd.";
    return;
  }
  const controller = new AbortController();
  challengeRequest = controller;
  captchaRefresh.disabled = true;
  captchaStatus.textContent = "Загружаем код…";
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch("/auth-api/captcha", {
      credentials: "same-origin", cache: "no-store", signal: controller.signal
    });
    const result = await response.json();
    if (challengeRequest !== controller) return;
    if (!response.ok) throw new Error(result.error || "Попробуй запросить код ещё раз.");
    if (!result.id || !result.imageUrl || !result.audioUrl) {
      throw new Error("Сервер вернул неполную проверку. Нажми «Новый код».");
    }
    challengeId = result.id;
    if (Number.isFinite(result.expiresIn) && result.expiresIn > 0) {
      const lifetime = result.expiresIn * 1000;
      challengeDeadline = Date.now() + lifetime;
      expiryTimer = setTimeout(expireChallenge, lifetime);
    }
    captchaImage.src = result.imageUrl;
    captchaImage.hidden = false;
    captchaAudio.src = result.audioUrl;
    captchaListen.disabled = false;
    captchaStatus.textContent = "";
  } catch (error) {
    if (challengeRequest !== controller) return;
    captchaStatus.textContent = error.message && !(error instanceof TypeError || error instanceof SyntaxError || error.name === "AbortError")
      ? error.message : "Не удалось загрузить проверку. Нажми «Новый код».";
  } finally {
    clearTimeout(timeout);
    if (challengeRequest === controller) {
      challengeRequest = null;
      captchaRefresh.disabled = false;
      setSubmitting(false);
      if (focus && challengeId) captchaInput.focus();
    }
  }
}

if (!registration) {
  captcha.hidden = false;
  captcha.disabled = false;
  captchaRefresh.addEventListener("click", () => loadChallenge(true));
  captchaListen.addEventListener("click", async () => {
    if (!captchaAudio.paused) { captchaAudio.pause(); return; }
    const id = challengeId;
    captchaAudio.currentTime = 0;
    try { await captchaAudio.play(); }
    catch { if (challengeId === id) captchaStatus.textContent = "Не удалось воспроизвести аудио. Нажми «Новый код»."; }
  });
  captchaAudio.addEventListener("playing", () => { captchaListen.textContent = "Остановить аудио"; });
  captchaAudio.addEventListener("pause", () => { captchaListen.textContent = "Прослушать код"; });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) expireChallenge(); });
  captchaImage.addEventListener("error", () => {
    if (challengeId) captchaStatus.textContent = "Картинка не загрузилась. Прослушай код или нажми «Новый код».";
  });
  loadChallenge();
} else setSubmitting(false);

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
  if (!registration) clearChallenge();
  setSubmitting(false);
});

window.addEventListener("pageshow", event => {
  if (!event.persisted) return;
  document.body.getBoundingClientRect();
  document.body.classList.add("auth-entering");
  errorMessage.hidden = true;
  loginInput.removeAttribute("aria-invalid");
  passwordInput.removeAttribute("aria-invalid");
  if (!registration) loadChallenge();
});

form.addEventListener("input", () => {
  errorMessage.hidden = true;
  loginInput.removeAttribute("aria-invalid");
  passwordInput.removeAttribute("aria-invalid");
  captchaInput.removeAttribute("aria-invalid");
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (submitButton.disabled) return;
  if (!registration && expireChallenge()) {
    captchaRefresh.focus();
    return;
  }
  errorMessage.hidden = true;
  if (!["http:", "https:"].includes(location.protocol)) {
    showError("Для входа и регистрации открой сайт через Start-Speaking.cmd.");
    return;
  }

  const controller = new AbortController();
  activeRequest = controller;
  setSubmitting(true);
  const timeout = setTimeout(() => controller.abort(), 15000);
  let needsChallenge = !registration;
  let focusChallenge = false;
  try {
    const payload = {login: loginInput.value, password: passwordInput.value};
    if (!registration) {
      payload.captchaId = challengeId;
      payload.captchaAnswer = captchaInput.value;
    }
    const response = await fetch("/auth-api/" + mode, {
      method: "POST",
      credentials: "same-origin",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const result = await response.json().catch(() => null);
    if (activeRequest !== controller) return;
    if (!response.ok) {
      focusChallenge = result?.field === "captcha";
      showError(result?.error || "Сервер пока не принимает вход. Перезапусти Start-Speaking.cmd.", result?.field);
      return;
    }
    if (!result?.user?.login) {
      showError("Сервер вернул неполный ответ. Попробуй ещё раз.");
      return;
    }
    needsChallenge = false;
    window.StackPhraseActivity?.sessionChanged();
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
      if (needsChallenge) loadChallenge(focusChallenge);
    }
  }
});

function setSubmitting(busy) {
  submitButton.disabled = busy || (!registration && !challengeId);
  captcha.disabled = busy || registration;
  captchaInput.disabled = busy || !challengeId;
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
