(() => {
  let slot = document.querySelector("[data-study-streak]");
  if (!slot) {
    const header = document.querySelector("header.masthead");
    if (!header) return;
    slot = document.createElement("span");
    slot.setAttribute("data-study-streak", "");
    header.append(slot);
  }

  slot.innerHTML = `
    <button class="study-streak" type="button" lang="ru" aria-label="Открыть календарь занятий"
            aria-haspopup="dialog" aria-controls="study-calendar" aria-expanded="false">
      <span class="study-streak__pill" aria-hidden="true">
        <svg viewBox="0 0 24 26" width="19" height="21" fill="none" focusable="false">
          <path class="study-streak__flame" d="M13.2 2c.5 3.9-.7 6-2.8 8.7-1.1-.7-1.8-1.8-2-3.2-2.6 2.5-4.7 5.5-4.7 8.8 0 4.3 3.2 7.4 8 7.4 4.9 0 8.5-3.3 8.5-8 0-3-1.3-5.5-3.5-7.9.1 1.6-.4 2.9-1.3 4 .2-4.1-.5-7.1-2.2-9.8Z"/>
          <path class="study-streak__ember" d="M12.9 14c.1 2.1-2.9 3.1-2.9 5.2 0 1.3.9 2.2 2.2 2.2 1.5 0 2.7-1.1 2.7-2.6 0-1.8-1.1-3.3-2-4.8Z"/>
        </svg>
        <span class="study-streak__count">—</span>
      </span>
    </button>`;
  const opener = slot.querySelector("button");
  const badgeCount = slot.querySelector(".study-streak__count");
  const dialog = document.createElement("dialog");
  dialog.id = "study-calendar";
  dialog.className = "study-calendar";
  dialog.lang = "ru";
  dialog.setAttribute("aria-labelledby", "study-calendar-title");
  dialog.innerHTML = `
    <div class="study-calendar__header">
      <div>
        <h2 id="study-calendar-title">Календарь занятий</h2>
        <p class="study-calendar__summary"></p>
      </div>
      <button type="button" class="study-calendar__close" aria-label="Закрыть календарь" autofocus>×</button>
    </div>
    <div class="study-calendar__notice" hidden>
      <p role="status"></p>
      <button type="button" class="study-calendar__retry" hidden>Попробовать ещё раз</button>
    </div>
    <div class="study-calendar__toolbar" hidden>
      <div class="study-calendar__period">
        <strong class="study-calendar__year"></strong>
        <select class="study-calendar__years" aria-label="Год календаря" hidden></select>
        <select class="study-calendar__jump" aria-label="Перейти к месяцу">
          <option value="">Выбрать месяц</option>
        </select>
        <span class="study-calendar__year-count"></span>
      </div>
      <div class="study-calendar__legend">
        <span>Действий за день</span>
        <span><i data-level="0"></i>0</span>
        <span><i data-level="1"></i>1</span>
        <span><i data-level="2"></i>2–3</span>
        <span><i data-level="3"></i>4–6</span>
        <span><i data-level="4"></i>7+</span>
      </div>
    </div>
    <div class="study-calendar__months" hidden></div>
    <div class="study-calendar__detail" hidden>
      <div><strong class="study-calendar__date"></strong><span class="study-calendar__total"></span></div>
      <ul class="study-calendar__activities" aria-label="По разделам"></ul>
    </div>`;
  document.body.append(dialog);

  const summaryText = dialog.querySelector(".study-calendar__summary");
  const notice = dialog.querySelector(".study-calendar__notice");
  const retry = dialog.querySelector(".study-calendar__retry");
  const toolbar = dialog.querySelector(".study-calendar__toolbar");
  const yearText = dialog.querySelector(".study-calendar__year");
  const yearCount = dialog.querySelector(".study-calendar__year-count");
  const yearSelect = dialog.querySelector(".study-calendar__years");
  const monthJump = dialog.querySelector(".study-calendar__jump");
  const months = dialog.querySelector(".study-calendar__months");
  const detail = dialog.querySelector(".study-calendar__detail");
  const detailDate = detail.querySelector("strong");
  const detailTotal = detail.querySelector("span");
  const detailActivities = detail.querySelector("ul");
  const monthNames = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
  const weekdays = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
  const weekdayLabels = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const plural = new Intl.PluralRules("ru");
  const dayForms = {one: "день", few: "дня", many: "дней"};
  const studyDayForms = {one: "учебный день", few: "учебных дня", many: "учебных дней"};
  const activityForms = {one: "действие", few: "действия", many: "действий"};
  const dateFormat = new Intl.DateTimeFormat("ru", {day: "numeric", month: "long", timeZone: "UTC"});
  const history = new Map();
  const buttons = new Map();
  let summary = null;
  let failed = false;
  let requestVersion = 0;
  let displayedYear = "";
  let selected = "";

  monthNames.forEach((name, index) => monthJump.add(new Option(name, String(index + 1))));

  function amount(count, forms) {
    return `${count} ${forms[plural.select(count)] || forms.many}`;
  }

  function dateName(date) {
    return dateFormat.format(new Date(date + "T12:00:00Z"));
  }

  function dateKey(year, month, day) {
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function emptyDay(date) {
    if (date > summary.today) return "Этот день ещё впереди.";
    if (date !== summary.today) return "За этот день нет записей.";
    return "Выполни задание в любом разделе, чтобы зажечь огонёк.";
  }

  function summarizeDay(counts) {
    const groups = [];
    let total = 0;
    for (const [section, types] of Object.entries(window.StackPhraseActivity.sections)) {
      const items = [];
      for (const [kind, forms] of Object.entries(types)) {
        const count = counts[kind];
        if (!Number.isInteger(count) || count < 1) continue;
        total += count;
        items.push(amount(count, forms));
      }
      if (items.length) groups.push({section, text: items.join(", ")});
    }
    const details = groups.map(group => group.section + " — " + group.text).join(". ");
    return {total, groups, details};
  }

  function showDetails(date) {
    const activity = history.get(date);
    if (detail.dataset.date !== date) detail.scrollTop = 0;
    detail.dataset.date = date;
    detailDate.textContent = dateName(date) + (date === summary.today ? " · сегодня" : "");
    detailTotal.textContent = activity ? amount(activity.total, activityForms) : "";
    detailActivities.replaceChildren();
    if (!activity) {
      const empty = document.createElement("li");
      empty.textContent = emptyDay(date);
      detailActivities.append(empty);
      return;
    }
    for (const group of activity.groups) {
      const item = document.createElement("li");
      const label = document.createElement("strong");
      label.textContent = group.section;
      if (/^[A-Za-z]+$/.test(group.section)) label.lang = "en";
      item.append(label, " " + group.text);
      detailActivities.append(item);
    }
  }

  function pickDay(date) {
    const previous = buttons.get(selected);
    if (previous) {
      previous.tabIndex = -1;
      previous.removeAttribute("data-picked");
    }
    selected = date;
    const button = buttons.get(date);
    button.tabIndex = 0;
    button.setAttribute("data-picked", "");
    showDetails(date);
  }

  function revealMonth() {
    const button = buttons.get(selected);
    if (!button || !dialog.open) return;
    const month = button.closest("table");
    const bounds = months.getBoundingClientRect();
    const target = (month.offsetHeight <= months.clientHeight - 16 ? month : button).getBoundingClientRect();
    if (target.top < bounds.top || target.bottom > bounds.bottom) {
      months.scrollTop += target.top - bounds.top - 8;
    }
  }

  function buildMonths(year) {
    buttons.clear();
    const fragment = document.createDocumentFragment();
    monthNames.forEach((name, index) => {
      const table = document.createElement("table");
      table.createCaption().textContent = name;
      const headings = table.createTHead().insertRow();
      weekdays.forEach((weekday, column) => {
        const th = document.createElement("th");
        th.scope = "col";
        th.setAttribute("aria-label", weekday);
        th.textContent = weekdayLabels[column];
        headings.append(th);
      });
      const body = table.createTBody();
      let row = body.insertRow();
      let column = (new Date(Date.UTC(Number(year), index, 1)).getUTCDay() + 6) % 7;
      if (column) row.insertCell().colSpan = column;
      const length = new Date(Date.UTC(Number(year), index + 1, 0)).getUTCDate();
      for (let day = 1; day <= length; day++) {
        if (column === 7) {
          row = body.insertRow();
          column = 0;
        }
        const date = dateKey(year, index + 1, day);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "study-calendar__day";
        button.dataset.date = date;
        button.tabIndex = -1;
        button.textContent = String(day);
        row.insertCell().append(button);
        buttons.set(date, button);
        column++;
      }
      fragment.append(table);
    });
    months.replaceChildren(fragment);
  }

  function showYear(year) {
    const changedYear = year !== displayedYear;
    const activeDays = [...history.keys()].filter(date => date.startsWith(year + "-"));
    if (changedYear) {
      displayedYear = year;
      buildMonths(year);
      const lastActive = activeDays.sort().pop();
      selected = buttons.has(summary.today) ? summary.today : (lastActive || dateKey(year, 1, 1));
    }
    yearSelect.value = year;
    yearText.textContent = year + " год";
    const yearTotal = activeDays.reduce((sum, date) => sum + history.get(date).total, 0);
    yearCount.textContent = amount(activeDays.length, studyDayForms) + " · " + amount(yearTotal, activityForms);
    detail.toggleAttribute("data-extended", activeDays.some(date => history.get(date).groups.length >= 3));
    for (const [date, button] of buttons) {
      const activity = history.get(date);
      const total = activity?.total || 0;
      button.dataset.level = String([1, 2, 4, 7].filter(threshold => total >= threshold).length);
      button.toggleAttribute("data-future", date > summary.today);
      if (date === summary.today) button.setAttribute("aria-current", "date");
      else button.removeAttribute("aria-current");
      const label = activity ? amount(total, activityForms) + ". " + activity.details : emptyDay(date);
      button.setAttribute("aria-label", `${dateName(date)} ${year}. ${label}`);
    }
    pickDay(selected);
    if (changedYear) revealMonth();
    const hovered = months.querySelector("button:hover");
    if (hovered && !months.contains(document.activeElement)) showDetails(hovered.dataset.date);
  }

  function storageStatus() {
    if (summary.pending) return "Новые отметки ждут отправки";
    if (summary.offline) return "Нет связи с сервером";
    if (summary.temporary) return "Новые отметки видны только в этой вкладке";
    return summary.source === "account" ? "Сохранено в аккаунте" : "В этом браузере";
  }

  function render() {
    const streak = summary && "Серия — " + amount(summary.streak, dayForms);
    badgeCount.textContent = summary ? String(summary.streak) : "—";
    opener.toggleAttribute("data-active", Boolean(summary && history.has(summary.today)));
    const activity = summary && history.get(summary.today);
    const today = activity ? "Сегодня " + amount(activity.total, activityForms) + "." : "Сегодня ещё нет занятий.";
    const label = streak ? `Открыть календарь занятий. ${streak}. ${today}` : "Открыть календарь занятий";
    opener.setAttribute("aria-label", label);
    opener.title = label;
    if (!dialog.open) return;
    summaryText.textContent = summary ? "Общая серия — " + amount(summary.streak, dayForms) + " · " + storageStatus() : "";
    notice.hidden = Boolean(summary);
    toolbar.hidden = months.hidden = detail.hidden = !summary;
    if (!summary) {
      notice.querySelector("p").textContent = failed ? "Не удалось загрузить историю занятий." : "Загружаем историю занятий…";
      retry.hidden = !failed;
      displayedYear = selected = "";
      buttons.clear();
      months.replaceChildren();
      return;
    }
    const currentYear = summary.today.slice(0, 4);
    const years = [...new Set([currentYear, ...[...history.keys()].map(date => date.slice(0, 4))])].sort().reverse();
    yearSelect.replaceChildren(...years.map(year => new Option(year + " год", year)));
    yearText.hidden = years.length > 1;
    yearSelect.hidden = years.length === 1;
    showYear(years.includes(displayedYear) ? displayedYear : currentYear);
  }

  async function refresh(requestUpdate = false) {
    const version = ++requestVersion;
    try {
      const data = await window.StackPhraseActivity.getSummary({refresh: requestUpdate});
      if (version !== requestVersion) return;
      history.clear();
      for (const [date, counts] of Object.entries(data.days)) {
        const activity = summarizeDay(counts);
        if (activity.total && date <= data.today) history.set(date, activity);
      }
      summary = data;
      failed = false;
    } catch {
      if (version !== requestVersion) return;
      summary = null;
      history.clear();
      failed = true;
    }
    render();
  }

  opener.addEventListener("click", () => {
    displayedYear = "";
    dialog.showModal();
    opener.setAttribute("aria-expanded", "true");
    render();
    refresh(true);
  });
  dialog.querySelector(".study-calendar__close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    opener.setAttribute("aria-expanded", "false");
    opener.focus({preventScroll: true});
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  retry.addEventListener("click", () => {
    failed = false;
    dialog.querySelector(".study-calendar__close").focus();
    render();
    refresh(true);
  });
  yearSelect.addEventListener("change", () => showYear(yearSelect.value));
  monthJump.addEventListener("change", () => {
    const month = monthJump.value;
    if (!month) return;
    const first = dateKey(displayedYear, month, 1);
    pickDay(summary.today.startsWith(first.slice(0, 7)) ? summary.today : first);
    revealMonth();
    monthJump.value = "";
  });
  months.addEventListener("pointerover", event => {
    if (event.pointerType !== "touch" && event.target.dataset.date) showDetails(event.target.dataset.date);
  });
  months.addEventListener("pointerout", event => {
    if (event.target.dataset.date && !event.relatedTarget?.dataset?.date) showDetails(selected);
  });
  for (const eventName of ["focusin", "click"]) {
    months.addEventListener(eventName, event => {
      if (event.target.dataset.date) pickDay(event.target.dataset.date);
    });
  }
  months.addEventListener("keydown", event => {
    const date = event.target.dataset.date;
    if (!date || event.altKey || event.metaKey) return;
    const next = new Date(date + "T12:00:00Z");
    const weekday = (next.getUTCDay() + 6) % 7;
    const shifts = {ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7, Home: -weekday, End: 6 - weekday};
    if (event.key === "PageDown" || event.key === "PageUp") {
      const day = next.getUTCDate();
      next.setUTCMonth(next.getUTCMonth() + (event.key === "PageDown" ? 1 : -1), 1);
      const last = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
      next.setUTCDate(Math.min(day, last));
    } else if (Object.hasOwn(shifts, event.key)) {
      next.setUTCDate(next.getUTCDate() + shifts[event.key]);
    } else return;
    event.preventDefault();
    const key = next.toISOString().slice(0, 10);
    const target = buttons.get(key) || buttons.get(key < date ? dateKey(displayedYear, 1, 1) : dateKey(displayedYear, 12, 31));
    target.focus();
  });
  window.addEventListener("study-session-change", () => {
    ++requestVersion;
    summary = null;
    failed = false;
    history.clear();
    render();
  });
  window.addEventListener("study-activity-change", () => refresh());
  window.addEventListener("resize", () => {
    if (dialog.open && selected) revealMonth();
  });
  refresh();
})();
