"use strict";

const campusTasks = {
  "campus-lost-badge": ["Arman must bring his student ___.", "card"],
  "campus-lab-pair": ["There are two free ___ in Lab B at eleven.", "seats"],
  "campus-bike-count": ["The sensor makes a sound when each ___ goes past.", "wheel"],
  "campus-dim-screen": ["Dana checks the effect of sunlight by closing the ___.", "blinds"],
  "campus-field-kit": ["The smaller laptop lasts eight hours on one ___.", "charge"],
  "campus-print-queue": ["The new button shows the position of a print job in the ___.", "queue"],
  "campus-shift-note": ["Each student got a ___ as proof of payment.", "receipt"],
  "campus-empty-search": ["Mira spots an extra ___ before the closing bracket.", "space"],
  "campus-room-sensor": ["The team considers extending the ten-minute ___ to half an hour.", "threshold"],
  "campus-handover": ["Both teams agree to express the next ___ in UTC.", "deadline"]
};

const campusList = document.getElementById("campus-tasks");
for (const lesson of campusLessons) {
  const [sentence, answer] = campusTasks[lesson.id];
  const row = document.createElement("div");
  row.className = "exercise-row";
  row.lang = "en";
  const prompt = document.createElement("div");
  const link = document.createElement("a");
  link.href = "Semi_education/reading/reading.html#" + lesson.id;
  link.textContent = lesson.level + " · " + lesson.title;
  const label = document.createElement("label");
  label.textContent = sentence;
  label.htmlFor = lesson.id;
  prompt.append(link, label);
  const group = document.createElement("div");
  group.className = "answer-group";
  const input = document.createElement("input");
  input.className = "answer";
  input.id = lesson.id;
  input.autocomplete = "off";
  input.spellcheck = false;
  input.dataset.answers = answer;
  const result = document.createElement("span");
  result.className = "result";
  result.setAttribute("aria-live", "polite");
  group.append(input, result);
  row.append(prompt, group);
  campusList.append(row);
}

let progressKey;

function saveAnswers() {
  if (!progressKey) return;
  const solved = [...campusList.querySelectorAll(".answer.is-correct")].map(input => input.id);
  try {
    sessionStorage.setItem(progressKey, JSON.stringify(solved));
  } catch {}
}

function restoreAnswers() {
  const owner = window.StackPhraseActivity ? StackPhraseActivity.capture().owner : null;
  if (owner === undefined) return;
  const key = "stackphrase.campus.v1." + JSON.stringify(owner);
  if (key === progressKey) return;
  const firstVisit = !progressKey;
  progressKey = key;
  let solved = [];
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (Array.isArray(saved)) solved = saved;
  } catch {}
  for (const input of campusList.querySelectorAll(".answer")) {
    if (firstVisit && input.value) continue;
    input.value = solved.includes(input.id) ? input.dataset.answers : "";
    input.dispatchEvent(new Event("input", {bubbles: false}));
  }
  saveAnswers();
}

document.addEventListener("DOMContentLoaded", () => {
  campusList.addEventListener("input", saveAnswers);
  window.addEventListener("study-activity-change", restoreAnswers);
  restoreAnswers();
}, {once: true});
