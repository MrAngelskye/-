(() => {
  "use strict";

  const STORAGE_KEY = "stackphrase.writing.drafts.v1";
  const byId = id => document.getElementById(id);
  const editor = byId("writing-editor");
  const check = byId("check-writing");
  const cancel = byId("cancel-writing");
  const status = byId("writing-status");
  const saveStatus = byId("draft-status");
  const feedback = byId("writing-feedback");
  const selfCheck = byId("self-check-writing");
  const sample = byId("sample-aid");
  const checkedDraft = byId("checked-draft");
  const retryConnection = byId("retry-writing-connection");
  const drafts = new Map();
  const unsavedChanges = new Map();
  let task;
  let pending;
  let available = false;
  let storageProblem = false;

  function emptyDraft() {
    return {text: "", checked: [], result: null, selfChecked: false, sampleUnlocked: false};
  }

  function readSavedDrafts() {
    const raw = localStorage.getItem(STORAGE_KEY);
    try {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === "object" && !Array.isArray(saved)) return saved;
    } catch {}
    return {};
  }

  function readDrafts() {
    try {
      const saved = readSavedDrafts();
      for (const item of writingTasks) {
        const entry = saved?.[item.id];
        const result = entry?.result;
        const hasResult = typeof result?.submittedText === "string" && result.submittedText.length <= 4000
          && validResult(result, result.submittedText);
        drafts.set(item.id, {
          ...emptyDraft(),
          text: typeof entry?.text === "string" ? entry.text.slice(0, 4000) : "",
          checked: item.goals.map((_, index) => entry?.checked?.[index] === true),
          result: hasResult ? result : null,
          selfChecked: entry?.selfChecked === true,
          sampleUnlocked: entry?.sampleUnlocked === true || hasResult
        });
      }
    } catch {
      storageProblem = true;
      for (const item of writingTasks) drafts.set(item.id, emptyDraft());
    }
  }

  function showSaveState() {
    saveStatus.dataset.state = storageProblem ? "error" : "saved";
    saveStatus.textContent = storageProblem
      ? "Не удалось сохранить черновик в браузере. Скопируй текст перед закрытием страницы."
      : editor.value ? "Черновик сохранён в этом браузере." : "Черновик будет сохраняться автоматически.";
  }

  function flushDrafts() {
    if (!unsavedChanges.size) return;
    try {
      const saved = readSavedDrafts();
      for (const [id, changes] of unsavedChanges) {
        saved[id] = {...saved[id], ...changes};
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      unsavedChanges.clear();
      storageProblem = false;
    } catch {
      storageProblem = true;
    }
    showSaveState();
  }

  function saveDraft(changes) {
    unsavedChanges.set(task.id, {...unsavedChanges.get(task.id), ...changes});
    flushDrafts();
  }

  function wordCount(text) {
    return (text.match(/[\p{L}\p{N}]+(?:[’'–-][\p{L}\p{N}]+)*/gu) ?? []).length;
  }

  const recordedDrafts = new Set();

  function recordWritingPractice(taskId, text, context = window.StackPhraseActivity?.capture()) {
    if (!context) return;
    const stamp = [context.generation, context.day, taskId].join("/");
    if (recordedDrafts.has(stamp)) return;
    const words = text.toLowerCase().match(/\b[a-z]+(?:[’'-][a-z]+)*\b/g) ?? [];
    if (words.length >= 8 && new Set(words).size >= 3) {
      recordedDrafts.add(stamp);
      window.StackPhraseActivity?.record("writing-practice", taskId, context);
    }
  }

  function updateEditor() {
    if (!task) return;
    const count = wordCount(editor.value);
    const ending = count % 100 >= 11 && count % 100 <= 14 ? "слов"
      : count % 10 === 1 ? "слово" : count % 10 >= 2 && count % 10 <= 4 ? "слова" : "слов";
    byId("word-count").textContent = count + " " + ending;
    byId("character-count").textContent = editor.value.length + " / 4000";
    byId("word-guidance").textContent = "Ориентир: " + task.minWords + "–" + task.maxWords + " слов";
    check.disabled = !available || !editor.value.trim() || Boolean(pending);
    selfCheck.disabled = !editor.value.trim();
    cancel.hidden = !pending;
    byId("review-time").hidden = !pending;
  }

  function stopReview(message = "") {
    pending?.controller.abort();
    pending = undefined;
    status.textContent = message;
    updateEditor();
  }

  function renderSelfCheck() {
    const draft = drafts.get(task.id);
    sample.hidden = Boolean(task.independent && !draft.sampleUnlocked);
    byId("sample-note").hidden = !sample.hidden;
    const note = byId("self-check-note");
    note.textContent = "";
    if (draft.selfChecked && draft.text.trim()) {
      const missing = task.goals.findIndex((_, index) => !draft.checked[index]);
      note.textContent = missing === -1 ? task.finishTip : task.revisionTips[missing];
    }
  }

  function renderReviewedVersion(result) {
    const older = result.submittedText !== editor.value;
    checkedDraft.hidden = !older;
    const note = byId("feedback-version");
    note.textContent = older ? "Разбор относится к предыдущей версии черновика." : "";
  }

  function renderGoalChecks(result) {
    const list = byId("writing-goal-feedback");
    list.replaceChildren();
    const statuses = {met: "Есть в тексте", partial: "Раскрыто частично", missing: "Стоит добавить"};
    if (!Array.isArray(result.goalChecks) || result.goalChecks.length !== task.goals.length) return;
    const valid = result.goalChecks.every(item => item && Object.hasOwn(statuses, item.status)
      && typeof item.hint === "string" && typeof item.evidence === "string"
      && (item.status === "missing" ? item.evidence === ""
        : item.evidence.trim() && result.submittedText.includes(item.evidence)));
    if (!valid) return;
    result.goalChecks.forEach((item, index) => {
      const row = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = task.goals[index] + " " + statuses[item.status] + ".";
      row.append(title);
      if (item.evidence) {
        const quote = document.createElement("q");
        quote.lang = "en";
        quote.textContent = item.evidence;
        const paragraph = document.createElement("p");
        paragraph.append(quote);
        row.append(paragraph);
      }
      const hint = document.createElement("p");
      hint.textContent = item.hint;
      row.append(hint);
      list.append(row);
    });
  }

  function renderResult() {
    const result = drafts.get(task.id).result;
    feedback.hidden = !result;
    if (!result) return;
    byId("checked-draft-text").textContent = result.submittedText;
    renderReviewedVersion(result);
    byId("writing-summary").textContent = result.summary;
    byId("writing-task-feedback").textContent = result.taskFeedback;
    byId("writing-next-step").textContent = result.nextStep;
    byId("writing-no-corrections").hidden = result.corrections.length > 0;
    renderGoalChecks(result);
    byId("writing-corrections").replaceChildren(...result.corrections.map(item => {
      const row = document.createElement("li");
      const pair = document.createElement("p");
      pair.className = "correction-pair";
      const original = document.createElement("span");
      original.className = "correction-original";
      original.lang = "en";
      original.textContent = item.original;
      const fixed = document.createElement("strong");
      fixed.lang = "en";
      fixed.textContent = item.correction;
      pair.append(original, " → ", fixed);
      const detail = document.createElement("p");
      detail.className = "correction-detail";
      detail.textContent = item.explanation;
      row.append(pair, detail);
      return row;
    }));
  }

  function selectTask(item) {
    stopReview();
    task = item;
    for (const button of byId("writing-tasks").querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.task === item.id));
    }
    byId("task-level").textContent = item.level + " · " + item.minWords + "–" + item.maxWords + " слов";
    byId("task-title").textContent = item.title;
    byId("task-prompt").textContent = item.prompt;
    byId("task-guide").hidden = !item.guide;
    byId("task-guide").textContent = item.guide || "";
    byId("writing-example").textContent = item.example;
    sample.open = false;
    checkedDraft.open = false;
    byId("phrase-aid").open = false;
    byId("writing-phrases").replaceChildren(...item.phrases.map(text => {
      const row = document.createElement("li");
      row.textContent = text;
      return row;
    }));
    const draft = drafts.get(item.id);
    editor.value = draft.text;
    byId("writing-goals").replaceChildren(...item.goals.map((text, index) => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = draft.checked[index] === true;
      input.dataset.index = index;
      label.append(input, text);
      return label;
    }));
    renderSelfCheck();
    renderResult();
    updateEditor();
    showSaveState();
  }

  function validResult(value, text) {
    return value && typeof value.summary === "string" && typeof value.taskFeedback === "string"
      && typeof value.nextStep === "string" && Array.isArray(value.corrections)
      && value.corrections.every(item => item && typeof item === "object" && typeof item.original === "string" && item.original.length > 0
        && text.includes(item.original) && typeof item.correction === "string" && item.original.trim() !== item.correction.trim()
        && typeof item.explanation === "string");
  }

  async function reviewText() {
    if (!available || pending || !editor.value.trim()) return;
    const submittedText = editor.value;
    const taskId = task.id;
    const practice = window.StackPhraseActivity?.capture();
    const token = {controller: new AbortController(), timedOut: false};
    pending = token;
    status.textContent = "Проверяю текст…";
    byId("review-time").textContent = "0 с";
    const started = Date.now();
    const elapsed = setInterval(() => {
      if (pending === token) byId("review-time").textContent = Math.floor((Date.now() - started) / 1000) + " с";
    }, 1000);
    const timeout = setTimeout(() => { token.timedOut = true; token.controller.abort(); }, 60000);
    updateEditor();
    try {
      const response = await fetch("/writing-api/review", {
        method: "POST", signal: token.controller.signal,
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({taskId, text: submittedText})
      });
      let result;
      try { result = await response.json(); } catch { throw new Error("Сервис не вернул разбор. Текст остался в поле, попробуй ещё раз."); }
      if (pending !== token || token.controller.signal.aborted || task.id !== taskId || editor.value !== submittedText) return;
      if (!response.ok) throw new Error(result.error || "Не удалось проверить текст. Попробуй ещё раз.");
      if (!validResult(result, submittedText)) throw new Error("В разборе есть неточный фрагмент. Текст остался в поле, попробуй проверить его ещё раз.");
      const draft = drafts.get(taskId);
      draft.result = {...result, submittedText};
      draft.sampleUnlocked = true;
      saveDraft({result: draft.result, sampleUnlocked: true});
      recordWritingPractice(taskId, submittedText, practice);
      checkedDraft.open = false;
      renderSelfCheck();
      renderResult();
      status.textContent = "Разбор готов. Внеси правки в черновик и при желании проверь его ещё раз.";
    } catch (error) {
      if (pending === token) {
        status.textContent = token.timedOut
          ? "Проверка заняла больше минуты. Текст остался в поле. Попробуй ещё раз чуть позже."
          : token.controller.signal.aborted ? "Проверка отменена. Текст остался в поле."
            : error.name === "Error" ? error.message : "Связь прервалась. Текст остался в поле, попробуй ещё раз.";
      }
    } finally {
      clearTimeout(timeout);
      clearInterval(elapsed);
      if (pending === token) { pending = undefined; updateEditor(); }
    }
  }

  async function connect() {
    if (!/^https?:$/.test(location.protocol)) {
      byId("writing-connection").textContent = "Сверь черновик с пунктами задания. Текст остаётся в этом браузере.";
      return;
    }
    retryConnection.disabled = true;
    try {
      const response = await fetch("/speaking-api/status", {cache: "no-store", signal: AbortSignal.timeout(8000)});
      const value = await response.json();
      available = response.ok && value.configured === true;
      check.closest(".writing-actions").hidden = !available;
      document.querySelector(".privacy-note").hidden = !available;
      if (value.studentMode !== false) {
        retryConnection.hidden = true;
        byId("writing-connection").textContent = "Текст остаётся в браузере. Когда закончишь, нажми «Сверить черновик».";
        updateEditor();
        return;
      }
      byId("writing-connection").textContent = available ? "" : "Проверка пока не подключена. Можно написать текст и пройти самопроверку.";
    } catch {
      byId("writing-connection").textContent = "Проверка недоступна по этому адресу. Открой страницу через Start-Speaking.cmd или выполни самопроверку по пунктам задания.";
    }
    retryConnection.hidden = available;
    retryConnection.disabled = false;
    updateEditor();
  }

  readDrafts();
  for (const item of writingTasks) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.task = item.id;
    const level = document.createElement("span");
    level.textContent = item.level;
    const title = document.createElement("strong");
    title.lang = "en";
    title.textContent = item.title;
    button.append(level, title);
    button.addEventListener("click", () => { if (task !== item) selectTask(item); });
    byId("writing-tasks").append(button);
  }
  editor.addEventListener("input", () => {
    const draft = drafts.get(task.id);
    const changed = draft.result && draft.result.submittedText !== editor.value;
    stopReview(changed && available ? "Текст изменён. Для нового разбора отправь его ещё раз." : "");
    draft.text = editor.value;
    draft.selfChecked = false;
    if (draft.result) renderReviewedVersion(draft.result);
    renderSelfCheck();
    saveDraft({text: draft.text, selfChecked: false});
    recordWritingPractice(task.id, draft.text);
  });
  byId("writing-goals").addEventListener("change", event => {
    const input = event.target;
    if (!input.matches("input[type=checkbox]")) return;
    const draft = drafts.get(task.id);
    draft.checked[Number(input.dataset.index)] = input.checked;
    renderSelfCheck();
    saveDraft({checked: draft.checked});
  });
  selfCheck.addEventListener("click", () => {
    if (!editor.value.trim()) return;
    const draft = drafts.get(task.id);
    draft.selfChecked = true;
    draft.sampleUnlocked = true;
    saveDraft({selfChecked: true, sampleUnlocked: true});
    recordWritingPractice(task.id, editor.value);
    renderSelfCheck();
  });
  check.addEventListener("click", reviewText);
  retryConnection.addEventListener("click", connect);
  cancel.addEventListener("click", () => stopReview("Проверка отменена. Текст остался в поле."));
  window.addEventListener("pagehide", () => {
    stopReview();
    flushDrafts();
  });
  const taskId = new URLSearchParams(location.search).get("task");
  selectTask(writingTasks.find(item => item.id === taskId) ?? writingTasks[0]);
  byId("writing-workspace").hidden = false;
  connect();
})();
