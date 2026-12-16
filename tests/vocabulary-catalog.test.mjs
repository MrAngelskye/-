import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import topics from "../main/Semi_education/vocabulary/vocabulary-catalog.js";

const levels = ["A1", "A2", "B1", "B2"];

test("В каждой теме представлены все уровни, у каждой карточки есть перевод и пример", () => {
  const seen = new Set();
  assert.ok(Object.keys(topics).length >= 10);
  for (const topic of Object.values(topics)) {
    for (const level of levels) {
      assert.ok(topic[level].length >= 6, topic.name + " " + level);
      for (const [english, russian, example] of topic[level]) {
        const key = english.trim().normalize("NFKC").toLowerCase();
        assert.match(key, /[a-z]/);
        assert.ok(!seen.has(key), "Повтор в стопках — " + key);
        seen.add(key);
        assert.match(russian, /[а-яё]/i, key);
        assert.ok(example.toLowerCase().includes(key), key);
        assert.ok(example.length <= 240, key);
      }
    }
  }
});

test("Страница загружает каталог до стопок, у каждой темы есть иллюстрация", async () => {
  const page = new URL("../main/Semi_education/vocabulary/vocabulary.html", import.meta.url);
  const html = await readFile(page, "utf8");
  assert.match(html, /src="vocabulary-catalog\.js"[^]*src="vocabulary-decks\.js"/);
  const sketches = [...html.matchAll(/data-sketch="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(sketches.sort(), Object.keys(topics).sort());
});
