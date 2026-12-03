// Cenários HD dos jogos de trabalho (300 x 190 lógicos, desenhados em 3x): fundo fixo fica em cache,
// e as peças animadas (chamas, notas, boia, banhista, andares, balões, barras) são vetoriais com degradê e sombra.
const K = 3, cache = {};
const lin = (c, y0, y1, ...st) => { const g = c.createLinearGradient(0, y0, 0, y1); st.forEach((cor, i) => g.addColorStop(i / (st.length - 1), cor)); return g; };
const linX = (c, x0, x1, ...st) => { const g = c.createLinearGradient(x0, 0, x1, 0); st.forEach((cor, i) => g.addColorStop(i / (st.length - 1), cor)); return g; };
export function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const semente = n => { let s = n; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const ruido = (c, R, x, y, w, h, n, a = .08) => { for (let i = 0; i < n; i++) { c.fillStyle = R() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 1.4})`; c.fillRect(x + R() * w, y + R() * h, .5 + R() * .9, .5 + R() * .9); } };
const vinheta = (c, f = .32) => { const v = c.createRadialGradient(150, 95, 70, 150, 95, 200); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,8,24,${f})`); c.fillStyle = v; c.fillRect(0, 0, 300, 190); };
const nuvem = (c, x, y, s, a = .9) => { c.fillStyle = `rgba(255,255,255,${a})`; for (const [dx, dy, r] of [[0, 0, 7], [8, -3, 8], [17, 0, 6.5], [9, 3, 7]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); } };
function sol(c, x, y, r = 9) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 1, x, y, r * 4); g.addColorStop(0, 'rgba(255,246,200,.9)'); g.addColorStop(1, 'rgba(255,246,200,0)'); c.fillStyle = g; c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); c.restore(); c.fillStyle = '#FFF6D0'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function coqueiro(c, x, base, s = 1) {
  c.strokeStyle = '#7A5534'; c.lineWidth = 2.2 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(x + 5 * s, base - 18 * s, x + 2 * s, base - 34 * s); c.stroke();
  const tx = x + 2 * s, ty = base - 34 * s; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .52; c.strokeStyle = i % 2 ? '#2E8B57' : '#3BAA6A'; c.lineWidth = 2.6 * s; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * 9 * s, ty + Math.sin(a) * 9 * s - 3 * s, tx + Math.cos(a) * 15 * s, ty + Math.sin(a) * 6 * s + 6 * s); c.stroke(); }
  c.fillStyle = '#6B4A2E'; c.beginPath(); c.arc(tx - 1, ty + 2, 1.6 * s, 0, 7); c.arc(tx + 2, ty + 2.5, 1.6 * s, 0, 7); c.fill();
}

