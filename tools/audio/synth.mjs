// Mini sintetizador (sem dependências): trilha e efeitos 100% originais, gerados por código.
// Tudo é determinístico (ruído com semente), então o mesmo episódio gera sempre o mesmo som.
import fs from 'node:fs';

export const SR = 44100;
export const TAU = Math.PI * 2;
export const midi = n => 440 * 2 ** ((n - 69) / 12);

export function track(seconds) { const n = Math.ceil(seconds * SR); return { L: new Float32Array(n), R: new Float32Array(n) }; }

export function rand(seed = 1) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1; }; }

/** soma um sinal mono numa faixa estéreo, com pan de potência constante */
export function place(tr, sig, t, gain = 1, pan = 0) {
  const s0 = Math.round(t * SR), a = (pan + 1) * Math.PI / 4, gl = Math.cos(a) * gain, gr = Math.sin(a) * gain;
  for (let i = 0; i < sig.length; i++) { const k = s0 + i; if (k < 0 || k >= tr.L.length) continue; tr.L[k] += sig[i] * gl; tr.R[k] += sig[i] * gr; }
}

export function lowpass(sig, fc) { const a = 1 - Math.exp(-TAU * fc / SR); let y = 0; for (let i = 0; i < sig.length; i++) { y += a * (sig[i] - y); sig[i] = y; } return sig; }
export function highpass(sig, fc) { const a = Math.exp(-TAU * fc / SR); let y = 0, x0 = 0; for (let i = 0; i < sig.length; i++) { const x = sig[i]; y = a * (y + x - x0); x0 = x; sig[i] = y; } return sig; }
/** passa-faixa de 2ª ordem (biquad RBJ) com frequência variável opcional */
export function bandpass(sig, f, q = 1) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < sig.length; i++) {
    const fc = typeof f === 'function' ? f(i / SR) : f;
    const w = TAU * Math.min(fc, SR * 0.45) / SR, al = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + al;
    const b0 = al / a0, b2 = -al / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0;
    const x = sig[i], y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; sig[i] = y;
  }
  return sig;
}
export const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
export function gen(dur, fn) { const n = Math.ceil(dur * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = fn(i / SR, i); return o; }
export function noise(dur, seed = 7) { const r = rand(seed); return gen(dur, () => r()); }
/** varre a fase com frequência variável */
export function osc(dur, freq, shape = 'sine', ampFn = () => 1) {
  let ph = 0; return gen(dur, t => { const f = typeof freq === 'function' ? freq(t) : freq; ph += TAU * f / SR;
    const v = shape === 'sine' ? Math.sin(ph) : shape === 'tri' ? (2 / Math.PI) * Math.asin(Math.sin(ph)) : shape === 'square' ? Math.sign(Math.sin(ph)) * 0.6 : ((ph / TAU) % 1) * 2 - 1;
    return v * ampFn(t); });
}
export function mix(...sigs) { const n = Math.max(...sigs.map(s => s.length)), o = new Float32Array(n); for (const s of sigs) for (let i = 0; i < s.length; i++) o[i] += s[i]; return o; }
export function scale(sig, g) { for (let i = 0; i < sig.length; i++) sig[i] *= g; return sig; }

/** reverb simples (Schroeder/Freeverb reduzido) aplicado a uma faixa estéreo, com mistura "wet" */
export function reverb(tr, wet = 0.2, room = 0.82, damp = 0.35) {
  const combs = [1116, 1188, 1277, 1356], aps = [556, 441];
  for (const [ch, spread] of [[tr.L, 0], [tr.R, 23]]) {
    const n = ch.length, out = new Float32Array(n);
    for (const d0 of combs) { const d = d0 + spread, buf = new Float32Array(d); let idx = 0, f = 0;
      for (let i = 0; i < n; i++) { const y = buf[idx]; f = y * (1 - damp) + f * damp; buf[idx] = ch[i] * 0.015 + f * room; idx = (idx + 1) % d; out[i] += y; } }
    for (const d0 of aps) { const d = d0 + spread, buf = new Float32Array(d); let idx = 0;
      for (let i = 0; i < n; i++) { const b = buf[idx], y = -out[i] + b; buf[idx] = out[i] + b * 0.5; idx = (idx + 1) % d; out[i] = y; } }
    for (let i = 0; i < n; i++) ch[i] = ch[i] * (1 - wet * 0.5) + out[i] * wet * 3;
  }
  return tr;
}

export function normalize(tr, peakDb = -3) {
  let p = 0; for (const ch of [tr.L, tr.R]) for (const v of ch) p = Math.max(p, Math.abs(v));
  const g = p ? 10 ** (peakDb / 20) / p : 1; for (const ch of [tr.L, tr.R]) for (let i = 0; i < ch.length; i++) ch[i] *= g; return tr;
}

export function writeWav(file, tr) {
  const n = tr.L.length, buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(Math.tanh(tr.L[i]) * 32767))), 44 + i * 4);
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(Math.tanh(tr.R[i]) * 32767))), 46 + i * 4);
  }
  fs.writeFileSync(file, buf);
}

// ---------- instrumentos ----------
export function marimba(f, dur = 0.6, bright = 1) {
  return gen(dur, t => {
    const e = env(t, 0.002, 0.22);
    return e * (Math.sin(TAU * f * t) + 0.35 * bright * Math.sin(TAU * f * 3.93 * t) * Math.exp(-t / 0.05) + 0.12 * bright * Math.sin(TAU * f * 9.2 * t) * Math.exp(-t / 0.015));
  });
}
export function bass(f, dur = 0.4) { return gen(dur, t => Math.tanh(1.6 * Math.sin(TAU * f * t)) * env(t, 0.004, 0.18) * (t < dur - 0.03 ? 1 : (dur - t) / 0.03)); }
export function kick() { let ph = 0; return gen(0.3, t => { const f = 45 + 90 * Math.exp(-t / 0.035); ph += TAU * f / SR; return Math.sin(ph) * env(t, 0.001, 0.12); }); }
export function rim(seed) { const n = bandpass(noise(0.08, seed), 1800, 2); return mix(scale(n, 1), gen(0.08, t => Math.sin(TAU * 820 * t) * env(t, 0.0005, 0.012) * 0.6)).map((v, i) => v * env(i / SR, 0.001, 0.025)); }
export function shaker(seed) { const n = highpass(noise(0.07, seed), 6000); return n.map((v, i) => v * env(i / SR, 0.008, 0.02)); }
export function pad(freqs, dur) {
  const s = gen(dur, t => { let v = 0; for (const f of freqs) for (const d of [-0.12, 0.12]) { const ff = f * 2 ** (d / 12); v += Math.sin(TAU * ff * t) + 0.3 * Math.sin(TAU * 2 * ff * t) + 0.12 * Math.sin(TAU * 3 * ff * t); }
    return v / (freqs.length * 4) * Math.min(1, t / 0.6) * Math.min(1, (dur - t) / 0.5); });
  return lowpass(s, 1600);
}
export function bell(f, dur = 0.8) { return gen(dur, t => env(t, 0.001, 0.25) * (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t / 0.12) + 0.25 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t / 0.05))); }
