import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {readFile} from "node:fs/promises";
import {createServer} from "node:net";
import {test} from "node:test";
import {fileURLToPath} from "node:url";
import {runInNewContext} from "node:vm";
import {digitAudio} from "../main/digit-audio.mjs";

const main = new URL("../main/", import.meta.url);
const read = path => readFile(new URL(path, main), "utf8");

test("У каждого рассказа есть упражнение и два вопроса с опорой на текст", async () => {
  const lessons = await read("Semi_education/reading/campus-lessons.js");
  const tasks = (await read("campus.js")).split("const campusList =")[0];
  const {campusLessons, campusTasks} = runInNewContext(lessons + "\n" + tasks + "\n({campusLessons, campusTasks})");
  assert.equal(campusLessons.length, 10);
  assert.equal(new Set(campusLessons.map(lesson => lesson.id)).size, 10);
  assert.equal(Object.keys(campusTasks).length, 10);
  for (const lesson of campusLessons) {
    const [prompt, answer] = campusTasks[lesson.id];
    assert.match(prompt, /___/);
    assert.ok(lesson.paragraphs.flat().join(" ").toLowerCase().split(/[^a-z]+/).includes(answer), lesson.id);
    assert.equal(lesson.questions.length, 2);
    for (const question of lesson.questions) {
      assert.ok(question.choices[question.answer]);
      assert.ok(lesson.paragraphs[question.paragraph]?.length);
      assert.ok(question.explanation.trim());
    }
  }
});

test("Локальный словарь работает в обе стороны. Сетевой перевод разделяет абзацы и ограничивает размер запроса", async () => {
  const requests = [];
  const context = {
    URL, TextEncoder,
    document: {createElement: () => ({set innerHTML(value) { this.value = value; }})},
    async fetch(url, options) {
      assert.equal(url.hostname, "api.mymemory.translated.net");
      assert.equal(options.credentials, "omit");
      requests.push(url.searchParams.get("q"));
      return {ok: true, json: async () => ({responseStatus: 200, responseData: {translatedText: "screen"}})};
    }
  };
  const catalog = await read("Semi_education/vocabulary/vocabulary-catalog.js");
  const service = await read("Semi_education/translation.js");
  const translation = runInNewContext(catalog + "\n" + service + "\nenglishTranslation", context);
  assert.equal(translation.lookup(" SCREEN ", "en"), "экран");
  assert.equal(translation.lookup("Экран", "ru"), "screen");
  assert.equal(translation.lookup("something not in the catalog", "en"), undefined);
  assert.equal(requests.length, 0);
  await translation.translate("Первый\nВторой\r\n" + "экран ".repeat(180), "ru", "en");
  assert.deepEqual(requests.slice(0, 2), ["Первый", "Второй"]);
  assert.ok(requests.length > 3);
  assert.ok(requests.every(q => q && Buffer.byteLength(q) <= 500 && !q.includes("\n")));
  assert.equal(requests.slice(2).join(" "), "экран ".repeat(180).trim());
});

test("Синтезатор произносит каждую цифру без звуковых файлов", () => {
  for (const number of "0123456789") {
    const audio = digitAudio(number);
    assert.equal(audio.readUInt32LE(24), 16000);
    assert.equal(audio.readUInt32LE(40), audio.length - 44);
    assert.ok(audio.subarray(44).some(byte => byte !== 0));
  }
});

async function freePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const {port} = server.address();
  server.close();
  await once(server, "close");
  return port;
}

test("Сервер учебной версии закрывает внешний анализ и отдаёт три лицензии", {timeout: 15000}, async t => {
  const port = await freePort();
  const url = "http://127.0.0.1:" + port;
  const child = spawn(process.execPath, [fileURLToPath(new URL("speaking-server.mjs", main))], {
    windowsHide: true,
    env: {
      ...process.env, STACKPHRASE_PORT: String(port), AUTH_DB_PATH: ":memory:",
      STACKPHRASE_AUDIENCE: "students", GEMINI_API_KEY: "test-disabled"
    }
  });
  t.after(() => child.kill());
  await Promise.race([
    once(child.stdout, "data"),
    once(child, "exit").then(() => { throw new Error("Не удалось запустить учебный сервер"); })
  ]);
  const status = await (await fetch(url + "/speaking-api/status")).json();
  assert.equal(status.studentMode, true);
  assert.equal(status.configured, false);
  for (const route of ["/speaking-api/analyze", "/speaking-api/review", "/speaking-api/chat", "/writing-api/review"]) {
    const response = await fetch(url + route, {method: "POST", headers: {Origin: url}});
    assert.equal(response.status, 403);
    assert.match((await response.json()).error, /учебном режиме/);
  }
  const credits = await (await fetch(url + "/credits.html")).text();
  const licenses = [...credits.matchAll(/href="(assets\/fonts\/[^"]+\/LICENSE\.(?:md|txt))"/g)];
  assert.equal(licenses.length, 3);
  for (const [, path] of licenses) {
    const response = await fetch(url + "/" + path);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /^text\/plain/);
    assert.match(await response.text(), /Apache License|SIL OPEN FONT LICENSE/i);
  }
  const unit = await (await fetch(url + "/units/unit1_part_1.html")).text();
  assert.match(unit, /Ескатова/);
  assert.match(unit, /credits\.html#book/);
  assert.equal((await fetch(url + "/Semi_education/listening/audio/first-team-call.wav")).status, 404);
});
