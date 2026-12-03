// Gera a trilha (music.wav) e os efeitos + ambiente (sfx.wav) do Ep. 01, sincronizados com a linha do tempo.
// Uso: node tools/audio/ep01-audio.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as S from './synth.mjs';
const EP = process.argv.find(a => /^ep\d+$/.test(a)) || 'ep01';
const { estimateSegments, beats, sfxEvents } = await import(`../../site/video/${EP}.timeline.js`);

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const segFile = path.join(root, `site/video/${EP}.segments.json`);
const seg = fs.existsSync(segFile) ? JSON.parse(fs.readFileSync(segFile, 'utf8')).seg : estimateSegments();
const B = beats(seg);
const outDir = path.join(root, `episodios/${EP}/audio`);
fs.mkdirSync(outDir, { recursive: true });
const { SR, midi, place, marimba, bass, kick, rim, shaker, pad, bell } = S;

// ================= TRILHA: "Areia Preta" (original) — marimba tropical, 112 BPM, Lá menor =================
const ESCURA = B.trilha === 'gotham'; // trailer noturno: Ré menor, mais lento, marimba abafada e kick pesado
const BPM = ESCURA ? 96 : 112, beat = 60 / BPM, st = beat / 4;
const music = S.track(B.end + 1.5);
const CH = ESCURA ? [[38, [50, 53, 57, 62, 65]], [34, [46, 50, 53, 58, 62]], [43, [55, 58, 62, 67, 70]], [45, [57, 61, 64, 69, 73]]] : [ // [baixo, notas do acorde]
  [45, [57, 60, 64, 67, 71]],   // Am9
  [41, [53, 57, 60, 64, 69]],   // Fmaj7
  [48, [60, 64, 67, 74, 72]],   // Cadd9
  [43, [55, 59, 62, 64, 67]],   // G6
];
const drop = B.drop, calm = B.calm, end = B.end;
// começa no tempo para o "drop" cair exatamente no logo: alinhamos o compasso ao drop
const bar0 = drop - Math.ceil(drop / (beat * 4)) * beat * 4;
const ARP = [0, 3, 6, 8, 10, 13, 14];             // passos (semicolcheias) com marimba
const NOTE = [0, 2, 1, 3, 2, 4, 1];
for (let b = 0; bar0 + b * beat * 4 < end + 0.5; b++) {
  const tb = bar0 + b * beat * 4, [bn, ch] = CH[b % 4];
  const section = tb + 0.01 < drop ? 'intro' : tb + 0.01 < calm ? 'main' : 'calm';
  // pad em todas as seções (mais presente na intro e no fim)
  if (tb > -beat * 4) place(music, pad(ch.slice(0, 4).map(midi), beat * 4 + 0.4), Math.max(0, tb), section === 'main' ? 0.18 : 0.32, 0);
  for (let s = 0; s < 16; s++) {
    const t = tb + s * st; if (t < 0 || t > end + 0.4) continue;
    const swing = s % 2 ? st * 0.12 : 0;
    // marimba
    const k = ARP.indexOf(s);
    if (k >= 0 && (section !== 'calm' || s % 8 === 0)) {
      const n = ch[NOTE[k] % ch.length] + (b % 8 >= 4 && k === 5 ? 12 : 0);
      const m = marimba(midi(n - (ESCURA ? 12 : 0)), 0.55, section === 'intro' || ESCURA ? 0.4 : 1);
      if (section === 'intro' || ESCURA) S.lowpass(m, ESCURA ? 1100 : 1400);
      place(music, m, t + swing, section === 'main' ? 0.32 : 0.22, (k % 3 - 1) * 0.35);
    }
    if (section === 'main') {
      if (s % 4 === 0) place(music, kick(), t, ESCURA ? 0.75 : 0.55);
      if (s === 4 || s === 12) place(music, rim(b * 16 + s), t, 0.18, 0.15);
      if (s === 0 || s === 7 || s === 10) place(music, bass(midi(bn + (s === 10 ? 12 : 0)), st * (s === 7 ? 2.5 : 2.2)), t + swing, 0.42);
    }
    if (section !== 'calm') place(music, shaker(b * 31 + s), t + swing, s % 2 ? 0.09 : 0.05, 0.4);
  }
}
// acorde final
const [fb, fch] = CH[0];
if (!B.loop) { // no vídeo em loop não tem acorde final: a música continua no começo
  place(music, kick(), B.final, 0.6); place(music, bass(midi(fb), 0.9), B.final, 0.45);
  fch.forEach((n, i) => place(music, marimba(midi(n + 12), 1.2), B.final + i * 0.012, 0.25, (i - 2) * 0.25));
}
// fade-in curtinho e fade-out (no loop, sem fade: o fim emenda no começo). B.hush = silêncio dramático de 0,4 s
for (const chn of [music.L, music.R]) for (let i = 0; i < chn.length; i++) { const t = i / SR;
  const h = B.hush != null ? Math.min(1, Math.max(0, Math.abs(t - (B.hush + 0.2)) - 0.2) / 0.03) : 1;
  chn[i] *= h * (B.loop ? 1 : Math.min(1, t / 0.08) * Math.min(1, Math.max(0, (end - t) / 0.8))); }
