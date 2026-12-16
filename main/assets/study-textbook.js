(() => {
  const unit = document.querySelector(".unit-box");
  const activity = window.StackPhraseActivity;
  if (!unit || !activity) return;

  const recorded = new Set();
  const timers = new WeakMap();

  function remember(field, practice) {
    const id = location.pathname + "/" + field.id;
    const stamp = [practice.generation, practice.day, id].join("/");
    if (recorded.has(stamp)) return;
    recorded.add(stamp);
    activity.record("unit-answer", id, practice);
  }

  function hasAnswer(field) {
    const text = field.value.trim();
    if (field.matches("input.response")) return /[a-z]{2}|\d{2}/i.test(text);
    const words = text.toLowerCase().match(/\b[a-z]+(?:[’'-][a-z]+)*\b/g) || [];
    return words.length >= 3 && new Set(words).size >= 2;
  }

  function checkResponse(event) {
    const field = event.target;
    if (!field.id || event.isComposing) return;
    const practice = activity.capture();
    if (field.matches(".answer")) {
      if (field.classList.contains("is-correct")) remember(field, practice);
      return;
    }
    if (!field.matches("textarea.response, input.response")) return;
    clearTimeout(timers.get(field));
    if (!hasAnswer(field)) return;
    if (event.type === "change") remember(field, practice);
    else timers.set(field, setTimeout(() => remember(field, practice), 800));
  }

  unit.addEventListener("input", checkResponse);
  unit.addEventListener("change", checkResponse);
})();
