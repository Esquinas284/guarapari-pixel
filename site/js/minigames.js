// Mini-games de Guarapari Pixel. Toque/clique ou Espaço/E. Cada um devolve o resultado pro jogo dar prêmio e guardar recorde.
const PEIXES = [ // cm: faixa de tamanho; forca: quanto puxa na briga
  { id: 'peroa', nome: 'Peroá', cor: '#9AA3AD', peso: 34, raro: 'comum', cm: [18, 35], forca: 0.8 },
  { id: 'pescada', nome: 'Pescada', cor: '#C9D1D9', peso: 26, raro: 'comum', cm: [25, 50], forca: 0.9 },
  { id: 'robalo', nome: 'Robalo', cor: '#6E8BA3', peso: 18, raro: 'bom', cm: [35, 80], forca: 1.15 },
  { id: 'badejo', nome: 'Badejo', cor: '#8A5A35', peso: 11, raro: 'raro', cm: [40, 90], forca: 1.35 },
  { id: 'garoupa', nome: 'Garoupa', cor: '#B5651D', peso: 7, raro: 'raro', cm: [45, 110], forca: 1.5 },
  { id: 'marlim', nome: 'MARLIM AZUL', cor: '#1F5FA8', peso: 4, raro: 'LENDÁRIO', cm: [180, 320], forca: 2.1 },
];
const CHERNE = { id: 'cherne', nome: 'Cherne', cor: '#8E3B46', peso: 14, raro: 'raro', cm: [50, 120], forca: 1.45 };
export { PEIXES };
export const vib = ms => { try { navigator.vibrate?.(ms); } catch {} };

