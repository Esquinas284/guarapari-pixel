// Arte da Praça: cenário fixo (pintado uma vez), trio elétrico, luzes da festa e efeitos.
import { PW, PH, FONTE } from './praca-regras.js';
import { pixelText } from './util.js';
const K = 4; // pixels do desenho por unidade da sala
const R = (c, x, y, w, h, cor) => { c.fillStyle = cor; c.fillRect(x, y, w, h); };
const texto = (c, t, x, y, cor, e = 1) => { c.save(); c.translate(x, y); c.scale(e, e); pixelText(c, t, 0, 0, cor); c.restore(); };
const sorte = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

function palmeira(c, x, y, e = 1) {
  c.save(); c.translate(x, y); c.scale(e, e);
  R(c, -5, -1, 12, 2.5, 'rgba(20,30,50,.25)');
  for (let i = 0; i < 24; i++) { const d = Math.sin(i / 24 * 1.5) * 4; R(c, -1.2 + d, -i - 1, 2.6, 1.2, i % 3 ? '#8B5E3C' : '#6E482D'); R(c, -1.2 + d, -i - 1, .6, 1.2, '#B07C4F'); }
  const tx = 4, ty = -25;
  for (const [dx, dy, n] of [[-13, 1, 14], [13, 2, 14], [-10, -6, 12], [10, -6, 12], [-8, 8, 12], [9, 9, 12], [0, -9, 10]]) for (let i = 0; i < n; i++) { const k = i / n, px = tx + dx * k, py = ty + dy * k + k * k * 5; R(c, px - 1.2, py - .6, 3, 2, '#1E6B45'); R(c, px - 1, py - 1, 2.4, 1, '#3FA85F'); if (i > 3 && i % 2) R(c, px, py + 1, .7, 2, '#1A5C3C'); }
  for (const [a, b] of [[-2, 1], [1, 2], [2.5, 0]]) { R(c, tx + a, ty + b, 2.2, 2.4, '#7A4B2A'); R(c, tx + a, ty + b, .8, .8, '#A8703F'); }
  c.restore();
}
export function pintarFundo(noite) {
  const cv = document.createElement('canvas'); cv.width = PW * K; cv.height = PH * K; const c = cv.getContext('2d'); c.scale(K, K);
  // céu, morro e mar
  const ceu = noite ? ['#101A44', '#1C2A63', '#34407F', '#5B4F91'] : ['#4FB3E8', '#74C6EE', '#9BD8F2', '#C6EAF4'];
  ceu.forEach((cor, i) => R(c, 0, i * 6, PW, 6, cor));
  if (noite) { for (let i = 0; i < 46; i++) R(c, sorte(i) * PW, sorte(i + 99) * 18, .5, .5, i % 4 ? '#B9C7F2' : '#FFFFFF'); R(c, 137, 5, 8, 8, '#FFF4C9'); R(c, 136, 6, 10, 6, '#FFF4C9'); R(c, 139, 7, 2, 2, '#E8D9A4'); R(c, 142, 9, 1.5, 1.5, '#E8D9A4'); }
  else { R(c, 136, 5, 9, 9, '#FFE27A'); R(c, 135, 6, 11, 7, '#FFE27A'); for (const [x, y, w] of [[14, 7, 18], [62, 4, 14], [98, 11, 20]]) { R(c, x, y, w, 3, '#FFFFFF'); R(c, x + 3, y - 1.5, w - 8, 2, '#FFFFFF'); R(c, x + 1, y + 2.4, w - 2, .8, '#DDEFF6'); } }
  for (let x = 0; x < 62; x++) { const h = 11 * Math.sin(Math.PI * Math.min(1, (x + 10) / 72)) + sorte(x) * .8; R(c, x, 24 - h, 1, h, noite ? '#16264A' : '#4E9A68'); R(c, x, 24 - h, 1, .8, noite ? '#223763' : '#79BD7F'); }
  for (let i = 0; i < 12; i++) { const x = 66 + i * 9.4, h = 5 + sorte(i + 3) * 9; R(c, x, 24 - h, 8, h, noite ? '#1B2852' : ['#E9E2D2', '#DCE6E8', '#F0D9C4'][i % 3]); for (let a = 0; a < 3; a++) for (let b = 0; b < h / 2.4 - 1; b++) R(c, x + 1 + a * 2.3, 25 - h + b * 2.4, 1.2, 1.1, noite ? (sorte(i * 31 + a * 7 + b) > .45 ? '#FFD98A' : '#2B3A6B') : '#7FA9BC'); }
  for (let y = 24; y < 44; y++) { const k = (y - 24) / 20; R(c, 0, y, PW, 1, noite ? (k < .4 ? '#1B3F72' : k < .75 ? '#1F5286' : '#2A6E9A') : (k < .4 ? '#1E88B8' : k < .75 ? '#2BA3C9' : '#4DC3D4')); }
  for (let i = 0; i < 90; i++) R(c, sorte(i + 7) * PW, 25 + sorte(i + 55) * 18, 2 + sorte(i) * 5, .5, noite ? 'rgba(150,190,240,.28)' : 'rgba(255,255,255,.4)');
  if (noite) for (let i = 0; i < 14; i++) R(c, 138 + sorte(i) * 5 - i * .1, 25 + i * 1.3, 3 + sorte(i + 5) * 5, .6, 'rgba(255,240,190,.5)');
  for (let x = 0; x < PW; x++) { const b = 43 + Math.sin(x * .16) * 1 + Math.sin(x * .05) * .8; R(c, x, b, 1, 1, '#F2FBFC'); R(c, x, b + 1, 1, 14, noite ? '#B79E7C' : '#F0DCAB'); R(c, x, b + 1, 1, 1.4, noite ? '#8F7B68' : '#D9BF8C'); }
  for (let i = 0; i < 80; i++) R(c, sorte(i + 200) * PW, 47 + sorte(i + 300) * 7, .7, .5, noite ? '#A28B6C' : '#DCC48F');
  for (const [x, a] of [[14, '#E63946'], [36, '#2EC4B6'], [142, '#FF8C42'], [164, '#6A4C93']]) { R(c, x - 5, 53, 11, 1, 'rgba(20,30,50,.2)'); R(c, x, 46, .8, 7.5, '#EDE6D6'); for (let i = 0; i < 5; i++) R(c, x - 5 + i * 2.2, 44.5 + Math.abs(i - 2) * .5, 2.2, 2.4, i % 2 ? '#FFFFFF' : a); }
  // mureta e calçadão de ondas (pedra portuguesa)
  R(c, 0, 55, PW, 3, noite ? '#8C93A8' : '#E7E2D6'); R(c, 0, 55, PW, .8, noite ? '#B5BBCC' : '#FFFFFF'); R(c, 0, 58, PW, .8, 'rgba(20,30,50,.35)');
  R(c, 0, 58.5, PW, PH, noite ? '#8D93AE' : '#E9E4D8');
  for (let y = 59; y < PH; y += 1) for (let x = 0; x < PW; x += 1) {
    const v = Math.sin(x * .16 + Math.sin(y * .12) * 2.2) * 3 + y, f = ((v % 13) + 13) % 13; let cor = null;
    if (f < 4.2) cor = noite ? '#4B5276' : '#5E6A78'; if (sorte(x * 3.1 + y * 57.7) > .8) cor = f < 4.2 ? (noite ? '#555D84' : '#6C7886') : (noite ? '#999FB9' : '#F3EFE5');
    if (cor) R(c, x, y, 1, 1, cor);
  }
  // roda da fonte, canteiros, quiosque e caixa d'água
  for (const [x, y] of [[4, 66], [172, 66], [4, 172], [172, 172]]) { R(c, x - 9, y - 1, 18, 5, noite ? '#39614A' : '#5E9C57'); R(c, x - 9, y + 3, 18, 1.5, noite ? '#7B7F94' : '#CFC7B5'); for (let i = 0; i < 7; i++) R(c, x - 8 + i * 2.5, y - 2 + (i % 2), 1.4, 1.4, ['#FF6B8A', '#FFD166', '#FFFFFF'][i % 3]); }
  const e = c, f = FONTE; e.fillStyle = 'rgba(20,30,50,.3)'; e.beginPath(); e.ellipse(f.x, f.y + 2, 13, 8, 0, 0, 7); e.fill(); e.fillStyle = noite ? '#AEB4C8' : '#EDE7DA'; e.beginPath(); e.ellipse(f.x, f.y, 12.4, 7.4, 0, 0, 7); e.fill(); e.fillStyle = noite ? '#2D6E9E' : '#48B5D6'; e.beginPath(); e.ellipse(f.x, f.y - .5, 10, 5.6, 0, 0, 7); e.fill();
  R(c, 4, 129, 36, 4, 'rgba(20,30,50,.28)'); R(c, 6, 106, 32, 25, '#D9A066'); for (let i = 0; i < 8; i++) R(c, 6 + i * 4, 106, .6, 25, '#B87F49'); R(c, 8, 110, 28, 11, '#3A2A24'); R(c, 8, 110, 28, 11, noite ? 'rgba(255,200,110,.55)' : 'rgba(255,235,190,.16)');
  for (let i = 0; i < 6; i++) { R(c, 10 + i * 4.2, 116, 3, 3, '#4FA657'); R(c, 10.6 + i * 4.2, 116.4, 1, 1, '#8ED484'); } R(c, 5, 120, 34, 2.6, '#F2D3A0'); R(c, 5, 122.4, 34, .8, '#9C6B3D');
  for (let i = 0; i < 9; i++) { R(c, 3 + i * 4.3, 98, 4.3, 9, i % 2 ? '#FFFFFF' : '#E63946'); R(c, 3 + i * 4.3, 106, 4.3, 1.6, i % 2 ? '#DDDDDD' : '#B32632'); } R(c, 9, 124, 26, 6, '#1F6F5C'); texto(c, 'COCO', 14, 124.5, '#FFE9A8');
  R(c, 138, 127, 24, 3, 'rgba(20,30,50,.28)'); for (const x of [141, 157]) R(c, x, 112, 2.4, 17, '#6D7688'); R(c, 138, 97, 24, 17, '#2E86DE'); R(c, 138, 97, 5, 17, '#62ABF0'); R(c, 157, 97, 5, 17, '#1F66AE'); R(c, 137, 95, 26, 3, '#1F66AE'); texto(c, 'AGUA', 142.5, 102.5, '#FFFFFF');
  R(c, 141, 118, 19, 9, '#E9C46A'); R(c, 142, 119, 17, 7, '#8A5A35'); ['#FF4D6D', '#2EC4B6', '#FFD166', '#8E6CCF', '#FF8C42', '#3DDC84'].forEach((cor, i) => { R(c, 142.5 + i * 2.7, 119 + (i % 2) * 2, 3, 3.6, cor); R(c, 143 + i * 2.7, 119.4 + (i % 2) * 2, 1, 1, '#FFFFFF'); });
  for (const x of [22, 154]) { R(c, x, 158, 22 * (x < 80 ? 1 : -1), 3.4, '#B87F49'); R(c, Math.min(x, x + 22 * (x < 80 ? 1 : -1)), 156.4, 22, 1.4, '#E0B17C'); R(c, Math.min(x, x + 22 * (x < 80 ? 1 : -1)) + 2, 161, 2, 2.6, '#4D5668'); R(c, Math.max(x, x + 22 * (x < 80 ? 1 : -1)) - 4, 161, 2, 2.6, '#4D5668'); }
  palmeira(c, 5, 68, .95); palmeira(c, 166, 68, .95); palmeira(c, 3, 176, 1.1); palmeira(c, 166, 177, 1.1);
  if (noite) { c.globalCompositeOperation = 'lighter'; for (const [x, y, r, cor] of [[22, 116, 34, '90,56,20'], [88, 110, 70, '46,26,60'], [150, 110, 26, '16,36,60']]) { const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, `rgba(${cor},.75)`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } c.globalCompositeOperation = 'source-over'; }
  return cv;
}
// O trio é pintado uma vez num desenho separado; na tela ele só gira.
export function pintarTrio() {
  const cv = document.createElement('canvas'); cv.width = 100 * K; cv.height = 72 * K; const c = cv.getContext('2d'); c.scale(K, K); c.translate(-38, -32); // canto = (38,32) na sala
  for (const x of [52, 112]) { // paredões de som atrás do palco
    R(c, x, 42, 13, 25, '#15131F'); R(c, x + .6, 42.6, 11.8, 23.8, '#2B2838'); for (let i = 0; i < 3; i++) { c.fillStyle = '#0D0C14'; c.beginPath(); c.arc(x + 6.5, 47 + i * 7.8, 3.5, 0, 7); c.fill(); c.fillStyle = '#565070'; c.beginPath(); c.arc(x + 6.5, 47 + i * 7.8, 1.6, 0, 7); c.fill(); R(c, x + 4.4, 44.6 + i * 7.8, 1.4, .7, '#7A7498'); }
  }
  R(c, 51, 37, 74, 4.6, '#FF2E79'); R(c, 51, 37, 74, 1, '#FF8DB5'); R(c, 51, 41, 74, .8, '#A3124A'); for (const x of [52, 122.5]) R(c, x, 41, 1.6, 25, '#C9CEDA'); texto(c, 'TRIO GUARA', 69, 37, '#FFF3C4');
  R(c, 66, 45, 44, 20, '#3B1E66'); R(c, 66, 45, 44, 1, '#7C4BC0'); for (let i = 0; i < 22; i++) R(c, 67 + i * 2, 47, 1, 17, i % 2 ? '#4A2780' : '#34195B'); c.fillStyle = '#FFD166'; c.beginPath(); c.arc(88, 56, 7, 0, 7); c.fill(); c.fillStyle = '#FF8C42'; c.beginPath(); c.arc(88, 56, 5, 0, 7); c.fill(); R(c, 81, 59, 14, 5, '#2E86C1'); R(c, 81, 59, 14, 1, '#FFFFFF');
  R(c, 48, 65, 80, 14, '#C98B52'); for (let i = 0; i < 14; i++) R(c, 48, 65 + i, 80, .4, '#AD713D'); for (let i = 0; i < 8; i++) R(c, 48 + i * 10.4, 65, .5, 14, '#AD713D');
  R(c, 46, 78, 84, 17, '#E6195F'); R(c, 46, 78, 84, 2, '#FFD166'); R(c, 46, 79.5, 84, .6, '#C98A1C'); R(c, 46, 92, 84, 3, '#8F0F3C');
  for (let i = 0; i < 84; i++) { const y = 87 + Math.sin(i * .22) * 2.2; R(c, 46 + i, y, 1, 2.6, '#FFD166'); R(c, 46 + i, y + 2.6, 1, 1.4, '#2EC4B6'); }
  R(c, 40, 80, 8, 15, '#FF8C42'); R(c, 40, 80, 8, 1.4, '#FFC58F'); R(c, 40.8, 82.4, 5.4, 5.4, '#7FD0E6'); R(c, 40.8, 82.4, 2, 2, '#E4F8FC'); R(c, 39.2, 89.5, 2, 2.6, '#FFF3B0'); R(c, 39, 93, 10, 2.4, '#5B6274');
  texto(c, 'GUARAPARI', 52, 82, '#FFFFFF', .75); texto(c, 'PIXEL', 101, 81, '#FFFFFF');
  R(c, 83, 78, 10, 24, '#6D4A2E'); for (let i = 0; i < 8; i++) { R(c, 83, 78.4 + i * 2.9, 10, 2, i % 2 ? '#E7BE86' : '#DDAF72'); R(c, 83, 80.2 + i * 2.9, 10, .7, '#8F6237'); } R(c, 82, 78, 1, 24, '#F4F1E6'); R(c, 93, 78, 1, 24, '#F4F1E6');
  for (const x of [52, 64, 107, 119]) { c.fillStyle = '#14151C'; c.beginPath(); c.arc(x, 96, 5.2, 0, 7); c.fill(); c.fillStyle = '#9AA3B5'; c.beginPath(); c.arc(x, 96, 2.6, 0, 7); c.fill(); R(c, x - .8, 95.2, 1.6, 1.6, '#3C4252'); }
  return cv;
}
export const giro = ang => Math.max(-1.15, Math.min(1.15, ang)) * .13 + (Math.abs(ang) > 1.2 ? Math.sign(ang) * .2 * Math.min(1, (Math.abs(ang) - 1.2) / .6) : 0);
export function noTrio(x, y, g) { const px = 88 + Math.sign(g) * 14, py = 100, s = Math.sin(g), c = Math.cos(g); return { x: px + (x - px) * c - (y - py) * s, y: py + (x - px) * s + (y - py) * c }; }
export function desenharTrio(c, img, g, festa, t, caido) {
  c.fillStyle = 'rgba(20,24,44,.34)'; c.beginPath(); c.ellipse(88, 101, 46, 3.4, 0, 0, 7); c.fill();
  const px = 88 + Math.sign(g) * 14; c.save(); c.translate(px, 100); c.rotate(g); c.translate(-px, -100);
  const b = festa && !caido ? Math.abs(Math.sin(t * 7)) * .35 : 0; c.drawImage(img, 38, 32 - b, 100, 72 + b);
  const CORES = ['#FFE066', '#57ECA0', '#FF6B8A', '#6BD3FF'];
  for (let i = 0; i < 19; i++) { const a = festa ? (Math.floor(t * 6) + i) % 4 : i % 4; R(c, 51 + i * 4, 35.6 + (i % 2) * .5, 1.5, 1.5, CORES[a]); }
  if (festa && !caido) for (const x of [58.5, 118.5]) for (let i = 0; i < 3; i++) { c.strokeStyle = CORES[(i + Math.floor(t * 4)) % 4]; c.lineWidth = .6; c.beginPath(); c.arc(x, 47 + i * 7.8, 3.6 + Math.abs(Math.sin(t * 7 + i)) * .9, 0, 7); c.stroke(); }
  c.restore();
  if (caido) for (let i = 0; i < 12; i++) { const k = (t * .6 + sorte(i)) % 1; c.globalAlpha = .5 * (1 - k); c.fillStyle = '#E8EAF2'; c.beginPath(); c.arc(px + Math.sign(g) * 26 + (sorte(i + 9) - .5) * 22, 97 - k * 26, 2 + k * 6, 0, 7); c.fill(); } c.globalAlpha = 1;
}
export function desenharVivo(c, t, noite, festa) {
  const f = FONTE; R(c, f.x - 2, f.y - 8, 4, 8, noite ? '#C6CBDA' : '#FFFFFF'); R(c, f.x - 4, f.y - 9, 8, 1.8, noite ? '#DDE1EC' : '#FFFFFF');
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, k = (t * .9 + i * .13) % 1, r = 1 + k * 8.5; R(c, f.x + Math.cos(a) * r, f.y - 9 + Math.sin(a) * r * .5 + k * 9 - Math.sin(k * Math.PI) * 7, .9, 1.5, '#DDF7FF'); }
}
export function desenharLuzes(c, t, noite, festa) {
  const CORES = ['#FFE066', '#FF6B8A', '#57ECA0', '#6BD3FF', '#FF9F4A'];
  for (const [x0, x1, y] of [[8, 88, 34], [88, 168, 34]]) { c.strokeStyle = 'rgba(20,24,44,.6)'; c.lineWidth = .4; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y + 16, x1, y); c.stroke();
    for (let i = 1; i < 14; i++) { const k = i / 14, x = x0 + (x1 - x0) * k, yy = y + 32 * k * (1 - k); if (festa) { c.fillStyle = CORES[i % 5]; c.beginPath(); c.moveTo(x - 2, yy); c.lineTo(x + 2, yy); c.lineTo(x, yy + 4); c.fill(); } else R(c, x - .7, yy, 1.5, 1.8, noite ? (Math.sin(t * 2 + i * 2) > -.6 ? '#FFE7A0' : '#C9A75A') : '#F4EFD9'); } }
  if (!noite) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  if (festa) { [[60, '255,60,130'], [76, '60,190,255'], [100, '255,200,60'], [116, '90,255,150']].forEach(([x, cor], i) => { const a = Math.sin(t * 1.1 + i * 1.7) * .55, g = c.createLinearGradient(x, 42, x + Math.sin(a) * 120, 162); g.addColorStop(0, `rgba(${cor},.34)`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(x, 42); c.lineTo(x + Math.sin(a) * 120 - 18, 165); c.lineTo(x + Math.sin(a) * 120 + 18, 165); c.fill(); });
    for (let i = 0; i < 18; i++) { const x = (sorte(i) * PW + Math.sin(t * .7 + i) * 24 + PW) % PW, y = 104 + sorte(i + 40) * 70; c.fillStyle = ['rgba(255,80,150,.16)', 'rgba(80,200,255,.16)', 'rgba(255,220,90,.16)'][i % 3]; c.beginPath(); c.ellipse(x, y, 5, 2.6, 0, 0, 7); c.fill(); } }
  c.restore();
}
export function bexigaCor(i) { return ['#FF4D6D', '#2EC4B6', '#FFD166', '#8E6CCF', '#FF8C42'][Math.abs(i) % 5]; }
