import {gameNow,pauseActivity,nearestTarget,hitWindow,surfSpeed} from './estabilidade55.js';
import { peixePraia } from './praia-art.js';
import { onceResult } from './qualidade.js';
import { desenharBonecoHD } from './boneco.js';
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
export const vib = ms => { try { if (localStorage.getItem('gp_vibracao') !== '0') navigator.vibrate?.(ms); } catch {} };

let lightActivities = false;
export function setActivityQuality(light) { lightActivities = light; }

export function overlay(titulo, botao = 'TOCA AQUI', { ready = false, pause = ready } = {}) {
  const el = document.createElement('div'); el.id = 'mg';
  el.innerHTML = `<div class="mgbox"><div class="mghead"><b>${titulo}</b><button class="mgx" aria-label="Fechar">✕</button></div>
    <canvas width="300" height="190"></canvas><p class="mgmsg"></p><button class="mgbtn">${botao}</button></div>`;
  fx.length=0;document.dispatchEvent(new Event('gp:reset-controls'));document.body.appendChild(el);
  const cv = el.querySelector('canvas'), c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  const P = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); }; P.c = c; // sem arredondar: desenho em alta
  // texto com contorno que contrasta com a cor da letra (letra escura ganha contorno claro)
  const escura = cor => { const m = /^#([0-9a-f]{6})$/i.exec(cor); if (!m) return false; const n = parseInt(m[1], 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) < 110; };
  const txt = (t, x, y, cor = '#FFFFFF', tam = 12, al = 'center') => { c.font = `800 ${Math.round(tam * 1.25)}px Montserrat,system-ui,sans-serif`; c.textAlign = al; const e = escura(cor);
    c.lineJoin = 'round'; c.lineWidth = e ? 2.5 : 4; c.strokeStyle = e ? 'rgba(255,255,255,.9)' : '#0B1730'; c.strokeText(t, x, y); c.fillStyle = cor; c.fillText(t, x, y); };
  const status = el.querySelector('.mgmsg');
  status.setAttribute('aria-live', 'polite');
  const primary = el.querySelector('.mgbtn');
  const box = el.querySelector('.mgbox');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', titulo);
  const previousFocus = document.activeElement;
  const msg = t => { if (status.innerHTML !== t) status.innerHTML = t; };
  const ui = { el, cv, c, P, txt, msg, phase: ready ? 'ready' : 'play', light: lightActivities };
  let raf = 0, lastFrame = -Infinity, draw, closed = false;
  const requestFrame = () => { if (!raf && draw && !closed) raf = requestAnimationFrame(tick); };
  function tick() {
    raf = 0;
    if (closed) return;
    if (ui.phase !== 'play' && lastFrame !== -Infinity) return;
    const now = gameNow();
    // Carry overshoot forward so 30 FPS also works at 90/120 Hz.
    const step = 1000 / (ui.light ? 30 : 60);
    if (now - lastFrame < step - 1) { requestFrame(); return; }
    lastFrame = lastFrame === -Infinity ? now : Math.max(now - step, Math.min(now, lastFrame + step));
    draw(now);
  }
  ui.frame = fn => {
    draw = fn;
    if (ui.phase === 'play' || lastFrame === -Infinity) requestFrame();
  };
  const gate = document.createElement('button');
  gate.className = 'mgGate';
  gate.textContent = 'Começar';
  gate.hidden = !ready;
  const pauseButton = document.createElement('button');
  pauseButton.className = 'mgPause';
  pauseButton.textContent = 'Pausar';
  pauseButton.hidden = !pause || ready;
  function setPhase(phase) {
    ui.phase = phase;
    el.dataset.phase = phase;
    const stopped = phase === 'ready' || phase === 'paused';
    primary.disabled = stopped;
    gate.hidden = !stopped;
    gate.textContent = phase === 'paused' ? 'Retomar' : 'Começar';
    pauseButton.hidden = !pause || phase !== 'play';
    pauseActivity(stopped);
    if (phase === 'play') {
      requestFrame();
      (primary.offsetWidth ? primary : cv).focus({ preventScroll: true });
    }
  }
  if (pause || ready) {
    cv.tabIndex = 0;
    el.classList.add('mgActivity');
    box.insertBefore(gate, primary);
    el.querySelector('.mgx').before(pauseButton);
    gate.onclick = () => setPhase('play');
    pauseButton.onclick = () => {
      el.dispatchEvent(new Event('gp:release'));
      setPhase('paused');
      gate.focus({ preventScroll: true });
    };
    setPhase(ui.phase);
    (ready ? gate : primary).focus({ preventScroll: true });
  }
  ui.choose = (label, items, select) => {
    const field = document.createElement('label');
    field.className = 'mgMode';
    field.textContent = label + ' ';
    const choices = document.createElement('select');
    for (const [value, text] of items) choices.add(new Option(text, value));
    choices.onchange = () => select(choices.value);
    field.append(choices);
    box.insertBefore(field, gate);
  };
  ui.result = (close, replay) => {
    setPhase('result');
    primary.removeAttribute('style');
    primary.disabled = false;
    primary.textContent = 'Concluir';
    if (replay) {
      const retry = document.createElement('button');
      retry.className = 'mgGate mgRetry';
      retry.textContent = 'Jogar de novo';
      retry.onclick = () => { retry.disabled = true; replay(); close(); };
      primary.before(retry);
    }
    primary.onclick = close;
    primary.focus({ preventScroll: true });
  };
  ui.close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    if (pause || ready) pauseActivity(false);
    el.remove();
    fx.length = 0;
    if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({ preventScroll: true });
  };
  return ui;
}
// entrada: toque (com coordenadas no canvas) e teclado; "segurar" pra pescaria
export function entrada(ui, { toque, segura, tecla }) {
  const pos = e => { const r = ui.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 300, y: (e.clientY - r.top) / r.height * 190 }; };
  let active=null;const dn=e=>{if(ui.phase!=='play')return;e.preventDefault();e.stopPropagation();if(document.hidden||active!==null||e.button!==0)return;active=e.pointerId;segura?.(true);toque?.(e.currentTarget===ui.cv?pos(e):null);};
  const up=e=>{if(e?.pointerId!=null&&active!==null&&e.pointerId!==active)return;active=null;segura?.(false);};
  for (const t of [ui.el.querySelector('.mgbtn'), ui.cv]) { t.addEventListener('pointerdown', e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} dn(e); }); t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);t.addEventListener('lostpointercapture',up); t.addEventListener('contextmenu', e => e.preventDefault()); }
  const kd = e => {
    if (ui.phase === 'play' && !e.repeat && !document.hidden && tecla?.(e.key)) { e.preventDefault(); e.stopPropagation(); return; }
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();ui.el.querySelector('.mgx')?.click();return;}if (ui.phase==='play' && !e.target?.closest?.('.mgx,.mgPause') && [' ', 'e', 'E', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat&&!document.hidden&&active===null) { active='keyboard';segura?.(true); toque?.(null); } } };
  const ku = e => { if ([' ', 'e', 'E', 'Enter'].includes(e.key)&&active==='keyboard')up(); };
  addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
  ui.el.addEventListener('gp:release',up); const hidden=()=>{if(document.hidden)up();};addEventListener('blur',up);document.addEventListener('visibilitychange',hidden);
  return () => { up();removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true);removeEventListener('blur',up);document.removeEventListener('visibilitychange',hidden); };
}
const fx = []; // partículas
export function particulas(P, dt) { for (const f of fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 160 * dt; f.t -= dt; if (f.t > 0) { const c = P.c; if (c) { c.save(); c.globalAlpha = Math.min(1, f.t * 2.2); c.fillStyle = f.c; c.shadowColor = f.c; c.shadowBlur = lightActivities ? 0 : 4; c.beginPath(); c.arc(f.x, f.y, 1.1 + f.t * 1.6, 0, 7); c.fill(); c.restore(); } else P(f.x, f.y, 2, 2, f.c); } } for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t <= 0) fx.splice(i, 1); }
export const estoura = (x, y, cor, n = 10) => { for (let i = 0, limit = lightActivities ? 8 : 42; i < n && fx.length < limit; i++) fx.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 140, t: 0.5 + Math.random() * 0.4, c: cor }); };

