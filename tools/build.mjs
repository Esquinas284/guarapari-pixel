// Pipeline completo do Ep. 01:
//   1) alinha a narração (episodios/ep01/audio/voz.wav|mp3) -> site/video/ep01.segments.json
//   2) gera trilha e efeitos sincronizados
//   3) renderiza os quadros 1080x1920 no navegador (Edge/Chrome headless, quadro a quadro, determinístico)
//   4) mixa (voz na frente, música abaixando sozinha durante a fala) e codifica MP4 H.264 + AAC
// Uso: node tools/build-ep01.mjs            (com voz, se existir)
//      node tools/build-ep01.mjs --skip-frames   (reaproveita os quadros já renderizados)
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { estimateWords, wordsFromAlignment } from '../site/video/captions.js';
const EP = process.argv.find(a => /^ep\d+$/.test(a)) || 'ep01';
const { LINES, estimateSegments, beats, FPS, QUERY } = await import(`../site/video/${EP}.timeline.js`);

const PORT = Number(process.env.GP_PORT || 5178), DBG = Number(process.env.GP_DEBUG_PORT || 9333);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const site = path.join(root, 'site');
const epDir = path.join(root, `episodios/${EP}`);
const audioDir = path.join(epDir, 'audio');
const framesDir = path.join(site, `_render/${EP}`);
const segFile = path.join(site, `video/${EP}.segments.json`);
const wordsFile = path.join(audioDir, 'palavras.json');
const wordsPublicFile = path.join(site, `video/${EP}.words.json`);
const args = new Set(process.argv.slice(2));
const log = (...a) => console.log(`[${EP}]`, ...a);
const run = (cmd, a) => { const r = spawnSync(cmd, a, { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status !== 0) throw new Error(`${cmd} falhou:\n${r.stderr?.slice(-2000)}`); return r; };

// ---------- 1) alinhamento da voz ----------
const vozArg = process.argv.find(a => a.startsWith('--voz='))?.slice(6);
const voz = vozArg || ['voz.wav', 'voz.mp3', 'voz.m4a'].map(f => path.join(audioDir, f)).find(f => fs.existsSync(f));
function align(file) {
  const dur = Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).stdout.trim());
  const detect = (noiseDb, d) => {
    const err = run('ffmpeg', ['-hide_banner', '-i', file, '-af', `silencedetect=noise=${noiseDb}dB:d=${d}`, '-f', 'null', '-']).stderr;
    const sil = []; let cur = null;
    for (const line of err.split('\n')) {
      const s = line.match(/silence_start: ([\d.]+)/), e = line.match(/silence_end: ([\d.]+)/);
      if (s) cur = { start: Number(s[1]) }; if (e && cur) { cur.end = Number(e[1]); sil.push(cur); cur = null; }
    }
    if (cur) { cur.end = dur; sil.push(cur); }
    return sil;
  };
  let sil = detect(-38, 0.12);
  const speechStart = sil.length && sil[0].start < 0.05 ? sil[0].end : 0;
  const last = sil.at(-1); const speechEnd = last && last.end >= dur - 0.05 ? last.start : dur;
  let inner = sil.filter(s => s.start > speechStart + 0.05 && s.end < speechEnd - 0.05);
  const N = LINES.length; // nº de frases (qualquer episódio)
  if (inner.length < N - 1) inner = detect(-34, 0.06).filter(s => s.start > speechStart + 0.05 && s.end < speechEnd - 0.05);
  const w = LINES.map(l => l.replace(/[^\p{L}\p{N}]/gu, '').length + 4);
  const W = w.reduce((a, b) => a + b, 0), total = speechEnd - speechStart;
  const exp = w.map(x => (x / W) * total);
  let seg;
  if (inner.length >= N - 1) {
    // programação dinâmica: escolhe as N-1 pausas que melhor dividem as N frases
    const n = inner.length, INF = 1e18;
    const startOf = j => (j < 0 ? speechStart : inner[j].end), endOf = j => (j >= n ? speechEnd : inner[j].start);
    const cost = (i, a, b) => { const d = endOf(b) - startOf(a); return (d - exp[i]) ** 2 / exp[i]; };
    const dp = Array.from({ length: N }, () => new Array(n + 1).fill(INF)), from = Array.from({ length: N }, () => new Array(n + 1).fill(-1));
    for (let b = 0; b < n; b++) dp[0][b] = cost(0, -1, b);
    for (let i = 1; i < N - 1; i++) for (let b = i; b < n; b++) for (let a = i - 1; a < b; a++) { const c = dp[i - 1][a] + cost(i, a, b); if (c < dp[i][b]) { dp[i][b] = c; from[i][b] = a; } }
    let best = INF, bb = -1; for (let a = N - 2; a < n; a++) { const c = dp[N - 2][a] + cost(N - 1, a, n); if (c < best) { best = c; bb = a; } }
    const pick = [bb]; for (let i = N - 2; i > 0; i--) pick.unshift(from[i][pick[0]]);
    seg = LINES.map((_, i) => [i === 0 ? speechStart : inner[pick[i - 1]].end, i === N - 1 ? speechEnd : inner[pick[i]].start]);
  } else {
    log(`aviso: só ${inner.length} pausas detectadas; dividindo proporcionalmente`);
    let t = speechStart; seg = exp.map(d => { const s = [t, t + d]; t += d; return s; });
  }
  seg = seg.map(([a, b]) => [Math.round(a * 1000) / 1000, Math.round(b * 1000) / 1000]);
  fs.writeFileSync(segFile, JSON.stringify({ source: path.basename(file), duration: dur, seg, silences: inner }, null, 1));
  log('frases alinhadas:'); seg.forEach((s, i) => log(`  ${s[0].toFixed(2)}–${s[1].toFixed(2)}  ${LINES[i]}`));
  return seg;
}
let seg;
if (voz) seg = align(voz);
else { log('sem narração ainda: usando tempos estimados (prévia)'); if (fs.existsSync(segFile)) fs.unlinkSync(segFile); seg = estimateSegments(); }
const alignedFile = process.argv.find(a => a.startsWith('--alignment='))?.slice(12) || path.join(audioDir, 'elevenlabs-alignment.json');
let words, wordSource = 'silencedetect + proporção de letras (estimado)';
if (voz && fs.existsSync(alignedFile)) {
  const data = JSON.parse(fs.readFileSync(alignedFile, 'utf8'));
  words = wordsFromAlignment(data.alignment || data.normalized_alignment || data);
  wordSource = 'ElevenLabs character alignment';
} else {
  const silences = voz ? JSON.parse(fs.readFileSync(segFile, 'utf8')).silences : [];
  words = estimateWords(LINES, seg, silences);
}
fs.mkdirSync(audioDir, { recursive: true });
const wordJson = JSON.stringify({ source: wordSource, fps: FPS, words }, null, 2);
fs.writeFileSync(wordsFile, wordJson);
fs.writeFileSync(wordsPublicFile, wordJson); // o diretor de cena carrega este arquivo no navegador
log(`palavras: ${words.length} (${wordSource})`);
const B = beats(seg);
if (args.has('--align-only')) process.exit(0);

