// Fachada Mozer na orla, com a marca vetorial redesenhada da referência autorizada.
const marca = new Image(); marca.src = new URL('../img/mozer/logo.svg', import.meta.url).href;
export function desenharMozer(ctx, l, P, pixelText) {
  const x = l.x * 8, y = l.y * 8;
  P(ctx, x - 5, y + 27, 54, 8, '#D4C3A8');
  for (let i = 0; i < 7; i++) P(ctx, x - 4 + i * 8, y + 28, 1, 6, '#B7A78E');
  P(ctx, x + 1, y + 7, 38, 22, '#17191E');
  P(ctx, x + 1, y + 7, 38, 1, '#A8783D');
  P(ctx, x - 1, y + 4, 42, 7, '#252025');
  P(ctx, x, y + 4, 40, 1, '#E2AA59');
  if (marca.complete && marca.naturalWidth) { ctx.save(); ctx.shadowColor='#FFB14B'; ctx.shadowBlur=4; ctx.drawImage(marca,x+5,y-3,28,22); ctx.restore(); }
  else { ctx.save();ctx.font='italic bold 6px Georgia,serif';ctx.fillStyle='#F9D48D';ctx.fillText('Mozer',x+5,y+9);ctx.restore(); }
  P(ctx, x + 4, y + 12, 31, 15, '#A66B42');
  P(ctx, x + 5, y + 13, 29, 13, '#31404A');
  P(ctx, x + 6, y + 14, 9, 11, '#E5A85A');
  P(ctx, x + 7, y + 16, 7, 8, '#693A28'); // forno a lenha na vitrine
  P(ctx, x + 8, y + 19, 5, 4, '#E96936'); P(ctx, x + 10, y + 17, 2, 3, '#FFD166');
  P(ctx, x + 16, y + 13, 1, 13, '#D1C1A6');
  P(ctx, x + 22, y + 14, 9, 11, '#D3BB89'); // porta
  P(ctx, x + 30, y + 18, 1, 2, '#F9D48D');
  P(ctx, x + 2, y + 26, 36, 2, '#B4683D');
  P(ctx, x + 25, y - 2, 4, 6, '#4A3631'); // chaminé
  P(ctx, x + 27, y - 6, 2, 3, 'rgba(239,227,210,.65)');
  for (const tx of [x - 4, x + 39]) { // mesinhas e guarda-sóis
    P(ctx, tx, y + 26, 1, 7, '#6B4423'); P(ctx, tx - 3, y + 25, 7, 2, '#E8BC72');
    P(ctx, tx - 4, y + 20, 9, 2, '#A73E35'); P(ctx, tx, y + 19, 1, 6, '#67564C');
  }
  P(ctx, x - 4, y + 34, 8, 1, '#457755'); P(ctx, x + 37, y + 34, 8, 1, '#457755');
  // Vaga e moto de entrega, sem obstruir a porta.
  P(ctx, x + 42, y + 29, 11, 1, '#F5E1B3'); P(ctx, x + 45, y + 27, 7, 2, '#B33C38');
  for (const wx of [x + 45, x + 51]) P(ctx, wx, y + 30, 2, 2, '#24252D');
}
