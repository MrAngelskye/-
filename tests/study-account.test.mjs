import assert from "node:assert/strict";
import {createHash, randomBytes} from "node:crypto";
import {once} from "node:events";
import {mkdtemp, rm, rmdir} from "node:fs/promises";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {test} from "node:test";
import {createAuthHandler} from "../main/auth-server.mjs";

function existingAccount(databasePath) {
  const db = new DatabaseSync(databasePath);
  try {
    db.exec(`
      CREATE TABLE users (
        id INTEGER PRIMARY KEY, login TEXT NOT NULL, login_key TEXT NOT NULL UNIQUE,
        password_salt TEXT NOT NULL, password_hash TEXT NOT NULL, password_scheme TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE sessions (
        token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL
      );
    `);
    db.prepare("INSERT INTO users VALUES (1, ?, ?, ?, ?, ?, ?)").run(
      "Learner", "learner", "00".repeat(16), "00".repeat(64), "scrypt-n32768-r8-p3", Date.now()
    );
    const insertSession = db.prepare("INSERT INTO sessions VALUES (?, 1, ?)");
    function deviceCookie() {
      const token = randomBytes(32).toString("base64url");
      insertSession.run(createHash("sha256").update(token).digest("hex"), Date.now() + 3600000);
      return "stackphrase_session=" + token;
    }
    return [deviceCookie(), deviceCookie()];
  } finally {
    db.close();
  }
}

async function testSite(t) {
  const directory = await mkdtemp(join(tmpdir(), "stackphrase-activity-"));
  const databasePath = join(directory, "auth.sqlite");
  const devices = existingAccount(databasePath);
  let auth = await createAuthHandler(databasePath);
  let origin;
  const server = createServer((request, response) => {
    auth.handle(request, response, new URL(request.url, origin), origin);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  origin = "http://127.0.0.1:" + server.address().port;
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    auth.close();
    await rm(databasePath);
    await rmdir(directory);
  });

  async function getActivity(cookie = "") {
    const result = await fetch(origin + "/auth-api/activity", {headers: {cookie}});
    assert.equal(result.status, 200);
    return result.json();
  }
  async function post(action, cookie, value, headers = {}) {
    const result = await fetch(origin + "/auth-api/" + action, {
      method: "POST", headers: {origin, cookie, "content-type": "application/json", ...headers},
      body: JSON.stringify(value)
    });
    return {status: result.status, body: await result.json(), cookie: result.headers.getSetCookie()[0]?.split(";")[0]};
  }
  async function reopen() {
    auth.close();
    auth = await createAuthHandler(databasePath);
  }
  return {devices, getActivity, post, reopen};
}

test("Прежние сессии видят одну историю через Новый год. Повторы и чужая очередь не меняют её", async t => {
  t.mock.method(Date, "now", () => Date.UTC(2028, 0, 1, 12));
  const {devices: [desktop, phone], getActivity, post, reopen} = await testSite(t);
  const registered = await post("register", "", {login: "Другой", password: "example-password"});
  assert.equal(registered.status, 201);
  const entry = {owner: "Learner", day: "2027-12-31", kind: "reading-quiz", key: "ab".repeat(16)};
  const guest = {user: null, days: {}};
  assert.deepEqual(await getActivity(), guest);
  assert.equal((await post("activity", "", entry)).status, 401);
  assert.equal((await post("activity", registered.cookie, entry)).status, 409);
  assert.equal((await post("activity", desktop, {...entry, owner: "learner"})).status, 409);
  const results = await Promise.all([
    post("activity", desktop, entry),
    post("activity", phone, entry),
    post("activity", phone, {...entry, key: entry.key.toUpperCase()}),
    post("activity", desktop, {...entry, key: "cd".repeat(16)}),
    post("activity", phone, {...entry, kind: "word-saved"}),
    post("activity", desktop, {...entry, day: "2028-01-01"})
  ]);
  for (const result of results) {
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, {ok: true});
  }
  const history = {user: "Learner", days: {
    "2027-12-31": {"reading-quiz": 2, "word-saved": 1}, "2028-01-01": {"reading-quiz": 1}
  }};
  assert.deepEqual(await getActivity(desktop), history);
  assert.deepEqual(await getActivity(registered.cookie), {user: "Другой", days: {}});
  assert.equal((await post("activity", registered.cookie, {...entry, owner: "Другой"})).status, 200);
  await reopen();
  assert.deepEqual(await getActivity(phone), history);
  assert.deepEqual(await getActivity(registered.cookie), {user: "Другой", days: {"2027-12-31": {"reading-quiz": 1}}});
  assert.equal((await post("logout", desktop, {})).status, 200);
  assert.deepEqual(await getActivity(desktop), guest);
  assert.equal((await post("activity", desktop, entry)).status, 401);
  assert.deepEqual(await getActivity(phone), history);
});

test("Аккаунт принимает занятия из всех разделов. Проверяются местные даты, источник запроса и поля", async t => {
  t.mock.method(Date, "now", () => Date.UTC(2028, 0, 1, 23, 30));
  const {devices: [cookie], getActivity, post} = await testSite(t);
  const entry = {owner: "Learner", day: "2028-01-02", kind: "card-reviewed", key: "ef".repeat(16)};
  const save = (value, headers) => post("activity", cookie, value, headers);
  assert.equal((await save(entry, {origin: "https://other.example"})).status, 403);
  assert.equal((await save(entry, {origin: ""})).status, 403);
  assert.equal((await save(entry, {"content-type": "text/plain"})).status, 415);
  assert.equal((await save({...entry, text: "x".repeat(1024)})).status, 413);
  for (const fields of [
    {day: "2028-01-03"}, {day: "2027-02-29"}, {day: "2027-04-31"}, {day: "2027-1-1"},
    {kind: "unknown"}, {key: "too short"}, {key: "z".repeat(32)}, {owner: null}, {text: "лишнее поле"}
  ]) {
    assert.equal((await save({...entry, ...fields})).status, 400, JSON.stringify(fields));
  }
  const counts = {};
  for (const kind of [
    "word-saved", "card-reviewed", "deck-round", "reading-lookup", "reading-passage", "reading-quiz",
    "listening-audio", "listening-custom", "listening-quiz", "writing-practice", "speaking-practice", "unit-answer"
  ]) {
    assert.equal((await save({...entry, kind})).status, 200);
    assert.equal((await save({...entry, kind})).status, 200);
    counts[kind] = 1;
  }
  assert.equal((await save({...entry, day: "2024-02-29"})).status, 200);
  assert.deepEqual(await getActivity(cookie), {user: "Learner", days: {"2024-02-29": {"card-reviewed": 1}, "2028-01-02": counts}});
});
