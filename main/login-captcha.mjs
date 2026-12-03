import {randomBytes, randomInt} from "node:crypto";
import {readFile} from "node:fs/promises";
import {crc32, deflateSync} from "node:zlib";

const ttlSeconds = 300;
const width = 196;
const height = 52;
const strokes = [
  [[10,1],[16,3],[19,9],[18,23],[15,29],[9,31],[4,29],[1,23],[2,10],[5,4],[10,1]],
  [[4,8],[12,2],[11,29],[4,29],null,[11,29],[18,29]],
  [[1,8],[4,4],[9,2],[15,2],[19,6],[19,11],[16,16],[2,29],[19,29]],
  [[2,4],[8,2],[15,2],[19,6],[18,11],[13,15],[8,15],null,[12,15],[18,18],[19,23],[16,28],[11,30],[5,30],[1,27]],
  [[16,30],[16,2],[2,21],[21,21]],
  [[19,2],[4,2],[3,15],[9,13],[14,13],[18,16],[19,22],[17,27],[12,30],[6,30],[1,27]],
  [[17,2],[11,3],[6,7],[2,14],[1,22],[4,28],[9,30],[15,29],[19,24],[18,18],[15,15],[10,14],[4,16],[1,20]],
  [[1,3],[20,3],[13,15],[8,30]],
  [[10,15],[5,13],[2,9],[4,4],[9,2],[14,2],[18,6],[17,11],[10,15],[4,18],[1,23],[3,28],[8,30],[14,30],[18,27],[19,22],[16,18],[10,15]],
  [[3,29],[10,28],[15,24],[18,17],[19,9],[17,4],[12,2],[7,2],[3,5],[1,10],[2,15],[7,18],[13,18],[18,14]]
];

function pngChunk(type, bytes) {
  const nameAndData = Buffer.concat([Buffer.from(type), bytes]);
  const chunk = Buffer.alloc(12 + bytes.length);
  chunk.writeUInt32BE(bytes.length);
  nameAndData.copy(chunk, 4);
  chunk.writeUInt32BE(crc32(nameAndData), chunk.length - 4);
  return chunk;
}

function renderImage(answer) {
  const rowSize = 1 + width * 3;
  const pixels = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * rowSize + 1 + 3 * x;
      pixels[i] = 238;
      pixels[i + 1] = 239;
      pixels[i + 2] = 222;
    }
  }
  function line([x1,y1], [x2,y2], radius, color) {
    const dx = x2 - x1, dy = y2 - y1;
    for (let y = Math.max(0, Math.floor(Math.min(y1,y2) - radius - 1)); y <= Math.min(height - 1, Math.ceil(Math.max(y1,y2) + radius + 1)); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(x1,x2) - radius - 1)); x <= Math.min(width - 1, Math.ceil(Math.max(x1,x2) + radius + 1)); x++) {
        const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
        const alpha = Math.max(0, Math.min(1, radius + 0.5 - Math.hypot(x - x1 - t * dx, y - y1 - t * dy)));
        const offset = y * rowSize + 1 + 3 * x;
        for (let channel = 0; channel < 3; channel++) {
          pixels[offset + channel] = Math.round(pixels[offset + channel] * (1 - alpha) + color[channel] * alpha);
        }
      }
    }
  }
  for (let n = 0; n < 10; n++) {
    line([randomInt(width), randomInt(height)], [randomInt(width), randomInt(height)], .65, [169, 188, 170]);
  }
  [...answer].forEach((digit, index) => {
    const tilt = randomInt(-12, 13) * Math.PI / 180;
    const cx = 26 + index * 36 + randomInt(-2, 3);
    const cy = 26 + randomInt(-3, 4);
    const scale = randomInt(97, 112) / 100;
    let previous = null;
    for (const coord of strokes[Number(digit)]) {
      if (!coord) { previous = null; continue; }
      const x = (coord[0] - 10) * scale;
      const y = (coord[1] - 15) * scale;
      const point = [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)];
      if (previous) line(previous, point, 1.65, [26, 61, 48]);
      previous = point;
    }
  });
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(pixels)), pngChunk("IEND", Buffer.alloc(0))]);
}

let clips;

async function renderAudio(answer) {
  clips ??= Promise.all(strokes.map((_, i) => readFile(new URL(`./auth-audio/${i}.wav`, import.meta.url))))
    .catch(error => { clips = null; throw error; });
  const sounds = await clips;
  const pieces = [];
  for (const digit of answer) {
    if (pieces.length) pieces.push(Buffer.alloc(2 * randomInt(2800, 4400)));
    const source = sounds[Number(digit)].subarray(44);
    const ratio = randomInt(94, 107) / 100;
    const gain = randomInt(88, 101) / 100;
    const part = Buffer.alloc(2 * Math.floor(source.length / (2 * ratio)));
    for (let i = 0; i < part.length / 2; i++) {
      part.writeInt16LE(Math.round(source.readInt16LE(2 * Math.floor(i * ratio)) * gain), 2 * i);
    }
    pieces.push(part);
  }
  const data = Buffer.concat(pieces);
  const header = Buffer.from(sounds[0].subarray(0, 44));
  header.writeUInt32LE(36 + data.length, 4);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

export function createLoginCaptcha() {
  const challenges = new Map();
  const issued = new Map();

  function cookie(id, secret, seconds, secure) {
    return `spc_${id}=${secret}; Path=/auth-api; Max-Age=${seconds}; HttpOnly; SameSite=Strict${secure ? "; Secure" : ""}`;
  }

  function issue(request, response, secure) {
    const now = Date.now();
    for (const [id, entry] of challenges) if (entry.expires <= now) challenges.delete(id);
    for (const [key, bucket] of issued) if (bucket.until <= now) issued.delete(key);
    const address = request.socket.remoteAddress;
    const bucket = issued.get(address) ?? {count: 0, until: now + 60000};
    if (bucket.count >= 12 || challenges.size >= 256 || (!issued.has(address) && issued.size >= 256)) return null;
    bucket.count++;
    issued.set(address, bucket);
    const id = randomBytes(16).toString("base64url");
    const secret = randomBytes(16).toString("base64url");
    const answer = String(randomInt(100000)).padStart(5, "0");
    challenges.set(id, {secret, answer, expires: now + ttlSeconds * 1000, image: renderImage(answer)});
    response.appendHeader("Set-Cookie", cookie(id, secret, ttlSeconds, secure));
    const resource = "/auth-api/captcha/" + id;
    return {id, expiresIn: ttlSeconds, imageUrl: resource + "/image.png", audioUrl: resource + "/audio.wav"};
  }

  function lookup(request, id) {
    const entry = challenges.get(id);
    if (!entry || entry.expires <= Date.now()) return null;
    const valid = request.headers.cookie?.split(";").some(part => part.trim() === "spc_" + id + "=" + entry.secret);
    return valid ? entry : null;
  }

  async function media(request, id, audio) {
    const entry = lookup(request, id);
    if (!entry) return null;
    if (!audio) return entry.image;
    entry.audio ??= renderAudio(entry.answer).catch(error => { delete entry.audio; throw error; });
    return entry.audio;
  }

  function check(request, response, id, answer, secure) {
    const entry = lookup(request, id);
    if (!entry) return false;
    challenges.delete(id);
    response.appendHeader("Set-Cookie", cookie(id, "", 0, secure));
    return typeof answer === "string" && entry.answer === answer;
  }

  return {issue, media, check};
}
