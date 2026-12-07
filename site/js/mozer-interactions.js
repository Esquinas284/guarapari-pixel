// Interações das 5 estações (minigames) do Mozer Pizza 2.0
// Estação 1: Massa | 2: Molho | 3: Cobertura | 4: Forno | 5: Corte | 6: Embalagem

export function handleMassaInteraction(state, pos, cores) {
  // ESTAÇÃO 1 — Arraste para abrir a massa com elasticidade
  // Meta: cobrir 90% da base redonda até 6 cm de raio

  const dist = Math.hypot(pos.x - 150, pos.y - 103);
  if (dist < 70) {
    // Calcula o setor (12 setores)
    const angle = Math.atan2(pos.y - 103, pos.x - 150);
    const sector = (Math.floor((angle + Math.PI) / (Math.PI * 2) * 12) + 12) % 12;
    state.massa.add(sector);
  }

  // Avança automaticamente quando 90% da base está coberta (9+ setores de 10)
  return state.massa.size >= 9;
}

export function handleMolhoInteraction(state, pos, cores, isDragging = false) {
  // ESTAÇÃO 2 — Espiral com concha
  // Jogador arrasta em espiral sobre a pizza
  // Molho sai da concha em fila, acompanhando o arraste
  // Meta: cobrir 70% da massa com molho em padrão espiral (9+ setores)

  const dist = Math.hypot(pos.x - 150, pos.y - 103);
  if (dist < 70 && isDragging) {
    const angle = Math.atan2(pos.y - 103, pos.x - 150);
    const sector = (Math.floor((angle + Math.PI) / (Math.PI * 2) * 12) + 12) % 12;
    state.molho.add(sector);
  }

  return state.molho.size >= 9;
}

export function handleCoberturaInteraction(state, pos, cores) {
  // ESTAÇÃO 3 — Drag-drop de ingredientes
  // Ingredientes no topo (y > 150)
  // Clique na pizza (y < 150) usa o último ingrediente selecionado

  if (pos.y > 150) {
    // Clique em ingrediente
    const itemIndex = Math.floor(pos.x / (300 / Object.keys(cores).length));
    const items = Object.keys(cores);
    const item = items[itemIndex];

    if (item && !state.escolhidos.includes(item)) {
      state.escolhidos.push(item);
      return { tipo: 'selecionou', item };
    }
  } else if (Math.hypot(pos.x - 150, pos.y - 103) < 62 && state.escolhidos.length > 0) {
    // Coloca o último ingrediente selecionado na pizza
    const item = state.escolhidos[state.escolhidos.length - 1];
    state.postos.push({ x: pos.x, y: pos.y, item });
    return { tipo: 'colocou', item };
  }

  return null;
}

export function handleFornoInteraction(state, pos, cores, isDragging = false) {
  // ESTAÇÃO 4 — Pá (esquerda) + girar pizza (centro)
  // Lado esquerdo: pá empurra pizza
  // Centro: arraste em círculo = rotação
  // Meta: tirar quando indicador estiver na zona verde

  if (pos.x < 90) {
    // Lado esquerdo: pá
    return { tipo: 'pa', acao: 'empurrou' };
  } else if (Math.hypot(pos.x - 150, pos.y - 103) < 50 && isDragging) {
    // Centro: girar (usar pos.x - 150 para indicar direção)
    const rotacao = (pos.x - 150) / 50;
    return { tipo: 'girou', rotacao };
  }

  return null;
}

export function handleCorteInteraction(state, pos, cores, corteAlvo = 8) {
  // ESTAÇÃO 5 — Traçar linhas radiais
  // Clique no centro e arraste até a borda = cria corte
  // 8 cortes (ou 24 se gigante)

  const angle = Math.atan2(pos.y - 103, pos.x - 150);
  const corteNum = Math.floor((angle + Math.PI) / (Math.PI * 2) * corteAlvo);

  if (Math.hypot(pos.x - 150, pos.y - 103) > 10) {
    state.cortes.add(corteNum);
  }

  return state.cortes.size >= corteAlvo;
}

export function handleEmbalagemInteraction(state, pos, cores) {
  // ESTAÇÃO 6 — Encaixar fatias na caixa Mozer
  // Renderizar caixa Mozer (vermelho/branco)
  // Pizza com 8 fatias aparece; toques encaixam cada fatia
  // Ordem: fatia por fatia, animação de encaixe

  const corteAlvo = state.corteAlvo || 8;

  // Clique em região de pizza para encaixar próxima fatia
  const dist = Math.hypot(pos.x - 150, pos.y - 103);
  if (dist < 60 && state.fatiasEncaixadas < corteAlvo) {
    state.fatiasEncaixadas = (state.fatiasEncaixadas || 0) + 1;
    return { tipo: 'encaixou', fatia: state.fatiasEncaixadas };
  }

  return null;
}

// Helper: detecta se click está em um dos ingredientes no topo
export function getSelectedIngredient(pos, cores) {
  if (pos.y <= 150) return null;

  const items = Object.keys(cores);
  const itemWidth = 300 / items.length;
  const itemIndex = Math.floor(pos.x / itemWidth);

  return items[itemIndex] || null;
}

