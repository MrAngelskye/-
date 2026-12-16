import {DatabaseSync} from "node:sqlite";
import {mkdir} from "node:fs/promises";
import {dirname} from "node:path";
import {randomBytes, scrypt, timingSafeEqual, createHash} from "node:crypto";
import {promisify} from "node:util";
import {createLoginCaptcha} from "./login-captcha.mjs";
import activityKinds from "./assets/study-activity.js";

const deriveKey = promisify(scrypt);
const passwordOptions = {N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024};
const passwordScheme = "scrypt-n32768-r8-p3";
const sessionSeconds = 7 * 24 * 60 * 60;
const cookieName = "stackphrase_session";

class AuthError extends Error {
  constructor(status, message, field = "") {
    super(message);
    this.status = status;
    this.field = field;
  }
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  response.end(JSON.stringify(value));
}

async function readJson(request, limit, parseError) {
  if (Number(request.headers["content-length"]) > limit) {
    request.resume();
    throw new AuthError(413, "Форма слишком большая.");
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({destroyOnReturn: false})) {
    size += chunk.length;
    if (size > limit) {
      request.resume();
      throw new AuthError(413, "Форма слишком большая.");
    }
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new AuthError(400, parseError); }
}

async function readCredentials(request) {
  const body = await readJson(request, 4096, "Не удалось прочитать логин и пароль.");
  if (!body || typeof body !== "object" || Array.isArray(body)
      || typeof body.login !== "string" || typeof body.password !== "string") {
    throw new AuthError(400, "Укажи логин и пароль.");
  }
  const login = body.login.normalize("NFKC").trim();
  const loginLength = login.length;
  if (loginLength < 3 || loginLength > 32 || !/^[\p{L}\p{N}_.-]+$/u.test(login)) {
    throw new AuthError(400, "Логин — от 3 до 32 букв, цифр, точек, дефисов или знаков подчёркивания.", "login");
  }
  const passwordLength = body.password.length;
  if (passwordLength < 8 || passwordLength > 128) {
    throw new AuthError(400, "Пароль — от 8 до 128 символов.", "password");
  }
  return {login, loginKey: login.toLowerCase(), password: body.password,
    captchaId: body.captchaId, captchaAnswer: body.captchaAnswer};
}

function sessionToken(request) {
  const cookie = request.headers.cookie?.split(";").map(part => part.trim())
    .find(part => part.startsWith(cookieName + "="));
  const token = cookie?.slice(cookieName.length + 1) || "";
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : "";
}

function tokenHash(token) {
  return createHash("sha256").update(token).digest("hex");
}

