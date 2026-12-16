(() => {
  "use strict";

  const STORAGE_KEY = "english.vocabulary.v1";
  const {cleanText, maxEntryLength: MAX_LENGTH, translate} = englishTranslation;
  const TRANSLATION_DELAY = 650;
  const STARTER_PHRASES = [
    ["team chat", "чат команды", "I write short updates in the team chat."],
    ["join the call", "подключиться к звонку", "I can join the call at ten."],
    ["send a message", "отправить сообщение", "Can you send a message to Leo?"],
    ["set up a laptop", "настроить ноутбук", "I need to set up a laptop for our new teammate."],
    ["check the link", "проверить ссылку", "Let's check the link before the meeting."]
  ];

  const form = document.getElementById("word-form");
  const sourceInput = document.getElementById("source-word");
  const translationInput = document.getElementById("translation");
  const contextInput = document.getElementById("word-context");
  const autoTranslation = document.getElementById("automatic-translation");
  const suggestionPanel = document.getElementById("translation-suggestions");
  const suggestionList = document.getElementById("translation-option");
  const direction = document.getElementById("direction");
  const languagePair = document.getElementById("language-pair");
  const translationStatus = document.getElementById("translation-status");
  const translateButton = document.getElementById("translate-again");
  const saveButton = document.getElementById("save-word");
  const cancelButton = document.getElementById("cancel-edit");
  const editor = document.querySelector(".editor");
  const editorTitle = document.getElementById("editor-title");
  const list = document.getElementById("word-list");
  const template = document.getElementById("word-template");
  const searchInput = document.getElementById("word-search");
  const count = document.getElementById("word-count");
  const emptyState = document.getElementById("empty-state");
  const noResults = document.getElementById("no-results");
  const storageWarning = document.getElementById("storage-warning");
  const listMessage = document.getElementById("list-message");
  const listStatus = document.getElementById("list-status");
  const undoButton = document.getElementById("undo-delete");
  const returnToReading = document.getElementById("return-to-reading");
  const sortSelect = document.getElementById("word-sort");
  const clearSearchButton = document.getElementById("clear-search");
  const searchResults = document.getElementById("search-results");
  const practiceButton = document.getElementById("practice-toggle");
  const practiceHint = document.getElementById("practice-hint");
  const alphabet = new Intl.Collator("en", {sensitivity: "base", numeric: true});

  let storageReadable = true;
  let words = readWords();
  let editingId = null;
  let editedWord = null;
  let returnDirection = null;
  let hasReadingDraft = false;
  let deletedWord = null;
  let translationTimer;
  let translationController;
  let translationVersion = 0;
  let translating = false;
  let saving = false;
  let hideTranslations = false;
  let lastSource = "";
  let lastLanguage = null;
  const revealedWords = new Set();
  const translationCache = new Map();

  function normalize(value) {
    return cleanText(value).normalize("NFKC").toLocaleLowerCase();
  }

  function recordWordActivity(kind, word, practice) {
    const pair = [normalize(word.english), normalize(word.russian)];
    window.StackPhraseActivity?.record(kind, JSON.stringify(pair), practice);
  }

  function showTranslationStatus(message, kind = "") {
    translationStatus.textContent = message;
    translationStatus.dataset.kind = kind;
  }

  function showStorageWarning(message) {
    storageWarning.textContent = message;
    storageWarning.hidden = false;
  }

  function showListMessage(message, canUndo = Boolean(deletedWord)) {
    listMessage.hidden = false;
    listStatus.textContent = message;
    undoButton.hidden = !canUndo;
  }

  function validWord(word) {
    return word && typeof word.id === "string"
      && word.id.length > 0 && word.id.length <= 100
      && typeof word.english === "string"
      && typeof word.russian === "string"
      && cleanText(word.english).length > 0
      && cleanText(word.russian).length > 0
      && word.english.length <= MAX_LENGTH
      && word.russian.length <= MAX_LENGTH;
  }

  function readWords() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      storageReadable = true;
      if (!saved) return [];

      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed) || !parsed.every(validWord)
          || new Set(parsed.map(word => word.id)).size !== parsed.length) {
        throw new Error("Invalid dictionary");
      }
      return parsed;
    } catch {
      storageReadable = false;
      showStorageWarning(
        "Не удалось прочитать словарь. Сохранённые данные не изменены. " +
        "Проверь, разрешено ли браузеру хранить данные сайта."
      );
      return [];
    }
  }

  function writeWords(nextWords) {
    if (!storageReadable) return false;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextWords));
      words = nextWords;
      storageWarning.hidden = true;
      return true;
    } catch {
      showStorageWarning(
        "Не удалось сохранить изменения в браузере. " +
        "Старые слова и введённый текст остались на месте."
      );
      return false;
    }
  }

  async function changeWords(change) {
    function apply() {
      const latest = readWords();
      if (!storageReadable) return false;
      const next = change(latest);
      if (!next || !writeWords(next)) return false;
      renderWords();
      return true;
    }

    if (!globalThis.navigator?.locks?.request) return apply();
    try {
      return await navigator.locks.request(STORAGE_KEY, apply);
    } catch {
      showStorageWarning("Не удалось сохранить словарь. Попробуй ещё раз.");
      return false;
    }
  }

  function newWordId() {
    return globalThis.crypto?.randomUUID?.()
      || Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  function samePair(word, english, russian) {
    return normalize(word.english) === normalize(english) && normalize(word.russian) === normalize(russian);
  }

  function sourceLanguage() {
    const text = cleanText(sourceInput.value);
    const latin = /\p{Script=Latin}/u.test(text);
    const cyrillic = /\p{Script=Cyrillic}/u.test(text);
    if (!latin && !cyrillic) return null;
    if (direction.value !== "auto") return direction.value;
    if (latin && cyrillic) return null;
    return cyrillic ? "ru" : "en";
  }

  function updateDirection() {
    const language = sourceLanguage();
    languagePair.textContent = language ? (language === "ru" ? "RU → EN" : "EN → RU") : "";
    sourceInput.lang = language || "";
    translationInput.lang = language ? (language === "ru" ? "en" : "ru") : "";
  }

  function updateButtons() {
    const source = cleanText(sourceInput.value);
    const translation = cleanText(translationInput.value);
    const language = sourceLanguage();
    translateButton.disabled = !language || translating || saving || source.length > MAX_LENGTH;
    saveButton.disabled = !storageReadable || translating || saving || !language
      || !source || !translation
      || source.length > MAX_LENGTH || translation.length > MAX_LENGTH;
    sourceInput.readOnly = translationInput.readOnly = contextInput.readOnly = saving;
    direction.disabled = cancelButton.disabled = saving;
    editor.setAttribute("aria-busy", String(translating || saving));
  }

  function cancelTranslation() {
    clearTimeout(translationTimer);
    translationVersion += 1;
    if (translationController) translationController.abort();
    translationController = null;
    translating = false;
  }

  function clearSuggestions() {
    suggestionPanel.hidden = true;
    suggestionList.replaceChildren();
  }

  function showSuggestions(values, targetLanguage, label) {
    document.getElementById("suggestion-label").textContent = label;
    suggestionList.lang = targetLanguage;
    suggestionList.replaceChildren(...values.map(value => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      return option;
    }));
    suggestionPanel.hidden = false;
  }

  function trackSource() {
    lastSource = normalize(sourceInput.value);
    lastLanguage = sourceLanguage();
  }

  function sourceChanged() {
    const previousSource = lastSource;
    const previousLanguage = lastLanguage;
    trackSource();
    if (lastSource === previousSource && lastLanguage === previousLanguage) return;

    cancelTranslation();
    clearSuggestions();
    if (lastSource !== previousSource
        || (lastLanguage && previousLanguage && lastLanguage !== previousLanguage)) {
      translationInput.value = "";
    }
    updateDirection();
    scheduleTranslation();
  }

  function scheduleTranslation() {
    updateButtons();
    if (!cleanText(sourceInput.value)) {
      showTranslationStatus("Можно сразу ввести свой перевод.");
      return;
    }

    if (!sourceLanguage()) {
      const text = sourceInput.value;
      const mixed = /\p{Script=Latin}/u.test(text) && /\p{Script=Cyrillic}/u.test(text);
      showTranslationStatus(mixed ? "В тексте оба языка. Выбери направление перевода."
        : "Введи слово на русском или английском.", "error");
      return;
    }

    if (cleanText(translationInput.value)) {
      showTranslationStatus("Проверь перевод перед сохранением.");
      return;
    }
    if (!autoTranslation.checked) {
      translateWord();
      return;
    }
    showTranslationStatus("Подбираю перевод…");
    translationTimer = setTimeout(() => translateWord(), TRANSLATION_DELAY);
  }

  function knownTranslations(text, language) {
    const key = normalize(text);
    const sourceField = language === "en" ? "english" : "russian";
    const targetField = language === "en" ? "russian" : "english";
    const found = new Map();
    for (const word of words) {
      if (normalize(word[sourceField]) === key) found.set(normalize(word[targetField]), word[targetField]);
    }
    return [...found.values()];
  }

  async function translateWord(force = false) {
    cancelTranslation();
    clearSuggestions();
    const text = sourceInput.value.trim();
    const language = sourceLanguage();
    if (!text || !language || text.length > MAX_LENGTH) return;
    const key = language + ":" + text.split(/\r?\n/).map(normalize).join("\n");
    const targetLanguage = language === "en" ? "ru" : "en";

    if (!force) {
      const saved = knownTranslations(text, language);
      const cached = translationCache.get(key);
      if (saved.length > 1) {
        showSuggestions(saved, targetLanguage, "Сохранённые значения");
        showTranslationStatus("У записи несколько значений. Выбери подходящее.");
        return;
      }
      if (saved.length || cached) {
        translationInput.value = saved[0] || cached;
        showTranslationStatus(saved.length ? "Сохранённый вариант. Проверь значение в контексте."
          : "Вариант MyMemory. Проверь значение в контексте.");
        updateButtons();
        return;
      }
      const local = englishTranslation.lookup(text, language);
      if (local) {
        translationInput.value = local;
        showTranslationStatus("Из тематической стопки. Перевод можно изменить.");
        updateButtons();
        return;
      }
      if (!autoTranslation.checked) {
        showTranslationStatus("Введи свой перевод или нажми «Перевести в MyMemory».");
        return;
      }
    }

    const version = translationVersion;
    const controller = new AbortController();
    translationController = controller;
    translating = true;
    updateButtons();
    showTranslationStatus("Запрашиваю вариант в MyMemory…");

    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      const translated = await translate(text, language, targetLanguage, controller.signal);
      if (version !== translationVersion) return;

      if (translated.length > MAX_LENGTH) {
        showTranslationStatus("Подсказка слишком длинная. Введи перевод вручную.", "error");
      } else {
        translationCache.set(key, translated);
        if (cleanText(translationInput.value)) {
          showSuggestions([translated], targetLanguage, "Вариант MyMemory");
        } else {
          translationInput.value = translated;
        }
        showTranslationStatus("Вариант MyMemory. Проверь значение в контексте.");
      }
    } catch (error) {
      if (version !== translationVersion) return;
      const message = error.message === "quota"
        ? "Дневной лимит автоперевода закончился. Можно ввести перевод вручную."
        : "Автоперевод сейчас недоступен. Введи свой вариант или попробуй ещё раз.";
      showTranslationStatus(message, "error");
    } finally {
      clearTimeout(timeout);
      if (version === translationVersion) {
        translationController = null;
        translating = false;
        updateButtons();
      }
    }
  }

  function wordCountLabel(number) {
    const lastTwo = number % 100;
    const last = number % 10;
    if (lastTwo >= 11 && lastTwo <= 14) return number + " слов";
    if (last === 1) return number + " слово";
    if (last >= 2 && last <= 4) return number + " слова";
    return number + " слов";
  }

  function renderWords() {
    const query = normalize(searchInput.value);
    const visible = words.filter(word =>
      normalize(word.english).includes(query)
      || normalize(word.russian).includes(query)
    );

    if (sortSelect.value === "alphabet") {
      visible.sort((first, second) => alphabet.compare(first.english, second.english));
    }

    if (words.length === 0) {
      hideTranslations = false;
      revealedWords.clear();
    }

    list.replaceChildren();
    count.textContent = wordCountLabel(words.length);
    emptyState.hidden = words.length !== 0;
    noResults.hidden = words.length === 0 || visible.length !== 0;
    clearSearchButton.hidden = searchInput.value.length === 0;
    searchResults.hidden = !query || words.length === 0;
    searchResults.textContent = "Найдено: " + visible.length + " из " + words.length;
    sortSelect.disabled = words.length === 0;
    practiceButton.disabled = words.length === 0;
    practiceButton.setAttribute("aria-pressed", String(hideTranslations));
    practiceButton.textContent = hideTranslations ? "Показать переводы" : "Скрыть переводы";
    practiceHint.hidden = !hideTranslations;

    const fragment = document.createDocumentFragment();
    for (const [index, word] of visible.entries()) {
      const row = template.content.firstElementChild.cloneNode(true);
      row.dataset.id = word.id;
      row.dataset.editing = String(word.id === editingId);
      row.querySelector(".word-number").textContent = String(index + 1).padStart(2, "0");
      row.querySelector(".english-word").textContent = word.english;
      const translation = row.querySelector(".russian-word");
      translation.textContent = word.russian;
      row.querySelector(".word-context").textContent = typeof word.context === "string" ? word.context : "";
      translation.id = "saved-translation-" + index;
      row.querySelector('[data-action="reveal"]').setAttribute("aria-controls", translation.id);
      updateRowTranslation(row);
      row.querySelector('[data-action="edit"]').setAttribute(
        "aria-label", "Изменить слово " + word.english
      );
      row.querySelector('[data-action="delete"]').setAttribute(
        "aria-label", "Удалить слово " + word.english
      );
      fragment.append(row);
    }
    list.append(fragment);
  }

  function updateRowTranslation(row) {
    const show = !hideTranslations || revealedWords.has(row.dataset.id);
    const reveal = row.querySelector('[data-action="reveal"]');
    row.querySelector(".russian-word").hidden = !show;
    const context = row.querySelector(".word-context");
    context.hidden = !show || !context.textContent;
    reveal.hidden = !hideTranslations;
    reveal.setAttribute("aria-expanded", String(show));
    reveal.textContent = show ? "Скрыть перевод" : "Показать перевод";
    reveal.setAttribute("aria-label", reveal.textContent + " слова "
      + row.querySelector(".english-word").textContent);
  }

  function updateEditingRows() {
    for (const row of list.children) {
      row.dataset.editing = String(row.dataset.id === editingId);
    }
  }

  function clearSearch() {
    searchInput.value = "";
    renderWords();
    searchInput.focus();
  }

  function resetEditor() {
    clearReadingDraft();
    cancelTranslation();
    clearSuggestions();
    editingId = null;
    editedWord = null;
    sourceInput.value = "";
    translationInput.value = "";
    contextInput.value = "";
    if (returnDirection) direction.value = returnDirection;
    returnDirection = null;
    trackSource();
    editorTitle.textContent = "Новое слово";
    saveButton.replaceChildren(
      document.createTextNode("Добавить слово "),
      Object.assign(document.createElement("span"), {textContent: "+"})
    );
    saveButton.lastElementChild.setAttribute("aria-hidden", "true");
    cancelButton.hidden = true;
    updateEditingRows();
    showTranslationStatus("Можно сразу ввести свой перевод.");
    updateDirection();
    updateButtons();
  }

  async function saveWord(event) {
    event.preventDefault();
    if (!form.reportValidity() || translating || saving || !storageReadable) return;

    const source = cleanText(sourceInput.value);
    const translation = cleanText(translationInput.value);
    const language = sourceLanguage();

    if (!language || !source || !translation
        || source.length > MAX_LENGTH || translation.length > MAX_LENGTH) {
      showTranslationStatus("Проверь длину слова или отрывка и его перевода.", "error");
      return;
    }

    const english = language === "en" ? source : translation;
    const russian = language === "en" ? translation : source;
    const context = cleanText(contextInput.value);
    const word = {
      id: editingId || newWordId(),
      english,
      russian,
      ...(context && {context}),
      revision: editedWord && samePair(editedWord, english, russian) ? editedWord.revision : newWordId()
    };
    const previous = editedWord;
    const practice = window.StackPhraseActivity?.capture();
    saving = true;
    updateButtons();
    const saved = await changeWords(latest => {
      if (latest.some(entry => entry.id !== word.id && samePair(entry, english, russian))) {
        showTranslationStatus("Такая пара уже есть в словаре.", "error");
        return null;
      }
      const current = latest.find(entry => entry.id === word.id);
      if (previous && (!current || current.english !== previous.english
          || current.russian !== previous.russian || current.context !== previous.context)) {
        showTranslationStatus("Эта запись изменилась в другой вкладке. Открой её заново.", "error");
        return null;
      }
      return previous ? latest.map(entry => entry.id === word.id ? word : entry) : [word, ...latest];
    });
    saving = false;
    if (!saved) {
      updateButtons();
      return;
    }

    if (!previous) recordWordActivity("word-saved", word, practice);
    searchInput.value = "";
    renderWords();
    resetEditor();
    cards.refresh();
    showListMessage(previous ? "Изменения сохранены." : "Слово добавлено.");
    sourceInput.focus();
  }

  function editWord(id) {
    if (saving) return;
    const word = words.find(saved => saved.id === id);
    if (!word) return;

    clearReadingDraft();
    cancelTranslation();
    clearSuggestions();
    if (!returnDirection) returnDirection = direction.value;
    editingId = id;
    editedWord = word;
    direction.value = "en";
    sourceInput.value = word.english;
    translationInput.value = word.russian;
    contextInput.value = typeof word.context === "string" ? word.context : "";
    trackSource();
    editorTitle.textContent = "Изменить слово";
    saveButton.textContent = "Сохранить изменения";
    cancelButton.hidden = false;
    updateEditingRows();
    showTranslationStatus("Можно исправить слово и перевод.");
    updateDirection();
    updateButtons();
    sourceInput.focus();
  }

  async function removeWord(id) {
    let removed;
    const saved = await changeWords(latest => {
      const index = latest.findIndex(word => word.id === id);
      if (index === -1) return null;
      removed = {word: latest[index], index};
      return latest.filter(word => word.id !== id);
    });
    if (!saved) return null;
    if (editingId === id) resetEditor();
    return removed;
  }

  function restoreWord({word, index}) {
    return changeWords(latest => {
      if (latest.some(entry => entry.id === word.id)) return latest;
      if (latest.some(entry => samePair(entry, word.english, word.russian))) return null;
      const restored = [...latest];
      restored.splice(Math.min(index, restored.length), 0, word);
      return restored;
    });
  }

  async function deleteWord(id) {
    const removed = await removeWord(id);
    if (!removed) return;
    deletedWord = removed;
    cards.refresh();
    showListMessage("Слово удалено.", true);

    const nextRow = list.children[Math.min(removed.index, list.children.length - 1)];
    if (nextRow) nextRow.querySelector('[data-action="edit"]').focus();
    else searchInput.focus();
  }

  async function undoDelete() {
    if (!deletedWord) return;
    const pending = deletedWord;
    if (!await restoreWord(pending)) {
      showListMessage("Не удалось вернуть слово. Проверь, есть ли уже такая пара.");
      return;
    }
    if (deletedWord === pending) deletedWord = null;
    cards.refresh();
    showListMessage("Слово возвращено.");
  }

  async function addPhrases(phrases, skipKnownEnglish = false) {
    const added = [];
    const practice = window.StackPhraseActivity?.capture();
    const saved = await changeWords(latest => {
      for (const [english, russian, context] of phrases) {
        const exists = latest.some(word => skipKnownEnglish
          ? normalize(word.english) === normalize(english)
          : samePair(word, english, russian));
        if (!exists) added.push({id: newWordId(), english, russian, context});
      }
      return added.length ? [...added, ...latest] : latest;
    });
    if (!saved) return null;
    for (const word of added) recordWordActivity("word-saved", word, practice);
    return added.length;
  }

  async function addStarterWords() {
    const count = await addPhrases(STARTER_PHRASES);
    if (count === null) return;
    cards.refresh(count ? "Рабочие фразы добавлены." : "");
    showListMessage(count ? "Рабочие фразы добавлены." : "Эти фразы уже есть в словаре.");
  }

  async function saveDeckWord({english, russian, context}) {
    const count = await addPhrases([[english, russian, context]], true);
    if (count === null) return false;
    if (count) {
      if (searchInput.value) {
        searchInput.value = "";
        renderWords();
      }
      showListMessage("«" + english + "» добавлено из стопки.");
      cards.refresh();
    }
    return true;
  }

  autoTranslation.checked = false;
  autoTranslation.addEventListener("change", () => {
    cancelTranslation();
    clearSuggestions();
    scheduleTranslation();
  });
  sourceInput.addEventListener("input", sourceChanged);
  direction.addEventListener("change", sourceChanged);
  translationInput.addEventListener("input", () => {
    cancelTranslation();
    showTranslationStatus(
      translationInput.value ? "Твой вариант перевода." : "Можно ввести перевод вручную."
    );
    updateButtons();
  });
  translateButton.addEventListener("click", () => translateWord(true));
  document.getElementById("use-translation").addEventListener("click", () => {
    translationInput.value = suggestionList.value;
    clearSuggestions();
    showTranslationStatus("Вариант подставлен. Его можно исправить.");
    updateButtons();
    translationInput.focus();
  });
  form.addEventListener("submit", saveWord);
  cancelButton.addEventListener("click", () => {
    resetEditor();
    sourceInput.focus();
  });
  searchInput.addEventListener("input", renderWords);
  clearSearchButton.addEventListener("click", clearSearch);
  document.getElementById("reset-search").addEventListener("click", clearSearch);
  document.getElementById("focus-editor").addEventListener("click", () => sourceInput.focus());
  sortSelect.addEventListener("change", renderWords);
  practiceButton.addEventListener("click", () => {
    hideTranslations = !hideTranslations;
    revealedWords.clear();
    renderWords();
  });
  undoButton.addEventListener("click", undoDelete);
  for (const button of document.querySelectorAll("[data-add-starter]")) {
    button.addEventListener("click", addStarterWords);
  }
  list.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.closest(".word-row").dataset.id;
    if (button.dataset.action === "reveal" && hideTranslations) {
      if (revealedWords.has(id)) revealedWords.delete(id);
      else {
        revealedWords.add(id);
        const word = words.find(entry => entry.id === id);
        if (word) recordWordActivity("card-reviewed", word);
      }
      updateRowTranslation(button.closest(".word-row"));
    }
    if (button.dataset.action === "edit") editWord(id);
    if (button.dataset.action === "delete") deleteWord(id);
  });

  function rememberReadingDraft() {
    if (!hasReadingDraft) return;
    const readingDraft = {
      source: sourceInput.value,
      translation: translationInput.value,
      context: contextInput.value,
      direction: direction.value
    };
    history.replaceState({
      ...history.state,
      readingLocation: returnToReading.hash.slice(1),
      readingDraft
    }, "", location.href.split("#")[0]);
  }

  function clearReadingDraft() {
    if (!hasReadingDraft) return;
    hasReadingDraft = false;
    window.removeEventListener("beforeunload", rememberReadingDraft);
    const state = {...history.state};
    delete state.readingDraft;
    history.replaceState(state, "");
  }

  function prefillFromReading() {
    const params = new URLSearchParams(location.hash.slice(1));
    const locationInText = params.get("reading-location") || history.state?.readingLocation;
    if (typeof locationInText === "string" && /^[a-z0-9-]+\/passage-\d+$/.test(locationInText)) {
      returnToReading.href = "../reading/reading.html#" + locationInText;
      returnToReading.hidden = false;
    }
    let draft = history.state?.readingDraft;
    if (params.has("reading-en")) {
      const source = cleanText(params.get("reading-en"));
      const translation = cleanText(params.get("reading-ru") || "");
      if (source.length > MAX_LENGTH || translation.length > MAX_LENGTH
          || !/[a-z]/i.test(source) || !/[а-яё]/i.test(translation)) return;
      draft = {
        source, translation, direction: "en",
        context: cleanText(params.get("context") || params.get("reading-context") || "").slice(0, 240)
      };
    }
    if (!draft) return;

    hasReadingDraft = true;
    window.addEventListener("beforeunload", rememberReadingDraft);
    returnDirection = direction.value;
    direction.value = draft.direction;
    sourceInput.value = draft.source;
    translationInput.value = draft.translation;
    contextInput.value = draft.context;
    cancelButton.hidden = false;
    trackSource();
    showTranslationStatus("Из Reading. Проверь перевод и добавь запись в словарь.");
    sourceInput.focus();
    rememberReadingDraft();
  }

  window.addEventListener("pagehide", rememberReadingDraft);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) rememberReadingDraft();
  });
  form.addEventListener("change", rememberReadingDraft);

  const getWords = () => words;
  const cards = createVocabularyCards({getWords, removeWord, restoreWord, recordWordActivity});
  const decks = createVocabularyDecks({getWords, normalize, saveDeckWord, wordCountLabel});
  const tabs = [...document.querySelectorAll(".vocabulary-tabs [role=tab]")];

  function selectTab(active, focus = false) {
    cards.pause();
    decks.cancelDrag();
    for (const tab of tabs) {
      const selected = tab === active;
      document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    if (active.id === "cards-tab") cards.refresh();
    if (active.id === "decks-tab") decks.refresh();
    if (!location.hash || location.hash === "#decks") {
      const hash = active.id === "decks-tab" ? "#decks" : "";
      if (hash !== location.hash) history.replaceState(history.state, "", location.href.split("#")[0] + hash);
    }
    if (focus) active.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", event => {
      const next = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      selectTab(tabs[next], true);
    });
  });
  for (const button of document.querySelectorAll("[data-open-decks]")) {
    button.addEventListener("click", () => selectTab(document.getElementById("decks-tab"), true));
  }
  document.getElementById("cards-add-word").addEventListener("click", () => {
    selectTab(document.getElementById("dictionary-tab"));
    sourceInput.focus();
  });
  document.getElementById("deck-next").addEventListener("click", () => {
    selectTab(document.getElementById("cards-tab"), true);
  });

  window.addEventListener("storage", event => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    const latest = readWords();
    if (!storageReadable) {
      updateButtons();
      return;
    }
    words = latest;
    storageWarning.hidden = true;
    if (deletedWord && words.some(word => word.id === deletedWord.word.id)) {
      deletedWord = null;
      undoButton.hidden = true;
    }
    renderWords();
    cards.refresh();
    decks.refresh();
    updateButtons();
  });

  renderWords();
  prefillFromReading();
  if (location.hash === "#decks" && !hasReadingDraft) selectTab(document.getElementById("decks-tab"));
  updateDirection();
  updateButtons();
})();