// ---- canvas HD comum aos mini-games: desenho suave, coordenadas continuam 300 x 190 ----
export function hd(ui) {
  const scale = ui.light ? 1 : 2;
  ui.cv.width = 300 * scale;
  ui.cv.height = 190 * scale;
  ui.cv.style.imageRendering = 'auto';
  hdReset(ui.c);
  ui.c.imageSmoothingEnabled = true;
  return ui.c;
}
export function hdReset(c) {
  const scale = c.canvas.width / 300;
  c.setTransform(scale, 0, 0, scale, 0, 0);
}
export function rotulo(c, t, x, y, cor = '#FFFFFF', tam = 12, al = 'center', borda = '#0B1730') { c.save(); c.font = `800 ${tam}px Montserrat,system-ui,sans-serif`; c.textAlign = al; c.lineJoin = 'round'; c.lineWidth = Math.max(2, tam / 4); c.strokeStyle = borda; c.strokeText(t, x, y); c.fillStyle = cor; c.fillText(t, x, y); c.restore(); }
export function caixa(c, x, y, w, h, r, cor) { c.fillStyle = cor; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); }
// placar padrão: número grande + linha de baixo (recorde, metros, erros…)
function placar(c, n, sub, x = 6, y = 6) { caixa(c, x, y, 74, 32, 6, 'rgba(11,23,48,.72)'); c.save(); c.textAlign = 'left'; c.font = '800 17px Montserrat,system-ui,sans-serif'; c.fillStyle = '#FFD166'; c.fillText(String(n), x + 7, y + 19); c.font = '700 8px Montserrat,system-ui,sans-serif'; c.fillStyle = '#B8E0D2'; c.fillText(sub, x + 7, y + 28); c.restore(); }
// textos que sobem e somem (+1, PERFEITO…)
function pops(c, lista, now) { for (const p of lista) { const e = (now - p.t) / 750; if (e > 1) continue; c.save(); c.globalAlpha = Math.min(1, 1.8 - e * 1.8); rotulo(c, p.txt, p.x, p.y - e * 20, p.cor || '#FFD166', p.tam || 10); c.restore(); } while (lista.length && now - lista[0].t > 750) lista.shift(); }
// céu de Guarapari: degradê, sol com brilho e nuvens andando
function ceu(c, h, ts, sx = 258, sy = 14) {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5AB8F0'); g.addColorStop(1, '#CDEEFB'); c.fillStyle = g; c.fillRect(0, 0, 300, h);
  c.save(); c.globalCompositeOperation = 'lighter'; const sg = c.createRadialGradient(sx, sy, 2, sx, sy, 34); sg.addColorStop(0, 'rgba(255,240,180,.95)'); sg.addColorStop(.25, 'rgba(255,220,120,.4)'); sg.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = sg; c.fillRect(sx - 40, 0, 80, h); c.restore();
  c.fillStyle = '#FFF6D5'; c.beginPath(); c.arc(sx, sy, 6, 0, 7); c.fill();
  for (const [x0, y, s] of [[40, 13, 1], [180, 9, .7], [110, 24, .55]]) { const x = (x0 + ts * 4 * s) % 340 - 20; c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x, y, 14 * s, 4 * s, 0, 0, 7); c.ellipse(x + 8 * s, y - 3 * s, 9 * s, 4.5 * s, 0, 0, 7); c.fill(); }
}
const LOOK_PADRAO = { skin: '#E8B48F', hair: '#3B2A1E', hs: 'curto', shirt: '#2EC4B6', pants: '#2C3E50', shoes: '#F2F2F2', hatT: 'bone', hatColor: '#FFD166', oculos: 'nenhum', acc: 'nenhum', fantasia: 'nenhuma', estampa: 'regata', barba: 'nenhuma' };
const fimMsg = (pts, recorde) => pts > recorde && recorde > 0 ? ' 🏆 <b>NOVO RECORDE!</b>' : recorde ? ` Recorde: ${recorde}` : '';

