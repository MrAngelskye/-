import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import {runInNewContext} from "node:vm";

const script = await readFile(new URL("../main/assets/study-activity.js", import.meta.url), "utf8");

function storage() {
  const entries = new Map();
  return {
    get length() { return entries.size; },
    key: index => Array.from(entries.keys())[index] ?? null,
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: key => entries.delete(key)
  };
}

function openCalendar({time, local = storage(), session = storage(), fetch} = {}) {
  const view = new EventTarget();
  class LocalDate extends Date {
    constructor(...args) {
      if (args.length) super(...args);
      else super(time?.valueOf() ?? Date.now());
    }
  }
  runInNewContext(script, {
    window: view, document: new EventTarget(), location: {protocol: fetch ? "http:" : "file:"},
    localStorage: local, sessionStorage: session, Date: LocalDate, crypto: webcrypto,
    fetch, AbortSignal, Event, TextEncoder, setTimeout: () => 1, clearTimeout() {}
  });
  return view.StackPhraseActivity;
}

test("Учебник и пять разделов практики продолжают общую серию, повтор задания не удваивает счёт", async () => {
  const time = new Date(2026, 11, 1, 12);
  const local = storage();
  const home = openCalendar({time, local});
  const sections = [
    ["unit-answer"], ["word-saved", "card-reviewed", "deck-round"],
    ["reading-passage", "reading-lookup", "reading-quiz"],
    ["listening-audio", "listening-custom", "listening-quiz"], ["writing-practice"], ["speaking-practice"]
  ];
  for (const [index, kinds] of sections.entries()) {
    const page = openCalendar({time, local});
    for (const kind of kinds) {
      await page.record(kind, "lesson");
      await home.record(kind, "lesson");
    }
    const result = await home.getSummary();
    assert.equal(result.streak, index + 1);
    assert.deepEqual({...result.days[result.today]}, Object.fromEntries(kinds.map(kind => [kind, 1])));
    time.setDate(time.getDate() + 1);
  }
  const fresh = openCalendar({time, local});
  await fresh.record("page-open", "home");
  await fresh.record("unit-answer", "part-1/answer-1");
  await fresh.record("unit-answer", "part-2/answer-1");
  await fresh.record("reading-lookup", "lesson");
  const summary = await home.getSummary();
  assert.equal(summary.streak, 7);
  assert.deepEqual({...summary.days[summary.today]}, {"unit-answer": 2, "reading-lookup": 1});
});

test("Серия учитывает местную полночь, Новый год, вчерашнее занятие и пропуск", async () => {
  const time = new Date(2026, 11, 31, 23, 58);
  const local = storage();
  const activity = openCalendar({time, local});
  assert.equal((await activity.getSummary()).streak, 0);
  await activity.record("word-saved", "first pair");
  await activity.record("word-saved", "first pair");
  time.setMinutes(time.getMinutes() + 3);
  await activity.record("reading-quiz", "lesson-1");
  await activity.record("word-saved", "first pair");
  const fresh = openCalendar({time, local});
  const progress = await fresh.getSummary();
  assert.equal(progress.today, "2027-01-01");
  assert.equal(progress.streak, 2);
  assert.equal(progress.days["2026-12-31"]["word-saved"], 1);
  assert.deepEqual({...progress.days["2027-01-01"]}, {"reading-quiz": 1, "word-saved": 1});
  time.setDate(2);
  assert.equal((await fresh.getSummary()).streak, 2);
  time.setDate(3);
  assert.equal((await fresh.getSummary()).streak, 0);
});

test("Календарь включает 29 февраля и сохраняет разные ответы из двух вкладок", async () => {
  const time = new Date(2024, 1, 28, 23);
  const local = storage();
  const one = openCalendar({time, local});
  const two = openCalendar({time, local});
  await one.record("reading-quiz", "same");
  time.setDate(29);
  await Promise.all([one.record("card-reviewed", "card-A"), two.record("card-reviewed", "card-B")]);
  await two.record("card-reviewed", "card-A");
  time.setDate(time.getDate() + 1);
  await two.record("listening-quiz", "same");
  const summary = await one.getSummary();
  assert.equal(summary.days["2024-02-29"]["card-reviewed"], 2);
  assert.equal(summary.today, "2024-03-01");
  assert.equal(summary.streak, 3);
});

