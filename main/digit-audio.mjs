import {randomInt} from "node:crypto";

const rate = 16000;

const vowels = {
  ee: [295, 2300, 3020],
  ih: [385, 1950, 2660],
  eh: [550, 1790, 2540],
  ah: [780, 1280, 2510],
  uh: [640, 1200, 2390],
  er: [475, 1390, 1660],
  oh: [460, 875, 2440],
  oo: [310, 865, 2370],
  w: [295, 640, 2220],
  n: [270, 1550, 2680],
  r: [385, 1120, 1500]
};

const friction = {s: 5500, z: 5050, f: 1750, v: 1700, th: 3900, t: 4900, k: 2500};

const digits = [
  "z100 ee150 r70 oh155 oo65",
  "w75 uh145 n145",
  "t50 oo300",
  "th135 r70 ee260",
  "f135 oh185 er120",
  "f125 ah135 ih105 v115",
  "s120 ih150 _40 k38 s120",
  "s110 eh125 v100 uh75 n100",
  "eh130 ee125 _65 t42",
  "n100 ah120 ih110 n115"
];

function formant() {
  let previous = 0;
  let older = 0;
  return (sample, hz, bandwidth) => {
    const radius = Math.exp(-Math.PI * bandwidth / rate);
    const angle = 2 * Math.PI * hz / rate;
    const value = sample * (1 - radius) * Math.sin(angle)
      + 2 * radius * Math.cos(angle) * previous - radius * radius * older;
    older = previous;
    previous = value;
    return value;
  };
}

function pronounce(pattern) {
  const parts = pattern.split(" ").map(part => {
    const [, phone, length] = /^([a-z_]+)(\d+)$/.exec(part);
    return {phone, frames: Number(length) * rate / 1000};
  });
  const wave = new Float32Array(parts.reduce((sum, part) => sum + part.frames, 0));
  const filters = [formant(), formant(), formant()];
  const noiseFilter = formant();
  let previous = vowels.uh;
  let time = 0;
  let phase = 0;
  let amplitude = 0;
  for (const {phone, frames} of parts) {
    const voiced = vowels[phone] || phone === "z" || phone === "v";
    const next = vowels[phone] || (phone === "z" ? vowels.ee : vowels.uh);
    const level = phone === "n" ? 0.43 : vowels[phone] ? 1 : voiced ? 0.25 : 0;
    for (let frame = 0; frame < frames; frame++, time++) {
      const pitch = 157 + 18 * Math.sin(Math.PI * time / wave.length) - 28 * time / wave.length;
      phase += pitch / rate;
      phase -= Math.floor(phase);
      const source = Math.sin(phase * Math.PI * 2) * Math.exp(-phase * 5);
      amplitude += (level - amplitude) * 0.018;
      const blend = Math.min(1, frame / 590);
      let value = 0;
      for (let band = 0; band < 3; band++) {
        const hz = previous[band] + blend * (next[band] - previous[band]);
        const weight = band === 0 ? 1 : phone === "n" ? 0.08 : band === 1 ? 1.05 : 0.5;
        value += filters[band](amplitude * source, hz, 82 + band * 34) * weight;
      }
      if (friction[phone]) {
        const envelope = Math.min(1, frame / 60, (frames - frame) / 155);
        const noise = noiseFilter(Math.random() * 2 - 1, friction[phone], 1450);
        const strength = phone === "s" || phone === "z" ? 0.094 : 0.056;
        const release = phone === "t" || phone === "k" ? Math.exp(-3 * frame / frames) : 1;
        value += noise * envelope * strength * release;
      }
      wave[time] = value * Math.min(1, time / 140, (wave.length - time) / 255);
    }
    previous = next;
  }
  const peak = wave.reduce((a, b) => Math.max(a, Math.abs(b)), 0.001);
  return wave.map(sample => sample / peak);
}

const sounds = digits.map(pronounce);

export function digitAudio(sequence) {
  const samples = [];
  for (const digit of sequence) {
    const sound = sounds[Number(digit)];
    const speed = randomInt(96, 105) / 100;
    const gain = randomInt(23000, 28500);
    for (let i = 0; i < sound.length; i += speed) samples.push(sound[Math.floor(i)] * gain);
    samples.push(...new Array(randomInt(3250, 4400)).fill(0));
  }
  const wav = Buffer.alloc(44 + 2 * samples.length);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(2 * rate, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  samples.forEach((sample, index) => wav.writeInt16LE(Math.round(sample), 44 + index * 2));
  return wav;
}