// ================= PESCARIA 3.0: mais justa e mais gostosa =================
// espera: a boia belisca antes de afundar (tocar cedo só avisa); fisgou: 1,6 s pra puxar
// briga: segure pra puxar; a tensão sobe devagar e cai rápido ao soltar; a arrancada é avisada antes; a linha só
// arrebenta se ficar no vermelho por um instante. Quem perde 2 seguidas ganha "sorte de pescador" na próxima.
export function pescar(som = () => {}, op = {}) {
  return new Promise(resolve => {
    const ui = overlay('🎣 Pescaria', 'SEGURA PRA PUXAR', { ready: true });
    const pool = op.ilha ? [...PEIXES, CHERNE] : PEIXES;
    const mult = (op.vara ? 1.7 : 1) * (op.pier ? 1.5 : 1) * (op.ilha ? 1.8 : 1), peso = p => p.peso * (p.raro !== 'comum' ? mult : 1);
    let tot = 0; pool.forEach(p => (tot += peso(p)));
    let r = op.treino ? 0 : Math.random() * tot, peixe = pool[0]; for (const p of pool) { if ((r -= peso(p)) < 0) { peixe = p; break; } }
    const cm = Math.round(peixe.cm[0] + Math.pow(Math.random(), 1.6) * (peixe.cm[1] - peixe.cm[0]));
    let falhas = 0; try { falhas = Number(localStorage.getItem('gp_pesca_falhas')) || 0; } catch {}
    const sorte = falhas >= 2;
    const forca = (op.treino ? .42 : peixe.forca) * (0.85 + (cm - peixe.cm[0]) / (peixe.cm[1] - peixe.cm[0] + 1) * 0.4) * (op.vara ? 0.82 : 1) * (sorte ? 0.75 : 1);
    let fase = 'espera', t0 = gameNow(), espera = op.treino ? 950 : 1000 + Math.random() * 1700, cedo = 0, puxando = false, tensao = 0.1, progresso = 0.3, fx0 = 170,
      arrancada = 0, aviso = 0, vermelho = 0, fim = false, last = gameNow();
    const janela=op.treino ? Infinity : peixe.id==='marlim'?1550:2000;
    const registra = ok => { if(op.treino)return; try { localStorage.setItem('gp_pesca_falhas', ok ? '0' : String(falhas + 1)); } catch {} };
    let result=null;
    const finish=onceResult(v=>{fim=true;off();ui.close();resolve(v);});
    const acaba=ok=>{if(fim)return;fim=true;puxando=false;registra(ok);result=ok?{...peixe,cm}:null;ui.result(()=>finish(result),op.replay);};
    ui.el.querySelector('.mgx').onclick=()=>finish(result);
    ui.msg(op.treino ? 'Primeira fisgada: espere a boia afundar, depois toque e segure para puxar.' : sorte ? '🍀 <b>Sorte de pescador!</b> Esse vai ser mais manso. Espera a boia <b>afundar</b>…' : 'Espera a boia <b>afundar</b>… beliscada não conta!');
    let segurando = false;
    const fisgar = () => { fase = 'briga'; puxando = segurando; som('oi'); vib(40); ui.msg('Fisgou! <b>Segure</b> pra puxar · <b>solte</b> quando ficar vermelho'); };
    const off = entrada(ui, {
      toque: () => {
        if (fase === 'espera') {
          if (op.treino) { ui.msg('Espere aparecer “Afundou”. A boia ainda está flutuando.'); return; }
          cedo++; vib(30);
          if (cedo >= 3) { ui.msg('🐟 Mexeu demais e o peixe se assustou. Tenta de novo!'); som('erro'); fase = 'fim'; acaba(false); }
          else { ui.msg(`✋ Calma! Ainda é só beliscada. Espera <b>afundar</b>.${cedo === 2 ? ' <small>(mais uma e ele foge)</small>' : ''}`); som('erro'); t0 = gameNow(); espera = 700 + Math.random() * 1200; }
        } else if (fase === 'fisgou') fisgar();
      },
      segura: v => { segurando = v; puxando = v && fase === 'briga'; },
    });
    const c = hd(ui), eu = op.look || LOOK_PADRAO, aneis = []; let ultAnel = 0, fxAntes = fx0, dir = 1;
    const SUP = 94.5; // linha d'água onde a boia flutua
    const draw = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { P } = ui, t = now / 1000;
      hdReset(c); ceu(c, 62, t, 70, 16);
      // Ilha Escalvada com o farol, lá no fundo
      c.fillStyle = '#4F7F66'; c.beginPath(); c.moveTo(196, 62); c.quadraticCurveTo(222, 44, 250, 62); c.fill();
      c.fillStyle = '#F2F2F2'; c.fillRect(226.5, 45, 3, 8); c.fillStyle = '#E63946'; c.fillRect(226.5, 47, 3, 1.5); c.fillRect(226.5, 50, 3, 1.5);
      if (Math.sin(t * 2) > .3) { c.fillStyle = 'rgba(255,240,160,.85)'; c.beginPath(); c.arc(228, 44.5, 1.7, 0, 7); c.fill(); }
      // mar com ondulação e luz entrando na água
      let g = c.createLinearGradient(0, 60, 0, 190); g.addColorStop(0, '#2A9CC0'); g.addColorStop(.3, '#1D7F9E'); g.addColorStop(1, '#0A4262'); c.fillStyle = g; c.fillRect(0, 60, 300, 130);
      c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(0, 60, 300, .8);
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = .7; for (let i = 0; i < 6; i++) { const yy = 67 + i * 9; c.beginPath(); for (let x = 0; x <= 300; x += 6) c.lineTo(x, yy + Math.sin(x / 16 + t * (1 + i * .25) + i)); c.stroke(); }
      c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < (ui.light ? 0 : 4); i++) { const x = 90 + i * 55 + Math.sin(t * .5 + i) * 8; g = c.createLinearGradient(0, 100, 0, 190); g.addColorStop(0, 'rgba(120,220,255,.08)'); g.addColorStop(1, 'rgba(120,220,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 100); c.lineTo(x + 10, 100); c.lineTo(x + 28, 190); c.lineTo(x + 4, 190); c.fill(); } c.restore();
      let by = 92 + Math.sin(t * 3) * 2, belisca = false;
      if (fase === 'espera') {
        const k = (now - t0) / espera;
        if (k > 0.45 && Math.sin(t * 22) > 0.6) { by += 2; belisca = true; } // beliscadas: a boia treme antes de afundar
        if (k >= 1) { fase = 'fisgou'; t0 = now; ui.msg('<b style="font-size:20px">‼ AFUNDOU! PUXA!</b>'); som('oi'); vib([30, 30, 30]); }
      }
      if (fase === 'fisgou') {
        by += 8 + Math.sin(t * 30) * 2;
        const k = (now - t0) / janela; caixa(c, 120, 38, 140, 9, 4.5, 'rgba(11,23,48,.8)'); caixa(c, 122, 40, 136 * Math.max(0, 1 - k), 5, 2.5, '#FFD166'); rotulo(c, 'PUXA!', 190, 33, '#FFFFFF', 9); rotulo(c, '!', 190, 82, '#FF5A5F', 18);
        if (k >= 1) { ui.msg('🐟 Ele soltou a isca… da próxima, toque quando a boia afundar.'); som('erro'); fase = 'fim'; acaba(false); }
      }
      if (fase === 'briga') {
        if (!op.treino && arrancada <= 0 && aviso <= 0 && Math.random() < dt * 0.5 * forca) { aviso = 0.55; vib(15); }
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
      }
      // peixe brigando: sombra embaixo d'água
      const fy = 130 + Math.sin(t * 2) * 6, fxX = fase === 'briga' ? fx0 : 190;
      if (Math.abs(fx0 - fxAntes) > .05) dir = fx0 > fxAntes ? 1 : -1; fxAntes = fx0;
      if (fase === 'briga') { const big = peixe.id === 'marlim' ? 1.8 : 1, ab = Math.sin(t * 14) * 1.6; c.save(); c.translate(fxX, fy); c.scale(dir * big, big); c.fillStyle = 'rgba(6,26,44,.5)'; c.beginPath(); c.ellipse(0, 0, 12, 4.5, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-10, 0); c.lineTo(-17, -5 + ab); c.lineTo(-17, 5 + ab); c.fill(); c.beginPath(); c.moveTo(-2, -4); c.lineTo(3, -8); c.lineTo(5, -4); c.fill(); c.restore(); }
      // anéis na água (beliscada, fisgada e briga)
      if ((belisca || fase === 'fisgou' || fase === 'briga') && now - ultAnel > (fase === 'briga' ? 260 : 330)) { ultAnel = now; aneis.push({ x: fase === 'briga' ? fxX : 190, t: now }); }
      for (const a of aneis) { const e = (now - a.t) / 900; if (e > 1) continue; c.strokeStyle = `rgba(255,255,255,${.7 * (1 - e)})`; c.lineWidth = .8; c.beginPath(); c.ellipse(a.x, SUP, 4 + e * 16, (4 + e * 16) * .28, 0, 0, 7); c.stroke(); }
      while (aneis.length && now - aneis[0].t > 900) aneis.shift();
      // pedra onde você pesca
      g = c.createLinearGradient(0, 140, 0, 190); g.addColorStop(0, '#9A95A2'); g.addColorStop(1, '#46424E'); c.fillStyle = g;
      c.beginPath(); c.moveTo(0, 190); c.lineTo(0, 150); c.quadraticCurveTo(10, 141, 30, 143); c.quadraticCurveTo(52, 144, 58, 160); c.lineTo(68, 190); c.fill();
      c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(3, 149); c.quadraticCurveTo(14, 143, 32, 145); c.lineTo(32, 147); c.quadraticCurveTo(14, 146, 3, 151); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2; for (let i = 0; i < 3; i++) { const yy = 166 + i * 8 + Math.sin(t * 2 + i) * 1.5; c.beginPath(); c.ellipse(60 + i * 3, yy, 6, 1.6, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      // você + vara (enverga com a tensão)
      c.save(); c.translate(28, 144); c.scale(2.6, 2.6); desenharBonecoHD(c, 0, 0, eu, t, {}); c.restore();
      const H = { x: 33, y: 134 }, puxa = fase === 'briga' ? tensao : 0, tip = { x: 68 + (fase === 'briga' ? (fxX - 190) * .04 : 0) - puxa * 6, y: 98 + puxa * 14 };
      c.strokeStyle = '#3B2A1E'; c.lineCap = 'round'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(H.x - 3, H.y + 3); c.quadraticCurveTo(48, 116 + puxa * 8, tip.x, tip.y); c.stroke();
      c.strokeStyle = '#E63946'; c.lineWidth = .8; c.beginPath(); c.moveTo(H.x - 3, H.y + 3); c.lineTo(H.x + 1, H.y - 1); c.stroke();
      c.fillStyle = '#B8C0C8'; c.beginPath(); c.arc(H.x - 1, H.y + 2, 1.6, 0, 7); c.fill();
      // linha
      c.lineWidth = .6; c.strokeStyle = fase === 'briga' && tensao > 0.85 ? 'rgba(255,120,120,.95)' : 'rgba(255,255,255,.85)'; c.beginPath(); c.moveTo(tip.x, tip.y);
      if (fase === 'briga') c.lineTo(fxX, fy - 6); else c.quadraticCurveTo((tip.x + 190) / 2, Math.max(tip.y, by) + 6, 190, by - 3); c.stroke();
      // boia: metade vermelha, metade branca, com antena; afunda de verdade
      if (fase !== 'briga' && fase !== 'pegou') {
        c.save(); c.translate(190, by); c.fillStyle = '#FFD166'; c.fillRect(-.4, -8, .8, 5); c.fillStyle = '#E63946'; c.beginPath(); c.arc(0, 0, 3.6, Math.PI, 0); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(0, 0, 3.6, 0, Math.PI); c.fill();
        c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-1.3, -1.6, 1, .7, -.5, 0, 7); c.fill(); c.restore();
        c.fillStyle = 'rgba(29,127,158,.78)'; c.fillRect(184, SUP, 12, 12); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(184, SUP, 12, .6);
      }
      if (fase === 'briga') {
        // barra de tensão com as zonas verde / amarela / vermelha sempre visíveis
        caixa(c, 18, 8, 264, 14, 7, 'rgba(11,23,48,.8)');
        c.save(); c.beginPath(); c.roundRect ? c.roundRect(21, 11, 258, 8, 4) : c.rect(21, 11, 258, 8); c.clip();
        c.fillStyle = '#1E4D2B'; c.fillRect(21, 11, 258 * .6, 8); c.fillStyle = '#5A4A1A'; c.fillRect(21 + 258 * .6, 11, 258 * .25, 8); c.fillStyle = '#5A1A22'; c.fillRect(21 + 258 * .85, 11, 258 * .15, 8);
        const tc = tensao > 0.85 ? '#E63946' : tensao > 0.6 ? '#FFD166' : '#27AE60'; g = c.createLinearGradient(0, 11, 0, 19); g.addColorStop(0, '#FFFFFF'); g.addColorStop(.25, tc); g.addColorStop(1, tc); c.fillStyle = g; c.fillRect(21, 11, 258 * tensao, 8); c.restore();
        c.fillStyle = '#FFFFFF'; c.fillRect(20 + 258 * tensao, 9, 1.4, 12); rotulo(c, 'TENSÃO', 26, 18, '#FFFFFF', 7, 'left');
        caixa(c, 18, 25, 264, 11, 5.5, 'rgba(11,23,48,.8)'); caixa(c, 21, 27.5, Math.max(6, 258 * progresso), 6, 3, '#FFD166'); rotulo(c, 'PUXADA', 26, 33.5, '#0B1730', 6, 'left', 'rgba(255,255,255,.6)');
        rotulo(c, '🐟', 21 + 258 * progresso, 34, '#FFFFFF', 8);
        if (tensao > 0.85 && Math.sin(t * 24) > 0) rotulo(c, 'SOLTA!', 150, 80, '#FF5A5F', 14);
        else if (aviso > 0 && Math.sin(t * 20) > 0) rotulo(c, 'VAI DAR ARRANCADA!', 150, 80, '#FF8C42', 10);
        else if (arrancada > 0) rotulo(c, 'ARRANCADA!', 150, 80, '#FF5A5F', 11);
        else if (!puxando && tensao < 0.3) rotulo(c, 'SEGURA PRA PUXAR!', 150, 80, '#7CF29A', 10);
      }
      if (fase === 'pegou' || (fase === 'fim' && progresso >= 1)) {
        const px = 150, py = 100 - Math.abs(Math.sin(t * 4)) * 20, big = peixe.id === 'marlim' ? 2 : 1;
        c.save(); c.globalCompositeOperation = 'lighter'; const rg = c.createRadialGradient(px, py, 2, px, py, 48); rg.addColorStop(0, 'rgba(255,220,120,.55)'); rg.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = rg; c.fillRect(px - 50, py - 50, 100, 100); c.restore();
        c.save(); c.translate(px, 100); c.rotate(t * .6); c.fillStyle = 'rgba(255,240,180,.16)'; for (let i = 0; i < 10; i++) { c.rotate(Math.PI / 5); c.beginPath(); c.moveTo(0, 0); c.lineTo(-5, -60); c.lineTo(5, -60); c.fill(); } c.restore();
        peixePraia(P, px, py, peixe.cor, big, peixe.id);
        if (big > 1) { P(px - 30, py + 4, 16, 2, '#9AA3AD'); P(px - 4, py - 10, 12, 10, '#163F73'); }
        rotulo(c, `${peixe.nome} · ${cm} cm`, 150, 150, '#FFD166', 13);
        if (peixe.raro !== 'comum') rotulo(c, peixe.raro.toUpperCase(), 150, 164, peixe.raro === 'LENDÁRIO' ? '#FF8CFF' : '#7FD8FF', 9);
      }
      particulas(P, dt);
      ui.frame(draw);
    };
    ui.frame(draw);
  });
}

// ================= FRESCOBOL 2.0: perfeito, combo e bola alta =================
export function frescobol(som = () => {}, { look = null, recorde = 0, replay, treino = false, festival = false } = {}) {
  return new Promise(resolve => {
    const ui = overlay('🏓 Frescobol na areia', 'REBATER', { ready: true });
    // canvas em alta resolução: desenho suave (não pixelado), coordenadas continuam 300 x 190
    const c = hd(ui);
    let hits = 0, pontos = 0, combo = 0, perfeitos = 0, dur = 1100, t0 = gameNow() + 900, vindo = true, fim = false, parX = 150, voceX = 140, alta = false, aviso = null, last = gameNow();
    let dPar = parX, dVoce = voceX, swingV = 0, swingP = 0, rastro = [], flash = 0, novoRec = false;
    const eu = look || { skin: '#E8B48F', hair: '#3B2A1E', hs: 'curto', shirt: '#2EC4B6', pants: '#2C3E50', shoes: '#F2F2F2', hatT: 'bone', hatColor: '#FFD166', oculos: 'nenhum', acc: 'nenhum', fantasia: 'nenhuma', estampa: 'regata', barba: 'nenhuma' };
    const par = { skin: '#C98E66', hair: '#1B1B1B', hs: 'cacheado', shirt: '#FF8C42', estampa: 'regata', pants: '#1A5276', shoes: '#F2F2F2', hatT: 'nenhum', hatColor: '#FFFFFF', oculos: 'escuros', acc: 'nenhum', fantasia: 'nenhuma', barba: 'nenhuma' };
    const durAtual = () => (alta && vindo ? dur * 1.5 : dur);
    let mode = treino ? 'inicio' : festival ? 'rally' : 'livre';
    if (!treino && !festival && replay) ui.choose('Partida', [['livre','Livre'],['rally','Rally de 10 bolas'],['altas','Três bolas altas']], value => {
      mode=value; alta=value==='altas'; dur=1100;
      ui.msg(value==='livre'?'Toque quando o anel fechar sobre a bola.':value==='rally'?'Mantenha 10 rebatidas em jogo.':'A trajetória é mais alta. Espere o anel fechar.');
    });
    const target = () => mode==='inicio'||mode==='altas'?3:mode==='rally'?10:Infinity;
    const timingAt = k => mode==='inicio' ? { hit: k>=.56, perfect: Math.abs(k-.97)<.14, late: false } : hitWindow(k,hits);
    ui.msg(treino ? 'Rebata três bolas. Espere o anel fechar e toque em Rebater.' : 'Toque quando o anel fechar sobre a bola. Acerte no dourado para aumentar o combo.');
    const sair=onceResult(complete=>{fim=true;off();ui.close();resolve(complete ? { pontos, hits, perfeitos } : null);});
    const acabar = (text, won = false) => { fim = true; som(won ? 'missao' : 'erro'); vib(won ? 55 : 110); novoRec = pontos > recorde && recorde > 0; ui.msg(`${text} <b>${pontos}</b> pontos · ${hits} rebatidas · ${perfeitos} perfeitas.${novoRec ? ' 🏆 <b>NOVO RECORDE!</b>' : recorde ? ` Recorde: ${recorde}` : ''}`); ui.result(()=>sair(true),replay); };
    ui.el.querySelector('.mgx').onclick = () => sair(fim);
    const off = entrada(ui, { toque: () => {
      if (fim) return; swingV = 1;
      if (!vindo) return;
      const k = (gameNow() - t0) / durAtual();
      const timing=timingAt(k);
      if(timing.hit){
        const perf=timing.perfect;
        hits++; combo = perf ? combo + 1 : 0; if (perf) perfeitos++;
        pontos += perf ? 2 * (1 + Math.min(combo, 10)) : 1;
        aviso = { t: gameNow(), txt: perf ? (combo > 1 ? `PERFEITO x${combo}` : 'PERFEITO!') : 'BOA!', cor: perf ? '#FFD166' : '#FFFFFF' };
        som(perf ? 'concha' : 'oi'); vib(perf ? 35 : 15); estoura(dVoce + 10, 140, perf ? '#FFD166' : '#FFFFFF', perf ? 14 : 6); if (perf && !ui.light) flash = 1;
        if (hits >= target()) return acabar('Rally concluído!', true);
        vindo = false; t0 = gameNow(); dur = Math.max(420, dur * 0.94); parX = 70 + Math.random() * 160; alta = mode === 'altas' || mode !== 'inicio' && Math.random() < 0.18;
      } else if (mode !== 'inicio' && k >= 0.55) acabar('Toque um pouco mais tarde, quando a bola chegar.');
    } });
    // ---- cenário ----
    const nuvens = [[40, 14, 1], [180, 9, .7], [250, 20, .9]];
    const cena = (now, ts) => {
      let g = c.createLinearGradient(0, 0, 0, 44); g.addColorStop(0, '#5AB8F0'); g.addColorStop(1, '#BDE7FB'); c.fillStyle = g; c.fillRect(0, 0, 300, 44);
      c.save(); c.globalCompositeOperation = 'lighter'; const sg = c.createRadialGradient(258, 12, 2, 258, 12, 34); sg.addColorStop(0, 'rgba(255,240,180,.95)'); sg.addColorStop(.25, 'rgba(255,220,120,.45)'); sg.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = sg; c.fillRect(220, 0, 80, 44); c.restore();
      c.fillStyle = '#FFF6D5'; c.beginPath(); c.arc(258, 12, 6, 0, 7); c.fill();
      for (const n of nuvens) { const x = (n[0] + ts * 4 * n[2]) % 340 - 20; c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x, n[1], 14 * n[2], 4 * n[2], 0, 0, 7); c.ellipse(x + 8 * n[2], n[1] - 3 * n[2], 9 * n[2], 4.5 * n[2], 0, 0, 7); c.fill(); }
      // ilha ao fundo
      c.fillStyle = '#4E8F6A'; c.beginPath(); c.moveTo(18, 44); c.quadraticCurveTo(40, 30, 66, 44); c.fill(); c.fillStyle = '#3E7A58'; c.beginPath(); c.moveTo(196, 44); c.quadraticCurveTo(210, 36, 226, 44); c.fill();
      // mar
      g = c.createLinearGradient(0, 44, 0, 74); g.addColorStop(0, '#1E7FB8'); g.addColorStop(1, '#3FC1C9'); c.fillStyle = g; c.fillRect(0, 44, 300, 30);
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .8; for (let i = 0; i < 4; i++) { const y = 49 + i * 6; c.beginPath(); for (let x = 0; x <= 300; x += 6) c.lineTo(x, y + Math.sin(x / 14 + ts * (1.2 + i * .3) + i) * 1.1); c.stroke(); }
      const esp = 74 + Math.sin(ts * 1.3) * 2.2; // espuma indo e voltando
      c.fillStyle = '#CFE8E0'; c.beginPath(); c.moveTo(0, 74); for (let x = 0; x <= 300; x += 5) c.lineTo(x, esp + Math.sin(x / 9 + ts * 2) * 1.2); c.lineTo(300, 70); c.lineTo(0, 70); c.fill();
      c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); for (let x = 0; x <= 300; x += 5) c.lineTo(x, esp + Math.sin(x / 9 + ts * 2) * 1.2); c.lineTo(300, esp - 1.6); c.lineTo(0, esp - 1.6); c.fill();
      // areia (molhada e seca)
      g = c.createLinearGradient(0, esp, 0, 190); g.addColorStop(0, '#D9BF8C'); g.addColorStop(.12, '#F1DDB0'); g.addColorStop(1, '#F7E6C0'); c.fillStyle = g; c.fillRect(0, esp, 300, 190 - esp);
      c.fillStyle = 'rgba(160,120,70,.18)'; for (let i = 0; i < 70; i++) { const x = (i * 97) % 300, y = 84 + (i * 53) % 104; c.fillRect(x, y, 1, .8); }
      // guarda-sol e cadeira
      c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(36, 120, 26, 6, 0, 0, 7); c.fill();
      c.strokeStyle = '#8A5A35'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(30, 118); c.lineTo(34, 84); c.stroke();
      for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#FFFFFF' : '#E63946'; c.beginPath(); c.moveTo(34, 82); const a0 = Math.PI + i * Math.PI / 6, a1 = a0 + Math.PI / 6; c.lineTo(34 + Math.cos(a0) * 26, 86 + Math.sin(a0) * 9); c.quadraticCurveTo(34 + Math.cos((a0 + a1) / 2) * 30, 88 + Math.sin((a0 + a1) / 2) * 9, 34 + Math.cos(a1) * 26, 86 + Math.sin(a1) * 9); c.closePath(); c.fill(); }
      c.fillStyle = '#2E86C1'; c.fillRect(42, 110, 14, 3); c.fillRect(54, 103, 3, 9); c.strokeStyle = '#DADADA'; c.lineWidth = .8; c.beginPath(); c.moveTo(43, 113); c.lineTo(42, 118); c.moveTo(55, 113); c.lineTo(56, 118); c.stroke();
      // isopor e coco
      c.fillStyle = '#FFFFFF'; c.fillRect(262, 108, 16, 10); c.fillStyle = '#2E86C1'; c.fillRect(262, 108, 16, 3); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(263, 118, 16, 2);
      c.fillStyle = '#5F8F2F'; c.beginPath(); c.arc(250, 116, 4, 0, 7); c.fill(); c.strokeStyle = '#E63946'; c.lineWidth = .7; c.beginPath(); c.moveTo(250, 112); c.lineTo(253, 106); c.stroke();
      // linha imaginária de quadra (pegadas)
      c.fillStyle = 'rgba(150,110,60,.16)'; for (let i = 0; i < 9; i++) { const y = 92 + i * 9, x = 150 + Math.sin(i * 1.7) * 30; c.beginPath(); c.ellipse(x, y, 1.6, 1, 0, 0, 7); c.fill(); }
    };
    const raquete = (x, y, s, ang, cor) => { c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s); c.fillStyle = '#6B4423'; c.fillRect(-.9, 0, 1.8, 6); c.fillStyle = cor; c.beginPath(); c.ellipse(0, -4, 4, 5, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .5; c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-1.3, -5.5, 1.3, 2, -.4, 0, 7); c.fill(); c.restore(); };
    const boneco = (x, y, s, o, ts, andando) => { c.save(); c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x, y, 4.2 * s, 1.4 * s, 0, 0, 7); c.fill(); c.translate(x, y); c.scale(s, s); desenharBonecoHD(c, 0, 0, o, ts, { walk: andando }); c.restore(); };
    const draw = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; const ts = now / 1000;
      hdReset(c); cena(now, ts);
      // os dois andam até onde a bola vai
      const vP = parX - dPar, vV = voceX - dVoce; dPar += vP * Math.min(1, dt * 5); dVoce += vV * Math.min(1, dt * 6);
      swingV = Math.max(0, swingV - dt * 5); swingP = Math.max(0, swingP - dt * 5);
      const PY = 92, VY = 172, SP = 2.1, SV = 3.4; // perspectiva: o parceiro lá no fundo, você aqui na frente
      let bola = null;
      if (!fim) {
        let k = Math.max(0, (now - t0) / durAtual());
        if(vindo&&timingAt(k).late)acabar('Deixou cair! 😬');
        if (!vindo && k >= 1) { vindo = true; t0 = now; voceX = 70 + Math.random() * 160; k = 0; swingP = 1; som('oi'); }
        k = Math.min(1, k);
        const a = vindo ? { x: dPar + 9, y: PY - 14 } : { x: dVoce + 14, y: VY - 22 }, b = vindo ? { x: voceX + 14, y: VY - 22 } : { x: parX + 9, y: PY - 14 };
        const ex = vindo ? k : k, bx = a.x + (b.x - a.x) * ex, chao = a.y + (b.y - a.y) * ex, h = Math.sin(ex * Math.PI) * (alta && vindo ? 64 : 24), esc = 1.6 + (chao - 70) / 100 * 2.2;
        bola = { x: bx, y: chao - h, sy: chao + 14 * (esc / 3), r: esc, chao };
      }
      // parceiro (fundo)
      boneco(dPar, PY, SP, par, ts, Math.abs(vP) > 2); raquete(dPar + 8, PY - 12, SP * .55, -.5 - swingP * 1.2, '#2E86C1');
      // bola atrás de você se ainda estiver longe
      const desenhaBola = () => { if (!bola) return; c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(bola.x, bola.sy, bola.r * 1.3, bola.r * .45, 0, 0, 7); c.fill();
        rastro.push({ x: bola.x, y: bola.y }); if (rastro.length > 7) rastro.shift(); rastro.forEach((q, i) => { c.fillStyle = `rgba(255,209,102,${(i / rastro.length) * .35})`; c.beginPath(); c.arc(q.x, q.y, bola.r * (i / rastro.length) * .8, 0, 7); c.fill(); });
        const bg = c.createRadialGradient(bola.x - bola.r * .4, bola.y - bola.r * .4, .2, bola.x, bola.y, bola.r); bg.addColorStop(0, '#FFF4C2'); bg.addColorStop(.5, '#FFD166'); bg.addColorStop(1, '#E8A33D'); c.fillStyle = bg; c.beginPath(); c.arc(bola.x, bola.y, bola.r, 0, 7); c.fill(); };
      if (bola && bola.chao < VY - 30) desenhaBola();
      // anel de ritmo no seu pé
      if (!fim && vindo) { const kk = (now - t0) / durAtual(); if (kk > .45) { const prox = Math.max(0, .97 - kk), r = 6 + prox * 40, perfJa = Math.abs(kk - .97) < .07, ok = kk > .72;
        c.lineWidth = perfJa ? 2.4 : 1.4; c.strokeStyle = perfJa ? '#FFD166' : ok ? 'rgba(39,174,96,.95)' : 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(voceX + 14, VY - 2, r * 1.6, r * .55, 0, 0, 7); c.stroke();
        c.strokeStyle = 'rgba(255,209,102,.55)'; c.lineWidth = 1; c.beginPath(); c.ellipse(voceX + 14, VY - 2, 9.6, 3.3, 0, 0, 7); c.stroke(); } }
      // você (frente)
      boneco(dVoce, VY, SV, eu, ts, Math.abs(vV) > 2); raquete(dVoce + 13, VY - 20, SV * .6, -.3 - swingV * 1.6, '#E63946');
      if (bola && bola.chao >= VY - 30) desenhaBola();
      if (alta && vindo && !fim && (now - t0) / durAtual() < .35) { c.save(); c.font = 'bold 11px Montserrat,system-ui,sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#0B1730'; c.strokeText('⚠ BOLA ALTA!', 150, 104); c.fillStyle = '#FF5A5F'; c.fillText('⚠ BOLA ALTA!', 150, 104); c.restore(); }
      if (flash > 0) { c.fillStyle = `rgba(255,236,150,${flash * .25})`; c.fillRect(0, 0, 300, 190); flash = Math.max(0, flash - dt * 3); }
      if (aviso && now - aviso.t < 750) { const e = (now - aviso.t) / 750, sc = e < .15 ? .6 + e / .15 * .6 : 1.2 - (e - .15) * .25; c.save(); c.translate(150, 126 - e * 22); c.scale(sc, sc); c.globalAlpha = Math.min(1, 1.6 - e * 1.6); c.font = 'bold 15px Montserrat,system-ui,sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#0B1730'; c.strokeText(aviso.txt, 0, 0); c.fillStyle = aviso.cor; c.fillText(aviso.txt, 0, 0); c.restore(); }
      // placar
      c.save(); c.fillStyle = 'rgba(11,23,48,.72)'; c.beginPath(); c.roundRect ? c.roundRect(6, 150, 70, 34, 6) : c.rect(6, 150, 70, 34); c.fill();
      c.fillStyle = '#FFD166'; c.font = 'bold 18px Montserrat,system-ui,sans-serif'; c.textAlign = 'left'; c.fillText(String(pontos), 13, 171); c.fillStyle = '#B8E0D2'; c.font = '700 8px Montserrat,system-ui,sans-serif'; c.fillText(recorde ? `recorde ${recorde}` : `${hits} rebatidas`, 13, 180);
      if (combo > 1) { c.fillStyle = 'rgba(230,57,70,.85)'; c.beginPath(); c.roundRect ? c.roundRect(236, 150, 58, 34, 6) : c.rect(236, 150, 58, 34); c.fill(); c.fillStyle = '#FFFFFF'; c.font = 'bold 16px Montserrat,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(`🔥x${combo}`, 265, 172); }
      c.restore();
      hdReset(c); particulas(ui.P, dt);
      ui.frame(draw);
    };
    ui.frame(draw);
  });
}

