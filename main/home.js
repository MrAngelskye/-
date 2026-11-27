const learningMenu = document.querySelector(".learning-menu");
const learningToggle = learningMenu.querySelector("summary");
const learningLinks = learningMenu.querySelector("ul");
const floatingMenu = window.matchMedia("(min-width: 54rem) and (min-height: 38rem)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let menuAnimation = null;
let menuExpanded = learningMenu.open;
let departureLink = null;
let departureTimer = 0;

function placeLearningMenu() {
  if (!learningMenu.open || !floatingMenu.matches) {
    learningMenu.classList.remove("opens-up");
    learningLinks.style.removeProperty("max-height");
    return;
  }

  const button = learningToggle.getBoundingClientRect();
  const spaceBelow = Math.max(0, window.innerHeight - button.bottom - 12);
  const spaceAbove = Math.max(0, button.top - 12);
  const opensUp = spaceBelow < learningLinks.scrollHeight && spaceAbove > spaceBelow;
  learningMenu.classList.toggle("opens-up", opensUp);
  learningLinks.style.maxHeight = `${opensUp ? spaceAbove : spaceBelow}px`;
}

function setLearningMenu(open, immediate = false) {
  menuExpanded = open;
  const wasOpen = learningMenu.open;
  const currentHeight = learningLinks.getBoundingClientRect().height;
  const currentOpacity = getComputedStyle(learningLinks).opacity;
  const currentTransform = getComputedStyle(learningLinks).transform;
  menuAnimation?.cancel();
  menuAnimation = null;
  learningLinks.style.removeProperty("overflow");
  learningLinks.style.removeProperty("pointer-events");
  if (!open && !wasOpen) return;
  if (open) learningMenu.open = true;
  placeLearningMenu();

  if (immediate || reducedMotion.matches || !learningLinks.animate) {
    learningMenu.open = open;
    placeLearningMenu();
    return;
  }

  const fullHeight = learningLinks.getBoundingClientRect().height;
  const offset = learningMenu.classList.contains("opens-up") ? "translateY(6px)" : "translateY(-6px)";
  learningLinks.style.overflow = "hidden";
  if (!open) learningLinks.style.pointerEvents = "none";
  const animation = learningLinks.animate([
    {height: `${wasOpen ? currentHeight : 0}px`, opacity: wasOpen ? currentOpacity : 0,
      transform: wasOpen ? currentTransform : offset},
    {height: `${open ? fullHeight : 0}px`, opacity: open ? 1 : 0, transform: open ? "none" : offset}
  ], {duration: 220, easing: "cubic-bezier(.2,.7,.2,1)", fill: "both"});
  menuAnimation = animation;
  animation.finished.then(() => {
    if (menuAnimation !== animation) return;
    learningMenu.open = menuExpanded;
    animation.cancel();
    menuAnimation = null;
    learningLinks.style.removeProperty("overflow");
    learningLinks.style.removeProperty("pointer-events");
    placeLearningMenu();
  }).catch(() => { /* Повторное нажатие заменяет предыдущую анимацию. */ });
}

learningToggle.addEventListener("click", (event) => {
  event.preventDefault();
  setLearningMenu(!menuExpanded);
});
learningMenu.addEventListener("toggle", () => {
  if (!menuAnimation) menuExpanded = learningMenu.open;
  placeLearningMenu();
});
window.addEventListener("resize", () => {
  if (menuAnimation) setLearningMenu(menuExpanded, true);
  placeLearningMenu();
});
window.addEventListener("scroll", () => {
  if (learningMenu.open && floatingMenu.matches) placeLearningMenu();
}, {passive: true});
reducedMotion.addEventListener("change", () => setLearningMenu(menuExpanded, true));

document.addEventListener("keyup", (event) => {
  if (event.key === "Tab" && learningMenu.open && !learningMenu.contains(document.activeElement)) {
    setLearningMenu(false);
  }
});
document.addEventListener("click", (event) => {
  if (!learningMenu.contains(event.target)) setLearningMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && learningMenu.open) {
    setLearningMenu(false);
    learningToggle.focus();
  }
});

function clearSkillDeparture() {
  window.clearTimeout(departureTimer);
  departureLink?.classList.remove("is-departing");
  departureLink = null;
}

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || reducedMotion.matches) return;
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target instanceof Element ? event.target.closest("a[data-skill]") : null;
  if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
  if (new URL(link.href).origin !== location.origin) return;
  event.preventDefault();
  clearSkillDeparture();
  departureLink = link;
  link.classList.add("is-departing");
  departureTimer = window.setTimeout(() => window.location.assign(link.href), 240);
});
window.addEventListener("pagehide", clearSkillDeparture);

(() => {
  const original = document.querySelector(".home-intro");
  if (!original) return;
  const template = original.cloneNode(true);
  original.remove();
  let intro = null;
  let fallbackTimer = 0;

  function finishIntro() {
    window.clearTimeout(fallbackTimer);
    intro?.remove();
    intro = null;
  }

  function showIntro() {
    finishIntro();
    if (reducedMotion.matches) return;
    intro = template.cloneNode(true);
    intro.hidden = false;
    document.body.prepend(intro);
    // При недоступных стилях сразу показываем страницу.
    if (getComputedStyle(intro).position !== "fixed") {
      finishIntro();
      return;
    }
    intro.addEventListener("click", finishIntro);
    intro.addEventListener("animationend", (event) => {
      if (event.target === intro) finishIntro();
    });
    fallbackTimer = window.setTimeout(finishIntro, 1800);
  }

  document.addEventListener("keydown", (event) => {
    if (!intro || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (event.key === "Tab") {
      finishIntro();
      return;
    }
    if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      finishIntro();
    }
  }, {capture: true});
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) finishIntro();
  });
  window.addEventListener("pagehide", finishIntro);
  reducedMotion.addEventListener("change", finishIntro);
  window.addEventListener("pageshow", (event) => {
    clearSkillDeparture();
    setLearningMenu(false, true);
    if (event.persisted) showIntro();
  });
  showIntro();
})();
