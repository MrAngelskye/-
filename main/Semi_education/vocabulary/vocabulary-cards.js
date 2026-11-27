"use strict";

// Карточки используют тот же словарь. Отдельную копию слов не сохраняем.
function createVocabularyCards({getWords, removeWord, restoreWord, focusEditor}) {
  const byId = id => document.getElementById(id);
  const dictionaryTab = byId("dictionary-tab");
  const cardsTab = byId("cards-tab");
  const dictionaryPanel = byId("dictionary-panel");
  const cardsPanel = byId("cards-panel");
  const card = byId("review-card");
  const stage = byId("card-stage");
  const front = byId("card-front");
  const back = byId("card-back");
  const wrongButton = byId("card-wrong");
  const correctButton = byId("card-correct");
  const deleteButton = byId("card-delete");
  const undoButton = byId("card-undo");
  const status = byId("card-status");
  const directionSelect = byId("review-direction");
  const reviewKeyPrefix = "english.vocabulary.review.v1:";
  const directionKey = "english.vocabulary.review-direction";
  const maxCardLength = 140;
  const day = 24 * 60 * 60 * 1000;
  const intervals = [1, 3, 7, 14, 30];
  const dateFormat = new Intl.DateTimeFormat("ru", {day: "numeric", month: "long"});
  const correct = new Set();
  const wrong = new Set();
  const removed = new Set();

  let queue = [];
  let dueOnly = true;
  let dictionaryVersion = null;
  let revealed = false;
  let drag = null;
  let suppressClick = false;
  let cardMotion = null;
  let busy = false;
  let pending = false;
  let lastDeleted = null;

  const restingPose = {x: 0, y: 0, rotation: 0, scale: 1, opacity: 1};
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  try { directionSelect.value = localStorage.getItem(directionKey) === "ru" ? "ru" : "en"; }
  catch { /* Направление можно поменять в этой вкладке. */ }

  function reviewKey(word) {
    return reviewKeyPrefix + directionSelect.value + ":" + word.id;
  }

  function reviewRecord(word) {
    try {
      const record = JSON.parse(localStorage.getItem(reviewKey(word)));
      if (record?.revision === (word.revision ?? null) && Number.isFinite(record.dueAt)
          && record.dueAt >= 0 && record.dueAt <= 8.64e15
          && Number.isInteger(record.streak) && record.streak >= 0 && record.streak <= intervals.length) {
        return record;
      }
    } catch { /* Слово всё равно можно повторить в этой вкладке. */ }
    return null;
  }

  function rememberAnswer(word, recalled) {
    const previous = reviewRecord(word);
    const streak = recalled ? Math.min((previous?.streak ?? 0) + 1, intervals.length) : 0;
    const dueAt = Date.now() + (streak ? intervals[streak - 1] * day : 0);
    try {
      localStorage.setItem(reviewKey(word), JSON.stringify({dueAt, streak, revision: word.revision ?? null}));
      return dueAt;
    } catch {
      return null;
    }
  }

  function reviewableWords() {
    return getWords().filter(word => Math.max(word.english.length, word.russian.length) <= maxCardLength);
  }

  function dueWords(words) {
    const now = Date.now();
    return words.map(word => ({id: word.id, review: reviewRecord(word)}))
      .filter(({review}) => !review || review.dueAt <= now)
      .sort((first, second) => (first.review?.dueAt ?? Infinity) - (second.review?.dueAt ?? Infinity))
      .map(({id}) => id);
  }

  function readPose() {
    const style = getComputedStyle(card);
    const matrix = new DOMMatrixReadOnly(style.transform === "none" ? undefined : style.transform);
    return {
      x: matrix.m41,
      y: matrix.m42,
      rotation: Math.atan2(matrix.b, matrix.a) * 180 / Math.PI,
      scale: Math.hypot(matrix.a, matrix.b),
      opacity: Number(style.opacity)
    };
  }

  function poseFrame(pose, offset) {
    return {
      transform: "translate(" + pose.x + "px, " + pose.y + "px) rotate("
        + pose.rotation + "deg) scale(" + pose.scale + ")",
      opacity: pose.opacity,
      ...(offset === undefined ? {} : {offset})
    };
  }

  function setPose(pose) {
    const frame = poseFrame(pose);
    card.style.transform = frame.transform;
    card.style.opacity = frame.opacity;
  }

  function stopMotion() {
    if (!cardMotion) return;
    cardMotion.onfinish = null;
    cardMotion.cancel();
    cardMotion = null;
    delete card.dataset.moving;
  }

  function animateCard(poses, duration, onFinish = () => {}) {
    stopMotion();
    const lastPose = poses[poses.length - 1];
    if (reducedMotion.matches || typeof card.animate !== "function") {
      setPose(lastPose);
      onFinish();
      return;
    }
    const animation = card.animate(poses.map(pose => poseFrame(pose, pose.offset)), {
      duration,
      easing: "cubic-bezier(.22, .68, .32, 1)",
      fill: "forwards"
    });
    cardMotion = animation;
    card.dataset.moving = "true";
    animation.onfinish = () => {
      if (cardMotion !== animation) return;
      setPose(lastPose);
      stopMotion();
      onFinish();
    };
  }

  function returnToStack() {
    const start = readPose();
    delete card.dataset.intent;
    delete stage.dataset.intent;
    animateCard([
      {...start, offset: 0},
      {x: -start.x * 0.035, y: -start.y * 0.035, rotation: 0, scale: 1, opacity: 1, offset: 0.8},
      {...restingPose, offset: 1}
    ], 400);
  }

  function currentWord() {
    return getWords().find(word => word.id === queue[0]);
  }

  function startReview(ids) {
    finishExit();
    cancelDrag();
    const words = reviewableWords();
    const savedIds = new Set(words.map(word => word.id));
    dueOnly = ids === undefined;
    queue = dueOnly ? dueWords(words) : [...new Set(ids)].filter(id => savedIds.has(id));
    correct.clear();
    wrong.clear();
    removed.clear();
    dictionaryVersion = JSON.stringify(getWords());
    render();
  }

  function syncQueue() {
    const words = reviewableWords();
    const remaining = dueOnly ? dueWords(words) : words.map(word => word.id);
    const remainingIds = new Set(remaining);
    const next = queue.filter(id => remainingIds.has(id));
    if (dueOnly) {
      const seen = new Set([...next, ...correct, ...wrong, ...removed]);
      next.push(...remaining.filter(id => !seen.has(id)));
    }
    const version = JSON.stringify(getWords());
    const changed = version !== dictionaryVersion || next.length !== queue.length
      || next.some((id, index) => id !== queue[index]);
    queue = next;
    dictionaryVersion = version;
    if (lastDeleted && getWords().some(word => word.id === lastDeleted.word.id)) {
      lastDeleted = null;
      undoButton.hidden = true;
    }
    return changed;
  }

  function refresh(message = "") {
    if (cardsPanel.hidden || busy || pending) return;
    if (syncQueue()) {
      const focused = document.activeElement === card || Boolean(message);
      cancelDrag();
      render(focused);
    }
    if (message) status.textContent = message;
  }

  function selectTab(showCards, focusTab = false) {
    finishExit();
    cancelDrag();
    dictionaryPanel.hidden = showCards;
    cardsPanel.hidden = !showCards;
    if (showCards) refresh();
    dictionaryTab.setAttribute("aria-selected", String(!showCards));
    cardsTab.setAttribute("aria-selected", String(showCards));
    dictionaryTab.tabIndex = showCards ? -1 : 0;
    cardsTab.tabIndex = showCards ? 0 : -1;
    if (focusTab) (showCards ? cardsTab : dictionaryTab).focus();
  }

  function updateButtons() {
    const blocked = busy || pending;
    wrongButton.disabled = correctButton.disabled = blocked || !revealed;
    deleteButton.disabled = blocked || !currentWord();
    directionSelect.disabled = undoButton.disabled = blocked;
    card.setAttribute("aria-busy", String(blocked));
  }

  function render(focus = false, animate = false) {
    stopMotion();
    revealed = false;
    delete card.dataset.ready;
    delete card.dataset.exit;
    delete card.dataset.intent;
    delete stage.dataset.exiting;
    delete stage.dataset.intent;
    setPose(restingPose);
    card.setAttribute("aria-pressed", "false");
    const word = currentWord();
    const reviewable = reviewableWords();
    const completed = correct.size + wrong.size + removed.size;
    const total = completed + queue.length;

    byId("review-correct").textContent = correct.size;
    byId("review-wrong").textContent = wrong.size;
    byId("review-deleted").textContent = removed.size;
    byId("card-position").textContent = word
      ? "Карточка " + (completed + 1) + " из " + total
      : (total ? total + " из " + total : "");
    byId("review-excluded").hidden = reviewable.length === getWords().length;
    byId("review-active").hidden = !word;
    byId("review-empty").hidden = Boolean(word) || reviewable.length !== 0;
    byId("review-complete").hidden = Boolean(word) || reviewable.length === 0;
    byId("review-retry").disabled = wrong.size === 0;
    byId("review-transfer").hidden = correct.size + wrong.size === 0;
    updateButtons();

    if (word) {
      const fromEnglish = directionSelect.value === "en";
      const inputLang = fromEnglish ? "en" : "ru";
      const outputLang = fromEnglish ? "ru" : "en";
      const prompt = fromEnglish ? word.english : word.russian;
      const answer = fromEnglish ? word.russian : word.english;
      byId("card-front-language").textContent = fromEnglish ? "Английский" : "Русский";
      byId("card-back-language").textContent = fromEnglish ? "Русский" : "Английский";
      const promptNode = byId("card-word");
      const answerNode = byId("card-translation");
      const original = byId("card-original");
      promptNode.textContent = original.textContent = prompt;
      promptNode.lang = original.lang = inputLang;
      answerNode.textContent = answer;
      answerNode.lang = outputLang;
      const example = byId("card-context");
      example.textContent = typeof word.context === "string" ? word.context.slice(0, 240) : "";
      example.hidden = !example.textContent;
      byId("card-instructions").textContent = fromEnglish
        ? "Вспомни перевод до переворота. После переворота оцени свой ответ."
        : "Попробуй произнести выражение по-английски до переворота. Затем оцени свой ответ.";
      card.dataset.long = String(Math.max(word.english.length, word.russian.length) > 35);
      front.setAttribute("aria-hidden", "false");
      back.setAttribute("aria-hidden", "true");
      if (animate) {
        animateCard([
          {x: 0, y: 16, rotation: -1.5, scale: 0.96, opacity: 0, offset: 0},
          {x: 0, y: -1, rotation: 0, scale: 1.003, opacity: 1, offset: 0.8},
          {...restingPose, offset: 1}
        ], 340);
      }
      if (focus) card.focus({preventScroll: true});
    } else {
      const summary = byId("review-summary");
      const title = byId("review-complete-title");
      if (completed) {
        title.textContent = "Подборка закончена.";
        summary.textContent = "Вспомнил " + correct.size + " · Повторить " + wrong.size + " · Удалено " + removed.size;
      } else {
        const next = reviewable.reduce((earliest, word) =>
          Math.min(earliest, reviewRecord(word)?.dueAt ?? Infinity), Infinity);
        title.textContent = "Пока нет карточек на повторение.";
        summary.textContent = Number.isFinite(next)
          ? "Ближайшее повторение " + dateFormat.format(next) + "."
          : "Можно повторить все слова сейчас.";
      }
      if (focus) {
        byId(reviewable.length ? "review-complete-title" : "review-empty-title")
          .focus({preventScroll: true});
      }
    }
  }

  function flipCard() {
    const word = currentWord();
    if (!word || busy || pending || drag) return;
    revealed = !revealed;
    card.dataset.ready = "true";
    card.setAttribute("aria-pressed", String(revealed));
    front.setAttribute("aria-hidden", String(revealed));
    back.setAttribute("aria-hidden", String(!revealed));
    updateButtons();
  }

  function finishExit(focus = false, animateNext = false) {
    if (!busy) return;
    stopMotion();
    busy = false;
    syncQueue();
    render(focus, animateNext);
  }

  function answer(action) {
    const word = currentWord();
    if (!word || busy || pending) return false;
    if (action !== "delete" && !revealed) {
      status.textContent = "Сначала нажми на карточку и открой перевод.";
      return false;
    }

    if (action === "delete") {
      deleteCurrentWord(word);
    } else {
      const recalled = action === "correct";
      const dueAt = rememberAnswer(word, recalled);
      (recalled ? correct : wrong).add(word.id);
      status.textContent = dueAt === null ? "Ответ отмечен в этой подборке. Записать дату повторения не удалось."
        : (recalled ? "Следующее повторение " + dateFormat.format(dueAt) + "."
          : "Это слово можно повторить сегодня.");
      moveToNextCard(action);
    }
    return true;
  }

  async function deleteCurrentWord(word) {
    pending = true;
    updateButtons();
    const deletion = await removeWord(word.id);
    pending = false;
    if (!deletion) {
      refresh();
      returnToStack();
      updateButtons();
      status.textContent = getWords().some(saved => saved.id === word.id)
        ? "Не удалось удалить слово. Попробуй ещё раз." : "Слово уже удалено в другой вкладке.";
      return;
    }
    lastDeleted = deletion;
    removed.add(word.id);
    undoButton.hidden = false;
    status.textContent = "«" + deletion.word.english + "» удалено из словаря.";
    moveToNextCard("delete");
  }

  function moveToNextCard(action) {
    queue.shift();
    busy = true;
    updateButtons();
    if (cardsPanel.hidden) {
      finishExit();
      return;
    }
    card.dataset.exit = action;
    stage.dataset.exiting = "true";

    // Продолжаем движение от точки отпускания, без скачка в центр.
    const start = readPose();
    const direction = action === "wrong" ? -1 : 1;
    const end = action === "delete"
      ? {x: start.x * 0.45, y: Math.max(start.y + 130, 165), rotation: start.rotation * 0.4, scale: 0.9, opacity: 0}
      : {x: start.x + direction * 170, y: start.y - 24, rotation: direction * 14, scale: 0.94, opacity: 0};
    animateCard([
      {...start, offset: 0},
      {
        x: start.x + (end.x - start.x) * 0.48,
        y: start.y + (end.y - start.y) * 0.48,
        rotation: start.rotation + (end.rotation - start.rotation) * 0.48,
        scale: start.scale + (end.scale - start.scale) * 0.48,
        opacity: start.opacity * 0.66,
        offset: 0.55
      },
      {...end, offset: 1}
    ], 520, () => finishExit(!cardsPanel.hidden, true));
  }

  async function undoDelete() {
    if (!lastDeleted || busy || pending) return;
    const deletion = lastDeleted;
    pending = true;
    updateButtons();
    const restored = await restoreWord(deletion);
    pending = false;
    if (!restored) {
      updateButtons();
      status.textContent = "Не удалось вернуть слово. Проверь, есть ли уже такая пара.";
      return;
    }
    const {word} = deletion;
    removed.delete(word.id);
    if (!queue.includes(word.id)) queue.unshift(word.id);
    lastDeleted = null;
    undoButton.hidden = true;
    render(!cardsPanel.hidden);
    status.textContent = "«" + word.english + "» возвращено в словарь и в карточки.";
  }

  function dragIntent(x, y) {
    const threshold = Math.min(110, Math.max(60, card.offsetWidth * 0.22));
    if (y > threshold && y > Math.abs(x) * 1.2) return "delete";
    if (Math.abs(x) > threshold && Math.abs(x) > Math.abs(y) * 1.1) {
      return x > 0 ? "correct" : "wrong";
    }
    return null;
  }

  function releaseDrag() {
    const pointerId = drag?.id;
    if (drag?.moved) suppressClick = true;
    drag = null;
    if (pointerId !== undefined && card.hasPointerCapture(pointerId)) {
      card.releasePointerCapture(pointerId);
    }
    delete card.dataset.dragging;
  }

  function cancelDrag() {
    if (!drag) return;
    releaseDrag();
    if (!busy) returnToStack();
  }

  function startDrag(event) {
    if (busy || pending || !currentWord() || !event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    const base = readPose();
    stopMotion();
    setPose(base);
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0, moved: false, base};
    card.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    drag.dx = event.clientX - drag.x;
    drag.dy = event.clientY - drag.y;
    if (Math.hypot(drag.dx, drag.dy) > 8) drag.moved = true;
    if (!drag.moved) return;

    card.dataset.dragging = "true";
    // У края движение становится мягче: удерживаемая карточка остаётся в поле зрения.
    const limitX = Math.min(260, Math.max(72, (stage.clientWidth - card.offsetWidth) / 2 + card.offsetWidth * 0.12));
    const limitY = Math.min(150, card.offsetHeight * 0.35);
    const x = drag.base.x + limitX * Math.tanh(drag.dx / limitX);
    const y = drag.base.y + limitY * Math.tanh(drag.dy / limitY);
    const progress = Math.min(1, Math.hypot(drag.dx, drag.dy) / (card.offsetWidth * 0.45));
    setPose({
      x,
      y,
      rotation: Math.max(-10, Math.min(10, x / 24)),
      scale: 1 - progress * 0.02,
      opacity: 1 - progress * 0.26
    });
    const intent = dragIntent(drag.dx, drag.dy);
    if (intent) {
      card.dataset.intent = intent;
      stage.dataset.intent = intent;
      byId("card-drag-label").textContent = intent === "delete" ? "Удалить из словаря ↓"
        : (revealed ? (intent === "correct" ? "Вспомнил →" : "← Не вспомнил") : "Сначала открой перевод");
    } else {
      delete card.dataset.intent;
      delete stage.dataset.intent;
    }
  }

  function endDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    moveDrag(event);
    const intent = dragIntent(event.clientX - drag.x, event.clientY - drag.y);
    const moved = drag.moved;
    releaseDrag();
    if (!moved) {
      returnToStack();
      return;
    }

    suppressClick = true;
    if (!intent || !answer(intent)) returnToStack();
  }

  dictionaryTab.addEventListener("click", () => selectTab(false));
  cardsTab.addEventListener("click", () => selectTab(true));
  for (const tab of [dictionaryTab, cardsTab]) {
    tab.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const showCards = event.key === "End" || (event.key !== "Home" && tab === dictionaryTab);
      selectTab(showCards, true);
    });
  }

  card.addEventListener("click", event => {
    if (suppressClick && event.detail !== 0) return;
    flipCard();
  });
  card.addEventListener("pointerdown", startDrag);
  card.addEventListener("pointermove", moveDrag);
  card.addEventListener("pointerup", endDrag);
  card.addEventListener("pointercancel", cancelDrag);
  card.addEventListener("lostpointercapture", () => { if (drag) cancelDrag(); });
  window.addEventListener("blur", cancelDrag);
  card.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      cancelDrag();
      return;
    }
    const actions = {ArrowLeft: "wrong", ArrowRight: "correct", ArrowDown: "delete"};
    if (!actions[event.key] || event.repeat) return;
    event.preventDefault();
    cancelDrag();
    answer(actions[event.key]);
  });
  wrongButton.addEventListener("click", () => answer("wrong"));
  correctButton.addEventListener("click", () => answer("correct"));
  deleteButton.addEventListener("click", () => answer("delete"));
  undoButton.addEventListener("click", undoDelete);
  byId("cards-add-word").addEventListener("click", () => {
    selectTab(false);
    focusEditor();
  });
  byId("review-restart").addEventListener("click", () => {
    if (pending) return;
    startReview(reviewableWords().map(word => word.id));
    status.textContent = "Начата новая подборка.";
    card.focus({preventScroll: true});
  });
  byId("review-retry").addEventListener("click", () => {
    if (pending) return;
    startReview([...wrong]);
    status.textContent = "Повторяем слова, которые не удалось вспомнить.";
    card.focus({preventScroll: true});
  });
  directionSelect.addEventListener("change", () => {
    try { localStorage.setItem(directionKey, directionSelect.value); }
    catch { /* Направление меняется в этой вкладке. */ }
    startReview();
    status.textContent = "";
  });
  window.addEventListener("focus", () => refresh());
  window.addEventListener("storage", event => {
    if (event.key?.startsWith(reviewKeyPrefix)) refresh();
  });

  return {refresh};
}