export function overlay(titulo, botao = 'TOCA AQUI') {
  const el = document.createElement('div'); el.id = 'mg';
  el.innerHTML = `<div class="mgbox"><div class="mghead"><b>${titulo}</b><button class="mgx" aria-label="Fechar">✕</button></div>
    <canvas width="300" height="190"></canvas><p class="mgmsg"></p><button class="mgbtn">${botao}</button></div>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas'), c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  const P = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  // texto com contorno que contrasta com a cor da letra (letra escura ganha contorno claro)
  const escura = cor => { const m = /^#([0-9a-f]{6})$/i.exec(cor); if (!m) return false; const n = parseInt(m[1], 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) < 110; };
  const txt = (t, x, y, cor = '#FFFFFF', tam = 12, al = 'center') => { c.font = `${tam}px "Press Start 2P", monospace`; c.textAlign = al; const e = escura(cor);
    c.lineJoin = 'round'; c.lineWidth = e ? 2.5 : 4; c.strokeStyle = e ? 'rgba(255,255,255,.9)' : '#0B1730'; c.strokeText(t, x, y); c.fillStyle = cor; c.fillText(t, x, y); };
  const msg = t => (el.querySelector('.mgmsg').innerHTML = t);
  return { el, cv, c, P, txt, msg, close: () => el.remove() };
}
// entrada: toque (com coordenadas no canvas) e teclado; "segurar" pra pescaria
export function entrada(ui, { toque, segura }) {
  const pos = e => { const r = ui.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 300, y: (e.clientY - r.top) / r.height * 190 }; };
  const dn = e => { e.preventDefault(); e.stopPropagation(); segura?.(true); toque?.(e.currentTarget === ui.cv ? pos(e) : null); };
  const up = () => segura?.(false);
  for (const t of [ui.el.querySelector('.mgbtn'), ui.cv]) { t.addEventListener('pointerdown', e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} dn(e); }); t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up); t.addEventListener('contextmenu', e => e.preventDefault()); }
  const kd = e => { if ([' ', 'e', 'E', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) { segura?.(true); toque?.(null); } } };
  const ku = e => { if ([' ', 'e', 'E', 'Enter'].includes(e.key)) segura?.(false); };
  addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
  return () => { removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); };
}
const fx = []; // partículas
export function particulas(P, dt) { for (const f of fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 160 * dt; f.t -= dt; if (f.t > 0) P(f.x, f.y, 2, 2, f.c); } for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t <= 0) fx.splice(i, 1); }
export const estoura = (x, y, cor, n = 10) => { for (let i = 0; i < n; i++) fx.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 140, t: 0.5 + Math.random() * 0.4, c: cor }); };

// ================= PESCARIA 3.0: mais justa e mais gostosa =================
// espera: a boia belisca antes de afundar (tocar cedo só avisa); fisgou: 1,6 s pra puxar
// briga: segure pra puxar; a tensão sobe devagar e cai rápido ao soltar; a arrancada é avisada antes; a linha só
// arrebenta se ficar no vermelho por um instante. Quem perde 2 seguidas ganha "sorte de pescador" na próxima.
export function pescar(som = () => {}, op = {}) {
  return new Promise(resolve => {
    const ui = overlay('🎣 Pescaria', 'SEGURA PRA PUXAR');
    const pool = op.ilha ? [...PEIXES, CHERNE] : PEIXES;
    const mult = (op.vara ? 1.7 : 1) * (op.pier ? 1.5 : 1) * (op.ilha ? 1.8 : 1), peso = p => p.peso * (p.raro !== 'comum' ? mult : 1);
    let tot = 0; pool.forEach(p => (tot += peso(p)));
    let r = Math.random() * tot, peixe = pool[0]; for (const p of pool) { if ((r -= peso(p)) < 0) { peixe = p; break; } }
    const cm = Math.round(peixe.cm[0] + Math.pow(Math.random(), 1.6) * (peixe.cm[1] - peixe.cm[0]));
    let falhas = 0; try { falhas = Number(localStorage.getItem('gp_pesca_falhas')) || 0; } catch {}
    const sorte = falhas >= 2;
    const forca = peixe.forca * (0.85 + (cm - peixe.cm[0]) / (peixe.cm[1] - peixe.cm[0] + 1) * 0.4) * (op.vara ? 0.82 : 1) * (sorte ? 0.75 : 1);
    let fase = 'espera', t0 = performance.now(), espera = 1000 + Math.random() * 1700, cedo = 0, puxando = false, tensao = 0.1, progresso = 0.3, fx0 = 170,
      arrancada = 0, aviso = 0, vermelho = 0, fim = false, raf, last = performance.now();
    const janela = peixe.id === 'marlim' ? 1300 : 1600;
    const registra = ok => { try { localStorage.setItem('gp_pesca_falhas', ok ? '0' : String(falhas + 1)); } catch {} };
    const acaba = ok => { if (fim) return; fim = true; puxando = false; registra(ok); setTimeout(() => { off(); cancelAnimationFrame(raf); ui.close(); resolve(ok ? { ...peixe, cm } : null); }, ok ? 2300 : 1800); };
    ui.el.querySelector('.mgx').onclick = () => { off(); cancelAnimationFrame(raf); ui.close(); resolve(null); };
    ui.msg(sorte ? '🍀 <b>Sorte de pescador!</b> Esse vai ser mais manso. Espera a boia <b>afundar</b>…' : 'Espera a boia <b>afundar</b>… beliscada não conta!');
    const fisgar = () => { fase = 'briga'; som('oi'); vib(40); ui.msg('Fisgou! <b>Segure</b> pra puxar · <b>solte</b> quando ficar vermelho'); };
    const off = entrada(ui, {
      toque: () => {
        if (fase === 'espera') {
          cedo++; vib(30);
          if (cedo >= 3) { ui.msg('🐟 Mexeu demais e o peixe se assustou. Tenta de novo!'); som('erro'); fase = 'fim'; acaba(false); }
          else { ui.msg(`✋ Calma! Ainda é só beliscada. Espera <b>afundar</b>.${cedo === 2 ? ' <small>(mais uma e ele foge)</small>' : ''}`); som('erro'); t0 = performance.now(); espera = 700 + Math.random() * 1200; }
        } else if (fase === 'fisgou') fisgar();
      },
      segura: v => { puxando = v && fase === 'briga'; },
    });
    const draw = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { P, txt, c } = ui, t = now / 1000;
      P(0, 0, 300, 60, '#8ECAE6'); P(0, 60, 300, 130, '#1A8FA0'); P(0, 60, 300, 2, '#B8F2EA');
      for (let i = 0; i < 14; i++) P((i * 31 + t * 14) % 300, 70 + (i * 17) % 110, 6, 1, 'rgba(255,255,255,.3)');
      P(0, 165, 300, 25, '#F4E3B5'); P(14, 118, 3, 50, '#6B4423');
      let by = 92 + Math.sin(t * 3) * 2;
      if (fase === 'espera') {
        const k = (now - t0) / espera;
        if (k > 0.45 && Math.sin(t * 22) > 0.6) by += 2; // beliscadas: a boia treme antes de afundar
        if (k >= 1) { fase = 'fisgou'; t0 = now; ui.msg('<b style="font-size:20px">‼ AFUNDOU! PUXA!</b>'); som('oi'); vib([30, 30, 30]); }
      }
      if (fase === 'fisgou') {
        by += 8 + Math.sin(t * 30) * 2;
        const k = (now - t0) / janela; P(90, 40, 120, 6, '#0B1730'); P(91, 41, 118 * Math.max(0, 1 - k), 4, '#FFD166'); txt('!', 190, 80, '#E63946', 18);
        if (k >= 1) { ui.msg('🐟 Ele soltou a isca… da próxima, toque quando a boia afundar.'); som('erro'); fase = 'fim'; acaba(false); }
      }
      if (fase === 'briga') {
        if (arrancada <= 0 && aviso <= 0 && Math.random() < dt * 0.5 * forca) { aviso = 0.55; vib(15); }
        if (aviso > 0) { aviso -= dt; if (aviso <= 0) { arrancada = 0.5 + Math.random() * 0.5; som('erro'); vib(25); } }
        arrancada -= dt;
        fx0 += Math.sin(t * (1.1 + forca * 0.6)) * 50 * dt + (arrancada > 0 ? 80 * dt * Math.sign(Math.sin(t * 7)) : 0); fx0 = Math.max(60, Math.min(260, fx0));
        if (puxando) { tensao += dt * 0.3 * forca * (arrancada > 0 ? 1.6 : 1) * (1 - 0.3 * tensao); progresso += dt * (arrancada > 0 ? 0.08 : 0.26) / Math.sqrt(forca); }
        else { tensao -= dt * 1.1; progresso -= dt * 0.02 * forca; }
        tensao = Math.max(0, Math.min(1, tensao)); progresso = Math.min(1, progresso);
        vermelho = tensao >= 0.98 ? vermelho + dt : Math.max(0, vermelho - dt * 2);
        if (vermelho > (peixe.raro === 'LENDÁRIO' ? 0.42 : 0.5)) { ui.msg('💥 A linha arrebentou! Solte quando ficar vermelho.'); som('erro'); vib(200); fase = 'fim'; acaba(false); }
        else if (progresso <= 0) { ui.msg('🐟 Ele escapou… puxe mais enquanto está verde.'); som('erro'); fase = 'fim'; acaba(false); }
        else if (progresso >= 1) { fase = 'pegou'; som('missao'); vib([40, 40, 90]); estoura(150, 100, '#FFD166', 18); ui.msg(`🎉 <b>${peixe.nome}</b> de <b>${cm} cm</b>! <small>(${peixe.raro})</small>`); acaba(true); }
        by = 92 + (arrancada > 0 ? 6 : 2) + Math.sin(t * 9) * 2;
        // barra de tensão com as zonas verde / amarela / vermelha sempre visíveis
        P(20, 14, 260, 12, '#0B1730'); P(22, 16, 256 * 0.6, 8, '#1E4D2B'); P(22 + 256 * 0.6, 16, 256 * 0.25, 8, '#5A4A1A'); P(22 + 256 * 0.85, 16, 256 * 0.15, 8, '#5A1A22');
        const tc = tensao > 0.85 ? '#E63946' : tensao > 0.6 ? '#FFD166' : '#27AE60'; P(22, 16, 256 * tensao, 8, tc);
        txt('TENSÃO', 150, 11, '#FFFFFF', 7);
        P(20, 34, 260, 8, '#0B1730'); P(22, 36, 256 * progresso, 4, '#FFD166'); txt('PUXADA', 150, 52, '#0B2545', 7);
        if (tensao > 0.85 && Math.sin(t * 24) > 0) txt('SOLTA!', 150, 80, '#E63946', 12);
        else if (aviso > 0 && Math.sin(t * 20) > 0) txt('VAI DAR ARRANCADA!', 150, 80, '#FF8C42', 8);
        else if (arrancada > 0) txt('ARRANCADA!', 150, 80, '#E63946', 9);
        else if (!puxando && tensao < 0.3) txt('PUXA!', 150, 80, '#27AE60', 9);
      }
      const fy = 130 + Math.sin(t * 2) * 6, fxX = fase === 'briga' ? fx0 : 190;
      c.strokeStyle = fase === 'briga' && tensao > 0.85 ? 'rgba(255,120,120,.95)' : 'rgba(255,255,255,.85)'; c.lineWidth = 1; c.beginPath(); c.moveTo(16, 118); c.lineTo(fase === 'briga' ? fxX : 190, fase === 'briga' ? fy - 6 : by); c.stroke();
      if (fase !== 'briga' && fase !== 'pegou') { P(186, by - 4, 8, 4, '#E63946'); P(186, by, 8, 3, '#FFFFFF'); if (fase === 'fisgou') for (let i = 0; i < 3; i++) P(180 + i * 8, by + 4 + ((t * 20 + i * 3) % 6), 2, 1, '#FFFFFF'); }
      if (fase === 'briga') { const big = peixe.id === 'marlim' ? 1.8 : 1; c.fillStyle = 'rgba(11,23,48,.45)'; c.fillRect(fxX - 12 * big, fy - 4, 24 * big, 8); c.fillRect(fxX + 10 * big, fy - 6, 5 * big, 12); }
      if (fase === 'pegou' || (fase === 'fim' && progresso >= 1)) {
        const px = 150, py = 100 - Math.abs(Math.sin(t * 4)) * 20, big = peixe.id === 'marlim' ? 2 : 1;
        P(px - 14 * big, py, 24 * big, 8 * big, peixe.cor); P(px + 10 * big, py - 3 * big, 6 * big, 14 * big, peixe.cor); P(px - 12 * big, py + 2 * big, 3 * big, 3 * big, '#111');
        if (big > 1) { P(px - 30, py + 4, 16, 2, '#9AA3AD'); P(px - 4, py - 10, 12, 10, '#163F73'); }
        txt(`${cm} cm`, 150, 150, '#FFD166', 12);
      }
      particulas(P, dt);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
  });
}

// ================= FRESCOBOL 2.0: perfeito, combo e bola alta =================
export function frescobol(som = () => {}) {
  return new Promise(resolve => {
    const ui = overlay('🏓 Frescobol na areia');
    let hits = 0, pontos = 0, combo = 0, perfeitos = 0, dur = 1100, t0 = performance.now() + 900, vindo = true, fim = false, raf, parX = 150, voceX = 120, alta = false, aviso = null, last = performance.now();
    const durAtual = () => (alta && vindo ? dur * 1.5 : dur);
    ui.msg('Toque quando a bolinha chegar em <b>você</b>. Na hora exata é <b>PERFEITO</b> e o combo multiplica!');
    const sair = () => { off(); cancelAnimationFrame(raf); ui.close(); resolve(pontos); };
    const acabar = t => { fim = true; som('erro'); vib(150); ui.msg(`${t} Fim: <b>${pontos}</b> pontos · ${hits} rebatidas · ${perfeitos} perfeitas.`); setTimeout(sair, 2400); };
    ui.el.querySelector('.mgx').onclick = sair;
    const off = entrada(ui, { toque: () => {
      if (fim || !vindo) return;
      const k = (performance.now() - t0) / durAtual();
      if (k > 0.72 && k < 1.12) {
        const perf = Math.abs(k - 0.97) < 0.07;
        hits++; combo = perf ? combo + 1 : 0; if (perf) perfeitos++;
        pontos += perf ? 2 * (1 + Math.min(combo, 10)) : 1;
        aviso = { t: performance.now(), txt: perf ? (combo > 1 ? `PERFEITO x${combo}` : 'PERFEITO!') : 'BOA', cor: perf ? '#FFD166' : '#FFFFFF' };
        som(perf ? 'concha' : 'oi'); vib(perf ? 35 : 15); estoura(voceX, 150, perf ? '#FFD166' : '#FFFFFF', perf ? 12 : 5);
        vindo = false; t0 = performance.now(); dur = Math.max(420, dur * 0.94); parX = 50 + Math.random() * 200; alta = Math.random() < 0.18;
      } else if (k >= 0.55) acabar('😅 Afobou! Bateu no vento.');
    } });
    const draw = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { P, txt } = ui;
      P(0, 0, 300, 190, '#F4E3B5'); for (let i = 0; i < 40; i++) P((i * 53) % 300, (i * 37) % 190, 1, 1, '#EBD39C');
      P(0, 0, 300, 24, '#2EC4B6'); P(0, 24, 300, 3, '#FFFFFF');
      P(parX - 3, 34, 6, 10, '#FF8C42'); P(parX - 2, 30, 4, 4, '#C98E66'); P(parX + 3, 36, 6, 3, '#8A5A35');
      P(voceX - 3, 150, 6, 10, '#2EC4B6'); P(voceX - 2, 146, 4, 4, '#E8B48F'); P(voceX + 3, 152, 6, 3, '#8A5A35');
      if (!fim) {
        let k = Math.max(0, (now - t0) / durAtual());
        if (vindo && k > 1.14) acabar('Deixou cair! 😬');
        if (!vindo && k >= 1) { vindo = true; t0 = now; voceX = 50 + Math.random() * 200; k = 0; }
        k = Math.min(1, k);
        const a = vindo ? { x: parX, y: 40 } : { x: voceX, y: 150 }, b = vindo ? { x: voceX, y: 150 } : { x: parX, y: 40 };
        const bx = a.x + (b.x - a.x) * k, by = a.y + (b.y - a.y) * k, h = Math.sin(k * Math.PI) * (alta && vindo ? 70 : 26);
        P(bx - 2, by, 5, 2, 'rgba(0,0,0,.2)'); P(bx - 2, by - 3 - h, 4, 4, '#FFD166');
        if (vindo) { const kk = (now - t0) / durAtual(); if (kk > 0.72) { P(voceX - 12, 164, 24, 3, '#27AE60'); if (Math.abs(kk - 0.97) < 0.07) P(voceX - 6, 164, 12, 3, '#FFD166'); } }
        if (alta && vindo && k < 0.3) txt('BOLA ALTA!', 150, 90, '#E63946', 8);
      }
      if (aviso && now - aviso.t < 700) txt(aviso.txt, 150, 112 - (now - aviso.t) / 30, aviso.cor, 10);
      txt(String(pontos), 12, 182, '#0B2545', 14, 'left'); if (combo > 1) txt(`x${combo}`, 288, 182, '#E63946', 10, 'right');
      particulas(P, dt);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
  });
}

// ================= SURF na Guaibura: pule as pedras, pegue conchas =================
export function surf(som = () => {}) {
  return new Promise(resolve => {
    const ui = overlay('🏄 Surf na Guaibura', 'PULA!');
    let y = 0, vy = 0, noAr = false, vel = 110, dist = 0, conchas = 0, obs = [], prox = 1.2, fim = false, raf, last = performance.now(), t0 = performance.now();
    const pts = () => Math.round(dist / 10) + conchas * 5;
    ui.msg('Toque pra <b>pular</b> as pedras e as boias. Conchas no ar valem pontos. A onda acelera!');
    const sair = () => { off(); cancelAnimationFrame(raf); ui.close(); resolve({ pontos: pts(), conchas }); };
    const bater = () => { fim = true; som('batida'); vib(220); estoura(70, 112 - y, '#FFFFFF', 16); ui.msg(`🌊 Caiu da prancha! <b>${pts()}</b> pontos (${conchas} conchas).`); setTimeout(sair, 2200); };
    ui.el.querySelector('.mgx').onclick = sair;
    const off = entrada(ui, { toque: () => { if (fim) return; if (!noAr) { vy = 230; noAr = true; som('oi'); vib(10); } } });
    const draw = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { P, txt } = ui, t = (now - t0) / 1000;
      P(0, 0, 300, 190, '#8ECAE6'); P(0, 0, 300, 40, '#BFE8F5'); P(230, 18, 18, 18, '#FFD166');
      if (!fim) { vel += dt * 6; dist += vel * dt; prox -= dt;
        if (prox <= 0) { const tipo = Math.random() < 0.28 ? 'concha' : Math.random() < 0.5 ? 'pedra' : 'boia'; obs.push({ x: 320, tipo, y: tipo === 'concha' ? 40 + Math.random() * 30 : 0 }); prox = Math.max(0.55, 1.4 - t * 0.02) * (0.7 + Math.random() * 0.7); }
        vy -= 620 * dt; y += vy * dt; if (y <= 0) { y = 0; vy = 0; noAr = false; }
      }
      for (let x = 0; x < 300; x += 4) { const h = 120 + Math.sin(x * 0.04 + t * 3) * 6; P(x, h, 4, 190 - h, '#1A8FA0'); P(x, h, 4, 2, '#FFFFFF'); }
      P(0, 150, 300, 40, '#0D5876');
      for (const o of obs) {
        if (!fim) o.x -= vel * dt;
        const base = 122 + Math.sin(o.x * 0.04 + t * 3) * 6;
        if (o.tipo === 'pedra') { P(o.x - 8, base - 8, 16, 10, '#6E6A74'); P(o.x - 6, base - 11, 10, 4, '#8F8A96'); }
        if (o.tipo === 'boia') { P(o.x - 5, base - 10, 10, 10, '#E63946'); P(o.x - 5, base - 6, 10, 2, '#FFFFFF'); }
        if (o.tipo === 'concha' && !o.pego) { P(o.x - 3, base - o.y - 3, 6, 4, '#F7B2AD'); P(o.x - 2, base - o.y - 5, 4, 2, '#FFE8D6'); }
        const sy = 112 - y;
        if (!fim && Math.abs(o.x - 70) < 9) {
          if (o.tipo === 'concha' && !o.pego && Math.abs((base - o.y) - sy) < 16) { o.pego = true; conchas++; som('concha'); vib(15); estoura(70, sy, '#F7B2AD', 8); }
          if ((o.tipo === 'pedra' || o.tipo === 'boia') && y < 9) bater();
        }
      }
      obs = obs.filter(o => o.x > -20);
      const sy = 112 - y + Math.sin(t * 3) * 2;
      P(58, sy + 8, 26, 3, '#FFD166'); P(60, sy + 11, 22, 1, '#E63946');
      P(66, sy - 8, 6, 9, '#2EC4B6'); P(67, sy - 13, 4, 5, '#C98E66'); P(67, sy - 14, 4, 2, '#1B1B1B'); P(62, sy - 6, 4, 2, '#C98E66'); P(72, sy - 7, 4, 2, '#C98E66'); P(66, sy + 1, 2, 7, '#1A5276'); P(70, sy + 1, 2, 7, '#1A5276');
      txt(String(pts()), 12, 22, '#0B2545', 12, 'left'); txt(`CONCHAS ${conchas}`, 288, 22, '#0B2545', 7, 'right');
      particulas(P, dt);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
  });
}

// ================= CAÇA AOS CARANGUEJOS na Areia Preta (25 s) =================
export function caranguejos(som = () => {}) {
  return new Promise(resolve => {
    const ui = overlay('🦀 Caça aos caranguejos', 'TOQUE NOS CARANGUEJOS');
    const tocas = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) tocas.push({ x: 45 + i * 70, y: 55 + j * 50, ate: 0, ouro: false, pego: 0 });
    let pontos = 0, erros = 0, fim = false, raf, t0 = performance.now(), last = t0, prox = 0;
    const DUR = 25;
    ui.msg('Toque nos caranguejos antes que eles se escondam. O <b style="color:#B8860B">dourado</b> vale 5!');
    const sair = () => { off(); cancelAnimationFrame(raf); ui.close(); resolve({ pontos }); };
    ui.el.querySelector('.mgx').onclick = sair;
    const off = entrada(ui, { toque: p => {
      if (fim || !p) return; const now = performance.now();
      const tc = tocas.find(t => Math.hypot(t.x - p.x, t.y - p.y) < 26 && t.ate > now);
      if (tc) { pontos += tc.ouro ? 5 : 1; tc.ate = 0; tc.pego = now; tc.foiOuro = tc.ouro; som(tc.ouro ? 'missao' : 'concha'); vib(tc.ouro ? 40 : 15); estoura(tc.x, tc.y, tc.ouro ? '#FFD166' : '#E63946', tc.ouro ? 14 : 7); }
      else { erros++; som('erro'); }
    } });
    const draw = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { P, txt } = ui, t = (now - t0) / 1000, resta = Math.max(0, DUR - t);
      P(0, 0, 300, 190, '#3B3A40'); for (let i = 0; i < 60; i++) P((i * 47) % 300, (i * 29) % 190, 1, 1, (i % 3) ? '#4A4850' : '#9CF6C8');
      if (!fim) { prox -= dt; if (prox <= 0) { const livres = tocas.filter(x => x.ate < now); const tc = livres[Math.floor(Math.random() * livres.length)]; if (tc) { tc.ate = now + (900 - Math.min(450, t * 18)) + Math.random() * 300; tc.ouro = Math.random() < 0.08; } prox = Math.max(0.25, 0.75 - t * 0.018); } }
      for (const tc of tocas) {
        P(tc.x - 14, tc.y + 4, 28, 8, '#1B1B1E'); P(tc.x - 12, tc.y + 5, 24, 5, '#0F0F12');
        if (tc.ate > now) { const c1 = tc.ouro ? '#FFD166' : '#E63946', c2 = tc.ouro ? '#B8860B' : '#B02A35', lg = Math.sin(now / 60) > 0 ? 1 : 0;
          P(tc.x - 8, tc.y - 4, 16, 8, c1); P(tc.x - 13, tc.y - 8 + lg, 5, 5, c1); P(tc.x + 8, tc.y - 8 - lg, 5, 5, c1); P(tc.x - 4, tc.y - 8, 2, 4, '#1B1B1B'); P(tc.x + 2, tc.y - 8, 2, 4, '#1B1B1B'); P(tc.x - 8, tc.y + 3, 16, 1, c2); }
        if (tc.pego && now - tc.pego < 500) txt(tc.foiOuro ? '+5' : '+1', tc.x, tc.y - 16 - (now - tc.pego) / 25, '#FFD166', 8);
      }
      if (!fim && resta <= 0) { fim = true; som('missao'); ui.msg(`⏱️ Acabou! <b>${pontos}</b> pontos (${erros} toques no vazio).`); setTimeout(sair, 2200); }
      txt(String(pontos), 12, 22, '#FFD166', 12, 'left'); txt(`${Math.ceil(resta)}s`, 288, 22, resta < 5 ? '#E63946' : '#FFFFFF', 10, 'right');
      particulas(P, dt);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
  });
}

// ================= ROLETA DA SORTE (1 giro grátis por dia) =================
export const PREMIOS_ROLETA = [
  { t: 'moedas', v: 30, n: '30 🪙', cor: '#2E86C1' }, { t: 'moedas', v: 80, n: '80 🪙', cor: '#27AE60' }, { t: 'item', v: 'coco', q: 3, n: '3 cocos', cor: '#FF8C42' },
  { t: 'moedas', v: 150, n: '150 🪙', cor: '#8E6CCF' }, { t: 'item', v: 's_maracuja', q: 1, n: 'Muda de maracujá', lbl: 'MUDA', cor: '#E63946' }, { t: 'moedas', v: 50, n: '50 🪙', cor: '#2EC4B6' },
  { t: 'xp', v: 120, n: '120 XP', cor: '#C2185B' }, { t: 'moedas', v: 600, n: '600 🪙!', cor: '#FFD166' },
];
const PESOS_ROLETA = [26, 20, 14, 12, 8, 14, 5, 1];
export function roleta(som = () => {}) {
  return new Promise(resolve => {
    const ui = overlay('🎡 Roleta da sorte', 'GIRAR!');
    const tot = PESOS_ROLETA.reduce((a, b) => a + b, 0); let r = Math.random() * tot, alvo = 0; for (let i = 0; i < PESOS_ROLETA.length; i++) { if ((r -= PESOS_ROLETA[i]) < 0) { alvo = i; break; } }
    const N = PREMIOS_ROLETA.length, fatia = Math.PI * 2 / N;
    let girando = false, ang = 0, t0 = 0, fim = false, raf;
    const final = Math.PI * 2 * 6 + (Math.PI * 1.5 - (alvo + 0.5) * fatia);
    ui.msg('Um giro grátis por dia. Boa sorte!');
    ui.el.querySelector('.mgx').onclick = () => { if (girando && !fim) return; off(); cancelAnimationFrame(raf); ui.close(); resolve(fim ? PREMIOS_ROLETA[alvo] : null); };
    const off = entrada(ui, { toque: () => { if (girando) return; girando = true; t0 = performance.now(); som('motor'); ui.el.querySelector('.mgbtn').style.visibility = 'hidden'; } });
    const draw = now => {
      const { c, P } = ui;
      P(0, 0, 300, 190, '#0B2545');
      if (girando && !fim) { const k = Math.min(1, (now - t0) / 3800), e = 1 - Math.pow(1 - k, 3), antes = ang; ang = final * e;
        if (Math.floor(antes / fatia) !== Math.floor(ang / fatia)) { som('oi'); vib(5); }
        if (k >= 1) { fim = true; som('missao'); vib([50, 40, 120]); estoura(150, 95, '#FFD166', 24); ui.msg(`🎉 Você ganhou <b>${PREMIOS_ROLETA[alvo].n}</b>! Volte amanhã pra girar de novo.`); setTimeout(() => { off(); cancelAnimationFrame(raf); ui.close(); resolve(PREMIOS_ROLETA[alvo]); }, 2600); } }
      c.save(); c.translate(150, 95); c.rotate(ang);
      for (let i = 0; i < N; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 80, i * fatia, (i + 1) * fatia); c.closePath(); c.fillStyle = PREMIOS_ROLETA[i].cor; c.fill(); c.strokeStyle = '#0B1730'; c.lineWidth = 3; c.stroke();
        c.save(); c.rotate((i + 0.5) * fatia); c.font = '7px "Press Start 2P", monospace'; c.textAlign = 'right'; c.fillStyle = '#0B1730'; c.fillText(PREMIOS_ROLETA[i].lbl || PREMIOS_ROLETA[i].n.replace(' 🪙', '').replace('!', '').slice(0, 10), 74, 3); c.restore(); }
      c.restore();
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(150, 95, 12, 0, Math.PI * 2); c.fill(); c.fillStyle = '#E63946'; c.beginPath(); c.moveTo(142, 8); c.lineTo(158, 8); c.lineTo(150, 22); c.closePath(); c.fill();
      particulas(P, 0.016);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
  });
}
