// Mini-games em pixel art: Pescaria e Frescobol. Toque/clique ou Espaço/E para jogar.
const PEIXES = [
  { id: 'peroa', nome: 'Peroá', cor: '#9AA3AD', peso: 34, zona: 0.34, raro: 'comum' },
  { id: 'pescada', nome: 'Pescada', cor: '#C9D1D9', peso: 26, zona: 0.3, raro: 'comum' },
  { id: 'robalo', nome: 'Robalo', cor: '#6E8BA3', peso: 18, zona: 0.24, raro: 'bom' },
  { id: 'badejo', nome: 'Badejo', cor: '#8A5A35', peso: 11, zona: 0.2, raro: 'raro' },
  { id: 'garoupa', nome: 'Garoupa', cor: '#B5651D', peso: 7, zona: 0.16, raro: 'raro' },
  { id: 'marlim', nome: 'MARLIM AZUL', cor: '#1F5FA8', peso: 4, zona: 0.11, raro: 'LENDÁRIO' },
];
export { PEIXES };
const CHERNE = { id: 'cherne', nome: 'Cherne', cor: '#8E3B46', peso: 14, zona: 0.17, raro: 'raro' };

function overlay(titulo) {
  const el = document.createElement('div'); el.id = 'mg';
  el.innerHTML = `<div class="mgbox"><div class="mghead"><b>${titulo}</b><button class="mgx" aria-label="Fechar">✕</button></div>
    <canvas width="300" height="190"></canvas><p class="mgmsg"></p><button class="mgbtn">TOCA AQUI</button></div>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas'), c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  const P = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const msg = t => (el.querySelector('.mgmsg').innerHTML = t);
  return { el, cv, c, P, msg, close: () => el.remove() };
}
function entrada(ui, cb) {
  const tap = e => { e.preventDefault(); e.stopPropagation(); cb(); };
  ui.el.querySelector('.mgbtn').addEventListener('pointerdown', tap);
  ui.cv.addEventListener('pointerdown', tap);
  const key = e => { if ([' ', 'e', 'E', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); cb(); } };
  addEventListener('keydown', key, true);
  return () => removeEventListener('keydown', key, true);
}

export function pescar(som = () => {}, op = {}) {
  return new Promise(resolve => {
    const ui = overlay('🎣 Pescaria');
    const pool = op.ilha ? [...PEIXES, CHERNE] : PEIXES;
    const mult = (op.vara ? 1.7 : 1) * (op.pier ? 1.5 : 1) * (op.ilha ? 1.8 : 1), peso = p => p.peso * (p.raro !== 'comum' ? mult : 1);
    let tot = 0; pool.forEach(p => (tot += peso(p)));
    let r = Math.random() * tot, peixe = pool[0]; for (const p of pool) { if ((r -= peso(p)) < 0) { peixe = p; break; } }
    if (op.vara) peixe = { ...peixe, zona: Math.min(0.5, peixe.zona * 1.35) };
    let fase = 'espera', t0 = performance.now(), espera = 1200 + Math.random() * 2600, acertos = 0, erros = 0, zona0 = Math.random() * (1 - peixe.zona), raf;
    const fim = (ok) => { fase = 'fim'; setTimeout(() => { off(); cancelAnimationFrame(raf); ui.close(); resolve(ok ? peixe : null); }, ok ? 2200 : 1500); };
    ui.el.querySelector('.mgx').onclick = () => { off(); cancelAnimationFrame(raf); ui.close(); resolve(null); };
    ui.msg('Esperando beliscar… <b>não puxa ainda!</b>');
    const off = entrada(ui, () => {
      const now = performance.now();
      if (fase === 'espera') { ui.msg('😩 Puxou cedo demais! O peixe fugiu.'); som('erro'); fim(false); }
      else if (fase === 'fisgou') { fase = 'briga'; t0 = now; ui.msg('Brigando com o peixe! Toca quando a <b>agulha</b> estiver no <b style="color:#27AE60">verde</b> (3 vezes)'); som('oi'); }
      else if (fase === 'briga') {
        const k = agulha(now);
        if (k >= zona0 && k <= zona0 + peixe.zona) { acertos++; som('concha'); zona0 = Math.random() * (1 - peixe.zona); if (acertos >= 3) { fase = 'pegou'; ui.msg(`🎉 Você pescou um <b>${peixe.nome}</b>! <small>(${peixe.raro})</small>`); som('missao'); fim(true); } }
        else { erros++; som('erro'); if (erros >= 3) { ui.msg('💥 A linha arrebentou! Fica pra próxima.'); fim(false); } }
      }
    });
    const agulha = now => (Math.sin((now - t0) / 1000 * (2.2 + PEIXES.indexOf(peixe) * 0.45)) + 1) / 2;
    const draw = now => {
      const { P, c } = ui, t = now / 1000;
      P(0, 0, 300, 70, '#8ECAE6'); P(0, 70, 300, 120, '#1A8FA0');
      for (let i = 0; i < 12; i++) P((i * 31 + t * 12) % 300, 80 + (i * 17) % 90, 6, 1, 'rgba(255,255,255,.35)');
      P(0, 160, 300, 30, '#F4E3B5'); P(20, 120, 3, 45, '#6B4423'); // vara
      let by = 100 + Math.sin(t * 3) * 2;
      if (fase === 'espera' && now - t0 > espera) { fase = 'fisgou'; t0 = now; ui.msg('<b style="font-size:20px">‼ PUXA AGORA!</b>'); som('oi'); }
      if (fase === 'fisgou') { by += 6 + Math.sin(t * 30) * 3; if (now - t0 > 900) { ui.msg('🐟 Demorou… o peixe comeu a isca e fugiu!'); som('erro'); fim(false); } }
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.moveTo(22, 120); c.lineTo(190, by); c.stroke();
      P(186, by - 4, 8, 4, '#E63946'); P(186, by, 8, 3, '#FFFFFF');
      if (fase === 'briga' || fase === 'pegou') {
        P(30, 20, 240, 16, '#0B1730'); P(32, 22, 236, 12, '#3B3A40');
        P(32 + zona0 * 236, 22, peixe.zona * 236, 12, '#27AE60');
        const k = fase === 'pegou' ? 0.5 : agulha(now); P(30 + k * 236, 16, 4, 24, '#FFD166');
        for (let i = 0; i < 3; i++) P(120 + i * 22, 44, 16, 6, i < acertos ? '#FFD166' : 'rgba(255,255,255,.3)');
        for (let i = 0; i < 3; i++) P(250 + i * 12, 4, 8, 8, i < erros ? '#E63946' : 'rgba(255,255,255,.2)');
      }
      if (fase === 'pegou' || (fase === 'fim' && acertos >= 3)) { // o peixe saltando
        const fx = 150, fy = 110 - Math.abs(Math.sin(t * 4)) * 20, cor = peixe.cor, big = peixe.id === 'marlim' ? 2 : 1;
        P(fx - 14 * big, fy, 24 * big, 8 * big, cor); P(fx + 10 * big, fy - 3 * big, 6 * big, 14 * big, cor); P(fx - 12 * big, fy + 2 * big, 3 * big, 3 * big, '#111');
        if (big > 1) { P(fx - 30, fy + 4, 16, 2, '#9AA3AD'); P(fx - 4, fy - 10, 12, 10, '#163F73'); }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
  });
}

export function frescobol(som = () => {}) {
  return new Promise(resolve => {
    const ui = overlay('🏓 Frescobol na areia');
    // a bolinha vai do parceiro (em cima) até você (embaixo) e volta; você se posiciona sozinho, só precisa acertar o tempo
    let hits = 0, dur = 1100, t0 = performance.now() + 900, vindo = true, fim = false, raf, parX = 150, voceX = 120;
    ui.msg('Toca quando a bolinha chegar em <b>você</b> (embaixo). Quanto mais rebatidas, mais rápido!');
    const sair = () => { off(); cancelAnimationFrame(raf); ui.close(); resolve(hits); };
    const acabar = (txt) => { fim = true; som('erro'); ui.msg(`${txt} Fim: <b>${hits}</b> rebatida${hits === 1 ? '' : 's'}. ${hits >= 15 ? '🏆 Profissional da orla!' : hits >= 8 ? '🔥 Mandou bem!' : 'Bora de novo?'}`); setTimeout(sair, 2300); };
    ui.el.querySelector('.mgx').onclick = sair;
    const off = entrada(ui, () => {
      if (fim || !vindo) return;
      const k = (performance.now() - t0) / dur;
      if (k > 0.74 && k < 1.1) { hits++; som('concha'); vindo = false; t0 = performance.now(); dur = Math.max(430, dur * 0.93); parX = 50 + Math.random() * 200; }
      else if (k >= 0) acabar('😅 Afobou! Bateu no vento.');
    });
    const draw = now => {
      const { P } = ui;
      P(0, 0, 300, 190, '#F4E3B5'); for (let i = 0; i < 40; i++) P((i * 53) % 300, (i * 37) % 190, 1, 1, '#EBD39C');
      P(0, 0, 300, 24, '#2EC4B6'); P(0, 24, 300, 3, '#FFFFFF');
      P(parX - 3, 34, 6, 10, '#FF8C42'); P(parX - 2, 30, 4, 4, '#C98E66'); P(parX + 3, 36, 6, 3, '#8A5A35');
      P(voceX - 3, 150, 6, 10, '#2EC4B6'); P(voceX - 2, 146, 4, 4, '#E8B48F'); P(voceX + 3, 152, 6, 3, '#8A5A35');
      if (!fim) {
        let k = Math.max(0, (now - t0) / dur);
        if (vindo && k > 1.12) { acabar('Deixou cair! 😬'); }
        if (!vindo && k >= 1) { vindo = true; t0 = now; voceX = 50 + Math.random() * 200; k = 0; }
        k = Math.min(1, k);
        const a = vindo ? { x: parX, y: 40 } : { x: voceX, y: 150 }, b = vindo ? { x: voceX, y: 150 } : { x: parX, y: 40 };
        const bx = a.x + (b.x - a.x) * k, by = a.y + (b.y - a.y) * k, h = Math.sin(k * Math.PI) * 26;
        P(bx - 2, by, 5, 2, 'rgba(0,0,0,.2)'); P(bx - 2, by - 3 - h, 4, 4, '#FFD166');
        if (vindo && k > 0.74) P(voceX - 10, 164, 20, 2, '#27AE60');
      }
      ui.c.fillStyle = '#0B2545'; ui.c.font = '16px "Press Start 2P", monospace'; ui.c.fillText(String(hits), 12, 180);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
  });
}
