// Sons da cozinha, sintetizados na hora (sem arquivo para baixar). `contexto` devolve o áudio do jogo ou null se estiver mudo.
export function sonsMozer(contexto = () => null) {
  let ruido = null, chiado = null;
  const ctx = () => { try { const a = contexto(); if (a?.state === 'suspended') a.resume(); return a; } catch { return null; } };
  const barulho = a => { if (ruido?.sampleRate === a.sampleRate) return ruido; ruido = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return ruido; };
  const nota = (a, f, quando, dur, vol = .06, tipo = 'sine', ate = f) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + quando; o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02); };
  const sopro = (a, freq, dur, vol = .08, tipo = 'bandpass') => { const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime; n.buffer = barulho(a); f.type = tipo; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); n.connect(f).connect(g).connect(a.destination); n.start(t, Math.random() * .5, dur + .02); };
  const S = {
    massa: a => { nota(a, 150, 0, .11, .09, 'sine', 80); sopro(a, 500, .07, .05); },
    molho: a => { sopro(a, 900, .09, .05); nota(a, 320, 0, .08, .03, 'sine', 210); },
    solta: a => nota(a, 520 + Math.random() * 120, 0, .07, .05, 'triangle', 300),
    corte: a => { sopro(a, 3600, .13, .09, 'highpass'); nota(a, 1400, .02, .1, .02, 'triangle', 900); },
    forno: a => { sopro(a, 420, .35, .1); nota(a, 110, 0, .25, .07, 'sine', 70); },
    caixa: a => { sopro(a, 700, .09, .12); nota(a, 130, 0, .12, .1, 'sine', 85); },
    otimo: a => [659, 784, 1047].forEach((f, i) => nota(a, f, i * .075, .22, .05, 'triangle')),
    fim: a => [523, 659, 784, 1047, 1319].forEach((f, i) => nota(a, f, i * .1, .34, .06, 'triangle')),
    estrela: a => nota(a, 1175, 0, .3, .05, 'triangle', 1568),
    ruim: a => { nota(a, 240, 0, .2, .05, 'triangle', 170); nota(a, 180, .16, .28, .05, 'triangle', 120); },
    desvia: a => sopro(a, 1300, .1, .04),
    batida: a => { sopro(a, 260, .25, .16, 'lowpass'); nota(a, 110, 0, .2, .1, 'sawtooth', 50); },
  };
  return {
    toca(nome) { const a = ctx(); if (a) try { S[nome]?.(a); } catch {} },
    chiar(liga) {
      if (!liga) { if (chiado) { try { chiado.stop(); } catch {} chiado = null; } return; }
      if (chiado) return; const a = ctx(); if (!a) return;
      try { const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); n.buffer = barulho(a); n.loop = true; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = .5; g.gain.value = .014; n.connect(f).connect(g).connect(a.destination); n.start(); chiado = n; } catch {}
    },
  };
}