const FUNDOS = {
  consulta(c, R) { // consultório do Posto de Saúde
    c.fillStyle = lin(c, 0, 118, '#E7F5F3', '#CFE9E6'); c.fillRect(0, 0, 300, 118); ruido(c, R, 0, 0, 300, 118, 300, .04);
    c.fillStyle = lin(c, 96, 118, '#B9DCD8', '#9CCBC6'); c.fillRect(0, 98, 300, 20); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(0, 97, 300, 1.2);
    // janela com céu e mar
    c.fillStyle = '#FFFFFF'; rr(c, 12, 22, 72, 46, 3); c.fill(); c.fillStyle = lin(c, 25, 65, '#6FB6E8', '#BFE3F7'); c.fillRect(15, 25, 66, 40); c.fillStyle = lin(c, 50, 65, '#2C8FB8', '#1D6F96'); c.fillRect(15, 50, 66, 15); nuvem(c, 26, 34, .55); c.fillStyle = '#5E8F6A'; c.beginPath(); c.moveTo(52, 50); c.quadraticCurveTo(66, 41, 81, 48); c.lineTo(81, 50); c.fill(); c.fillStyle = '#FFFFFF'; c.fillRect(47, 25, 2, 40);
    // piso em perspectiva
    c.fillStyle = lin(c, 118, 190, '#D7E7EA', '#AFC7CC'); c.fillRect(0, 118, 300, 72);
    c.strokeStyle = 'rgba(80,110,120,.22)'; c.lineWidth = .6; for (let i = -10; i <= 20; i++) { c.beginPath(); c.moveTo(150 + i * 14, 118); c.lineTo(150 + i * 40, 190); c.stroke(); } for (const y of [126, 138, 154, 175]) { c.beginPath(); c.moveTo(0, y); c.lineTo(300, y); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 118, 300, 2);
    // armário com cruz
    c.save(); c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 4; c.shadowOffsetY = 2; c.fillStyle = lin(c, 28, 72, '#FFFFFF', '#E1E8EA'); rr(c, 238, 28, 36, 46, 3); c.fill(); c.restore();
    c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = .6; c.beginPath(); c.moveTo(256, 30); c.lineTo(256, 72); c.stroke(); c.fillStyle = '#E63946'; rr(c, 248, 38, 16, 5, 1.2); c.fill(); rr(c, 253.5, 32.5, 5, 16, 1.2); c.fill();
    // maca
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(76, 124, 58, 4, 0, 0, 7); c.fill();
    c.strokeStyle = '#8E99A6'; c.lineWidth = 1.6; for (const x of [28, 124]) { c.beginPath(); c.moveTo(x, 108); c.lineTo(x, 122); c.stroke(); }
    c.fillStyle = lin(c, 104, 110, '#AEB8C4', '#7E8A98'); rr(c, 20, 104, 112, 6, 2); c.fill();
    c.fillStyle = lin(c, 95, 105, '#FFFFFF', '#DCE6EA'); rr(c, 20, 95, 112, 10, 3); c.fill(); c.fillStyle = '#BFE0EE'; rr(c, 22, 92, 22, 6, 3); c.fill();
    vinheta(c, .18);
  },
  orla(c, R) { // orla da Praia do Morro, de dia
    c.fillStyle = lin(c, 0, 34, '#3D8DDA', '#9FD0F2'); c.fillRect(0, 0, 300, 34); nuvem(c, 40, 14, .6); nuvem(c, 210, 10, .5, .8);
    c.fillStyle = '#5E8F6A'; c.beginPath(); c.moveTo(0, 34); c.quadraticCurveTo(40, 20, 90, 34); c.fill(); c.fillStyle = '#6FA27A'; c.beginPath(); c.moveTo(230, 34); c.quadraticCurveTo(268, 22, 300, 30); c.lineTo(300, 34); c.fill();
    c.fillStyle = lin(c, 34, 46, '#1F7FB0', '#3FB2CF'); c.fillRect(0, 34, 300, 12); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .7; for (let i = 0; i < 18; i++) { const x = R() * 300, y = 36 + R() * 9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6 + R() * 8, y); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.moveTo(0, 46); for (let x = 0; x <= 300; x += 10) c.quadraticCurveTo(x + 5, 44 + (x % 20 ? 1 : 3), x + 10, 46); c.lineTo(300, 49); c.lineTo(0, 49); c.fill();
    c.fillStyle = lin(c, 47, 168, '#F6E6BE', '#E9CF95'); c.fillRect(0, 47, 300, 121); ruido(c, R, 0, 47, 300, 121, 900, .07);
    for (const [x, y, cor] of [[24, 150, '#E63946'], [272, 140, '#2EC4B6']]) { c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(x + 3, y + 14, 16, 3, 0, 0, 7); c.fill(); c.strokeStyle = '#EEE'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y + 14); c.lineTo(x, y - 6); c.stroke(); c.fillStyle = cor; c.beginPath(); c.moveTo(x - 16, y - 2); c.quadraticCurveTo(x, y - 16, x + 16, y - 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(x - 5, y - 9); c.quadraticCurveTo(x, y - 14, x + 5, y - 9); c.lineTo(x, y - 2); c.fill(); }
    // calçadão de pedra portuguesa
    c.fillStyle = '#ECE8E0'; c.fillRect(0, 168, 300, 22); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, 168, 300, 1.4); c.strokeStyle = '#3A3A3C'; c.lineWidth = 1.6; for (const y0 of [175, 184]) { c.beginPath(); for (let x = 0; x <= 300; x += 3) { const y = y0 + Math.sin(x / 11 + y0) * 2.6; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    vinheta(c, .16);
  },
  mar(c, R) { // mar visto do posto de salva-vidas
    c.fillStyle = lin(c, 0, 168, '#0E5E86', '#1689A8', '#3DBBC4'); c.fillRect(0, 0, 300, 168);
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const g = c.createLinearGradient(0, 0, 0, 168); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(160,240,255,.08)'); c.fillStyle = g; c.beginPath(); const x = 20 + i * 52; c.moveTo(x, 0); c.lineTo(x + 18, 0); c.lineTo(x + 40, 168); c.lineTo(x + 8, 168); c.fill(); } c.restore();
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(0, 166); for (let x = 0; x <= 300; x += 12) c.quadraticCurveTo(x + 6, 161 + (x % 24 ? 1 : 3), x + 12, 165); c.lineTo(300, 170); c.lineTo(0, 170); c.fill();
    c.fillStyle = lin(c, 166, 190, '#F4E2B6', '#E2C78C'); c.fillRect(0, 167, 300, 23); ruido(c, R, 0, 167, 300, 23, 260, .08);
    // posto de salva-vidas
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(152, 188, 22, 2.4, 0, 0, 7); c.fill();
    c.strokeStyle = '#B0B8C1'; c.lineWidth = 1.4; for (const x of [140, 162]) { c.beginPath(); c.moveTo(x, 188); c.lineTo(x + (x < 150 ? 3 : -3), 166); c.stroke(); }
    c.fillStyle = lin(c, 150, 168, '#FF5A5F', '#C62F3B'); rr(c, 136, 152, 30, 15, 2); c.fill(); c.fillStyle = '#FFFFFF'; rr(c, 141, 156, 20, 7, 1.5); c.fill(); c.fillStyle = '#E63946'; c.font = '800 5px Montserrat,system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('SOS', 151, 161.8);
    c.fillStyle = '#F2F4F6'; c.beginPath(); c.moveTo(132, 153); c.lineTo(151, 144); c.lineTo(170, 153); c.fill(); c.strokeStyle = '#888'; c.lineWidth = .7; c.beginPath(); c.moveTo(166, 152); c.lineTo(166, 136); c.stroke(); c.fillStyle = '#FFD166'; c.beginPath(); c.moveTo(166, 136); c.lineTo(175, 139); c.lineTo(166, 142); c.fill();
  },
  cozinha(c, R) { // cozinha da Panela de Meaípe: azulejo, bancada de madeira e panela de barro
    c.fillStyle = lin(c, 0, 86, '#F6F1E6', '#E4DCCB'); c.fillRect(0, 0, 300, 86);
    c.strokeStyle = 'rgba(120,110,90,.25)'; c.lineWidth = .5; for (let x = 0; x <= 300; x += 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 86); c.stroke(); } for (let y = 0; y <= 86; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(300, y); c.stroke(); }
    for (let y = 6; y < 86; y += 24) for (let x = 6 + ((y / 24) % 2) * 12; x < 300; x += 24) { c.fillStyle = 'rgba(46,134,193,.22)'; c.beginPath(); c.moveTo(x, y - 3); c.lineTo(x + 3, y); c.lineTo(x, y + 3); c.lineTo(x - 3, y); c.fill(); }
    // prateleira com temperos
    c.fillStyle = lin(c, 24, 28, '#9B6A3F', '#6E4524'); c.fillRect(14, 24, 70, 4); for (let i = 0; i < 5; i++) { const x = 18 + i * 13, cor = ['#E63946', '#FFB703', '#2E8B57', '#8E6CCF', '#F4A261'][i]; c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, x, 12, 9, 12, 2); c.fill(); c.fillStyle = cor; c.fillRect(x + 1, 17, 7, 6); c.fillStyle = '#5A3A22'; c.fillRect(x + 1, 10, 7, 3); }
    c.fillStyle = lin(c, 24, 28, '#9B6A3F', '#6E4524'); c.fillRect(216, 24, 70, 4); for (let i = 0; i < 3; i++) { c.fillStyle = '#C46A2E'; c.beginPath(); c.ellipse(232 + i * 20, 20, 8, 4, 0, 0, 7); c.fill(); c.fillStyle = '#3B2414'; c.beginPath(); c.ellipse(232 + i * 20, 18, 7, 2, 0, 0, 7); c.fill(); }
    // bancada
    c.fillStyle = lin(c, 82, 190, '#8A5A35', '#6A4226', '#4E2F1B'); c.fillRect(0, 82, 300, 108); c.strokeStyle = 'rgba(40,20,8,.25)'; c.lineWidth = .5; for (let i = 0; i < 26; i++) { const y = 84 + R() * 104; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(100, y + R() * 4 - 2, 200, y + R() * 4 - 2, 300, y + R() * 3 - 1.5); c.stroke(); }
    c.fillStyle = lin(c, 80, 86, '#B07A4A', '#7A4C2A'); c.fillRect(0, 80, 300, 5); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 85, 300, 2);
    // fogareiro e panela de barro capixaba
    c.fillStyle = '#2A2A2E'; rr(c, 108, 72, 84, 10, 2); c.fill();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(150, 74, 46, 5, 0, 0, 7); c.fill();
    c.fillStyle = linX(c, 106, 194, '#1E1612', '#4A3A30', '#2A201A', '#120D0A'); c.beginPath(); c.moveTo(108, 52); c.quadraticCurveTo(108, 76, 150, 76); c.quadraticCurveTo(192, 76, 192, 52); c.fill();
    c.fillStyle = '#2E241E'; c.beginPath(); c.ellipse(150, 52, 44, 7, 0, 0, 7); c.fill(); c.fillStyle = lin(c, 46, 58, '#F08A3C', '#C9531E'); c.beginPath(); c.ellipse(150, 52, 40, 5.4, 0, 0, 7); c.fill();
    for (const [x, y, cor] of [[136, 52, '#FFFFFF'], [158, 51, '#FFD166'], [146, 53, '#2E8B57'], [166, 53, '#E63946'], [128, 51, '#2E8B57']]) { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, 3, 1.2, 0, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(124, 60, 4, 10, -.3, 0, 7); c.fill();
    vinheta(c, .2);
  },
  predio(c, R) { // incêndio à noite no Centro
    c.fillStyle = lin(c, 0, 170, '#0A0F24', '#24224A', '#5A2E3A'); c.fillRect(0, 0, 300, 170);
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${.3 + R() * .5})`; c.fillRect(R() * 300, R() * 60, .8, .8); }
    c.fillStyle = '#141A33'; for (const [x, w, h] of [[0, 30, 90], [26, 24, 70], [248, 26, 84], [272, 28, 100]]) c.fillRect(x, 170 - h, w, h); c.fillStyle = 'rgba(255,209,102,.5)'; for (let i = 0; i < 26; i++) { const x = [4, 30, 252, 276][i % 4] + (R() * 18 | 0), y = 80 + R() * 80; if (R() < .5) c.fillRect(x, y, 2.2, 2.6); }
    // prédio de tijolo
    c.save(); c.shadowColor = 'rgba(255,120,40,.35)'; c.shadowBlur = 16; c.fillStyle = linX(c, 56, 244, '#9C5222', '#B8652B', '#8E4A1E'); c.fillRect(56, 30, 188, 140); c.restore();
    c.strokeStyle = 'rgba(60,24,8,.35)'; c.lineWidth = .5; for (let y = 34; y < 170; y += 5) { c.beginPath(); c.moveTo(56, y); c.lineTo(244, y); c.stroke(); for (let x = 56 + ((y / 5) % 2) * 6; x < 244; x += 12) { c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x, y); c.stroke(); } }
    c.fillStyle = lin(c, 24, 32, '#6E3414', '#4A220C'); c.fillRect(52, 25, 196, 7); c.fillStyle = '#2B2F36'; c.fillRect(140, 14, 4, 11); c.fillRect(150, 18, 18, 7);
    c.fillStyle = '#3B1F0E'; rr(c, 136, 148, 28, 22, 2); c.fill(); c.fillStyle = 'rgba(255,209,102,.6)'; c.fillRect(140, 152, 20, 6);
    // rua
    c.fillStyle = lin(c, 168, 190, '#3A3D45', '#22252B'); c.fillRect(0, 168, 300, 22); c.fillStyle = '#FFD166'; for (let x = 6; x < 300; x += 26) c.fillRect(x, 180, 12, 1.4);
    // caminhão de bombeiro
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(32, 172, 28, 3, 0, 0, 7); c.fill();
    c.fillStyle = lin(c, 146, 170, '#FF4D57', '#B71C2A'); rr(c, 6, 148, 50, 20, 3); c.fill(); c.fillStyle = lin(c, 138, 150, '#FF4D57', '#C62F3B'); rr(c, 36, 138, 20, 14, 3); c.fill();
    c.fillStyle = lin(c, 140, 148, '#BFE6FA', '#6FA8DC'); rr(c, 40, 141, 12, 7, 1.5); c.fill(); c.fillStyle = '#F2F4F6'; c.fillRect(6, 156, 30, 2); c.fillStyle = '#C9CED6'; for (let x = 8; x < 34; x += 4) c.fillRect(x, 142, 1, 6); c.fillRect(6, 141, 30, 1.2); c.fillRect(6, 147, 30, 1.2);
    for (const x of [16, 46]) { c.fillStyle = '#111'; c.beginPath(); c.arc(x, 168, 4.4, 0, 7); c.fill(); c.fillStyle = '#9AA3AD'; c.beginPath(); c.arc(x, 168, 1.8, 0, 7); c.fill(); }
  },
  obra(c, R) { // obra perto do Radium: céu, mar ao fundo, guindaste
    c.fillStyle = lin(c, 0, 176, '#4C97DC', '#A8D6F3', '#E4F3FB'); c.fillRect(0, 0, 300, 176); sol(c, 40, 26, 8); nuvem(c, 90, 30, .7); nuvem(c, 200, 50, .55, .8); nuvem(c, 250, 18, .5, .7);
    c.fillStyle = lin(c, 150, 176, '#2C8FB8', '#1D6F96'); c.fillRect(0, 156, 300, 20); c.fillStyle = '#7AA07E'; c.beginPath(); c.moveTo(0, 158); c.quadraticCurveTo(30, 140, 70, 158); c.fill();
    for (const [x, w, h, cor] of [[10, 26, 40, '#E9DCC8'], [236, 22, 50, '#D9E4EC'], [262, 30, 36, '#F2D8C4']]) { c.fillStyle = cor; c.fillRect(x, 170 - h, w, h); c.fillStyle = 'rgba(46,134,193,.35)'; for (let y = 170 - h + 4; y < 166; y += 7) for (let xx = x + 3; xx < x + w - 3; xx += 6) c.fillRect(xx, y, 3, 3); }
    // guindaste
    c.strokeStyle = '#F2B829'; c.lineWidth = 1.2; c.beginPath(); for (let y = 176; y > 8; y -= 8) { c.moveTo(276, y); c.lineTo(284, y - 8); c.moveTo(284, y); c.lineTo(276, y - 8); } c.stroke(); c.fillStyle = '#F2B829'; c.fillRect(275, 8, 1.6, 168); c.fillRect(283.4, 8, 1.6, 168);
    c.fillRect(0, 6, 300, 2.4); c.strokeStyle = 'rgba(242,184,41,.9)'; c.lineWidth = .6; c.beginPath(); for (let x = 2; x < 296; x += 6) { c.moveTo(x, 8.4); c.lineTo(x + 3, 6); c.lineTo(x + 6, 8.4); } c.stroke(); c.fillStyle = '#5A646E'; c.fillRect(288, 8, 10, 8);
    c.fillStyle = lin(c, 174, 190, '#6DB33F', '#4E8A2B'); c.fillRect(0, 174, 300, 16); c.fillStyle = lin(c, 176, 190, '#A0754A', '#7A5534'); c.fillRect(90, 176, 120, 14);
  },
  mercado(c, R) { // barraca do mercado: toldo listrado, caixotes de fruta, balcão
    c.fillStyle = lin(c, 0, 60, '#2FB7AA', '#7FD8CF'); c.fillRect(0, 0, 300, 60);
    for (let i = 0; i < 16; i++) { const x = i * 20; c.fillStyle = lin(c, 50, 64, i % 2 ? '#F05A64' : '#FFFFFF', i % 2 ? '#B92B37' : '#D9DEE6'); c.beginPath(); c.moveTo(x, 54); c.lineTo(x + 20, 54); c.lineTo(x + 20, 60); c.arc(x + 10, 60, 10, 0, Math.PI); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 70, 300, 3);
    c.fillStyle = lin(c, 62, 190, '#F7E9C8', '#E9D3A2'); c.fillRect(0, 64, 300, 126); c.fillStyle = lin(c, 62, 70, 'rgba(0,0,0,.18)', 'rgba(0,0,0,0)'); c.fillRect(0, 64, 300, 8);
    ruido(c, R, 0, 64, 300, 126, 400, .05);
  },
  palco(c, R) { // som na orla à noite
    c.fillStyle = lin(c, 0, 190, '#0A0820', '#1E1046', '#3A1650'); c.fillRect(0, 0, 300, 190);
    for (let i = 0; i < 50; i++) { c.fillStyle = `rgba(255,255,255,${.25 + R() * .6})`; c.beginPath(); c.arc(R() * 300, R() * 90, .4 + R() * .5, 0, 7); c.fill(); }
    c.fillStyle = '#0B0A1A'; c.beginPath(); c.moveTo(0, 150); for (let x = 0; x <= 300; x += 7) c.lineTo(x, 146 - Math.abs(Math.sin(x * 1.7)) * 6 - (R() * 3)); c.lineTo(300, 190); c.lineTo(0, 190); c.fill();
  },
  lousa(c, R) { // quadro-negro da escola do Ipiranga
    c.fillStyle = lin(c, 0, 190, '#8A5A35', '#6E4524'); c.fillRect(0, 0, 300, 190);
    c.fillStyle = lin(c, 4, 184, '#25573A', '#1C4A30', '#163D27'); rr(c, 4, 4, 292, 180, 3); c.fill();
    c.save(); c.globalAlpha = .07; c.fillStyle = '#FFFFFF'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(R() * 300, R() * 190, 20 + R() * 40, 6 + R() * 10, R() * 3, 0, 7); c.fill(); } c.restore();
    ruido(c, R, 4, 4, 292, 180, 700, .05);
    c.fillStyle = lin(c, 182, 190, '#A0754A', '#6E4524'); c.fillRect(0, 183, 300, 7); c.fillStyle = '#FFFFFF'; rr(c, 230, 181, 14, 3, 1.4); c.fill(); c.fillStyle = '#FFD166'; rr(c, 248, 181, 10, 3, 1.4); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; rr(c, 4, 4, 292, 180, 3); c.stroke();
  },
};
export function fundo(c, nome) {
  let cv = cache[nome];
  if (!cv) { cv = document.createElement('canvas'); cv.width = 300 * K; cv.height = 190 * K; const o = cv.getContext('2d'); o.scale(K, K); FUNDOS[nome](o, semente(nome.length * 7919 + 13)); cache[nome] = cv; }
  c.save(); c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, 300, 190); c.restore();
}

// ---------- peças animadas ----------
export function painelVidro(c, x, y, w, h, r = 6, a = .72) { c.save(); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 5; c.shadowOffsetY = 2; c.fillStyle = `rgba(11,23,48,${a})`; rr(c, x, y, w, h, r); c.fill(); c.restore(); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = .6; rr(c, x + .5, y + .5, w - 1, h - 1, r); c.stroke(); }
export function balao(c, x, y, w, h, bico = 'esq') {
  c.save(); c.shadowColor = 'rgba(0,0,0,.22)'; c.shadowBlur = 6; c.shadowOffsetY = 2; c.fillStyle = '#FFFFFF'; rr(c, x, y, w, h, 8); c.fill();
  c.beginPath(); const bx = bico === 'esq' ? x + 12 : x + w - 12; c.moveTo(bx - 5, y + h - 1); c.lineTo(bx - 8, y + h + 8); c.lineTo(bx + 4, y + h - 1); c.fill(); c.restore();
}
export function barraTempo(c, x, y, w, h, k) {
  c.fillStyle = 'rgba(11,23,48,.35)'; rr(c, x, y, w, h, h / 2); c.fill(); if (k <= 0) return;
  const cor = k < .3 ? ['#FF7A80', '#E63946'] : k < .6 ? ['#FFE08A', '#F2B829'] : ['#7BE495', '#27AE60']; const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, cor[0]); g.addColorStop(1, cor[1]);
  c.fillStyle = g; rr(c, x, y, Math.max(h, w * k), h, h / 2); c.fill(); if (k < .3) { c.save(); c.globalAlpha = .4 + .4 * Math.sin(performance.now() / 70); c.fillStyle = '#FFFFFF'; rr(c, x, y, Math.max(h, w * k), h, h / 2); c.fill(); c.restore(); }
}
// chama vetorial com degradê (x = centro, base = y de baixo, h = altura)
export function chama(c, x, base, larg, h, t, fase = 0) {
  const s = 1 + .12 * Math.sin(t * 13 + fase), hh = h * s;
  c.save(); c.globalCompositeOperation = 'lighter'; const gl = c.createRadialGradient(x, base - hh * .4, 1, x, base - hh * .4, larg * 1.6 + hh * .5); gl.addColorStop(0, 'rgba(255,140,40,.45)'); gl.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = gl; c.fillRect(x - larg * 2 - hh, base - hh * 1.6, larg * 4 + hh * 2, hh * 2); c.restore();
  const camada = (k, cores) => { const g = c.createLinearGradient(0, base, 0, base - hh * k); g.addColorStop(0, cores[0]); g.addColorStop(.6, cores[1]); g.addColorStop(1, cores[2]); c.fillStyle = g; const w = larg * k, sw = Math.sin(t * 9 + fase) * w * .25;
    c.beginPath(); c.moveTo(x - w, base); c.bezierCurveTo(x - w * 1.1, base - hh * k * .5, x - w * .3 + sw, base - hh * k * .7, x + sw * 1.4, base - hh * k); c.bezierCurveTo(x + w * .4 + sw, base - hh * k * .6, x + w * 1.1, base - hh * k * .45, x + w, base); c.closePath(); c.fill(); };
  camada(1, ['#E63946', '#FF6B2C', 'rgba(255,140,40,0)']); camada(.68, ['#FF8C42', '#FFB703', 'rgba(255,209,102,0)']); camada(.38, ['#FFF3B0', '#FFE08A', 'rgba(255,255,255,0)']);
}
export function fumaca(c, x, y, t, fase = 0) { for (let i = 0; i < 3; i++) { const k = ((t * .6 + i / 3 + fase) % 1); c.fillStyle = `rgba(70,70,80,${.35 * (1 - k)})`; c.beginPath(); c.arc(x + Math.sin(k * 5 + fase) * 4, y - k * 28, 4 + k * 9, 0, 7); c.fill(); } }
export function janela(c, x, y, w, h, queimando, noite = true) {
  c.fillStyle = '#E8DCCB'; rr(c, x - 1.5, y - 1.5, w + 3, h + 3, 1.5); c.fill(); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 1.5, y + h + 1, w + 3, 1.5);
  const g = c.createLinearGradient(x, y, x + w, y + h); if (queimando) { g.addColorStop(0, '#3A0E06'); g.addColorStop(1, '#7A2A0E'); } else if (noite) { g.addColorStop(0, '#3E6FA8'); g.addColorStop(1, '#1D3A66'); } else { g.addColorStop(0, '#BFE6FA'); g.addColorStop(1, '#6FA8DC'); }
  c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * .35, y); c.lineTo(x, y + h * .6); c.fill(); c.fillStyle = '#E8DCCB'; c.fillRect(x + w / 2 - .6, y, 1.2, h);
}
export function nota(c, x, y, cor, larg = 16) {
  c.save(); c.shadowColor = cor; c.shadowBlur = 8; const g = c.createLinearGradient(0, y - 6, 0, y + 6); g.addColorStop(0, '#FFFFFF'); g.addColorStop(.25, cor); g.addColorStop(1, cor); c.fillStyle = g; rr(c, x - larg, y - 6, larg * 2, 12, 6); c.fill(); c.restore();
  c.fillStyle = 'rgba(255,255,255,.55)'; rr(c, x - larg + 4, y - 4.5, larg * 2 - 8, 3, 1.5); c.fill();
}
export function alvoNota(c, x, y, cor, aceso) {
  c.save(); if (aceso) { c.shadowColor = cor; c.shadowBlur = 14; } c.strokeStyle = cor; c.lineWidth = 2; rr(c, x - 19, y - 9, 38, 18, 9); c.stroke(); c.fillStyle = aceso ? cor : 'rgba(255,255,255,.06)'; rr(c, x - 17, y - 7, 34, 14, 7); c.fill(); c.restore();
}
export function feixes(c, t) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const a = Math.sin(t * .8 + i * 1.7) * .5, x0 = 40 + i * 74; const g = c.createLinearGradient(x0, 0, x0 + Math.sin(a) * 120, 170); const cor = ['255,70,120', '70,220,255', '170,110,255', '255,200,80'][i]; g.addColorStop(0, `rgba(${cor},.28)`); g.addColorStop(1, `rgba(${cor},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(x0 - 3, 0); c.lineTo(x0 + 3, 0); c.lineTo(x0 + Math.sin(a) * 120 + 26, 170); c.lineTo(x0 + Math.sin(a) * 120 - 26, 170); c.fill(); } c.restore(); }
export function boia(c, x, y, r = 5, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 3; c.shadowOffsetY = 1.5;
  c.lineWidth = r * .62; for (let i = 0; i < 4; i++) { c.strokeStyle = i % 2 ? '#FFFFFF' : '#E63946'; c.beginPath(); c.arc(0, 0, r * .72, i * Math.PI / 2, (i + 1) * Math.PI / 2); c.stroke(); }
  c.restore(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .6; c.beginPath(); c.arc(x, y, r * .72, Math.PI * 1.1, Math.PI * 1.5); c.stroke();
}
// banhista na água: cabeça, braço acenando, ondinhas em volta
export function banhista(c, x, y, t, pede, k = 0, pele = '#E8B48F', cabelo = '#3B2A1E') {
  c.save(); c.translate(x, y); c.scale(1.5, 1.5); x = 0; y = 0;
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .9; c.beginPath(); c.ellipse(x, y + 3, 9 + Math.sin(t * 4) * .8, 2.4, 0, 0, 7); c.stroke();
  c.fillStyle = 'rgba(10,60,90,.35)'; c.beginPath(); c.ellipse(x, y + 3.5, 7, 1.8, 0, 0, 7); c.fill();
  c.fillStyle = pele; c.beginPath(); c.arc(x, y - 1, 3.4, 0, 7); c.fill(); c.fillStyle = cabelo; c.beginPath(); c.arc(x, y - 2, 3.5, Math.PI, 0); c.fill();
  c.fillStyle = '#1B1B1B'; c.fillRect(x - 1.6, y - 1.2, .9, .9); c.fillRect(x + .8, y - 1.2, .9, .9);
  if (pede) { const w = Math.sin(t * 14) * .5; c.strokeStyle = pele; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 3, y + 1); c.lineTo(x + 6 + w * 2, y - 7); c.stroke(); c.beginPath(); c.moveTo(x - 3, y + 1); c.lineTo(x - 6 - w * 2, y - 7); c.stroke();
    barraTempo(c, x - 10, y - 15, 20, 3, 1 - k); }
  c.restore();
}
// andar do prédio da obra (concreto + janelas + sombra)
export function andar(c, x, y, w, h, base = false, movendo = false) {
  c.fillStyle = base ? lin(c, y, y + h, '#B5BCC6', '#8A929E') : movendo ? lin(c, y, y + h, '#FFE08A', '#F2B829') : lin(c, y, y + h, '#F2C27A', '#D9963F'); c.fillRect(x, y, w, h - 1);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x, y, w, 1); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x, y + h - 2, w, 1);
  for (let wx = x + 4; wx < x + w - 6; wx += 12) { const g = c.createLinearGradient(wx, y + 3, wx + 5, y + 8); g.addColorStop(0, '#CFEFFF'); g.addColorStop(1, '#5B9BD1'); c.fillStyle = g; c.fillRect(wx, y + 3, 5, 5); }
}
