import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';

const sampleRate = 48000;
const seconds = 13;
const samples = sampleRate * seconds;
const left = new Float32Array(samples);
const right = new Float32Array(samples);
let seed = 0x50434232;

const noise = () => {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  return ((seed >>> 0) / 0xffffffff) * 2 - 1;
};
const add = (at, length, fn, pan = 0) => {
  const from = Math.floor(at * sampleRate);
  const to = Math.min(samples, from + Math.floor(length * sampleRate));
  const lg = Math.sqrt((1 - pan) / 2), rg = Math.sqrt((1 + pan) / 2);
  for (let i = Math.max(0, from); i < to; i++) {
    const t = (i - from) / sampleRate;
    const p = (i - from) / Math.max(1, to - from);
    const v = fn(t, p);
    left[i] += v * lg; right[i] += v * rg;
  }
};

// Quiet electrical room tone: sound design, not a music bed.
for (let i = 0; i < samples; i++) {
  const t = i / sampleRate;
  const hum = Math.sin(2 * Math.PI * 55 * t) * 0.012 + Math.sin(2 * Math.PI * 110 * t) * 0.004;
  left[i] += hum; right[i] += hum;
}

for (const [index, at] of [0, 1, 4, 7, 9.5].entries()) {
  add(at, 0.26, (t) => Math.sin(2 * Math.PI * (72 - t * 45) * t) * Math.exp(-t * 18) * 0.28, index % 2 ? 0.08 : -0.08);
  add(at, 0.11, (t) => noise() * Math.exp(-t * 42) * 0.055, index % 2 ? -0.22 : 0.22);
}
for (const at of [0.75, 1, 4, 7, 9.85]) {
  add(at, 0.09, (t) => Math.sin(2 * Math.PI * 1160 * t) * Math.exp(-t * 48) * 0.065);
}
add(11.2, 1.8, (t, p) => (Math.sin(2 * Math.PI * 146.8 * t) * 0.018 + Math.sin(2 * Math.PI * 220 * t) * 0.012) * Math.min(1, t * 3) * (1-p));

const buffer = Buffer.alloc(44 + samples * 4);
buffer.write('RIFF', 0); buffer.writeUInt32LE(buffer.length - 8, 4); buffer.write('WAVEfmt ', 8);
buffer.writeUInt32LE(16, 16); buffer.writeUInt16LE(1, 20); buffer.writeUInt16LE(2, 22);
buffer.writeUInt32LE(sampleRate, 24); buffer.writeUInt32LE(sampleRate * 4, 28);
buffer.writeUInt16LE(4, 32); buffer.writeUInt16LE(16, 34); buffer.write('data', 36);
buffer.writeUInt32LE(samples * 4, 40);
for (let i = 0; i < samples; i++) {
  const edge = Math.min(1, i / (sampleRate * .05), (samples - 1 - i) / (sampleRate * .08));
  buffer.writeInt16LE(Math.round(Math.tanh(left[i] * 1.4) * 32767 * edge), 44 + i * 4);
  buffer.writeInt16LE(Math.round(Math.tanh(right[i] * 1.4) * 32767 * edge), 46 + i * 4);
}
const output = resolve('public/sound-v2.wav');
mkdirSync(dirname(output), {recursive: true});
writeFileSync(output, buffer);
console.log(output);
