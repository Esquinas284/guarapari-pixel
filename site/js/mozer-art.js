// Fachada Mozer na orla, com a marca vetorial redesenhada da referência autorizada.
export function desenharMozer(ctx, l, P, pixelText) {
  const x = l.x * 8, y = l.y * 8;
  P(ctx, x - 5, y + 27, 54, 8, '#D4C3A8');
  for (let i = 0; i < 7; i++) P(ctx, x - 4 + i * 8, y + 28, 1, 6, '#B7A78E');
  P(ctx, x + 2, y + 31, 38, 3, 'rgba(0,0,0,.3)');
  P(ctx, x + 1, y + 7, 38, 22, '#17191E');
  P(ctx, x + 1, y + 8, 2, 19, '#5E4638');P(ctx, x + 37, y + 8, 2, 19, '#342829');
  for(let i=0;i<6;i++){P(ctx,x+3+i*6,y+8,5,2,'#50372C');P(ctx,x+4+i*6,y+9,4,1,'#6D4A34');}
  P(ctx, x + 1, y + 7, 38, 1, '#A8783D');
  P(ctx, x - 1, y + 4, 42, 7, '#252025');
  P(ctx, x, y + 4, 40, 1, '#E2AA59');
  // Letreiro: placa preta com borda dourada, emblema (bandeira + fatia) e MOZER legível no mapa.
  P(ctx, x + 31, y - 9, 4, 6, '#4A3631'); P(ctx, x + 32, y - 12, 2, 3, 'rgba(239,227,210,.6)'); // chaminé do forno
  P(ctx, x + 1, y - 4, 38, 11, '#C9963E');
  P(ctx, x + 2, y - 3, 36, 9, '#0B0B0D');
  P(ctx, x + 4, y - 1, 2, 5, '#139A4E'); P(ctx, x + 6, y - 1, 2, 5, '#FFF8E6'); P(ctx, x + 8, y - 1, 2, 5, '#D7171F');
  P(ctx, x + 5, y - 2, 6, 2, '#E6B04A'); P(ctx, x + 6, y - 2, 4, 1, '#D7171F'); P(ctx, x + 7, y - 2, 1, 1, '#FFD44C'); // fatia
  P(ctx, x + 6, y - 6, 1, 2, '#D7171F'); P(ctx, x + 8, y - 7, 1, 3, '#D7171F'); // fumaça da logo
  ctx.save(); ctx.shadowColor = '#FFB14B'; ctx.shadowBlur = 3;
  pixelText(ctx, 'MOZER', x + 13, y - 1, '#F6CF67');
  ctx.restore();
  P(ctx, x + 13, y + 5, 22, 1, '#9B6A24');
  // Toldo listrado nas cores da marca, sobre a vitrine e a porta.
  for (let i = 0; i < 9; i++) P(ctx, x + 2 + i * 4, y + 11, 4, 3, ['#139A4E', '#FFF8E6', '#D7171F'][i % 3]);
  for (let i = 0; i < 9; i++) P(ctx, x + 3 + i * 4, y + 14, 2, 1, ['#0E7A3D', '#E8DFC8', '#A81118'][i % 3]);
  P(ctx, x + 4, y + 15, 31, 12, '#A66B42');
  P(ctx, x + 5, y + 16, 29, 10, '#31404A');
  P(ctx, x + 6, y + 17, 9, 8, '#E5A85A');
  P(ctx, x + 7, y + 18, 7, 6, '#693A28'); // forno a lenha na vitrine
  P(ctx, x + 8, y + 20, 5, 3, '#E96936'); P(ctx, x + 10, y + 19, 2, 2, '#FFD166');
  P(ctx, x + 16, y + 16, 1, 10, '#D1C1A6');
  P(ctx, x + 17, y + 15, 9, 13, '#D3BB89'); // porta alinhada ao acesso
  P(ctx, x + 18, y + 16, 7, 10, '#3C4A4D');P(ctx, x + 19, y + 17, 2, 8, '#A9C4C4');
  P(ctx, x + 24, y + 21, 1, 2, '#F9D48D');
  P(ctx, x + 27, y + 17, 6, 8, '#A77D52');P(ctx,x+28,y+18,4,6,'#D4B47B');
  for(let i=0;i<3;i++)P(ctx,x+29,y+19+i*2,2,1,'#7F4131');
  P(ctx,x+17,y+28,9,3,'#805033');P(ctx,x+18,y+28,7,1,'#E2BD81');
  P(ctx, x + 2, y + 26, 36, 2, '#B4683D');
  for (const tx of [x - 4, x + 39]) { // mesinhas e guarda-sóis
    P(ctx, tx, y + 26, 1, 7, '#6B4423'); P(ctx, tx - 3, y + 25, 7, 2, '#E8BC72');
    P(ctx, tx - 4, y + 20, 9, 2, '#A73E35'); P(ctx, tx, y + 19, 1, 6, '#67564C');
  }
  P(ctx, x - 4, y + 34, 8, 1, '#457755'); P(ctx, x + 37, y + 34, 8, 1, '#457755');
  // Vaga e moto de entrega, sem obstruir a porta.
  P(ctx,x+42,y+29,11,1,'#F5E1B3');P(ctx,x+44,y+27,8,2,'#B33C38');
  P(ctx,x+44,y+23,4,4,'#201B1B');P(ctx,x+44,y+23,4,1,'#D4A653');P(ctx,x+49,y+24,1,3,'#B7BFBC');P(ctx,x+50,y+24,2,1,'#D4D7D3');
  for(const wx of [x+45,x+51]){P(ctx,wx,y+30,2,2,'#24252D');P(ctx,wx,y+30,1,1,'#909093');}
}
