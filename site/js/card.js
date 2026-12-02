// Cartão "Eu moro em Guarapari Pixel" (1080x1920) para Stories
import { drawAvatar } from './paint.js';
import { avatarFantasia } from './gente.js';
import { PROF, BAIRRO, SITE, TS } from './config.js';
import { fmt } from './util.js';

const SKY = ['#0B2545', '#13315C', '#8E3B46', '#FF3C38', '#FF8C42', '#FFD166'];

function fitText(ctx, txt, max, size) {
  let s = size;
  do { ctx.font = `${s}px "Press Start 2P"`; s -= 2; } while (ctx.measureText(txt).width > max && s > 16);
}

export async function gerarCartao(m, staticCv) {
  try { await document.fonts.load('40px "Press Start 2P"'); } catch {}
  const W = 1080, H = 1920;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  SKY.forEach((col, i) => { x.fillStyle = col; x.fillRect(0, i * 70, W, 70); });
  x.fillStyle = '#0B2545'; x.fillRect(0, 420, W, H - 420);

  x.textAlign = 'center'; x.fillStyle = '#0B2545';
  x.font = '44px "Press Start 2P"'; x.fillText('EU MORO EM', W / 2 + 4, 154); x.fillStyle = '#FFFFFF'; x.fillText('EU MORO EM', W / 2, 150);
  x.font = '72px "Press Start 2P"'; x.fillStyle = '#0B2545'; x.fillText('GUARAPARI', W / 2 + 6, 266); x.fillText('PIXEL', W / 2 + 6, 356);
  x.fillStyle = '#FFD166'; x.fillText('GUARAPARI', W / 2, 260); x.fillText('PIXEL', W / 2, 350);

  // recorte do mapa ao redor da casa
  const cw = 72, ch = 64, sc = 12;
  let cx, cy;
  if (m.home) { cx = m.home.x * TS + 8; cy = m.home.y * TS + 4; }
  else { const b = BAIRRO[m.b]; cx = (b?.lx ?? 45) * TS; cy = (b?.ly ?? 120) * TS; }
  const sx = Math.max(0, Math.min(staticCv.width/(staticCv.R||1) - cw, cx - cw / 2)), sy = Math.max(0, Math.min(staticCv.height/(staticCv.R||1) - ch, cy - ch / 2));
  const ox = (W - cw * sc) / 2, oy = 460;
  x.fillStyle = '#FFFFFF'; x.fillRect(ox - 12, oy - 12, cw * sc + 24, ch * sc + 24);
  const R = staticCv.R || 1;
  x.drawImage(staticCv, sx * R, sy * R, cw * R, ch * R, ox, oy, cw * sc, ch * sc);
  if (m.home) { // seta sobre a casa
    const hx = ox + (m.home.x * TS - sx) * sc, hy = oy + (m.home.y * TS - sy) * sc;
    x.strokeStyle = '#FFD166'; x.lineWidth = 10; x.strokeRect(hx - 6, hy - 6, 16 * sc + 12, 16 * sc + 12);
    const ay = Math.max(oy + 10, hy - 130);
    x.fillStyle = '#0B2545'; x.fillRect(hx + 64, ay - 4, 64, 84);
    x.fillStyle = '#FFD166';
    x.fillRect(hx + 72, ay, 48, 48); x.fillRect(hx + 52, ay + 48, 88, 12); x.fillRect(hx + 68, ay + 60, 56, 12); x.fillRect(hx + 84, ay + 72, 24, 10);
  }
  // avatar
  x.fillStyle = '#FFFFFF'; x.fillRect(80, 1300, 300, 400);
  x.fillStyle = '#8ECAE6'; x.fillRect(92, 1312, 276, 376);
  avatarFantasia(drawAvatar, x, 120, 1320, 14, m);

  const prof = PROF[m.p] || PROF['faz-tudo'];
  x.textAlign = 'left'; x.fillStyle = '#FFFFFF';
  fitText(x, m.n, 620, 52); x.fillText(m.n, 410, 1390);
  x.fillStyle = '#FFD166'; fitText(x, prof.nome, 620, 30); x.fillText(prof.nome, 410, 1460);
  x.font = '48px sans-serif'; x.fillText(prof.emoji, 410, 1540);
  x.fillStyle = '#B8E0D2'; fitText(x, BAIRRO[m.b]?.nome || '', 560, 30); x.fillText(BAIRRO[m.b]?.nome || '', 480, 1530);
  x.fillStyle = '#FFFFFF'; x.font = '26px "Press Start 2P"'; x.fillText(`MORADOR Nº ${fmt(m.o + 1)}`, 410, 1610);
  if (m.c) { x.fillStyle = '#FF8C42'; fitText(x, m.c.toUpperCase(), 620, 22); x.fillText(m.c.toUpperCase(), 410, 1665); }

  x.textAlign = 'center'; x.fillStyle = '#FFD166'; x.font = '34px "Press Start 2P"';
  x.fillText('@' + SITE.instagram, W / 2, 1810);
  x.fillStyle = '#8ECAE6'; x.font = '20px "Press Start 2P"'; x.fillText('SEGUIU = VIROU MORADOR', W / 2, 1870);
  return new Promise(res => c.toBlob(res, 'image/png'));
}

export async function gerarConquista(emoji,nome,descricao,nivel){
 const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');x.imageSmoothingEnabled=false;
 x.fillStyle='#0B2545';x.fillRect(0,0,1080,1920);
 for(let i=0;i<6;i++){x.fillStyle=SKY[i];x.fillRect(0,i*38,1080,38);}
 x.textAlign='center';x.fillStyle='#FFD166';x.font='bold 62px sans-serif';x.fillText('GUARAPARI PIXEL',540,360);
 x.fillStyle='#13315C';x.fillRect(95,470,890,960);x.strokeStyle='#64E9D3';x.lineWidth=8;x.strokeRect(95,470,890,960);
 x.font='230px sans-serif';x.fillText(emoji,540,850);x.fillStyle='#FFD166';x.font='bold 48px sans-serif';x.fillText('MINHA CONQUISTA',540,1010);
 x.fillStyle='#fff';let size=70;do{x.font='bold '+size+'px sans-serif';size-=2;}while(x.measureText(nome).width>810&&size>24);x.fillText(nome,540,1130);
 x.font='40px sans-serif';x.fillStyle='#B8E0D2';x.fillText(descricao,540,1220);x.fillStyle='#FFD166';x.font='bold 55px sans-serif';x.fillText('NÍVEL '+nivel,540,1330);
 x.font='bold 47px sans-serif';x.fillText('@'+SITE.instagram,540,1680);x.fillStyle='#fff';x.font='32px sans-serif';x.fillText('Construa sua história na cidade',540,1750);
 return new Promise(resolve=>c.toBlob(resolve,'image/png'));
}