// ---------- 2) trilha + efeitos ----------
run('node', [path.join(here, 'audio/ep01-audio.mjs'), EP]);
log('trilha e efeitos gerados');

// ---------- 3) quadros ----------
async function serverUp() { try { const r = await fetch(`http://127.0.0.1:${PORT}/`); return r.ok; } catch { return false; } }
async function renderFrames() {
  let srv = null;
  if (!(await serverUp())) { srv = spawn('node', [path.join(site, 'server.js')], { stdio: 'ignore', env: { ...process.env, PORT: String(PORT) } }); await new Promise(r => setTimeout(r, 800)); }
  fs.rmSync(framesDir, { recursive: true, force: true });
  const exe = ['/usr/bin/chromium', '/usr/bin/google-chrome', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(f => fs.existsSync(f));
  if (!exe) throw new Error('Chromium ou Edge não encontrado');
  const prof = path.join(root, 'tools/.browser-profile');
  const br = spawn(exe, ['--no-sandbox', '--headless=new', `--remote-debugging-port=${DBG}`, `--user-data-dir=${prof}`, '--window-size=540,960',
    '--force-device-scale-factor=1', '--hide-scrollbars', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
  const url = `http://127.0.0.1:${PORT}/?${QUERY}&render`;
  let ok = false;
  for (let k = 0; k < 40 && !ok; k++) { await new Promise(r => setTimeout(r, 300)); try { await fetch(`http://127.0.0.1:${DBG}/json/version`); ok = true; } catch {} }
  await fetch(`http://127.0.0.1:${DBG}/json/new?` + encodeURIComponent(url), { method: 'PUT' });
  const t0 = Date.now(); let last = '';
  while (true) {
    await new Promise(r => setTimeout(r, 1500));
    const list = await (await fetch(`http://127.0.0.1:${DBG}/json/list`)).json();
    const p = list.find(x => x.url.includes(`ep=${EP}`));
    if (p && p.title !== last) { last = p.title; process.stdout.write(`\r[${EP}] ${last}      `); }
    if (fs.existsSync(path.join(framesDir, 'done.txt'))) break;
    if (Date.now() - t0 > 20 * 60 * 1000) throw new Error('timeout na renderização');
  }
  console.log();
  br.kill(); if (srv) srv.kill();
}
if (!args.has('--skip-frames')) { log('renderizando quadros…'); await renderFrames(); }
const nFrames = fs.readdirSync(framesDir).filter(f => f.endsWith('.png')).length;
log(`${nFrames} quadros (${(nFrames / FPS).toFixed(2)} s)`);

// ---------- 4) mixagem + MP4 ----------
const music = path.join(audioDir, 'music.wav'), sfx = path.join(audioDir, 'sfx.wav');
const mixOut = path.join(audioDir, voz ? 'mix.wav' : 'mix-previa.wav');
const fmt = 'aformat=sample_rates=48000:channel_layouts=stereo';
const filter = voz
  ? `[0:a]${fmt},highpass=f=75,acompressor=threshold=-20dB:ratio=3:attack=5:release=60:makeup=2,asplit=2[v][vsc];` +
    `[1:a]${fmt},volume=0.30[m];[m][vsc]sidechaincompress=threshold=0.02:ratio=8:attack=12:release=380[md];` +
    `[2:a]${fmt},volume=0.55[fx];[v][md][fx]amix=inputs=3:normalize=0:duration=longest,atrim=0:${B.end.toFixed(3)},alimiter=limit=0.9,loudnorm=I=-14:TP=-1.5:LRA=11[out]`
  : `[0:a]${fmt},volume=0.45[m];[1:a]${fmt},volume=0.6[fx];[m][fx]amix=inputs=2:normalize=0,atrim=0:${B.end.toFixed(3)},alimiter=limit=0.9,loudnorm=I=-14:TP=-1.5:LRA=11[out]`;
const ins = voz ? ['-i', voz, '-i', music, '-i', sfx] : ['-i', music, '-i', sfx];
run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...ins, '-filter_complex', filter, '-map', '[out]', '-ar', '48000', mixOut]);
const outMp4 = path.join(epDir, voz ? `guaraparipixel-${EP}.mp4` : `guaraparipixel-${EP}-PREVIA-sem-voz.mp4`);
run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(framesDir, '%05d.png'), '-i', mixOut,
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.2', '-r', String(FPS),
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-shortest', outMp4]);
log('pronto:', outMp4);
// Grade de 1 quadro/s para revisão visual antes de qualquer publicação.
const grid = path.join(epDir, 'grade-%02d.jpg');
run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', outMp4, '-vf', 'fps=1,scale=180:320,tile=6x6', '-vsync', '0', '-q:v', '3', grid]);
const lastFrame = run('ffmpeg', ['-hide_banner', '-loglevel', 'info', '-sseof', '-0.2', '-i', outMp4,
  '-vf', 'signalstats,metadata=print', '-frames:v', '1', '-f', 'null', '-']).stderr;
const brightness = Number(lastFrame.match(/lavfi\.signalstats\.YAVG=([\d.]+)/)?.[1]);
if (!Number.isFinite(brightness) || brightness < 12) throw new Error('Último quadro parece preto; corrija o loop antes de publicar');
log('grade de revisão:', grid);
