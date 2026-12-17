// Interior compartilhado da pizzaria, 96 x 72 unidades, compatível com o motor de salas.
export const MOZER_DOOR={x:48.5*8,y:114*8+4};
export const MOZER_ROOM_ID='place:mozer';
export const MOZER_STATIONS={balcao:{x:48,y:35,label:'🍕 Preparar um pedido'},forno:{x:80,y:26,label:'🍕 Trabalhar na cozinha'},mesa:{x:20,y:54,label:'🍕 Ver cardápio'}};
const furniture=[{x:5,y:10,w:27,h:13},{x:36,y:10,w:26,h:13},{x:69,y:6,w:23,h:14},{x:33,y:23,w:30,h:8},{x:8,y:42,w:23,h:8},{x:65,y:42,w:23,h:8}];
export function mozerRoom(){
 return {W:96,H:72,moveis:furniture,pontos:MOZER_STATIONS,livre:(x,y)=>x>=3&&x<=93&&y>=8&&y<=70&&!furniture.some(f=>x>f.x-1&&x<f.x+f.w+1&&y>f.y-1&&y<f.y+f.h+2),naPorta:(x,y)=>x>=42&&x<=54&&y>=68};
}
// Desenho do salão. A área andável continua 96 x 72; a parede alta (acima) e a calçada (abaixo) só preenchem a tela do celular.
const marcaSalao = typeof Image === 'undefined' ? null : new Image(); if (marcaSalao) marcaSalao.src = new URL('../img/pizzaria/logo.svg', import.meta.url).href;
const ALTO = 96, BAIXO = 110, Q = 8; let fundoSalao = null, fundoLogo = false;
const ruidoS = i => ((Math.sin(i * 91.7 + 17.3) * 43758.5453) % 1 + 1) % 1;
function pintarSalao() {
 const cv = document.createElement('canvas'); cv.width = 112 * Q; cv.height = (ALTO + 72 + BAIXO) * Q; const c = cv.getContext('2d'); c.scale(Q, Q); c.translate(8, ALTO);
 const r = (x, y, w, h, cor) => { c.fillStyle = cor; c.fillRect(x, y, w, h); };
 const caixa = (x, y, w, h, cor, luz, som) => { r(x, y, w, h, cor); r(x, y, w, .5, luz); r(x, y + h - .5, w, .5, som); };
 // parede de tijolo com faixa de madeira
 r(-8, -ALTO, 112, ALTO + 9, '#6d3a2a'); for (let y = -ALTO, j = 0; y < 6; y += 3, j++) for (let x = -12 + (j % 2) * 3; x < 104; x += 6, 0) { const k = Math.floor(ruidoS(x * 3 + j * 47) * 5); r(x + .25, y + .25, 5.5, 2.5, ['#a8583f', '#9b4f38', '#b56448', '#8f4632', '#a35238'][k]); r(x + .25, y + .25, 5.5, .4, 'rgba(255,220,185,.16)'); }
 const g = c.createLinearGradient(0, -ALTO, 0, 8); g.addColorStop(0, 'rgba(24,8,5,.78)'); g.addColorStop(.6, 'rgba(24,8,5,.15)'); g.addColorStop(1, 'rgba(24,8,5,.3)'); c.fillStyle = g; c.fillRect(-8, -ALTO, 112, ALTO + 9);
 r(-8, 6.5, 112, 2.5, '#4a281a'); r(-8, 6.5, 112, .5, '#7d4a2e');
 // piso de ladrilho hidráulico
 for (let y = 9, j = 0; y < 72; y += 6, j++) for (let x = -8, i = 0; x < 104; x += 6, i++) { const a = (i + j) % 2; r(x, y, 6, Math.min(6, 72 - y), a ? '#ecd9b4' : '#d9b98a'); if (!a) { r(x + 2.5, y + 1, 1, 4, '#b9553f'); r(x + 1, y + 2.5, 4, 1, '#b9553f'); r(x + 2.5, y + 2.5, 1, 1, '#f4e4c2'); } r(x, y, 6, .25, 'rgba(90,50,25,.22)'); r(x, y, .25, 6, 'rgba(90,50,25,.22)'); }
 const so = c.createLinearGradient(0, 9, 0, 20); so.addColorStop(0, 'rgba(50,20,8,.45)'); so.addColorStop(1, 'rgba(50,20,8,0)'); c.fillStyle = so; c.fillRect(-8, 9, 112, 11);
 // fachada por dentro, porta e calçada
 r(-8, 70, 112, 3.5, '#4a281a'); r(-8, 70, 112, .5, '#8a5535'); r(42, 69.5, 12, 4, '#e2b978'); r(42, 69.5, 12, .5, '#f8dfae'); r(43.5, 67, 9, 3, '#8f2f27'); r(44, 67.4, 8, 2.2, '#b9443a');
 r(-8, 73.5, 112, BAIXO, '#9d917c'); for (let y = 73.5, j = 0; y < 72 + BAIXO; y += 5, j++) for (let x = -10 + (j % 2) * 4; x < 104; x += 8) { r(x + .2, y + .2, 7.6, 4.6, ['#c9bda8', '#c1b49d', '#d0c5b1'][Math.floor(ruidoS(x + j * 9) * 3)]); r(x + .2, y + .2, 7.6, .4, 'rgba(255,255,255,.25)'); }
 for (const x of [-8, 58]) { r(x, 73.5, 46, 6, 'rgba(40,18,8,.28)'); for (let i = 0; i < 12; i++) { r(x + i * 3.84, 73.5, 3.84, 3, ['#139a4e', '#fff6e4', '#d4231f'][i % 3]); c.beginPath(); c.fillStyle = ['#0f7d3f', '#eadfc8', '#ab1a17'][i % 3]; c.arc(x + i * 3.84 + 1.92, 76.5, 1.92, 0, Math.PI); c.fill(); } }
 for (const x of [14, 82]) { r(x - 7, 92, 14, 2, 'rgba(40,18,8,.2)'); r(x - .5, 84, 1, 9, '#5a3c28'); r(x - 6, 83, 12, 2.2, '#b5733f'); r(x - 6, 83, 12, .6, '#e0a86a'); for (const s of [-9, 7]) { r(x + s, 86, 3.4, 5, '#7c4527'); r(x + s, 86, 3.4, .8, '#b5733f'); } r(x - 1.8, 81.4, 3.6, 1.6, '#f6ead2'); r(x - 1, 80.6, 2, 1.2, '#d94a38'); }
 for (const x of [36, 58]) { r(x - 2.4, 82, 4.8, 4.6, '#b65a38'); r(x - 2.8, 81.4, 5.6, 1.2, '#d17a52'); for (let i = 0; i < 9; i++) { c.beginPath(); c.fillStyle = i % 2 ? '#3f8f43' : '#2c6d34'; c.ellipse(x + (ruidoS(i) - .5) * 6, 79 - ruidoS(i + 4) * 5, 1.6, 1, i, 0, 7); c.fill(); } }
 // letreiro com a marca
 r(27.5, -33, 41, 25, 'rgba(15,5,3,.45)'); r(27, -34, 42, 25, '#d7a64a'); r(27.7, -33.3, 40.6, 23.6, '#120e0f'); for (let i = 0; i < 12; i++) { c.beginPath(); c.fillStyle = '#ffe6a0'; c.arc(29.5 + i * 3.36, -33.6, .55, 0, 7); c.fill(); c.beginPath(); c.arc(29.5 + i * 3.36, -9.4, .55, 0, 7); c.fill(); }
 if (marcaSalao?.complete && marcaSalao.naturalWidth) { const h = 21; c.drawImage(marcaSalao, 48 - h * marcaSalao.naturalWidth / marcaSalao.naturalHeight / 2, -32, h * marcaSalao.naturalWidth / marcaSalao.naturalHeight, h); }
 // cardápio na lousa e quadros
 r(1, -31, 21, 24, '#7a4a2b'); r(2, -30, 19, 22, '#26332c'); c.fillStyle = '#ffe2a0'; c.font = '800 2.7px Montserrat,sans-serif'; c.textAlign = 'center'; c.fillText('CARDÁPIO', 11.5, -26); c.fillStyle = '#f1ead8'; c.font = '600 2.1px Montserrat,sans-serif'; ['Mussarela', 'Calabresa', 'Marguerita', 'Portuguesa', 'Quatro queijos'].forEach((t, i) => c.fillText(t, 11.5, -22 + i * 3.1));
 r(75, -30, 18, 14, '#7a4a2b'); r(76, -29, 16, 12, '#7cc7dd'); r(76, -22, 16, 2, '#2f8fb0'); r(76, -20, 16, 3, '#ecd29a'); c.beginPath(); c.fillStyle = '#ffdf7a'; c.arc(88, -26, 1.6, 0, 7); c.fill(); c.fillStyle = '#4c8f55'; c.beginPath(); c.moveTo(76, -22); c.quadraticCurveTo(80, -27, 85, -22); c.fill();
 // bancada fria com ingredientes
 r(5, 22, 27, 2, 'rgba(50,20,8,.3)'); caixa(5, 9, 27, 14, '#cfd5d6', '#ffffff', '#8d979b'); r(5, 16, 27, 7, '#9fa9ad'); r(5, 16, 27, .5, '#e8edee'); for (const x of [13.8, 22.8]) r(x, 16.5, .4, 6, '#7c878c'); for (const x of [8, 17, 26]) r(x, 18, 3.6, .6, '#6b757a');
 [['#fff0b8', '#f5d778'], ['#d9402f', '#f06c50'], ['#4f9a47', '#7cbf63'], ['#8f2c22', '#c9543c'], ['#2c3833', '#5a6a58']].forEach(([a, b], i) => { const x = 6.4 + i * 5; r(x, 10, 4.3, 4.6, '#6b757a'); r(x + .3, 10.3, 3.7, 4, a); for (let k = 0; k < 9; k++) r(x + .5 + ruidoS(k + i * 9) * 2.8, 10.5 + ruidoS(k * 3 + i) * 3, .8, .6, b); });
 // mesa de abrir massa, atrás do balcão
 caixa(36, 9, 26, 12, '#e9e3d9', '#ffffff', '#b3a999'); r(36, 18, 26, 4, '#8a5535'); c.beginPath(); c.fillStyle = '#f7e6bf'; c.ellipse(57, 13.5, 3.6, 2.4, 0, 0, 7); c.fill(); r(38, 12.6, 7, 1.6, '#c98f58'); r(36.9, 13, 1.2, .8, '#b52a22'); r(45, 13, 1.2, .8, '#b52a22');
 // forno a lenha
 r(67, 21, 27, 2.5, 'rgba(50,20,8,.35)'); c.beginPath(); c.moveTo(68, 22); c.lineTo(68, 7); c.quadraticCurveTo(68, -8, 80.5, -8); c.quadraticCurveTo(93, -8, 93, 7); c.lineTo(93, 22); c.closePath(); c.fillStyle = '#7d3c29'; c.fill(); c.save(); c.clip(); for (let y = -9, j = 0; y < 22; y += 2.6, j++) for (let x = 66 + (j % 2) * 2.2; x < 94; x += 4.4) { r(x + .2, y + .2, 4, 2.2, ['#b8654a', '#a6563d', '#c57656'][Math.floor(ruidoS(x + j * 31) * 3)]); r(x + .2, y + .2, 4, .4, 'rgba(255,225,190,.2)'); } c.restore();
 r(77.5, -ALTO, 6, ALTO - 7, '#5e6468'); r(77.5, -ALTO, 1.4, ALTO - 7, '#8b9398'); r(76.8, -10, 7.4, 2.4, '#73797d');
 c.beginPath(); c.moveTo(72, 18); c.lineTo(72, 10); c.arc(80.5, 10, 8.5, Math.PI, 0); c.lineTo(89, 18); c.closePath(); c.fillStyle = '#e0a67a'; c.fill(); c.beginPath(); c.moveTo(73.6, 18); c.lineTo(73.6, 10); c.arc(80.5, 10, 6.9, Math.PI, 0); c.lineTo(87.4, 18); c.closePath(); c.fillStyle = '#1f0d09'; c.fill(); caixa(70, 17.6, 21, 2, '#e9e1d4', '#fff', '#a59a8b');
 // balcão
 r(33, 30.4, 30, 2.4, 'rgba(50,20,8,.35)'); r(33, 25, 30, 6.4, '#8d4a2b'); for (let x = 34; x < 62; x += 5.7) { r(x, 26.6, 4.6, 4, '#a65c37'); r(x, 26.6, 4.6, .4, '#c9804f'); } caixa(32, 22.4, 32, 3, '#f0d6a6', '#fff4d8', '#b98853');
 r(38, 19.4, 5.6, 3.8, '#2a2f36'); r(38.5, 19.9, 4.6, 2.4, '#7fd0c4'); c.beginPath(); c.fillStyle = '#d8a94e'; c.arc(49, 22, 1.4, Math.PI, 0); c.fill(); r(47.2, 22, 3.6, .5, '#8f6b25'); caixa(54, 20.4, 7, 2.4, '#ecc78f', '#fff0d0', '#b5864c'); r(54.8, 21.1, 5.4, .9, '#c8352b');
 // mesas com toalha
 for (const x of [8, 65]) { r(x, 50, 23, 2, 'rgba(50,20,8,.3)'); for (const dx of [3, 15]) { r(x + dx, 38, 5, 3.6, '#7c4527'); r(x + dx, 38, 5, .7, '#b5733f'); r(x + dx, 51, 5, 3.6, '#7c4527'); r(x + dx, 51, 5, .7, '#b5733f'); } for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) r(x + i * 1.917, 41.6 + j * 2.1, 1.93, 2.12, (i + j) % 2 ? '#fbf3e4' : '#d2443a'); r(x, 50, 23, 1.4, '#a3302a'); c.beginPath(); c.fillStyle = '#fff'; c.ellipse(x + 11.5, 45.6, 4.4, 2.8, 0, 0, 7); c.fill(); c.beginPath(); c.fillStyle = '#e0a04c'; c.ellipse(x + 11.5, 45.4, 3.7, 2.2, 0, 0, 7); c.fill(); c.beginPath(); c.fillStyle = '#f6cb62'; c.ellipse(x + 11.5, 45.3, 3, 1.7, 0, 0, 7); c.fill(); for (const [a, b] of [[-1.4, -.4], [.9, .5], [1.2, -.8], [-.4, .8]]) { c.beginPath(); c.fillStyle = '#b8382a'; c.ellipse(x + 11.5 + a, 45.3 + b, .6, .42, 0, 0, 7); c.fill(); } for (const dx of [3.5, 18.5]) { r(x + dx, 43.4, 1.5, 2.6, '#c93a30'); r(x + dx + .3, 43.6, .4, 2, 'rgba(255,255,255,.5)'); } }
 return cv;
}
export function drawMozerRoom(P, ctx, t) {
 const pronta = !!(marcaSalao?.complete && marcaSalao.naturalWidth); if (!fundoSalao || pronta !== fundoLogo) { fundoSalao = pintarSalao(); fundoLogo = pronta; }
 ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(fundoSalao, -8, -ALTO, 112, ALTO + 72 + BAIXO);
 const f = Math.sin(t * 7) * .6 + Math.sin(t * 11.3) * .4, luz = (x, y, r, cor, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor.replace('A', a)); g.addColorStop(1, cor.replace('A', 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
 for (const [k, cor] of [[1, '#d8431c'], [.7, '#ff8f2b'], [.4, '#ffdc6a']]) for (let i = 0; i < 4; i++) { const x = 76 + i * 3, h = (5 + 2.4 * Math.sin(t * 6 + i * 1.7)) * k, w = 1.9 * k; ctx.beginPath(); ctx.fillStyle = cor; ctx.moveTo(x - w, 17.4); ctx.quadraticCurveTo(x - w, 17.4 - h * .5, x + Math.sin(t * 5 + i) * .6, 17.4 - h); ctx.quadraticCurveTo(x + w, 17.4 - h * .5, x + w, 17.4); ctx.fill(); }
 luz(80.5, 16, 20, 'rgba(255,150,60,A)', .3 + f * .04);
 ctx.fillStyle = '#2a1510'; ctx.fillRect(-300, -ALTO, 292, ALTO + 72 + BAIXO); ctx.fillRect(104, -ALTO, 292, ALTO + 72 + BAIXO); ctx.fillStyle = '#5b3322'; ctx.fillRect(-9, -ALTO, 1.5, ALTO + 73); ctx.fillRect(103.5, -ALTO, 1.5, ALTO + 73);
 for (const x of [24.5, 71.8]) { ctx.fillStyle = '#1d1210'; ctx.fillRect(x - .2, -ALTO, .4, ALTO - 7); ctx.beginPath(); ctx.fillStyle = '#146b40'; ctx.moveTo(x - 3.4, -3); ctx.quadraticCurveTo(x - 2.6, -7, x, -7); ctx.quadraticCurveTo(x + 2.6, -7, x + 3.4, -3); ctx.fill(); ctx.beginPath(); ctx.fillStyle = '#fff0b4'; ctx.ellipse(x, -2.8, 1.6, 1, 0, 0, 7); ctx.fill(); luz(x, 4, 26, 'rgba(255,214,130,A)', .22); }
 // ponto de trabalho: anel e seta no balcão, o primeiro lugar aonde o jogador deve ir
 const b = MOZER_STATIONS.balcao, pulo = Math.abs(Math.sin(t * 3)) * 1.6; ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = .8; ctx.beginPath(); ctx.ellipse(b.x, b.y + 1, 5, 2.4, 0, 0, 7); ctx.stroke();
 ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = '#4a1d0e'; ctx.lineWidth = .5; ctx.beginPath(); ctx.moveTo(40, 18.6 - pulo); ctx.lineTo(37.6, 15 - pulo); ctx.lineTo(42.4, 15 - pulo); ctx.closePath(); ctx.fill(); ctx.stroke();
 for (const s of [MOZER_STATIONS.forno, MOZER_STATIONS.mesa]) { ctx.strokeStyle = 'rgba(255,201,60,.65)'; ctx.lineWidth = .5; ctx.beginPath(); ctx.ellipse(s.x, s.y + 1, 4, 1.9, 0, 0, 7); ctx.stroke(); }
 ctx.restore();
}
// Readable silhouette at small city zoom: wheels, headlamp, rider, helmet and insulated box.
export function drawMozerMoto(ctx,x,y,ang=0,moving=false,look={}){
 ctx.save();ctx.translate(x,y);ctx.rotate(Number.isFinite(ang)?ang:0);
 const p=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 p(-10,-3,20,8,'rgba(0,0,0,.24)');
 p(-10,-2,5,4,'#16181C');p(6,-2,5,4,'#16181C');p(-9,-1,3,2,'#62676C');p(7,-1,3,2,'#62676C');
 p(-6,-3,13,6,'#AF262D');p(-5,-4,10,2,'#F16A51');p(3,-4,3,8,'#D3D5D5');
 p(7,-2,2,4,'#FFDF84');p(-8,-2,1,4,moving?'#B23935':'#F96055');
 p(-8,-5,7,10,'#211E22');p(-8,-5,7,1,'#DBAC58');p(-8,4,7,1,'#8D653C');p(-6,-2,3,1,'#F5DA9A');p(-6,1,3,1,'#F5DA9A');
 p(-1,-4,5,8,'#29282D');p(0,-5,2,2,'#4C4648');p(0,3,2,2,'#4C4648');
 ctx.fillStyle='#E4D5B7';ctx.beginPath();ctx.ellipse(3,0,3.8,3.3,0,0,Math.PI*2);ctx.fill();
 p(4,-2,2,4,'#263442');p(2,-3,2,1,'#FFFBEC');
 ctx.restore();
}
