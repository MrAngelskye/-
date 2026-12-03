import assert from "node:assert/strict";
import crypto from "node:crypto";
import {syncBuiltinESMExports} from "node:module";
import {test} from "node:test";
import {createLoginCaptcha} from "../main/login-captcha.mjs";

test("Две вкладки получают независимые изображения, аудио и одноразовые коды", async t => {
  const randomInt = crypto.randomInt;
  t.mock.method(crypto, "randomInt", (...args) =>
    args.length === 1 && args[0] === 100000 ? 1234 : randomInt(...args));
  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  });

  const captcha = createLoginCaptcha();
  const cookies = [];
  const request = {socket: {remoteAddress: "127.0.0.1"}, headers: {}};
  const response = {appendHeader(name, value) {
    assert.equal(name, "Set-Cookie");
    cookies.push(value.split(";")[0]);
  }};

  const first = captcha.issue(request, response, false);
  const second = captcha.issue(request, response, false);
  assert.notEqual(first.id, second.id);
  assert(first.expiresIn > 0);
  request.headers.cookie = cookies.join("; ");

  const image = await captcha.media(request, first.id, false);
  assert.equal(image.readUInt32BE(0), 0x89504e47);
  assert.equal(image.readUInt32BE(16), 196);
  const audio = await captcha.media(request, first.id, true);
  assert.equal(audio.toString("ascii", 0, 4), "RIFF");
  assert.equal(audio.toString("ascii", 8, 12), "WAVE");
  assert.equal(audio.readUInt32LE(24), 16000);
  assert.equal(audio.readUInt32LE(40), audio.length - 44);

  for (const item of [second, first]) {
    assert.equal(captcha.check(request, response, item.id, "01234", false), true);
    assert.equal(await captcha.media(request, item.id, false), null);
  }
});

test("По истечении срока изображение и проверка требуют нового кода", async t => {
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  const captcha = createLoginCaptcha();
  const request = {socket: {remoteAddress: "127.0.0.1"}, headers: {}};
  const response = {appendHeader(name, value) { request.headers.cookie = value.split(";")[0]; }};
  const challenge = captcha.issue(request, response, false);
  now += challenge.expiresIn * 1000;
  assert.equal(await captcha.media(request, challenge.id, false), null);
  assert.equal(captcha.check(request, response, challenge.id, "", false), false);
});