test("Утрата ответа сервера и смена аккаунта не дублируют и не смешивают занятия", async () => {
  const time = new Date(2026, 11, 11, 12);
  const local = storage();
  const session = storage();
  const saved = new Set();
  let user = null;
  let loseReply = true;
  async function fetch(url, options) {
    assert.equal(url, "/auth-api/activity");
    if (options.method === "POST") {
      const event = JSON.parse(options.body);
      assert.equal(event.owner, user);
      assert.match(event.key, /^[0-9a-f]{32}$/);
      assert.equal(event.kind, "writing-practice");
      saved.add(event.owner + "/" + event.key);
      if (loseReply) throw new Error("Связь потеряна после записи");
      return Response.json({ok: true});
    }
    const total = Array.from(saved).filter(key => key.startsWith(user + "/")).length;
    return Response.json({user, days: total ? {"2026-12-11": {"writing-practice": total}} : {}});
  }
  const calendar = openCalendar({time, local, session, fetch});
  await calendar.record("word-saved", "guest pair");
  assert.equal((await calendar.getSummary()).source, "device");
  user = "LearnerA";
  calendar.sessionChanged();
  await calendar.record("writing-practice", "bug-report");
  assert.equal((await calendar.getSummary()).pending, true);
  user = "LearnerB";
  calendar.sessionChanged();
  const other = await calendar.getSummary();
  assert.equal(other.source, "account");
  assert.equal(other.streak, 0);
  assert.equal(other.pending, false);
  user = "LearnerA";
  loseReply = false;
  const returned = openCalendar({time, local, session, fetch});
  const recovered = await returned.getSummary();
  assert.equal(recovered.days["2026-12-11"]["writing-practice"], 1);
  assert.equal(recovered.pending, false);
  await returned.record("writing-practice", "bug-report");
  assert.equal(saved.size, 1);
  user = null;
  returned.sessionChanged();
  const guest = await returned.getSummary();
  assert.equal(guest.days["2026-12-11"]["word-saved"], 1);
  assert.equal(guest.days["2026-12-11"]["writing-practice"], undefined);
});

test("Занятие доступно в текущей вкладке, когда браузер запрещает хранение", async () => {
  const time = new Date(2026, 11, 11, 12);
  const local = storage();
  local.setItem = () => { throw new Error("Нет места"); };
  const calendar = openCalendar({time, local});
  await calendar.record("reading-quiz", "chapter-1");
  await calendar.record("reading-quiz", "chapter-1");
  const summary = await calendar.getSummary();
  assert.equal(summary.temporary, true);
  assert.equal(summary.days[summary.today]["reading-quiz"], 1);
});

test("После первого сбоя запрос можно повторить, занятие не попадает в гостевой календарь", async () => {
  const time = new Date(2026, 11, 12, 9);
  const local = storage();
  const session = storage();
  let online = false;
  const sent = [];
  async function fetch(url, options) {
    if (!online) throw new Error("Нет связи");
    if (options.method === "POST") {
      sent.push(JSON.parse(options.body));
      return Response.json({ok: true});
    }
    const days = sent.length ? {"2026-12-12": {"reading-quiz": 1}} : {};
    return Response.json({user: "Student", days});
  }
  const calendar = openCalendar({time, local, session, fetch});
  await assert.rejects(calendar.getSummary(), /Нет связи/);
  await calendar.record("reading-quiz", "picnic");
  const otherPage = openCalendar({time, local, session, fetch});
  await assert.rejects(otherPage.getSummary(), /Нет связи/);
  online = true;
  const summary = await otherPage.getSummary({refresh: true});
  assert.equal(sent.length, 1);
  assert.equal(sent[0].owner, "Student");
  assert.equal(summary.streak, 1);
  assert.equal(summary.pending, false);
  const guest = openCalendar({time, local});
  assert.equal((await guest.getSummary()).streak, 0);
});

test("Поздний разбор сохраняет день и автора ответа при смене аккаунта", async () => {
  const time = new Date(2026, 11, 31, 23, 59);
  let user = "StudentA";
  const sent = [];
  async function fetch(url, options) {
    if (options.method === "POST") {
      sent.push(JSON.parse(options.body));
      return Response.json({ok: true});
    }
    return Response.json({user, days: {}});
  }
  const calendar = openCalendar({time, fetch});
  await calendar.getSummary();
  const context = calendar.capture();
  time.setMinutes(61);
  user = "StudentB";
  calendar.sessionChanged();
  await calendar.getSummary();
  await calendar.record("writing-practice", "code-review", context);
  assert.equal(sent.length, 0);
  user = "StudentA";
  calendar.sessionChanged();
  await calendar.getSummary();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].owner, user);
  assert.equal(sent[0].day, "2026-12-31");
});