// ================= SURF na Guaibura: pule as pedras, pegue conchas =================
export function surf(som = () => {}, { look = null, recorde = 0, replay, evento = false } = {}) {
  return new Promise(resolve => {
    const ui = overlay('🏄 Surf na Guaibura', 'PULAR', { ready: true });
    const c = hd(ui), eu = look || LOOK_PADRAO;
    let y = 0, vy = 0, noAr = false, vel = 110, dist = 0, conchas = 0, obs = [], prox = 1.2, fim = false, last = gameNow(), t0 = gameNow(), quedaT = 0, tilt = 0;
    const spray = [], pop = [];
    let mode = evento ? 'alta' : 'normal', saltoEm = -Infinity;
    if (replay) ui.choose('Linha da onda', [['normal','Clássica'],['baixa','Baixa · treino'],['alta','Alta · manobras']], value => {
      mode = value;
      ui.msg(value==='baixa'?'Onda mais calma. Complete 180 m praticando o salto.':value==='alta'?'Onda rápida. Salte sobre boias e colha conchas que valem 8 pontos.':'Pule pedras e boias. Conchas no ar valem 5 pontos.');
    });
    const pts = () => Math.round(dist / 10) + conchas * (mode === 'alta' ? 8 : 5);
    const onda = (x, t) => 120 + Math.sin(x * 0.04 + t * 3) * 6;
    ui.msg('Pule pedras e boias quando chegarem perto da prancha. Conchas no ar valem 5 pontos.');
    const sair=onceResult(complete=>{fim=true;off();ui.close();resolve(complete ? { pontos: pts(), conchas } : null);});
    const bater = (won = false) => {
      fim = true; quedaT = gameNow();
      som(won ? 'missao' : 'batida'); vib(won ? 45 : 150); estoura(70, 112 - y, '#FFFFFF', 12);
      const hint = won ? 'Você completou a linha baixa!' : quedaT-saltoEm < 200 ? 'O salto começou tarde. Tente quando faltar uma prancha.' : quedaT-saltoEm < 1150 ? 'Você aterrissou cedo. Tente pular um pouco mais tarde.' : 'Pule quando o obstáculo estiver a uma prancha de distância.';
      ui.msg(`${hint} <b>${pts()}</b> pontos · ${Math.round(dist/10)} m · ${conchas} conchas.${fimMsg(pts(), recorde)}`);
      ui.result(()=>sair(true),replay);
    };
    ui.el.querySelector('.mgx').onclick = () => sair(fim);
    const off = entrada(ui, { toque: () => { if (fim) return; if (!noAr) { vy = 230; noAr = true; saltoEm = gameNow(); som('oi'); vib(10); for (let i = 0; i < 8; i++) spray.push({ x: 66 + Math.random() * 14, y: 122, vx: -30 - Math.random() * 50, vy: -40 - Math.random() * 60, t: .5 }); } } });
    const draw = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { P } = ui, t = (now - t0) / 1000;
      if (!fim) {
        vel = mode === 'baixa' ? Math.min(136,surfSpeed(vel,dt)) : surfSpeed(vel,dt*(mode==='alta'?1.65:1));
        dist += vel*dt; prox -= dt;
        if (mode === 'baixa' && dist >= 1800) bater(true);
        if (prox <= 0) { const tipo = Math.random() < 0.28 ? 'concha' : Math.random() < 0.5 ? 'pedra' : 'boia'; obs.push({ x: 320, tipo, y: tipo === 'concha' ? 40 + Math.random() * 30 : 0, s: .85 + Math.random() * .35 }); prox = Math.max(.95, (mode==='baixa'?2:mode==='alta'?1.35:1.6)-t*.012)*(0.88+Math.random()*.45); }
        vy -= 620 * dt; y += vy * dt; if (y <= 0) { y = 0; vy = 0; noAr = false; }
      }
      hdReset(c); ceu(c, 80, t);
      // costão da Guaibura ao fundo (anda devagar: paralaxe)
      const px = -((dist * 0.05) % 300);
      for (const o of [0, 300]) { const b = px + o; c.fillStyle = '#477A60'; c.beginPath(); c.moveTo(b - 10, 80); c.quadraticCurveTo(b + 30, 52, b + 80, 62); c.quadraticCurveTo(b + 120, 70, b + 150, 80); c.fill();
        c.fillStyle = '#6F6878'; c.beginPath(); c.moveTo(b + 150, 80); c.lineTo(b + 162, 68); c.lineTo(b + 176, 72); c.lineTo(b + 186, 80); c.fill(); c.fillStyle = '#5A8C70'; c.beginPath(); c.moveTo(b + 210, 80); c.quadraticCurveTo(b + 240, 64, b + 280, 80); c.fill(); }
      let g = c.createLinearGradient(0, 78, 0, 120); g.addColorStop(0, '#2A86BE'); g.addColorStop(1, '#3BB8C8'); c.fillStyle = g; c.fillRect(0, 78, 300, 48);
      c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = .7; for (let i = 0; i < 4; i++) { const yy = 84 + i * 8; c.beginPath(); for (let x = 0; x <= 300; x += 6) c.lineTo(x, yy + Math.sin(x / 13 + t * (1.4 + i * .3) + i) * 1.1); c.stroke(); }
      // a onda que você surfa
      c.beginPath(); c.moveTo(0, 190); for (let x = 0; x <= 300; x += 3) c.lineTo(x, onda(x, t)); c.lineTo(300, 190); c.closePath();
      g = c.createLinearGradient(0, 110, 0, 190); g.addColorStop(0, '#46D0D4'); g.addColorStop(.35, '#1B8EAA'); g.addColorStop(1, '#0A4466'); c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.8; c.beginPath(); for (let x = 0; x <= 300; x += 3) c.lineTo(x, onda(x, t) + .4); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = .8; c.beginPath(); for (let x = 0; x <= 300; x += 3) c.lineTo(x, onda(x, t) + 6 + Math.sin(x / 7 + t * 4)); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 22; i++) { const sx = ((i * 53 - dist * .7) % 300 + 300) % 300, syy = 134 + (i * 29) % 52; c.fillRect(sx, syy, 4 + (i % 3) * 2, .7); }
      // o tubo quebrando atrás de você
      const lip = 66 + Math.sin(t * 2) * 3;
      c.beginPath(); c.moveTo(0, 190); c.lineTo(0, lip); c.bezierCurveTo(18, lip - 7, 40, lip + 2, 46, lip + 15); c.quadraticCurveTo(36, lip + 11, 31, lip + 21); c.quadraticCurveTo(36, 104, 52, onda(52, t)); c.lineTo(52, 190); c.closePath();
      g = c.createLinearGradient(0, 0, 52, 0); g.addColorStop(0, '#0B5578'); g.addColorStop(1, '#2AAFC3'); c.fillStyle = g; c.fill();
      c.strokeStyle = '#FFFFFF'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, lip + 1); c.bezierCurveTo(18, lip - 6, 40, lip + 3, 46, lip + 15); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 12; i++) { const k = ((t * 1.6 + i * .37) % 1), sx = 34 + (i * 7) % 16 + k * 6, syy = lip + 16 + k * 40; c.globalAlpha = 1 - k; c.beginPath(); c.arc(sx, syy, 1.2 + (i % 3) * .4, 0, 7); c.fill(); } c.globalAlpha = 1;
      // obstáculos e conchas
      for (const o of obs) {
        if (!fim) o.x -= vel * dt;
        const base = onda(o.x, t) + 2;
        if (o.tipo === 'pedra') { c.save(); c.translate(o.x, base); c.scale(o.s, o.s); g = c.createLinearGradient(0, -12, 0, 4); g.addColorStop(0, '#A29DAA'); g.addColorStop(1, '#4A4652'); c.fillStyle = g;
          c.beginPath(); c.moveTo(-11, 4); c.lineTo(-9, -5); c.lineTo(-4, -11); c.lineTo(3, -10); c.lineTo(9, -4); c.lineTo(11, 4); c.closePath(); c.fill();
          c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(-8, -5); c.lineTo(-4, -10); c.lineTo(0, -9); c.lineTo(-5, -4); c.fill();
          c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(0, 3.5, 13, 2.6, 0, 0, Math.PI); c.stroke(); c.restore(); }
        if (o.tipo === 'boia') { const cy = base - 6 + Math.sin(t * 4 + o.x * .1) * 1.4; c.save(); c.beginPath(); c.arc(o.x, cy, 6, 0, 7); c.clip();
          g = c.createRadialGradient(o.x - 2, cy - 2, .5, o.x, cy, 6); g.addColorStop(0, '#FF9A9E'); g.addColorStop(.5, '#E63946'); g.addColorStop(1, '#8E1B26'); c.fillStyle = g; c.fillRect(o.x - 6, cy - 6, 12, 12);
          c.fillStyle = '#FFFFFF'; c.fillRect(o.x - 6, cy - 1.2, 12, 2.4); c.restore(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(o.x - 2.2, cy - 2.6, 1.4, .9, -.5, 0, 7); c.fill();
          c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .9; c.beginPath(); c.ellipse(o.x, base + 1, 9, 1.8, 0, 0, Math.PI); c.stroke(); }
        if (o.tipo === 'concha' && !o.pego) { const cy = base - o.y + Math.sin(t * 5 + o.x) * 1.5;
          c.save(); c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(o.x, cy, 1, o.x, cy, 11); g.addColorStop(0, 'rgba(255,220,140,.6)'); g.addColorStop(1, 'rgba(255,220,140,0)'); c.fillStyle = g; c.fillRect(o.x - 11, cy - 11, 22, 22); c.restore();
          g = c.createLinearGradient(0, cy - 5, 0, cy + 4); g.addColorStop(0, '#FFE8E0'); g.addColorStop(1, '#F08A8A'); c.fillStyle = g; c.beginPath(); c.moveTo(o.x, cy + 4); c.arc(o.x, cy + 4, 7, Math.PI * 1.15, Math.PI * 1.85); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(160,60,70,.55)'; c.lineWidth = .5; for (let i = 1; i < 5; i++) { const a = Math.PI * (1.15 + i * .14); c.beginPath(); c.moveTo(o.x, cy + 4); c.lineTo(o.x + Math.cos(a) * 6.5, cy + 4 + Math.sin(a) * 6.5); c.stroke(); } }
        const sy = 112 - y;
        if (!fim && Math.abs(o.x - 70) < 9) {
          if (o.tipo === 'concha' && !o.pego && Math.abs((base - o.y) - sy) < 16) { o.pego = true; conchas++; som('concha'); vib(15); estoura(70, sy, '#F7B2AD', 8); pop.push({ x: 74, y: sy - 18, txt: '+5 🐚', t: now, cor: '#FFD1DC' }); }
          if ((o.tipo === 'pedra' || o.tipo === 'boia') && y < 9) bater();
        }
      }
      obs = obs.filter(o => o.x > -20);
      // spray da prancha
      if (!fim && !noAr && Math.random() < dt * 30) spray.push({ x: 58, y: 121 + Math.sin(t * 3) * 2, vx: -40 - Math.random() * 40, vy: -20 - Math.random() * 40, t: .45 });
      c.fillStyle = 'rgba(255,255,255,.9)'; for (const s of spray) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 200 * dt; s.t -= dt; if (s.t > 0) { c.globalAlpha = Math.min(1, s.t * 2.5); c.beginPath(); c.arc(s.x, s.y, 1.1, 0, 7); c.fill(); } } c.globalAlpha = 1;
      for (let i = spray.length - 1; i >= 0; i--) if (spray[i].t <= 0) spray.splice(i, 1);
      // você na prancha
      const sy = 112 - y + (fim ? 0 : Math.sin(t * 3) * 2);
      tilt += ((noAr ? Math.max(-.35, Math.min(.35, -vy * .0016)) : Math.sin(t * 3) * .07) - tilt) * Math.min(1, dt * 10);
      const kq = fim ? Math.min(1, (now - quedaT) / 900) : 0;
      c.save(); c.translate(71, sy + 9 + kq * kq * 30); c.rotate(tilt + kq * 2.4); c.globalAlpha = 1 - kq * .8;
      g = c.createLinearGradient(0, -2, 0, 3); g.addColorStop(0, '#FFE6A0'); g.addColorStop(1, '#F0A830'); c.fillStyle = g; c.beginPath(); c.ellipse(0, .5, 15, 2.4, 0, 0, 7); c.fill();
      c.strokeStyle = '#E63946'; c.lineWidth = .8; c.beginPath(); c.moveTo(-13, .5); c.lineTo(13, .5); c.stroke(); c.fillStyle = '#0B1730'; c.beginPath(); c.moveTo(-10, 2.5); c.lineTo(-7, 2.5); c.lineTo(-9.5, 5); c.fill();
      if (!fim) { c.save(); c.scale(2.5, 2.5); desenharBonecoHD(c, 0, -.4, eu, t, {}); c.restore(); }
      c.restore();
      if (fim && kq < 1) { c.strokeStyle = `rgba(255,255,255,${1 - kq})`; c.lineWidth = 1.2; c.beginPath(); c.ellipse(71, 124, 8 + kq * 26, 2 + kq * 5, 0, 0, 7); c.stroke(); }
      pops(c, pop, now);
      // placar
      placar(c, pts(), recorde ? `recorde ${recorde}` : `${Math.round(dist / 10)} m`);
      caixa(c, 226, 6, 68, 32, 6, 'rgba(11,23,48,.72)'); rotulo(c, `🐚 ${conchas}`, 260, 21, '#FFD1DC', 12); c.save(); c.font = '700 8px Montserrat,system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#B8E0D2'; c.fillText(`onda ${(vel / 110).toFixed(1)}x`, 260, 33); c.restore();
      if (!fim && t < 3.2 && Math.sin(t * 6) > -.3) rotulo(c, 'TOQUE = PULAR', 170, 62, '#FFFFFF', 12);
      particulas(P, dt);
      ui.frame(draw);
    };
    ui.frame(draw);
  });
}

