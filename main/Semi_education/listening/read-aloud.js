"use strict";

const listeningSpeech = (() => {
  const synth = window.speechSynthesis;
  const available = Boolean(synth && window.SpeechSynthesisUtterance);
  const messages = {
    loading: "Подготавливаем голос…",
    speaking: "Идёт озвучка.",
    stopped: "Озвучка остановлена.",
    finished: "Текст прочитан."
  };
  let active = null;
  let timer = 0;

  function voiceFor(lang) {
    const language = lang.split("-")[0];
    const candidates = synth?.getVoices().filter(voice =>
      voice.lang.toLowerCase().split(/[-_]/)[0] === language
    ) ?? [];
    const local = candidates.filter(voice => voice.localService);
    const voices = local.length ? local : candidates;
    return voices.find(voice => voice.lang.toLowerCase().replace("_", "-") === lang.toLowerCase())
      ?? voices.find(voice => voice.default) ?? voices[0];
  }

  function* phrases(text) {
    const limit = 160;
    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + limit, text.length);
      if (end < text.length) {
        const sample = text.slice(start, end);
        const sentence = /[.!?…][”"»')]*\s+|\n+/gu;
        const lastSentence = [...sample.matchAll(sentence)].pop();
        const lastSpace = sample.search(/\s+\S*$/u);
        if (lastSentence) end = start + lastSentence.index + lastSentence[0].length;
        else if (lastSpace > 0) end = start + lastSpace;
        else if (/[\uD800-\uDBFF]/.test(text[end - 1])) end--;
      }
      const phrase = text.slice(start, end).trim();
      if (phrase) yield phrase;
      start = end;
    }
  }

  function finish(state, message = messages[state]) {
    const run = active;
    if (!run) return;
    active = null;
    clearTimeout(timer);
    if (state !== "finished") synth.cancel();
    if (run.paused) synth.resume();
    run.onState(state, message);
  }

  function stop() {
    finish("stopped");
  }

  function togglePause() {
    const run = active;
    if (!run?.started) return;
    if (run.paused) {
      run.paused = false;
      run.resumeTimer();
      run.onState("speaking", messages.speaking);
      synth.resume();
    } else {
      run.paused = true;
      clearTimeout(timer);
      synth.pause();
      run.onState("paused", "Озвучка на паузе.");
    }
  }

  function errorMessage(code, lang) {
    if (code === "voice-unavailable" || code === "language-unavailable") {
      const language = lang.startsWith("ru") ? "русский" : "английский";
      return "Добавь " + language + " голос в настройках речи устройства и попробуй ещё раз.";
    }
    if (code === "network") return "Сетевой голос недоступен. Проверь соединение или установи голос на устройстве.";
    if (code === "audio-busy" || code === "audio-hardware") return "Устройство вывода звука недоступно. Проверь наушники или динамики.";
    return "Браузеру не удалось прочитать текст. Попробуй ещё раз или выбери другой голос в настройках устройства.";
  }

  function speak(text, {lang, rate = 1, onState}) {
    stop();
    if (!available) return onState("error", "Этот браузер не поддерживает озвучку текста.");
    const parts = phrases(text.trim());
    const voice = voiceFor(lang);
    const run = {onState, utterance: null, started: false};
    active = run;
    onState("loading", messages.loading);

    function next() {
      if (active !== run) return;
      const part = parts.next();
      if (part.done) return finish("finished");
      const utterance = new SpeechSynthesisUtterance(part.value);
      run.utterance = utterance;
      utterance.lang = lang;
      utterance.rate = rate;
      if (voice) utterance.voice = voice;

      function isCurrent() {
        return active === run && run.utterance === utterance;
      }

      function armTimeout(ms) {
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (isCurrent()) finish("error", "Озвучка не отвечает. Проверь выбранный язык в настройках речи и попробуй ещё раз.");
        }, ms);
      }

      utterance.onstart = () => {
        if (!isCurrent()) return;
        run.resumeTimer = () => armTimeout(30000 + part.value.length * 250 / rate);
        if (!run.paused) run.resumeTimer();
        if (!run.started) {
          run.started = true;
          onState("speaking", messages.speaking);
        }
      };
      utterance.onend = () => {
        if (!isCurrent()) return;
        clearTimeout(timer);
        next();
      };
      utterance.onerror = event => {
        if (isCurrent()) finish("error", errorMessage(event.error, lang));
      };
      armTimeout(12000);
      try {
        if (synth.paused) synth.resume();
        synth.speak(utterance);
      } catch {
        finish("error", errorMessage("", lang));
      }
    }
    next();
  }

  return {available, voiceFor, speak, stop, togglePause};
})();

(() => {
  const panel = document.getElementById("read-aloud");
  const text = document.getElementById("read-aloud-text");
  const language = document.getElementById("read-aloud-language");
  const voiceHint = document.getElementById("read-aloud-voice");
  const start = document.getElementById("read-aloud-start");
  const stop = document.getElementById("read-aloud-stop");
  const status = document.getElementById("read-aloud-status");
  let reading = false;

  function updateControls() {
    start.disabled = !listeningSpeech.available || reading || !text.value.trim();
    stop.disabled = !reading;
  }

  function updateVoice() {
    text.lang = language.value;
    if (!listeningSpeech.available) {
      voiceHint.textContent = "Браузер не поддерживает озвучку. Тексты уроков и задания доступны ниже.";
      return;
    }
    const voice = listeningSpeech.voiceFor(language.value);
    if (voice?.localService) voiceHint.textContent = "Голос устройства — " + voice.name + ".";
    else if (voice) voiceHint.textContent = "Сетевой голос — " + voice.name + ". Текст обрабатывает поставщик голоса.";
    else {
      const label = language.value === "ru-RU" ? "Русский" : "Английский";
      voiceHint.textContent = label + " голос пока не указан в списке. Браузер попробует голос по умолчанию, в том числе сетевой. Для нужного произношения можно добавить голос в настройках речи устройства.";
    }
  }

  function showState(state, message) {
    reading = state === "loading" || state === "speaking";
    status.textContent = message;
    updateControls();
  }

  start.addEventListener("click", () => {
    if (!text.value.trim()) return;
    const value = text.value;
    const practice = window.StackPhraseActivity?.capture();
    let started = false;
    listeningSpeech.speak(value, {
      lang: language.value,
      onState(state, message) {
        showState(state, message);
        if (state === "speaking") started = true;
        if (state === "finished" && started && /\p{L}/u.test(value)) {
          const key = value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
          window.StackPhraseActivity?.record("listening-custom", key, practice);
        }
      }
    });
  });
  stop.addEventListener("click", () => listeningSpeech.stop());

  function reset() {
    if (reading) listeningSpeech.stop();
    status.textContent = "";
    updateControls();
  }

  text.addEventListener("input", reset);
  language.addEventListener("change", () => { reset(); updateVoice(); });
  panel.addEventListener("toggle", () => { if (!panel.open && reading) listeningSpeech.stop(); });
  function openLinkedPanel() {
    if (location.hash === "#read-aloud") panel.open = true;
  }
  window.addEventListener("hashchange", openLinkedPanel);
  window.speechSynthesis?.addEventListener("voiceschanged", updateVoice);
  openLinkedPanel();
  updateVoice();
  updateControls();
})();