function cookieValue(token, maxAge, secure) {
  return `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

function isActivityDay(day) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const timestamp = Date.parse(day + "T00:00:00Z");
  return timestamp >= 0 && timestamp <= Date.now() + 86400000
    && new Date(timestamp).toISOString().slice(0, 10) === day;
}

export async function createAuthHandler(databasePath) {
  await mkdir(dirname(databasePath), {recursive: true});
  const db = new DatabaseSync(databasePath);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      login TEXT NOT NULL,
      login_key TEXT NOT NULL UNIQUE,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      password_scheme TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS study_activity (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      day TEXT NOT NULL,
      kind TEXT NOT NULL,
      event_key TEXT NOT NULL,
      PRIMARY KEY (user_id, day, kind, event_key)
    ) WITHOUT ROWID;
  `);

  const findUser = db.prepare("SELECT * FROM users WHERE login_key = ?");
  const insertUser = db.prepare("INSERT INTO users (login, login_key, password_salt, password_hash, password_scheme, created_at) VALUES (?, ?, ?, ?, ?, ?)");
  const insertSession = db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)");
  const deleteSession = db.prepare("DELETE FROM sessions WHERE token_hash = ?");
  const deleteExpired = db.prepare("DELETE FROM sessions WHERE expires_at <= ?");
  const findSession = db.prepare("SELECT users.id, users.login FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ? AND sessions.expires_at > ?");
  const activityCounts = db.prepare("SELECT day, kind, COUNT(*) AS count FROM study_activity WHERE user_id = ? GROUP BY day, kind");
  const insertActivity = db.prepare("INSERT INTO study_activity (user_id, day, kind, event_key) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, day, kind, event_key) DO NOTHING");
  const attempts = new Map();
  const unknownSalt = randomBytes(16);
  const captcha = createLoginCaptcha();

  function currentUser(request) {
    const token = sessionToken(request);
    return token ? findSession.get(tokenHash(token), Date.now()) : null;
  }

  function limitAttempts(request) {
    const address = request.socket.remoteAddress;
    const now = Date.now();
    const recent = (attempts.get(address) || []).filter(time => now - time < 60000);
    if (recent.length >= 20) throw new AuthError(429, "Слишком много попыток. Повтори через минуту.");
    recent.push(now);
    attempts.set(address, recent);
  }

  function createSession(request, userId) {
    const token = randomBytes(32).toString("base64url");
    deleteExpired.run(Date.now());
    const previous = sessionToken(request);
    if (previous) deleteSession.run(tokenHash(previous));
    insertSession.run(tokenHash(token), userId, Date.now() + sessionSeconds * 1000);
    return token;
  }

  async function handle(request, response, url, origin) {
    if (url.pathname !== "/auth-api" && !url.pathname.startsWith("/auth-api/")) return false;
    try {
      const secure = origin.startsWith("https:");
      if (url.pathname === "/auth-api/captcha" || url.pathname.startsWith("/auth-api/captcha/")) {
        if (request.method !== "GET") throw new AuthError(405, "Используй форму входа.");
        if (request.headers["sec-fetch-site"] === "cross-site") throw new AuthError(403, "Открой форму на сайте.");
        if (url.pathname === "/auth-api/captcha") {
          const challenge = captcha.issue(request, response, secure);
          if (!challenge) throw new AuthError(429, "Слишком много новых кодов. Повтори через минуту.");
          sendJson(response, 200, challenge);
        } else {
          const match = /^\/auth-api\/captcha\/([\w-]{22})\/(image\.png|audio\.wav)$/.exec(url.pathname);
          const audio = match?.[2] === "audio.wav";
          const body = match && await captcha.media(request, match[1], audio);
          if (!body) throw new AuthError(404, "Код устарел. Запроси новый.");
          response.writeHead(200, {"Content-Type": audio ? "audio/wav" : "image/png",
            "Content-Length": body.length, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
            "Cross-Origin-Resource-Policy": "same-origin"});
          response.end(body);
        }
        return true;
      }
      if (url.pathname === "/auth-api/session" && request.method === "GET") {
        const user = currentUser(request);
        sendJson(response, 200, {user: user ? {login: user.login} : null});
        return true;
      }
      if (url.pathname === "/auth-api/activity" && request.method === "GET") {
        const user = currentUser(request);
        const days = {};
        if (user) {
          for (const {day, kind, count} of activityCounts.all(user.id)) {
            (days[day] ??= {})[kind] = count;
          }
        }
        sendJson(response, 200, {user: user?.login ?? null, days});
        return true;
      }
      if (!["/auth-api/register", "/auth-api/login", "/auth-api/logout", "/auth-api/activity"].includes(url.pathname)) {
        throw new AuthError(404, "Такого действия с аккаунтом нет.");
      }
      if (request.method !== "POST") throw new AuthError(405, "Отправь форму со страницы сайта.");
      if (request.headers.origin !== origin) throw new AuthError(403, "Открой форму через сервер сайта.");
      if (request.headers["content-type"]?.split(";")[0].trim() !== "application/json") {
        throw new AuthError(415, "Не удалось прочитать форму. Обнови страницу и попробуй ещё раз.");
      }
      if (url.pathname === "/auth-api/activity") {
        const input = await readJson(request, 512, "Не удалось прочитать данные занятия.");
        const user = currentUser(request);
        if (!user) throw new AuthError(401, "Войди в аккаунт, чтобы сохранить занятие.");
        if (!input || typeof input.owner !== "string" || Object.keys(input).length !== 4
            || !isActivityDay(input.day) || !activityKinds.has(input.kind)
            || typeof input.key !== "string" || !/^[a-f0-9]{32}$/i.test(input.key)) {
          throw new AuthError(400, "Проверь дату, вид занятия и его идентификатор.");
        }
        if (input.owner !== user.login) throw new AuthError(409, "Это занятие относится к другому аккаунту.");
        insertActivity.run(user.id, input.day, input.kind, input.key.toLowerCase());
        sendJson(response, 200, {ok: true});
        return true;
      }
      if (url.pathname === "/auth-api/logout") {
        request.resume();
        const token = sessionToken(request);
        if (token) deleteSession.run(tokenHash(token));
        response.setHeader("Set-Cookie", cookieValue("", 0, secure));
        sendJson(response, 200, {user: null});
        return true;
      }

      const input = await readCredentials(request);
      limitAttempts(request);
      if (url.pathname === "/auth-api/register") {
        if (findUser.get(input.loginKey)) throw new AuthError(409, "Этот логин уже занят. Выбери другой.", "login");
        const salt = randomBytes(16);
        const key = await deriveKey(input.password, salt, 64, passwordOptions);
        let token;
        db.exec("BEGIN IMMEDIATE");
        try {
          if (findUser.get(input.loginKey)) throw new AuthError(409, "Этот логин уже занят. Выбери другой.", "login");
          const saved = insertUser.run(input.login, input.loginKey, salt.toString("hex"), key.toString("hex"), passwordScheme, Date.now());
          token = createSession(request, saved.lastInsertRowid);
          db.exec("COMMIT");
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
        response.setHeader("Set-Cookie", cookieValue(token, sessionSeconds, secure));
        sendJson(response, 201, {user: {login: input.login}});
        return true;
      }

      if (!captcha.check(request, response, input.captchaId, input.captchaAnswer, secure)) {
        throw new AuthError(400, "Код не подошёл или истёк. Введи новый код.", "captcha");
      }
      const user = findUser.get(input.loginKey);
      const salt = user ? Buffer.from(user.password_salt, "hex") : unknownSalt;
      const key = await deriveKey(input.password, salt, 64, passwordOptions);
      const expected = user ? Buffer.from(user.password_hash, "hex") : Buffer.alloc(64);
      if (!user || user.password_scheme !== passwordScheme || expected.length !== key.length || !timingSafeEqual(key, expected)) {
        throw new AuthError(401, "Неверный логин или пароль.");
      }
      let token;
      db.exec("BEGIN IMMEDIATE");
      try {
        token = createSession(request, user.id);
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
      response.appendHeader("Set-Cookie", cookieValue(token, sessionSeconds, secure));
      sendJson(response, 200, {user: {login: user.login}});
    } catch (error) {
      if (response.destroyed || response.writableEnded) return true;
      if (error.status === 429) response.setHeader("Retry-After", "60");
      sendJson(response, error instanceof AuthError ? error.status : 500, {
        error: error instanceof AuthError ? error.message : "Не удалось выполнить действие. Попробуй ещё раз.",
        ...(error instanceof AuthError && error.field ? {field: error.field} : {})
      });
    }
    return true;
  }

  return {handle, close: () => db.close()};
}