// ================= CAÇA AOS CARANGUEJOS na Areia Preta (25 s) =================
export function caranguejos(som = () => {}, { recorde = 0, replay } = {}) {
  return new Promise(resolve => {
    const ui = overlay('🦀 Caça aos caranguejos', 'TOQUE NOS CARANGUEJOS', { ready: true });
    const c = hd(ui);
    const tocas = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) tocas.push({ x: 45 + i * 70, y: 66 + j * 44, ate: 0, de: 0, ouro: false, pego: 0 });
    let pontos = 0, erros = 0, combo = 0, fim = false, t0 = gameNow(), last = t0, prox = 0;
    const pop = [], furos = [];
    const DUR = 25;
    ui.msg('Toque nos caranguejos antes que eles se escondam. O <b style="color:#B8860B">dourado</b> vale 5! A cada 5 sem errar: <b>+3</b>.');
    const sair=onceResult(complete=>{fim=true;off();ui.close();resolve(complete ? { pontos } : null);});
    ui.el.querySelector('.mgx').onclick = () => sair(fim);
    const off = entrada(ui, { toque: p => {
      if (fim || !p) return; const now = gameNow();
      const tc=nearestTarget(tocas,p,31,t=>t.ate>now&&t.de<=now);
      if (tc) { const v = tc.ouro ? 5 : 1; pontos += v; combo++; tc.ate = 0; tc.pego = now; tc.foiOuro = tc.ouro; som(tc.ouro ? 'missao' : 'concha'); vib(tc.ouro ? 40 : 15); estoura(tc.x, tc.y, tc.ouro ? '#FFD166' : '#E63946', tc.ouro ? 14 : 7);
        pop.push({ x: tc.x, y: tc.y - 14, txt: '+' + v, t: now, cor: tc.ouro ? '#FFD166' : '#FFFFFF', tam: tc.ouro ? 13 : 10 });
        if (combo % 5 === 0) { pontos += 3; pop.push({ x: 150, y: 60, txt: `COMBO x${combo}  +3`, t: now, cor: '#7CF29A', tam: 13 }); } }
      else { erros++; combo = 0; som('erro'); furos.push({ x: p.x, y: p.y, t: now }); }
    } });
    const caranguejo = (ouro, now, fug) => {
      const c1 = ouro ? '#FFE08A' : '#F0605F', c2 = ouro ? '#B8860B' : '#A3222E', pe = Math.sin(now / 55), ab = (Math.sin(now / 110) + 1) * .35;
      if (ouro) { c.save(); c.globalCompositeOperation = 'lighter'; const gg = c.createRadialGradient(0, 0, 1, 0, 0, 18); gg.addColorStop(0, 'rgba(255,220,120,.55)'); gg.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = gg; c.fillRect(-18, -18, 36, 36); c.restore(); }
      c.strokeStyle = c2; c.lineWidth = 1.2; c.lineCap = 'round';
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const yy = -1 + i * 2.4, w = (i % 2 ? pe : -pe) * 1.2; c.beginPath(); c.moveTo(s * 6, yy); c.quadraticCurveTo(s * 10, yy - 2 + w, s * 12.5, yy + 2.5 + w); c.stroke(); }
      for (const s of [-1, 1]) { c.strokeStyle = c2; c.lineWidth = 1.6; c.beginPath(); c.moveTo(s * 5, -3); c.quadraticCurveTo(s * 9, -6, s * 10.5, -8.5); c.stroke();
        c.save(); c.translate(s * 11, -10); c.rotate(s * (fug ? .6 : .2)); c.fillStyle = c1; c.beginPath(); c.ellipse(0, 0, 3.4, 2.6, 0, 0, 7); c.fill();
        c.fillStyle = c2; c.beginPath(); c.moveTo(s * -.5, -1.5); c.lineTo(s * 3.6, -2.8 - ab * 2); c.lineTo(s * 3.4, -.2); c.fill(); c.restore(); }
      const gb = c.createRadialGradient(-2, -3, 1, 0, 0, 10); gb.addColorStop(0, '#FFFFFF'); gb.addColorStop(.15, c1); gb.addColorStop(1, c2); c.fillStyle = gb; c.beginPath(); c.ellipse(0, 0, 8.5, 5.6, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(0, 3, 7, 2, 0, 0, Math.PI); c.fill();
      for (const s of [-1, 1]) { c.strokeStyle = c2; c.lineWidth = .9; c.beginPath(); c.moveTo(s * 2.6, -4.5); c.lineTo(s * 3.2, -8.5); c.stroke(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(s * 3.2, -9, 1.7, 0, 7); c.fill(); c.fillStyle = '#10141A'; c.beginPath(); c.arc(s * 3.2 + (fug ? s * .5 : 0), -9.2, .85, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(40,10,10,.5)'; c.lineWidth = .6; c.beginPath(); c.arc(0, -1.5, 2.6, .3, Math.PI - .3); c.stroke();
    };
    const draw = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { P } = ui, t = (now - t0) / 1000, resta = Math.max(0, DUR - t);
      if (!fim) { prox -= dt; if (prox <= 0) { const livres = tocas.filter(x => x.ate < now); const tc = livres[Math.floor(Math.random() * livres.length)]; if (tc) { tc.de = now + 255; tc.ate = tc.de + (900 - Math.min(450, t * 18)) + Math.random() * 300; tc.ouro = Math.random() < 0.08; } prox = Math.max(0.25, 0.75 - t * 0.018); } }
      hdReset(c);
      // areia preta (monazítica) com o mar lá em cima
      let g = c.createLinearGradient(0, 0, 0, 30); g.addColorStop(0, '#1E7FB8'); g.addColorStop(1, '#3FC1C9'); c.fillStyle = g; c.fillRect(0, 0, 300, 30);
      const esp = 26 + Math.sin(t * 1.3) * 2;
      g = c.createLinearGradient(0, esp, 0, 190); g.addColorStop(0, '#24212A'); g.addColorStop(.1, '#35313A'); g.addColorStop(1, '#46414B'); c.fillStyle = g; c.fillRect(0, esp, 300, 190 - esp);
      c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(0, esp - 2); for (let x = 0; x <= 300; x += 5) c.lineTo(x, esp + Math.sin(x / 9 + t * 2) * 1.3); c.lineTo(300, esp - 3); c.fill();
      for (let i = 0; i < (ui.light ? 16 : 48); i++) { const x = (i * 47) % 300, yy = 36 + (i * 29) % 152, a = Math.max(0, Math.sin(t * 2.2 + i * 1.3)); if (a < .2) continue; c.fillStyle = i % 3 ? `rgba(232,226,208,${a * .5})` : `rgba(156,246,200,${a * .8})`; c.beginPath(); c.arc(x, yy, .5 + a * .4, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(120,112,128,.45)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse((i * 83) % 300, 40 + (i * 61) % 145, 1.6 + i % 3, 1 + (i % 2) * .6, 0, 0, 7); c.fill(); }
      for (const tc of tocas) {
        c.fillStyle = '#524C58'; c.beginPath(); c.ellipse(tc.x, tc.y + 7, 17, 6, 0, 0, 7); c.fill();
        g = c.createRadialGradient(tc.x, tc.y + 6, 1, tc.x, tc.y + 6, 12); g.addColorStop(0, '#050407'); g.addColorStop(1, '#1A171E'); c.fillStyle = g; c.beginPath(); c.ellipse(tc.x, tc.y + 6, 12, 4.2, 0, 0, 7); c.fill();
        if (tc.ate > now && tc.de > now) {
          c.fillStyle = '#e0cfaa';
          c.fillRect(tc.x - 10, tc.y - 2, 2, 2);
          c.fillRect(tc.x - 5, tc.y, 2, 2);
        }
        if (tc.ate > now && tc.de <= now) { const h = Math.min(1, (now - tc.de) / 120, (tc.ate - now) / 140), fug = tc.ate - now < 220;
          c.save(); c.beginPath(); c.rect(tc.x - 34, tc.y - 40, 68, 46); c.ellipse(tc.x, tc.y + 6, 12, 4.2, 0, 0, Math.PI); c.clip(); c.translate(tc.x, tc.y + 1 + (1 - h) * 16); caranguejo(tc.ouro, now, fug); c.restore(); }
        c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = .7; c.beginPath(); c.ellipse(tc.x, tc.y + 6.4, 12, 4.2, 0, .1, Math.PI - .1); c.stroke();
      }
      for (const f of furos) { const e = (now - f.t) / 350; if (e > 1) continue; c.strokeStyle = `rgba(200,190,170,${1 - e})`; c.lineWidth = 1; c.beginPath(); c.ellipse(f.x, f.y, 3 + e * 10, (3 + e * 10) * .5, 0, 0, 7); c.stroke(); }
      while (furos.length && now - furos[0].t > 350) furos.shift();
      pops(c, pop, now);
      if (!fim && resta <= 0) { fim = true; som('missao'); ui.msg(`⏱️ Acabou! <b>${pontos}</b> pontos (${erros} toques no vazio).${fimMsg(pontos, recorde)}`); ui.result(()=>sair(true),replay); }
      placar(c, pontos, recorde ? `recorde ${recorde}` : `${erros} erros`);
      caixa(c, 90, 12, 150, 9, 4.5, 'rgba(11,23,48,.8)'); caixa(c, 92, 14, Math.max(4, 146 * resta / DUR), 5, 2.5, resta < 5 ? '#E63946' : resta < 10 ? '#FFD166' : '#27AE60');
      rotulo(c, `${Math.ceil(resta)}s`, 290, 21, resta < 5 ? '#FF5A5F' : '#FFFFFF', 12, 'right');
      if (combo >= 2) rotulo(c, `🔥 ${combo}`, 165, 34, '#FFD166', 10);
      particulas(P, dt);
      ui.frame(draw);
    };
    ui.frame(draw);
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
    const ui = overlay('🎡 Roleta da sorte', 'GIRAR!', { pause: true });
    const c = hd(ui);
    const tot = PESOS_ROLETA.reduce((a, b) => a + b, 0); let r = Math.random() * tot, alvo = 0; for (let i = 0; i < PESOS_ROLETA.length; i++) { if ((r -= PESOS_ROLETA[i]) < 0) { alvo = i; break; } }
    const N = PREMIOS_ROLETA.length, fatia = Math.PI * 2 / N, CX = 150, CY = 99, R = 72;
    let girando = false, ang = 0, t0 = 0, fim = false, tique = 0, fimT = 0, last = gameNow();
    const confete = [];
    const final = Math.PI * 2 * 6 + (Math.PI * 1.5 - (alvo + 0.5) * fatia);
    ui.msg('Um giro grátis por dia. Boa sorte!');
    const finish=onceResult(v=>{off();ui.close();resolve(v);});
    ui.el.querySelector('.mgx').onclick = () => { finish(girando ? PREMIOS_ROLETA[alvo] : null); };
    const off = entrada(ui, { toque: () => { if (girando) return; girando = true; t0 = gameNow(); som('motor'); ui.el.querySelector('.mgbtn').style.visibility = 'hidden'; } });
    const clarear = (hex, f) => { const n = parseInt(hex.slice(1), 16), m = v => Math.round(v + (255 - v) * f); return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`; };
    const draw = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; const ts = now / 1000;
      if (girando && !fim) { const k = Math.min(1, (now - t0) / 3800), e = 1 - Math.pow(1 - k, 3), antes = ang; ang = final * e;
        if (Math.floor(antes / fatia) !== Math.floor(ang / fatia)) { som('oi'); vib(5); tique = 1; }
        if (k >= 1) { fim = true; fimT = now; som('missao'); vib([50, 40, 120]); estoura(CX, CY, '#FFD166', 24); for (let i = 0; i < (ui.light ? 0 : 24); i++) confete.push({ x: CX, y: CY, vx: (Math.random() - .5) * 260, vy: -60 - Math.random() * 160, a: Math.random() * 6, va: (Math.random() - .5) * 14, cor: PREMIOS_ROLETA[i % N].cor, t: 2.4 });
          ui.msg(`🎉 Você ganhou <b>${PREMIOS_ROLETA[alvo].n}</b>! Volte amanhã pra girar de novo.`); ui.result(()=>finish(PREMIOS_ROLETA[alvo])); } }
      tique = Math.max(0, tique - dt * 9);
      hdReset(c);
      let g = c.createRadialGradient(CX, CY, 10, CX, CY, 190); g.addColorStop(0, '#24508C'); g.addColorStop(1, '#0A1530'); c.fillStyle = g; c.fillRect(0, 0, 300, 190);
      c.save(); c.translate(CX, CY); c.rotate(ts * .15); c.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-14, -200); c.lineTo(14, -200); c.fill(); } c.restore();
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(CX, CY + R + 9, R * .8, 5, 0, 0, 7); c.fill();
      // aro dourado com lâmpadas
      g = c.createLinearGradient(0, CY - R - 8, 0, CY + R + 8); g.addColorStop(0, '#FFE9A8'); g.addColorStop(.5, '#D9A33A'); g.addColorStop(1, '#8F6420'); c.fillStyle = g; c.beginPath(); c.arc(CX, CY, R + 8, 0, 7); c.fill();
      c.fillStyle = '#5B3E12'; c.beginPath(); c.arc(CX, CY, R + 1.2, 0, 7); c.fill();
      for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, on = fim ? Math.sin(ts * 12) > 0 : girando ? (i + Math.floor(ts * 14)) % 3 === 0 : (i + Math.floor(ts * 3)) % 2 === 0;
        const bx = CX + Math.cos(a) * (R + 4.6), byy = CY + Math.sin(a) * (R + 4.6); if (on) { c.save(); c.globalCompositeOperation = 'lighter'; const lg = c.createRadialGradient(bx, byy, .3, bx, byy, 5); lg.addColorStop(0, 'rgba(255,240,190,.9)'); lg.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = lg; c.fillRect(bx - 5, byy - 5, 10, 10); c.restore(); }
        c.fillStyle = on ? '#FFF6D0' : '#9C7A3A'; c.beginPath(); c.arc(bx, byy, 1.7, 0, 7); c.fill(); }
      // fatias
      c.save(); c.translate(CX, CY); c.rotate(ang);
      for (let i = 0; i < N; i++) { const p = PREMIOS_ROLETA[i]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, i * fatia, (i + 1) * fatia); c.closePath();
        g = c.createRadialGradient(0, 0, 8, 0, 0, R); g.addColorStop(0, clarear(p.cor, .45)); g.addColorStop(1, p.cor); c.fillStyle = g; c.fill();
        if (fim && i === alvo && Math.sin((now - fimT) / 90) > 0) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(); }
        c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i * fatia) * R, Math.sin(i * fatia) * R); c.stroke();
        c.save(); c.rotate((i + 0.5) * fatia); const vira = Math.cos(ang + (i + 0.5) * fatia) < -0.05; if (vira) c.rotate(Math.PI); rotulo(c, p.lbl || p.n.replace('!', ''), vira ? -(R - 6) : R - 6, 3.5, '#FFFFFF', 9, vira ? 'left' : 'right', 'rgba(11,23,48,.85)'); c.restore(); }
      c.restore();
      // centro
      g = c.createRadialGradient(CX - 3, CY - 3, 1, CX, CY, 14); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#C9D1DC'); c.fillStyle = g; c.beginPath(); c.arc(CX, CY, 13, 0, 7); c.fill();
      c.strokeStyle = '#D9A33A'; c.lineWidth = 2; c.stroke(); rotulo(c, 'GP', CX, CY + 4, '#FFD166', 11);
      // ponteiro (bate em cada pino)
      c.save(); c.translate(CX, 12); c.rotate(-tique * .45); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.moveTo(-7, 1); c.lineTo(9, 1); c.lineTo(1, 19); c.fill();
      g = c.createLinearGradient(-8, 0, 8, 0); g.addColorStop(0, '#FF7A80'); g.addColorStop(1, '#B3202C'); c.fillStyle = g; c.beginPath(); c.moveTo(-8, -1); c.lineTo(8, -1); c.lineTo(0, 17); c.closePath(); c.fill();
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(0, 2, 2.2, 0, 7); c.fill(); c.restore();
      // confete
      for (const f of confete) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 220 * dt; f.vx *= .99; f.a += f.va * dt; f.t -= dt; if (f.t <= 0) continue; c.save(); c.translate(f.x, f.y); c.rotate(f.a); c.globalAlpha = Math.min(1, f.t); c.fillStyle = f.cor; c.fillRect(-2, -1, 4, 2); c.restore(); }
      if (fim) { const e = Math.min(1, (now - fimT) / 300); c.save(); c.globalAlpha = e; c.translate(CX, CY + 30); c.scale(.7 + e * .3, .7 + e * .3); caixa(c, -64, -13, 128, 24, 8, 'rgba(11,23,48,.88)'); rotulo(c, PREMIOS_ROLETA[alvo].n, 0, 5, '#FFD166', 15); c.restore(); }
      particulas(ui.P, dt);
      ui.frame(draw);
    };
    ui.frame(draw);
  });
}