S.reverb(music, 0.16);
S.normalize(music, -3);
S.writeWav(path.join(outDir, 'music.wav'), music);

// ================= EFEITOS =================
const fx = S.track(B.end + 1.5);
const N = (d, s) => S.noise(d, s);
const env = S.env;
const LIB = {
  puf: s => S.mix(S.lowpass(N(0.2, s).map((v, i) => v * env(i / SR, 0.003, 0.05)), 2500), S.osc(0.12, t => 900 - 5000 * t, 'sine', t => env(t, 0.002, 0.03) * 0.4)),
  countdown: () => { const o = new Float32Array(Math.ceil(0.85 * SR)); let t = 0, k = 0; while (t < 0.8) { const c = S.osc(0.012, 2200 - k * 25, 'square', tt => env(tt, 0.0005, 0.004)); for (let i = 0; i < c.length; i++) o[Math.round(t * SR) + i] += c[i] * 0.5; t += 0.028 + k * 0.0014; k++; } return o; },
  impact: () => S.mix(S.osc(0.9, t => 34 + 60 * Math.exp(-t / 0.08), 'sine', t => env(t, 0.002, 0.3)), S.lowpass(N(0.4, 3).map((v, i) => v * env(i / SR, 0.001, 0.06)), 900)).map(v => Math.tanh(v * 1.5)),
  gull: () => { const o = []; for (let c = 0; c < 3; c++) { const d = 0.16 + c * 0.03; o.push(...S.osc(d, t => 2300 - 1100 * (t / d) + 90 * Math.sin(t * 90), 'tri', t => env(t, 0.01, 0.05) * 0.5)); o.push(...new Float32Array(Math.round(0.06 * SR))); } return S.bandpass(Float32Array.from(o), 1900, 0.8); },
  whoosh: () => S.bandpass(N(0.5, 11), t => 300 + 3200 * Math.sin(Math.PI * Math.min(1, t / 0.5)), 1.4).map((v, i) => v * Math.sin(Math.PI * Math.min(1, i / SR / 0.5)) * 1.6),
  stamp: () => S.mix(S.osc(0.35, t => 60 + 120 * Math.exp(-t / 0.03), 'sine', t => env(t, 0.001, 0.12)), S.highpass(N(0.05, 5), 3000).map((v, i) => v * env(i / SR, 0.0005, 0.008)), S.scale(S.bell(midi(91), 0.6), 0.25)),
  brake: () => S.mix(S.highpass(N(0.7, 13), 3500).map((v, i) => v * 0.5 * Math.max(0, 1 - i / SR / 0.7)), S.lowpass(N(0.6, 14), 120).map((v, i) => v * 2 * Math.max(0, 1 - i / SR / 0.6))),
  plim: () => S.mix(S.bell(midi(88), 0.5), S.scale(S.bell(midi(95), 0.6), 0.8).map((v, i, a) => (i < 0.09 * SR ? 0 : a[i - Math.round(0.09 * SR)]))),
  pop: s => S.osc(0.08, t => 380 + 12000 * t, 'sine', t => env(t, 0.001, 0.025)).map(v => v * 0.9),
  thud: () => S.mix(S.osc(0.2, t => 70 + 50 * Math.exp(-t / 0.02), 'sine', t => env(t, 0.001, 0.06)), S.lowpass(N(0.15, 21), 700).map((v, i) => v * env(i / SR, 0.001, 0.03))),
  hammer: s => S.mix(S.highpass(N(0.02, s), 4000).map((v, i) => v * env(i / SR, 0.0003, 0.004)),
    S.osc(0.15, 1250, 'sine', t => env(t, 0.0005, 0.03) * 0.35), S.osc(0.15, 2730, 'sine', t => env(t, 0.0005, 0.02) * 0.2), S.osc(0.1, 240, 'sine', t => env(t, 0.0005, 0.02) * 0.6)),
  build: () => { const o = S.track(1.2); [84, 88, 91, 96].forEach((n, i) => place(o, S.osc(0.3, midi(n), 'tri', t => env(t, 0.002, 0.08)), i * 0.06, 0.4)); place(o, S.scale(S.bell(midi(100), 0.9), 0.3), 0.24); place(o, S.highpass(N(0.6, 9), 6000).map((v, i) => v * env(i / SR, 0.05, 0.12) * 0.3), 0.18); return o.L; },
  wave1: () => S.lowpass(N(1.4, 31), 1200).map((v, i) => v * Math.sin(Math.PI * Math.min(1, i / SR / 1.4)) ** 2 * 1.8),
  shimmer: () => { const o = S.track(1.4); [76, 79, 83, 88, 91, 95, 100].forEach((n, i) => place(o, S.bell(midi(n), 0.7), i * 0.05, 0.22)); return o.L; },
  ding: s => S.bell(midi(84 + (s % 3) * 3), 0.7),
  boop: () => S.osc(0.35, t => 310 - 160 * t + 18 * Math.sin(t * 60), 'tri', t => env(t, 0.005, 0.12)),
  tom: () => S.mix(S.osc(0.4, t => 90 + 70 * Math.exp(-t / 0.05), 'sine', t => env(t, 0.001, 0.15)), S.lowpass(N(0.1, 41), 1500).map((v, i) => v * env(i / SR, 0.001, 0.02) * 0.5)),
  siren: () => S.osc(0.5, t => 900 + 350 * Math.sin(t * 2 * Math.PI * 6), 'tri', t => env(t, 0.01, 0.2) * 0.6),
  clang: () => S.mix(S.bell(midi(70), 0.9), S.scale(S.bell(midi(77), 0.7), 0.6), S.highpass(N(0.08, 61), 2500).map((v, i) => v * env(i / SR, 0.0005, 0.02)), S.osc(0.3, t => 80 + 60 * Math.exp(-t / 0.02), 'sine', t => env(t, 0.001, 0.08))),
  tic: s => S.mix(S.highpass(N(0.03, s), 5000).map((v, i) => v * env(i / SR, 0.0003, 0.006)), S.osc(0.06, 1700, 'sine', t => env(t, 0.0005, 0.015) * 0.5)),
  splash: () => S.bandpass(N(0.6, 71), t => 2500 - 1800 * t, 0.8).map((v, i) => v * env(i / SR, 0.004, 0.18) * 1.6),
  coins: () => { const o = S.track(1); for (let k = 0; k < 7; k++) place(o, S.bell(midi(96 + (k * 5) % 9), 0.25), k * 0.06, 0.35, 0); return o.L; },
  plane: () => S.mix(S.bandpass(N(1.6, 81), t => 400 + 900 * Math.sin(Math.PI * t / 1.6), 0.9).map((v, i) => v * Math.sin(Math.PI * Math.min(1, i / SR / 1.6)) * 1.8), S.osc(1.6, t => 180 + 40 * t, 'saw', t => Math.sin(Math.PI * Math.min(1, t / 1.6)) * 0.08)),
  cash: () => { const o = S.track(1); place(o, S.highpass(N(0.05, 91), 3000).map((v, i) => v * env(i / SR, 0.0005, 0.01)), 0, 0.8); place(o, S.bell(midi(93), 0.6), 0.05, 0.5); place(o, S.bell(midi(100), 0.7), 0.12, 0.45); return o.L; },
  lock: () => S.mix(S.highpass(N(0.03, 101), 2500).map((v, i) => v * env(i / SR, 0.0003, 0.004) * 1.4), S.osc(0.2, t => 110 + 80 * Math.exp(-t / 0.015), 'sine', t => env(t, 0.001, 0.05))),
  final: () => S.highpass(N(1.6, 51), 5000).map((v, i) => v * env(i / SR, 0.002, 0.45) * 0.35),
};
let seed = 100;
for (const e of sfxEvents(seg)) {
  if (e.s === 'crowd' || e.s === 'waves') continue;
  const f = LIB[e.s]; if (!f) { console.warn('sem efeito:', e.s); continue; }
  place(fx, f(seed++), e.t, e.g, e.p);
}
// ambiente: mar o tempo todo (respira) + multidão até o "sumiço"
const seaDur = B.end + 1.4, sea = S.lowpass(S.noise(seaDur, 77), 520), foam = S.highpass(S.noise(seaDur, 78), 3500);
for (let i = 0; i < sea.length; i++) { const t = i / SR, sw = 0.55 + 0.45 * Math.sin(TAUt(t)); sea[i] *= 2.2 * sw; foam[i] *= 0.12 * Math.max(0, Math.sin(TAUt(t) - 0.6)) ** 3; }
function TAUt(t) { return 2 * Math.PI * 0.11 * t; }
place(fx, S.mix(sea, foam), 0, 0.35, -0.2);
if (B.vanishAt != null) {
const crowdEnd = B.vanishAt + B.vanishDur + 0.15;
const crowd = S.bandpass(S.noise(crowdEnd + 0.1, 91), t => 700 + 500 * Math.sin(t * 7.3) * Math.sin(t * 2.1), 0.7);
for (let i = 0; i < crowd.length; i++) { const t = i / SR; const fade = t < B.vanishAt ? 1 : Math.max(0, 1 - (t - B.vanishAt) / (B.vanishDur + 0.1)); crowd[i] *= 1.6 * fade * (0.7 + 0.3 * Math.sin(t * 13) * Math.sin(t * 5.7)) * Math.min(1, t / 0.05); }
place(fx, crowd, 0, 0.5, 0.15);
}
S.reverb(fx, 0.12, 0.7);
S.normalize(fx, -3);
S.writeWav(path.join(outDir, 'sfx.wav'), fx);
console.log(JSON.stringify({ end: B.end, segFrom: fs.existsSync(segFile) ? 'audio' : 'estimate', out: outDir }));