// Helper: desenha UI da estação de massa
export function desenharMassaUI(c, state, cores) {
  c.fillStyle = '#fff';
  c.font = 'bold 11px Montserrat,sans-serif';
  c.textAlign = 'center';

  const percentual = Math.round((state.massa.size / 10) * 100);
  c.fillText(`Abertura: ${percentual}%`, 150, 165);

  if (percentual >= 90) {
    c.fillStyle = '#4CAF50';
    c.fillText('✓ Pronto!', 150, 180);
  }
}

// Helper: desenha UI da estação de molho
export function desenharMolhoUI(c, state, cores) {
  c.fillStyle = '#fff';
  c.font = 'bold 11px Montserrat,sans-serif';
  c.textAlign = 'center';

  const percentual = Math.round((state.molho.size / 10) * 100);
  c.fillText(`Cobertura: ${percentual}%`, 150, 165);

  // Desenhar concha no lado esquerdo
  c.fillStyle = '#D44A32';
  c.beginPath();
  c.arc(30, 90, 8, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = '#B83D2B';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(30, 90, 10, 0, Math.PI * 2);
  c.stroke();
}

// Helper: desenha UI da estação de cobertura
export function desenharCoberturaUI(c, state, cores) {
  // Ingredientes em row no topo
  Object.entries(cores).forEach(([item, col], i) => {
    c.fillStyle = col;
    c.fillRect(i * 42.85 + 2, 153, 39, 30);
    c.fillStyle = '#0B1730';
    c.font = 'bold 7px sans-serif';
    c.textAlign = 'center';
    c.fillText(item.slice(0, 7), i * 42.85 + 21, 172);
  });

  c.fillStyle = '#fff';
  c.font = 'bold 10px Montserrat,sans-serif';
  c.textAlign = 'center';
  c.fillText(`Ingredientes: ${state.postos.length}`, 150, 20);
}

// Helper: desenha UI da estação de forno
export function desenharFornoUI(c, state, forno) {
  // Barra de temperatura/progresso
  c.fillStyle = '#FFD166';
  c.fillRect(40, 164, 220, 10);

  // Zona verde (ótimo) - entre 0.5 e 0.7
  c.fillStyle = '#49AA70';
  c.fillRect(152, 164, 44, 10);

  // Zona amarela (perto) - entre 0.3 e 0.5, e 0.7 e 0.9
  c.fillStyle = '#FFA500';
  c.fillRect(104, 164, 44, 10);
  c.fillRect(196, 164, 44, 10);

  // Indicador de progresso
  const t = Math.min(1, forno);
  c.fillStyle = '#fff';
  c.fillRect(40 + t * 220, 160, 3, 18);

  // Texto
  if (forno < 0.3) {
    c.fillStyle = '#FFD166';
    c.font = 'bold 10px Montserrat,sans-serif';
    c.textAlign = 'center';
    c.fillText('Aquecendo...', 150, 155);
  } else if (forno < 0.5) {
    c.fillStyle = '#FFA500';
    c.font = 'bold 10px Montserrat,sans-serif';
    c.textAlign = 'center';
    c.fillText('Começou! Espere até ficar verde...', 150, 155);
  } else if (forno < 0.7) {
    c.fillStyle = '#49AA70';
    c.font = 'bold 10px Montserrat,sans-serif';
    c.textAlign = 'center';
    c.fillText('✓ PERFEITO! Tire agora!', 150, 155);
  } else {
    c.fillStyle = '#E74C3C';
    c.font = 'bold 10px Montserrat,sans-serif';
    c.textAlign = 'center';
    c.fillText('Cuidado, está queimando!', 150, 155);
  }
}

// Helper: desenha UI da estação de corte
export function desenharCorteUI(c, state, corteAlvo) {
  c.fillStyle = '#fff';
  c.font = 'bold 11px Montserrat,sans-serif';
  c.textAlign = 'center';

  c.fillText(`Cortes: ${state.cortes.size}/${corteAlvo}`, 150, 165);

  if (state.cortes.size >= corteAlvo) {
    c.fillStyle = '#4CAF50';
    c.fillText('✓ Pronto!', 150, 180);
  }
}

// Helper: desenha UI da estação de embalagem
export function desenharEmbalagemUI(c, state) {
  const corteAlvo = state.corteAlvo || 8;

  // Desenhar caixa Mozer (vermelho + branco)
  c.fillStyle = '#C8102E'; // Vermelho Mozer
  c.fillRect(45, 50, 150, 100);
  c.fillStyle = '#fff';
  c.fillRect(50, 55, 140, 20);

  // Logo
  c.fillStyle = '#C8102E';
  c.font = 'bold 12px Montserrat,sans-serif';
  c.textAlign = 'center';
  c.fillText('MOZER', 122, 68);

  // Progresso
  c.fillStyle = '#fff';
  c.font = 'bold 10px Montserrat,sans-serif';
  c.fillText(`${state.fatiasEncaixadas || 0}/${corteAlvo} fatias`, 122, 165);
}

export default {
  handleMassaInteraction,
  handleMolhoInteraction,
  handleCoberturaInteraction,
  handleFornoInteraction,
  handleCorteInteraction,
  handleEmbalagemInteraction,
  getSelectedIngredient,
  desenharMassaUI,
  desenharMolhoUI,
  desenharCoberturaUI,
  desenharFornoUI,
  desenharCorteUI,
  desenharEmbalagemUI,
};
