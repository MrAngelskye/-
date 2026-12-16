(() => {
  const sections = {
    Vocabulary: {
      "word-saved": {one: "запись в словарь", few: "записи в словарь", many: "записей в словарь"},
      "card-reviewed": {one: "карточка", few: "карточки", many: "карточек"},
      "deck-round": {one: "разобранная стопка", few: "разобранные стопки", many: "разобранных стопок"}
    },
    Reading: {
      "reading-passage": {one: "прочитанный текст", few: "прочитанных текста", many: "прочитанных текстов"},
      "reading-lookup": {one: "перевод", few: "перевода", many: "переводов"},
      "reading-quiz": {one: "тест", few: "теста", many: "тестов"}
    },
    Listening: {
      "listening-audio": {one: "аудиоурок", few: "аудиоурока", many: "аудиоуроков"},
      "listening-custom": {one: "свой текст", few: "своих текста", many: "своих текстов"},
      "listening-quiz": {one: "тест", few: "теста", many: "тестов"}
    },
    Writing: {
      "writing-practice": {one: "письменная работа", few: "письменные работы", many: "письменных работ"}
    },
    Speaking: {
      "speaking-practice": {one: "устное задание", few: "устных задания", many: "устных заданий"}
    },
    "Учебник и практикум": {
      "unit-answer": {one: "ответ", few: "ответа", many: "ответов"}
    }
  };
  const kinds = new Set(Object.values(sections).flatMap(Object.keys));
  if (typeof module !== "undefined" && module.exports) {
    module.exports = kinds;
    return;
  }

  const endpoint = "/auth-api/activity";
  const onWebsite = ["http:", "https:"].includes(location.protocol);
  const prefix = "stackphrase.activity.v1/";
  const guestPrefix = prefix + "guest/";
  const sessionNotice = prefix + "session-change";
  const sessionHint = prefix + "owner";
  const waitingKey = prefix + "waiting";
  const temporaryKeys = new Set();
  const waiting = new Set();
  let owner;
  let accountDays = null;
  let generation = 0;
  let syncing = null;
  let syncAgain = false;
  let offline = false;
  let midnightTimer;

  function localDay(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return [date.getFullYear(), month, day].join("-");
  }

  function countStreak(days, today) {
    const cursor = new Date(today + "T12:00:00Z");
    if (!days[today]) cursor.setUTCDate(cursor.getUTCDate() - 1);
    let count = 0;
    while (days[cursor.toISOString().slice(0, 10)]) {
      count++;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    return count;
  }

  function storedKeys(start) {
    const keys = new Set();
    for (const key of temporaryKeys) if (key.startsWith(start)) keys.add(key);
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(start)) keys.add(key);
      }
    } catch {}
    return keys;
  }

  function saveKey(key) {
    if (temporaryKeys.has(key)) return false;
    try {
      if (localStorage.getItem(key) !== null) return false;
      localStorage.setItem(key, "1");
    } catch {
      temporaryKeys.add(key);
    }
    return true;
  }

  function removeKey(key) {
    temporaryKeys.delete(key);
    try { localStorage.removeItem(key); } catch {}
  }

  function guestDays() {
    const days = {};
    for (const entry of storedKeys(guestPrefix)) {
      const [day, kind] = entry.slice(guestPrefix.length).split("/");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !kinds.has(kind)) continue;
      const counts = days[day] ??= {};
      counts[kind] = (counts[kind] || 0) + 1;
    }
    return days;
  }

  function notify() {
    window.dispatchEvent(new Event("study-activity-change"));
  }

  function pendingPrefix(login) {
    return prefix + "pending/" + encodeURIComponent(login) + "/";
  }

  function rememberOwner(login) {
    try {
      if (login === undefined) sessionStorage.removeItem(sessionHint);
      else sessionStorage.setItem(sessionHint, login || "");
    } catch {}
  }

  function saveWaiting() {
    try {
      if (waiting.size) sessionStorage.setItem(waitingKey, JSON.stringify([...waiting]));
      else sessionStorage.removeItem(waitingKey);
    } catch {}
  }

  function assignWaiting(login) {
    const start = login ? pendingPrefix(login) : guestPrefix;
    for (const entry of waiting) saveKey(start + entry);
    waiting.clear();
    saveWaiting();
  }

  async function readAccount(version) {
    const response = await fetch(endpoint, {
      credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(5000)
    });
    let data;
    if (response.status === 404 || (response.ok && !response.headers.get("content-type")?.includes("application/json"))) {
      data = {user: null, days: {}};
    } else {
      if (!response.ok) throw new Error("Календарь пока недоступен.");
      data = await response.json();
      if (!(data.user === null || typeof data.user === "string") || !data.days || typeof data.days !== "object") {
        throw new Error("Не удалось прочитать календарь.");
      }
    }
    if (version !== generation) return;
    owner = data.user;
    accountDays = owner ? data.days : null;
    rememberOwner(owner);
    if (waiting.size) assignWaiting(owner);
    offline = false;
  }

  async function synchronize() {
    const version = generation;
    try {
      await readAccount(version);
      if (!owner || version !== generation) return;
      const start = pendingPrefix(owner);
      let refresh = false;
      for (const entry of storedKeys(start)) {
        if (version !== generation) return;
        const [day, kind, key] = entry.slice(start.length).split("/");
        const response = await fetch(endpoint, {
          method: "POST", credentials: "same-origin", keepalive: true,
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({owner, day, kind, key}), signal: AbortSignal.timeout(5000)
        });
        if (version !== generation) return;
        if (response.status === 401 || response.status === 409) {
          refresh = true;
          break;
        }
        if (response.status === 400) {
          removeKey(entry);
          continue;
        }
        if (!response.ok) break;
        removeKey(entry);
        refresh = true;
      }
      if (refresh) await readAccount(version);
    } catch {
      if (version !== generation) return;
      offline = true;
      if (owner === undefined) {
        try {
          const hint = sessionStorage.getItem(sessionHint);
          if (hint !== null) {
            owner = hint || null;
            if (waiting.size) assignWaiting(owner);
          }
        } catch {}
      }
    }
  }

  function sync() {
    if (!onWebsite) {
      owner = null;
      notify();
      return Promise.resolve();
    }
    if (syncing) {
      syncAgain = true;
      return syncing;
    }
    syncing = (async () => {
      do {
        syncAgain = false;
        await synchronize();
      } while (syncAgain);
    })().finally(() => {
      syncing = null;
      notify();
    });
    return syncing;
  }

  async function getSummary({refresh = false} = {}) {
    if (refresh) await (syncing || sync());
    else if (owner === undefined) await (syncing || initialSync);
    if (owner === undefined || (owner && !accountDays)) {
      throw new Error("Нет связи с календарём. Попробуй ещё раз.");
    }
    const days = owner ? accountDays : guestDays();
    const today = localDay(new Date());
    return {
      days, today, streak: countStreak(days, today), source: owner ? "account" : "device",
      pending: Boolean(owner && storedKeys(pendingPrefix(owner)).size),
      offline: Boolean(owner && offline),
      temporary: !owner && temporaryKeys.size > 0
    };
  }

  function capture() {
    return {day: localDay(new Date()), owner, generation};
  }

  async function record(kind, id, context = capture()) {
    if (!kinds.has(kind) || typeof id !== "string" || !id) return;
    try {
      const bytes = new TextEncoder().encode(id);
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      const key = Array.from(new Uint8Array(digest, 0, 16), byte => byte.toString(16).padStart(2, "0")).join("");
      const entry = context.day + "/" + kind + "/" + key;
      let login = context.owner;
      if (login === undefined) {
        if (context.generation !== generation) return;
        login = owner;
        if (login === undefined) {
          waiting.add(entry);
          saveWaiting();
          await (syncing || sync());
          return;
        }
      }
      const start = login ? pendingPrefix(login) : guestPrefix;
      const added = saveKey(start + entry);
      if (login !== owner) return;
      if (login) await sync();
      else if (added) notify();
    } catch {}
  }

  function resetIdentity() {
    generation++;
    owner = undefined;
    accountDays = null;
    waiting.clear();
    saveWaiting();
    rememberOwner(undefined);
    window.dispatchEvent(new Event("study-session-change"));
    sync();
  }

  function sessionChanged() {
    try { localStorage.setItem(sessionNotice, String(Date.now())); } catch {}
    resetIdentity();
  }

  function watchMidnight() {
    clearTimeout(midnightTimer);
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    midnightTimer = setTimeout(() => {
      notify();
      watchMidnight();
    }, tomorrow - now + 50);
  }

  try {
    const entries = JSON.parse(sessionStorage.getItem(waitingKey));
    if (Array.isArray(entries)) {
      for (const entry of entries) {
        if (typeof entry === "string" && /^\d{4}-\d{2}-\d{2}\/[a-z-]+\/[\da-f]{32}$/.test(entry)) waiting.add(entry);
      }
    }
  } catch {}
  const initialSync = sync();
  window.StackPhraseActivity = {sections, getSummary, record, capture, sessionChanged};
  window.addEventListener("storage", event => {
    if (event.key === sessionNotice || event.key === null) resetIdentity();
    else if (event.key?.startsWith(guestPrefix) && !owner) notify();
    else if (owner && event.newValue === null && event.key?.startsWith(pendingPrefix(owner))) sync();
  });
  window.addEventListener("online", sync);
  window.addEventListener("pageshow", event => {
    if (event.persisted) sync();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      watchMidnight();
      sync();
    }
  });
  watchMidnight();
})();
