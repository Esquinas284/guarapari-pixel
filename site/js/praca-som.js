// Sons da Praça, todos gerados por código (nada gravado). A batida só toca durante a festa.
export function somPraca() {
  let ac = null, saida = null, timer = null, passo = 0, prox = 0, quer = false;
  const mudo = () => { try { return JSON.parse(localStorage.getItem('gp_mudo') || 'false') === true; } catch { return false; } };
  function ligar() {
    if (mudo()) return null;
    try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); saida = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .5; saida.connect(g).connect(ac.destination); } if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; } catch { return null; }
  }
  function nota(f, t, d, v, tipo = 'square', para = null) { const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (para) o.frequency.exponentialRampToValueAtTime(para, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(saida); o.start(t); o.stop(t + d + .02); }
  let chiado = null;
  function ruido(t, d, v, freq, tipo = 'highpass') { if (!chiado) { chiado = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const b = chiado.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = chiado; f.type = tipo; f.frequency.value = freq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f).connect(g).connect(saida); s.start(t, Math.random() * .5, d + .02); }
  const toca = fn => { if (ligar()) fn(ac.currentTime + .01); };
  // levada original em 16 passos, 126 bpm
  const BAIXO = [45, 0, 0, 45, 0, 0, 48, 0, 50, 0, 0, 50, 0, 48, 0, 43], MEL = [[69, 0, 72, 0, 76, 0, 74, 72, 0, 69, 0, 72, 74, 0, 72, 0], [67, 0, 71, 0, 74, 0, 72, 71, 0, 67, 0, 71, 72, 0, 69, 0]];
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function agenda() {
    if (!ac || mudo() || document.hidden) { prox = 0; return; } if (prox < ac.currentTime) prox = ac.currentTime + .05;
    while (prox < ac.currentTime + .3) { const i = passo % 16, c = Math.floor(passo / 16) % 8, t = prox;
      if ([0, 6, 8, 14].includes(i)) nota(130, t, .16, .55, 'sine', 45); if (i === 4 || i === 12) { ruido(t, .13, .26, 1500); nota(210, t, .09, .14, 'triangle', 120); } if (i % 2 || i % 4 === 2) ruido(t, .035, i % 4 === 2 ? .1 : .05, 7500); if ([3, 10, 11].includes(i)) nota(i === 10 ? 420 : 340, t, .09, .16, 'triangle', 250);
      if (BAIXO[i]) nota(hz(BAIXO[i] - 12 + (c % 4 === 3 ? -2 : 0)), t, .17, .24, 'sawtooth'); const m = MEL[c % 4 === 3 ? 1 : 0][i]; if (m && c >= 2) { nota(hz(m), t, .13, .075); if (c >= 6) nota(hz(m + 12), t, .1, .035); }
      prox += 60 / 126 / 4; passo++; }
  }
  return {
    mudo, ligar,
    alternar() { const v = !mudo(); try { localStorage.setItem('gp_mudo', JSON.stringify(v)); } catch {} if (v) ac?.suspend?.(); else ligar(); },
    musica(v) { if (v === quer) return; quer = v; clearInterval(timer); timer = v ? setInterval(agenda, 90) : null; },
    joga: () => toca(t => nota(420, t, .18, .09, 'triangle', 900)), splash: () => toca(t => { ruido(t, .22, .3, 900, 'bandpass'); nota(300, t, .12, .12, 'sine', 90); }),
    tique: () => toca(t => nota(880, t, .06, .05)), premio: () => toca(t => [72, 76, 79, 84, 88].forEach((n, i) => nota(hz(n), t + i * .09, .24, .13))),
    tombo: () => toca(t => { nota(620, t, .5, .16, 'sawtooth', 90); ruido(t + .42, .7, .6, 300, 'lowpass'); nota(70, t + .42, .5, .6, 'sine', 30); [0, .12, .26].forEach(k => ruido(t + .5 + k, .12, .22, 2200, 'bandpass')); }),
    parar() { clearInterval(timer); ac?.close?.().catch(() => {}); ac = null; },
  };
}
