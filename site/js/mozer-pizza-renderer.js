// Renderizador avançado de pizza com múltiplos estados de cozimento
// Suporta: massa crua/cozida, molho, queijo ralado/derretido, ingredientes, cortes, vapor

const COLORS = {
  massaCrua: '#F8DCAB',
  massaCozida: '#D4A574',
  borda: '#E3A95A',
  bordaSombra: '#92502B',
  molho: '#D44A32',
  molhoCozido: '#8B2F1F',
  queijoRalado: '#F6E7AA',
  queijoDerrretido: '#E8C547',
  calabresa: '#B83838',
  tomate: '#E94F40',
  frango: '#C99A62',
  catupiry: '#FFFAE8',
  presunto: '#E9A394',
  ovo: '#FFE186',
  sombra: '#120B10'
};

// Gera padrão pseudo-aleatório determinístico usando seed
function seededRandom(seed, x, y) {
  const s = Math.sin(seed + x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

// Gera contorno irregular para a massa usando pequenas ondulações
function desenharMassaContorno(c, cx, cy, raio, forno, seed = 0) {
  c.beginPath();
  const pontos = 48;
  for (let i = 0; i <= pontos; i++) {
    const angle = (i / pontos) * Math.PI * 2;
    const ruido = seededRandom(seed, Math.cos(angle), Math.sin(angle)) * 2.5;
    const irregularidade = Math.sin(angle * 3) * 1.2 + Math.cos(angle * 5) * 0.8;
    const r = raio + ruido + irregularidade * (1 - forno * 0.3); // Encolhe levemente ao assar
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
}

// Desenha sombra suave sob a pizza
function desenharSombra(c, cx, cy) {
  c.save();
  c.shadowColor = COLORS.sombra;
  c.shadowBlur = 15;
  c.shadowOffsetY = 8;
  c.fillStyle = COLORS.sombra;
  c.beginPath();
  c.ellipse(cx, cy, 69, 61, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// Desenha a massa com textura de farinha
function desenharMassa(c, cx, cy, forno, state) {
  // Contorno da borda
  const bordGradient = c.createRadialGradient(cx - 10, cy - 20, 15, cx, cy, 68);
  bordGradient.addColorStop(0, '#FFE0A0');
  bordGradient.addColorStop(0.65, '#E3A95A');
  bordGradient.addColorStop(1, '#92502B');
  c.fillStyle = bordGradient;
  desenharMassaContorno(c, cx, cy, 64, forno, 1337);
  c.fill();

  // Cores da massa (branca crua → marrom cozida)
  const corMassa = forno < 0.3 ? COLORS.massaCrua : forno < 0.7 ? '#E8CCAA' : COLORS.massaCozida;
  c.fillStyle = corMassa;
  desenharMassaContorno(c, cx, cy, 55, forno, 1337);
  c.fill();

  // Textura de farinha com pequenas manchas e bolhas
  c.fillStyle = 'rgba(255, 240, 180, 0.15)';
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const dist = 20 + seededRandom(42 + i, Math.cos(angle), Math.sin(angle)) * 25;
    const x = cx + dist * Math.cos(angle);
    const y = cy + dist * Math.sin(angle);
    const size = 1 + seededRandom(100 + i, x, y) * 1.5;
    c.beginPath();
    c.arc(x, y, size, 0, Math.PI * 2);
    c.fill();
  }

  // Bolhas pequenas na massa
  c.fillStyle = 'rgba(220, 180, 100, 0.25)';
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + forno * 0.5;
    const dist = 25 + seededRandom(55 + i, Math.cos(angle), Math.sin(angle)) * 20;
    const x = cx + dist * Math.cos(angle);
    const y = cy + dist * Math.sin(angle);
    const size = 0.5 + seededRandom(150 + i, x, y) * 1;
    c.beginPath();
    c.arc(x, y, size, 0, Math.PI * 2);
    c.fill();
  }
}

// Desenha molho com textura manchada
function desenharMolho(c, cx, cy, setorsMolho, forno) {
  if (setorsMolho.size === 0) return;

  const corMolho = forno < 0.4 ? '#D44A32' : forno < 0.75 ? '#B83D2B' : '#8B2F1F';

  for (const setor of setorsMolho) {
    const angle = (setor + 0.5) * Math.PI / 6;
    const angleStart = setor * Math.PI / 6 - Math.PI / 12;
    const angleEnd = (setor + 1) * Math.PI / 6 - Math.PI / 12;

    // Desenhar molho como "mancha" radial
    c.fillStyle = corMolho;
    c.beginPath();
    c.arc(cx, cy, 28, angleStart, angleEnd, false);
    c.lineTo(cx, cy);
    c.fill();

    // Sombreado irregular para textura
    const texturaCor = forno < 0.4 ? 'rgba(140, 50, 30, 0.3)' : 'rgba(100, 30, 15, 0.4)';
    c.fillStyle = texturaCor;
    for (let i = 0; i < 3; i++) {
      const rnd = seededRandom(200 + setor * 10 + i, Math.cos(angle), Math.sin(angle));
      const dist = 8 + rnd * 15;
      const ang = angle + (rnd - 0.5) * 0.3;
      const x = cx + dist * Math.cos(ang);
      const y = cy + dist * Math.sin(ang);
      const size = 1 + rnd * 2;
      c.beginPath();
      c.arc(x, y, size, 0, Math.PI * 2);
      c.fill();
    }
  }
}

// Desenha queijo (ralado antes, derretido depois)
function desenharQueijo(c, cx, cy, forno, state) {
  // Queijo ralado (antes do forno): pontinhos com textura
  if (forno < 0.5) {
    c.fillStyle = COLORS.queijoRalado;
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2;
      const dist = 15 + seededRandom(300 + i, Math.cos(angle), Math.sin(angle)) * 25;
      const x = cx + dist * Math.cos(angle);
      const y = cy + dist * Math.sin(angle);
      const size = 1.2 + seededRandom(350 + i, x, y) * 1.8;
      c.beginPath();
      c.arc(x, y, size, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    // Queijo derretido: lisa, brilhante, ligeiramente dourada
    c.fillStyle = COLORS.queijoDerrretido;
    c.beginPath();
    c.arc(cx, cy, 50, 0, Math.PI * 2);
    c.fill();

    // Brilho sutil do queijo derretido
    const brilhoGrad = c.createRadialGradient(cx - 12, cy - 15, 5, cx, cy, 50);
    brilhoGrad.addColorStop(0, 'rgba(255, 255, 220, 0.4)');
    brilhoGrad.addColorStop(0.5, 'rgba(255, 255, 200, 0.1)');
    brilhoGrad.addColorStop(1, 'rgba(255, 255, 220, 0)');
    c.fillStyle = brilhoGrad;
    c.beginPath();
    c.arc(cx, cy, 50, 0, Math.PI * 2);
    c.fill();
  }
}

// Desenha ingredientes posicionados
function desenharIngredientes(c, cx, cy, postos, forno) {
  for (const p of postos) {
    const item = p.item;
    const cor = COLORS[item] || '#FF6B6B';

    // Sombra suave do ingrediente
    c.fillStyle = `rgba(0, 0, 0, 0.15)`;
    c.beginPath();
    c.arc(p.x + 1, p.y + 1.5, 5.2, 0, Math.PI * 2);
    c.fill();

    // Desenho do ingrediente com cor característica
    c.fillStyle = cor;
    c.shadowColor = cor;
    c.shadowBlur = 2;
    c.beginPath();

    // Diferentes formas para cada ingrediente
    if (item === 'calabresa') {
      // Calabresa: círculo com pequenas variações
      c.arc(p.x, p.y, 5, 0, Math.PI * 2);
    } else if (item === 'tomate') {
      // Tomate: um pouco maior, levemente achatado
      c.ellipse(p.x, p.y, 5.5, 4.5, 0, 0, Math.PI * 2);
    } else if (item === 'frango') {
      // Frango: formato mais irregular
      c.beginPath();
      c.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = `rgba(201, 154, 98, 0.5)`;
      c.arc(p.x - 1.5, p.y - 1, 2, 0, Math.PI * 2);
    } else if (item === 'catupiry') {
      // Catupiry: branco/creme, formato arredondado
      c.arc(p.x, p.y, 4.8, 0, Math.PI * 2);
    } else if (item === 'presunto') {
      // Presunto: rosado, forma quadrada/retangular
      c.rect(p.x - 4, p.y - 3.5, 8, 7);
    } else if (item === 'ovo') {
      // Ovo: duas cores (branco e gema)
      c.fillStyle = '#FFE186';
      c.arc(p.x, p.y, 5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#FFD700';
      c.arc(p.x, p.y, 2, 0, Math.PI * 2);
    } else if (item === 'queijo') {
      // Queijo: amarelo forte
      c.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    } else {
      c.arc(p.x, p.y, 5, 0, Math.PI * 2);
    }

    c.fill();
    c.shadowBlur = 0;
  }
}

// Desenha cortes (linhas radiais dividindo fatias)
function desenharCortes(c, cx, cy, setoresCortes, corteAlvo) {
  c.strokeStyle = '#5C3527';
  c.lineWidth = 1.5;

  for (const setor of setoresCortes) {
    const angle = setor * Math.PI * 2 / corteAlvo - Math.PI;
    const x2 = cx + 54 * Math.cos(angle);
    const y2 = cy + 54 * Math.sin(angle);
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(x2, y2);
    c.stroke();
  }
}

// Desenha vapor saindo da pizza (animado)
function desenharVapor(c, cx, cy, forno, tempo) {
  if (forno < 0.3) return; // Vapor só aparece após começar a assar

  c.globalAlpha = 0.4;
  c.fillStyle = '#FFFFFF';

  for (let i = 0; i < 4; i++) {
    const offset = (tempo * 0.003 + i * 0.1) % 1;
    const vy = offset * 20;
    const jitter = Math.sin(tempo * 0.002 + i) * 3;

    c.beginPath();
    c.arc(cx - 10 + jitter, cy - 35 - vy, 2 + offset * 2, 0, Math.PI * 2);
    c.fill();

    c.beginPath();
    c.arc(cx + 10 + jitter, cy - 35 - vy, 1.5 + offset * 1.5, 0, Math.PI * 2);
    c.fill();
  }

  c.globalAlpha = 1;
}

// Renderizador principal
export function renderPizza(c, state, options = {}) {
  const { cx = 150, cy = 103, tempo = 0 } = options;

  // Desenhar sombra
  desenharSombra(c, cx, cy);

  // Camadas em ordem: borda, massa, molho, queijo, ingredientes, cortes, vapor, brilho

  // Massa (contorno irregular + textura)
  desenharMassa(c, cx, cy, state.forno, state);

  // Molho (antes do forno, quando marrom-avermelhado)
  if (state.etapa >= 2) {
    desenharMolho(c, cx, cy, state.molho, state.forno);
  }

  // Queijo (antes cru ralado, depois derretido brilhante)
  if (state.etapa >= 3) {
    desenharQueijo(c, cx, cy, state.forno, state);
  }

  // Ingredientes colocados
  if (state.etapa >= 3 && state.postos.length > 0) {
    desenharIngredientes(c, cx, cy, state.postos, state.forno);
  }

  // Cortes (linhas visíveis)
  if (state.etapa >= 5 && state.cortes.size > 0) {
    desenharCortes(c, cx, cy, state.cortes, state.corteAlvo || 8);
  }

  // Vapor (depois do forno)
  if (state.etapa >= 4 && state.forno > 0.3) {
    desenharVapor(c, cx, cy, state.forno, tempo);
  }
}

export default { renderPizza };
