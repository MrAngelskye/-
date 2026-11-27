"use strict";

(() => {
  const byId = (id) => document.getElementById(id);
  const storageKey = "stackphrase.listening.v1";
  const lessonList = byId("lesson-list");
  const audio = byId("lesson-audio");
  const duration = byId("audio-duration");
  const speed = byId("audio-speed");
  const audioStatus = byId("audio-status");
  const transcript = byId("lesson-transcript");
  const questions = byId("quiz-questions");
  const quiz = byId("listening-quiz");
  const status = byId("quiz-status");
  const check = byId("check-answers");
  const retry = byId("retry-quiz");
  const followUp = byId("listening-follow-up");
  const nextListening = byId("next-listening");

  const supportLabels = {
    transcript: "с расшифровкой",
    played: "после воспроизведения аудио",
    partial: "аудио воспроизведено частично",
    none: "без воспроизведения"
  };
  const progress = readProgress();
  const lessonButtons = new Map();
  let activeLesson;
  let questionRows = [];
  let usedTranscript = false;

  function readProgress() {
    const saved = {lessonId: "", bestScores: {}, firstAttempts: {}, lastAttempts: {}};
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey));
      if (typeof stored?.lessonId === "string") saved.lessonId = stored.lessonId;
      for (const lesson of listeningLessons) {
        const validScore = score => Number.isInteger(score) && score >= 0 && score <= lesson.questions.length;
        const score = stored?.bestScores?.[lesson.id];
        if (validScore(score)) saved.bestScores[lesson.id] = score;
        for (const key of ["firstAttempts", "lastAttempts"]) {
          const attempt = stored?.[key]?.[lesson.id];
          if (validScore(attempt?.score) && Object.hasOwn(supportLabels, attempt.support)
              && typeof attempt.repeat === "boolean") {
            saved[key][lesson.id] = attempt;
          }
        }
      }
    } catch {
      // Задания остаются доступны, если браузер не даёт сохранить результат.
    }
    return saved;
  }

  function saveProgress(score) {
    const saved = readProgress();
    Object.assign(progress.bestScores, saved.bestScores);
    Object.assign(progress.firstAttempts, saved.firstAttempts);
    Object.assign(progress.lastAttempts, saved.lastAttempts);
    const id = activeLesson.id;
    progress.lessonId = id;
    let attempt;
    if (score !== undefined) {
      attempt = {score, support: getSupport(), repeat: Boolean(progress.firstAttempts[id] || id in progress.bestScores)};
      progress.firstAttempts[id] ??= attempt;
      progress.lastAttempts[id] = attempt;
    }
    try { localStorage.setItem(storageKey, JSON.stringify(progress)); }
    catch { /* В этой вкладке результаты всё равно видны. */ }
    return attempt;
  }

  function textElement(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
  }

  function addLessonButton(lesson) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "lesson-option";
    button.setAttribute("aria-controls", "listening-lesson");
    const title = textElement("span", "option-title", lesson.title);
    title.lang = "en";
    const score = textElement("span", "option-score", "");
    button.append(textElement("span", "option-level", lesson.level), title, score);
    button.addEventListener("click", () => openLesson(lesson));
    lessonButtons.set(lesson.id, {button, score});
    item.append(button);
    lessonList.append(item);
  }

  function updateLessonList() {
    for (const lesson of listeningLessons) {
      const {button, score} = lessonButtons.get(lesson.id);
      button.setAttribute("aria-pressed", String(lesson === activeLesson));
      const last = progress.lastAttempts[lesson.id];
      const result = last?.score ?? progress.bestScores[lesson.id];
      score.hidden = result === undefined;
      if (result !== undefined) {
        const label = last ? (last.repeat ? "Повтор" : "1-я") : "Ранее";
        const description = last ? (last.repeat ? "Последний повтор" : "Первая попытка") : "Прежний результат";
        score.textContent = `${label} ${result}/${lesson.questions.length}`;
        score.setAttribute("aria-label", `${description} ${result} из ${lesson.questions.length}`);
      }
    }
  }

  function attemptLabel(attempt) {
    return `${attempt.score}/${activeLesson.questions.length} · ${supportLabels[attempt.support]}`;
  }

  function updateAttemptHistory() {
    const id = activeLesson.id;
    const earlier = progress.bestScores[id];
    const first = progress.firstAttempts[id];
    const last = progress.lastAttempts[id];
    const entries = [];
    if (earlier !== undefined) entries.push(`Прежний результат ${earlier}/${activeLesson.questions.length} (условия попытки неизвестны).`);
    if (first) {
      entries.push(`${first.repeat ? "Первый сохранённый повтор" : "Первая попытка"} ${attemptLabel(first)}.`);
    }
    if (last?.repeat && (!first?.repeat || last.score !== first.score || last.support !== first.support)) {
      entries.push(`Последний повтор ${attemptLabel(last)}.`);
    }
    byId("lesson-attempts").textContent = entries.join(" ");
  }

  function getSupport() {
    if (usedTranscript || transcript.open) return "transcript";
    let played = 0;
    const ranges = audio.played;
    for (let index = 0; index < ranges.length; index += 1) played += ranges.end(index) - ranges.start(index);
    if (!played) return "none";
    const length = audio.duration;
    return Number.isFinite(length) && played >= length - Math.min(0.5, length * 0.05) ? "played" : "partial";
  }

  function setAudioSpeed() {
    audio.defaultPlaybackRate = Number(speed.value);
    audio.playbackRate = audio.defaultPlaybackRate;
  }

  function openLesson(lesson) {
    if (lesson === activeLesson) return;
    audio.pause();
    activeLesson = lesson;
    byId("lesson-meta").textContent = `${lesson.level} · ${lesson.type}`;
    byId("lesson-title").textContent = lesson.title;
    byId("lesson-context").textContent = lesson.context;
    byId("transcript-text").replaceChildren(
      ...lesson.transcript.map((paragraph) => textElement("p", "", paragraph))
    );
    audioStatus.textContent = "";
    duration.hidden = true;
    audio.src = `audio/${lesson.id}.wav`;
    setAudioSpeed();
    resetQuiz();
    saveProgress();
    updateLessonList();
    updateAttemptHistory();
    byId("follow-up-task").textContent = lesson.followUp.task;
    byId("follow-up-example").textContent = lesson.followUp.example;
    byId("team-introduction").hidden = lesson.id !== "first-team-call";
    nextListening.hidden = !lesson.nextLesson;
    if (lesson.nextLesson) nextListening.href = `?lesson=${lesson.nextLesson}#listening-lesson`;
    else nextListening.removeAttribute("href");
  }

  function renderQuestion(question, index) {
    const field = document.createElement("fieldset");
    field.className = "question";
    const legend = textElement("legend", "question-title", `${index + 1}. ${question.prompt}`);
    legend.lang = "en";
    field.append(legend);

    const choices = document.createElement("div");
    choices.className = "choices";
    const options = question.choices.map((answer, answerIndex) => {
      const label = document.createElement("label");
      label.className = "choice";
      label.lang = "en";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = `question-${index}`;
      input.value = String(answerIndex);
      label.append(input, document.createTextNode(answer));
      choices.append(label);
      return {input, label};
    });
    const feedback = textElement("p", "question-feedback", "");
    feedback.hidden = true;
    field.append(choices, feedback);
    questions.append(field);
    return {options, feedback};
  }

  function resetQuiz() {
    status.textContent = "";
    questions.replaceChildren();
    questionRows = activeLesson.questions.map(renderQuestion);
    check.hidden = false;
    retry.hidden = true;
    transcript.open = false;
    usedTranscript = false;
    followUp.hidden = true;
    followUp.querySelector("details").open = false;
  }

  function markQuestion(row, question, choice) {
    const correct = Number(choice.input.value) === question.answer;
    for (const {input} of row.options) input.disabled = true;
    row.options[question.answer].label.dataset.result = "correct";
    if (correct) {
      row.feedback.textContent = `Верно. ${question.explanation}`;
    } else {
      choice.label.dataset.result = "wrong";
      const answer = textElement("span", "correct-answer", question.choices[question.answer]);
      answer.lang = "en";
      row.feedback.append("Правильный вариант — ", answer, `. ${question.explanation}`);
    }
    const quote = textElement("q", "question-evidence", question.quote);
    quote.lang = "en";
    row.feedback.append(quote);
    row.feedback.hidden = false;
    return correct;
  }

  quiz.addEventListener("submit", (event) => {
    event.preventDefault();
    if (check.hidden) return;
    const choices = questionRows.map((row) => row.options.find(({input}) => input.checked));
    const missing = choices.findIndex((choice) => !choice);
    if (missing !== -1) {
      status.textContent = `Выбери ответ на вопрос ${missing + 1}.`;
      questionRows[missing].options[0].input.focus();
      return;
    }

    let score = 0;
    for (const [index, question] of activeLesson.questions.entries()) {
      if (markQuestion(questionRows[index], question, choices[index])) score += 1;
    }
    const attempt = saveProgress(score);
    updateLessonList();
    updateAttemptHistory();
    status.textContent = `${attempt.repeat ? "Повтор" : "Первая попытка"} ${attemptLabel(attempt)}.`;
    check.hidden = true;
    retry.hidden = false;
    followUp.hidden = false;
    status.focus();
  });

  quiz.addEventListener("change", () => { status.textContent = ""; });
  retry.addEventListener("click", () => {
    audio.load();
    setAudioSpeed();
    resetQuiz();
    questionRows[0].options[0].input.focus();
  });
  transcript.addEventListener("toggle", () => {
    if (transcript.open) usedTranscript = true;
  });

  audio.addEventListener("loadedmetadata", () => {
    if (!Number.isFinite(audio.duration)) return;
    const seconds = Math.floor(audio.duration);
    duration.dateTime = `PT${seconds}S`;
    duration.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    duration.hidden = false;
  });
  audio.addEventListener("playing", () => { audioStatus.textContent = ""; });
  audio.addEventListener("error", () => {
    audioStatus.textContent = "Запись не загрузилась. Нажми «С начала», чтобы попробовать ещё раз.";
  });
  speed.addEventListener("change", setAudioSpeed);
  audio.addEventListener("ratechange", () => {
    const current = [...speed.options].find((option) => Number(option.value) === audio.playbackRate);
    if (current) speed.value = current.value;
  });
  byId("replay-audio").addEventListener("click", async () => {
    const source = audio.src;
    audioStatus.textContent = "";
    if (audio.error) audio.load();
    audio.currentTime = 0;
    try { await audio.play(); }
    catch (error) {
      if (audio.src === source && error.name !== "AbortError") {
        audioStatus.textContent = "Не удалось включить запись. Попробуй ещё раз.";
      }
    }
  });
  window.addEventListener("pagehide", () => audio.pause());

  listeningLessons.forEach(addLessonButton);
  const requestedLesson = new URLSearchParams(location.search).get("lesson");
  const initialLesson = listeningLessons.find((lesson) => lesson.id === requestedLesson)
    ?? listeningLessons.find((lesson) => lesson.id === progress.lessonId)
    ?? listeningLessons[0];
  openLesson(initialLesson);
  byId("listening-workspace").hidden = false;
})();
