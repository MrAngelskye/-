(() => {
  const links = [...document.querySelectorAll(".contents a")];
  const sections = links.map(link => document.querySelector(link.hash));

  function markSection() {
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const current = atBottom ? sections.at(-1)
      : sections.findLast(section => section.getBoundingClientRect().top <= 72) || sections[0];
    for (const link of links) {
      if (link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }

  markSection();
  window.addEventListener("scroll", markSection, {passive: true});
  window.addEventListener("resize", markSection);

  const copy = document.getElementById("copy-template");
  const result = document.getElementById("copy-result");
  const template = document.getElementById("claim-template");
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(template.textContent);
      result.textContent = "Шаблон скопирован. Вставь его в свой документ.";
    } catch {
      const selection = window.getSelection();
      selection?.selectAllChildren(template);
      result.textContent = "Скопируй выделенный текст через меню браузера.";
    }
  });
})();
