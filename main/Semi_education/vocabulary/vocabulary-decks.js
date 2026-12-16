"use strict";

function createVocabularyDecks({getWords, normalize, saveDeckWord, wordCountLabel}) {
  const groups = {
    level: {
      A1: {title: "Начальный", words: []},
      A2: {title: "Базовый", words: []},
      B1: {title: "Средний", words: []},
      B2: {title: "Выше среднего", words: []}
    },
    topic: {}
  };

  for (const [topic, entries] of Object.entries(vocabularyTopics)) {
    const words = [];
    groups.topic[topic] = {title: entries.name, words};
    for (const [level, deck] of Object.entries(groups.level)) {
      entries[level].forEach(([english, russian, context], position) => {
        const word = {level, topic, english, russian, context, position};
        words.push(word);
        deck.words.push(word);
      });
    }
  }

  for (const deck of Object.values(groups.level)) {
    deck.words.sort((a, b) => a.position - b.position);
  }

  const byId = id => document.getElementById(id);
  const panel = byId("decks-panel");
  const modes = panel.querySelectorAll("[data-mode]");
  const options = byId("deck-options");
  const topicSelect = byId("deck-topic-select");
  const card = byId("deck-card");
  const feedback = byId("deck-feedback");
  const active = byId("deck-active");
  const finish = byId("deck-finish");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const prefix = "english.vocabulary.decks.v1:";
  const memory = new Map();

  function read(key) {
    try {
      if (memory.has(key)) return memory.get(key);
      return JSON.parse(localStorage.getItem(prefix + key));
    } catch {
      return null;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value));
      memory.delete(key);
    } catch {
      memory.set(key, value);
    }
  }

  const choice = read("choice");
  let mode = choice?.mode === "level" ? "level" : "topic";
  const selected = {level: "A1", topic: "interface"};
  for (const key of Object.keys(selected)) {
    if (typeof choice?.[key] === "string" && Object.hasOwn(groups[key], choice[key])) selected[key] = choice[key];
  }

  let queue = [];
  let deferred = [];
  let drag = null;
  let busy = false;

  function deckKey() {
    return mode + ":" + selected[mode];
  }

  function saveOrder() {
    write(deckKey(), {
      order: queue.map(word => word.english),
      later: deferred.map(word => word.english)
    });
  }

  function restoreOrder(available) {
    const saved = read(deckKey());
    const remaining = new Map(available.map(word => [word.english, word]));
    function take(names) {
      const cards = [];
      if (!Array.isArray(names)) return cards;
      for (const name of names) {
        if (!remaining.has(name)) continue;
        cards.push(remaining.get(name));
        remaining.delete(name);
      }
      return cards;
    }
    deferred = take(saved?.later);
    queue = [...take(saved?.order), ...remaining.values()];
  }

  function renderOptions() {
    options.replaceChildren();
    topicSelect.replaceChildren();
    topicSelect.hidden = mode !== "topic";
    options.dataset.mode = mode;
    for (const button of modes) button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    for (const [value, {title}] of Object.entries(groups[mode])) {
      if (mode === "topic") topicSelect.add(new Option(title, value));
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.value = value;
      if (mode === "level") {
        const code = document.createElement("strong");
        code.textContent = value;
        button.append(code);
      }
      const label = document.createElement("span");
      label.textContent = title;
      const count = document.createElement("small");
      button.append(label, count);
      options.append(button);
    }
  }

  function choose(nextMode, value = selected[nextMode]) {
    if (busy) {
      topicSelect.value = selected.topic;
      return;
    }
    cancelDrag();
    mode = nextMode;
    selected[mode] = value;
    write("choice", {mode, ...selected});
    if (options.dataset.mode !== mode) renderOptions();
    refresh();
  }

  function refresh() {
    if (panel.hidden || busy) return;
    cancelDrag();
    feedback.textContent = "";
    const known = new Set(getWords().map(word => normalize(word.english)));
    for (const [i, button] of Array.from(options.children).entries()) {
      const value = button.dataset.value;
      const {title, words: entries} = groups[mode][value];
      const available = entries.filter(word => !known.has(normalize(word.english)));
      const saved = entries.length - available.length;
      const current = selected[mode] === value;
      button.setAttribute("aria-pressed", String(current));
      const progress = saved + "/" + entries.length;
      button.querySelector("small").textContent = progress;
      if (mode === "topic") topicSelect.options[i].text = title + " · " + progress;
      button.title = "В словаре " + saved + " из " + entries.length;
      if (current) {
        restoreOrder(available);
        renderProgress(entries.length, saved);
      }
    }
    if (mode === "topic") topicSelect.value = selected.topic;
    renderCard();
  }

  function renderProgress(total, saved) {
    byId("deck-saved").textContent = saved;
    byId("deck-deferred").textContent = deferred.length;
    byId("deck-left").textContent = queue.length;
    byId("deck-return").hidden = !deferred.length || !queue.length;
    const meter = byId("deck-meter");
    meter.replaceChildren();
    for (let i = 0; i < total; i++) {
      const tick = document.createElement("span");
      if (i < saved) tick.className = "saved";
      else if (i < saved + deferred.length) tick.className = "later";
      meter.append(tick);
    }
  }

  function renderCard() {
    const word = queue[0];
    active.hidden = !word;
    finish.hidden = Boolean(word);
    if (!word) {
      const later = deferred.length;
      byId("deck-finish-title").textContent = later ? "Круг пройден" : "Стопка собрана";
      byId("deck-finish-text").textContent = later
        ? "На потом осталось " + wordCountLabel(later) + "."
        : "Все слова уже в словаре. Можно их повторить или выбрать другую стопку.";
      byId("deck-repeat").hidden = !later;
      byId("deck-next").hidden = Boolean(later);
      return;
    }
    byId("deck-word").textContent = word.english;
    card.toggleAttribute("data-long", word.english.length > 13);
    byId("deck-translation").textContent = word.russian;
    byId("deck-topic").textContent = groups.topic[word.topic].title;
    byId("deck-level").textContent = word.level;
    for (const drawing of card.querySelectorAll("[data-sketch]")) {
      drawing.style.display = drawing.dataset.sketch === word.topic ? "" : "none";
    }
    const example = byId("deck-example");
    const index = word.context.toLowerCase().indexOf(word.english);
    if (index === -1) {
      example.textContent = word.context;
    } else {
      const end = index + word.english.length;
      const term = document.createElement("strong");
      term.textContent = word.context.slice(index, end);
      example.replaceChildren(word.context.slice(0, index), term, word.context.slice(end));
    }
  }

  function bringBack() {
    if (busy || !deferred.length) return;
    cancelDrag();
    queue = [...deferred, ...queue];
    deferred = [];
    saveOrder();
    refresh();
    card.focus({preventScroll: true});
  }

  function play(frames, duration) {
    if (reducedMotion.matches || !card.animate || panel.hidden) return;
    const motion = card.animate(frames, {duration, easing: "cubic-bezier(.2,.7,.35,1)"});
    return motion.finished.catch(() => {});
  }

  function releasePointer() {
    const id = drag?.id;
    drag = null;
    if (id !== undefined && card.hasPointerCapture(id)) card.releasePointerCapture(id);
    delete card.dataset.dragging;
  }

  function resetPosition() {
    delete active.dataset.intent;
    card.style.transform = "";
    card.style.opacity = "";
  }

  function cancelDrag() {
    if (!drag) return;
    releasePointer();
    if (card.style.transform) {
      play([{transform: card.style.transform, opacity: card.style.opacity}, {transform: "none", opacity: 1}], 220);
    }
    resetPosition();
  }

  async function decide(action) {
    if (busy || panel.hidden || !queue.length) return;
    busy = true;
    const word = queue[0];
    const lastCard = queue.length === 1;
    const practice = window.StackPhraseActivity?.capture();
    const save = action === "save";
    const sign = save ? 1 : -1;
    const distance = Math.max(140, card.offsetWidth * .65);
    releasePointer();
    active.dataset.intent = action;
    card.setAttribute("aria-busy", "true");
    try {
      if (save) {
        if (!await saveDeckWord(word)) {
          feedback.textContent = "Не удалось добавить слово. Попробуй ещё раз.";
          return;
        }
      } else {
        deferred.push(queue.shift());
        saveOrder();
      }
      if (lastCard) window.StackPhraseActivity?.record("deck-round", deckKey(), practice);
      await play([
        {transform: card.style.transform || "none", opacity: card.style.opacity || 1},
        {transform: "translateX(" + sign * distance + "px) rotate(" + sign * 12 + "deg)", opacity: 0}
      ], 290);
    } finally {
      resetPosition();
      card.removeAttribute("aria-busy");
      busy = false;
    }
    if (panel.hidden) return;
    refresh();
    feedback.textContent = "«" + word.english + "» " + (save ? "в словаре." : "отложено до следующего круга.");
    if (!queue.length) {
      byId("deck-finish-title").focus({preventScroll: true});
    } else {
      const next = document.createElement("span");
      next.className = "visually-hidden";
      next.textContent = " Следующее слово — " + queue[0].english + ", " + queue[0].russian + ".";
      feedback.append(next);
      play([{transform: "translateY(8px) scale(.975)", opacity: .6}, {transform: "none", opacity: 1}], 200);
    }
  }

  function startDrag(event) {
    if (busy || drag || !event.isPrimary || event.button !== 0) return;
    for (const animation of card.getAnimations?.() || []) animation.cancel();
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
    card.setPointerCapture(drag.id);
  }

  function moveDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    const threshold = Math.min(100, card.offsetWidth * .21);
    const limit = card.offsetWidth * .38;
    const x = limit * Math.tanh(dx / limit);
    const progress = Math.abs(x) / limit;
    const horizontal = Math.abs(dx) > Math.abs(dy) * 1.2;
    if (Math.abs(dx) > 5) card.dataset.dragging = "true";
    card.style.transform = "translateX(" + x + "px) rotate(" + x / limit * 8 + "deg)";
    card.style.opacity = String(1 - progress * .2);
    if (horizontal && Math.abs(dx) >= threshold) active.dataset.intent = dx > 0 ? "save" : "later";
    else delete active.dataset.intent;
  }

  card.addEventListener("pointerdown", startDrag);
  card.addEventListener("pointermove", moveDrag);
  card.addEventListener("pointerup", event => {
    if (drag?.id !== event.pointerId) return;
    moveDrag(event);
    if (active.dataset.intent) decide(active.dataset.intent);
    else cancelDrag();
  });
  card.addEventListener("pointercancel", cancelDrag);
  card.addEventListener("lostpointercapture", cancelDrag);
  window.addEventListener("blur", cancelDrag);
  active.addEventListener("keydown", event => {
    if (event.key === "Escape") cancelDrag();
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    decide(event.key === "ArrowRight" ? "save" : "later");
  });
  for (const button of modes) button.addEventListener("click", () => choose(button.dataset.mode));
  topicSelect.addEventListener("change", () => choose("topic", topicSelect.value));
  options.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button) choose(mode, button.dataset.value);
  });
  byId("deck-save").addEventListener("click", () => decide("save"));
  byId("deck-later").addEventListener("click", () => decide("later"));
  byId("deck-return").addEventListener("click", bringBack);
  byId("deck-repeat").addEventListener("click", bringBack);
  window.addEventListener("storage", event => {
    if (event.key === prefix + deckKey()) refresh();
  });
  renderOptions();
  return {refresh, cancelDrag};
}
