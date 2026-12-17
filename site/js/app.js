import { acenderRadium } from './radium.js';
import { afastarDoTrilho } from './trilhos.js';
import { telasObras } from './obras-ui.js';
import { luzesNatal, desenharPortal, focosObras } from './natal-cidade.js';
import { TRAFFIC_SHIFTS, TRAFFIC_EQUIPMENT, availableTrafficEquipment, recordTrafficShift } from './trafego-aereo.js';
import { AIRPORT, AIR_STATIONS, AIR_JOBS, AIR_STAGES, AIR_LIVERIES, AIR_SPOT_IDS, airAvailable, airStage, airComplete, airLiveries, airBoard, airDay, dailyFlight, recordAirDay } from './aviacao.js';
import { CHAMADOS,nivelBrigada,chamadoDisponivel,atualizarChamado } from './brigada.js';
import { QUARTEL_POSTOS } from './quartel.js';
import { towerSchedule } from './torre.js';
import { paintAircraft } from './aeroporto-art.js';
import { FESTIVAL, SPECIALTIES, matchesActivity, joystickVector } from './mare58.js';
import { TITULO_FUNDADOR,arrobaFundador,lookNaruto } from './fundador.js';
import {GRAPHICS,graphicMode,graphicSettings,cameraTarget,smoothCamera} from './visual52.js';
import { DAILY_ACTIVITIES } from './diario.js';
import { findResidents,photoCrop,cleanPlaces,togglePlace,routeDistance,citySignature,onceResult } from './qualidade.js';
import { DRIVE_MODES,driveMode } from './direcao.js';
import { chaveAcao } from './interacoes.js';
import { PAINTS } from './cidade-viva.js';
import { natalStatus } from './natal.js';
import { temPresenteKiss,skinLegada } from './kiss.js';
import { benefits,mural,TIERS,SKINS,canGesture } from './apoiadores.js';
import { drawSupportSkin } from './apoio-visual.js';
import { GESTOS } from './social.js';
import { paradaMaisProxima,podeEmbarcar,nomeParada,ordenarParadas,acaoOnibus,distribuirRotulos } from './onibus.js';
import { aventura } from './aventura.js';
import { MAP_W, MAP_H, TS, SITE, BAIRROS, BAIRRO, PROF, LANDMARKS, AREAS_INFO, FRASES_MONAZITO, QUARTEL, QUARTEL_PORTA } from './config.js';
import { buildWorld } from './world.js';
import { PATRIMONIO } from './balanco.js';
import {GARAGE_IDS,CAR_IDS,DECOR,TOURS,tourPoints} from './horizontes.js';
import { metas, recomendar, etapaInicial } from './guia.js';
import { cameraMapa,tela as mapaTela,mundo as mapaMundo,zoomMapa,moverMapa } from './mapnav.js';
import { ROTEIROS, construirRoteiro, validarRoteiro, registrarVisita, filtrarPontos, deliveryRun, deliveryStop, deliveryAnswer } from './campo.js';
import { paintStatic, assignHomes, drawAvatar } from './paint.js';
import { turnoMozer } from './mozer.js';
import { MOZER_DOOR } from './mozer-room.js';
import { RECIPES } from './mozer-rules.js';
import { Live } from './live.js';
import { Gente, profTxt, avatarFantasia } from './gente.js';
import { Jogo, N_CONCHAS } from './jogo.js';
import { perfilCarro,desenharCarroHD } from './veiculos.js';
import { montarEditor } from './avatar.js';
import { Progresso, LOJA, PREMIO_DIA } from './progresso.js';
import { visualDoMorador } from './boneco.js';
import { codigoVisual } from './boneco.js';
import { pescar, frescobol, surf, caranguejos, roleta, PEIXES, setActivityQuality } from './minigames.js';
import { JOGOS_TRABALHO } from './trabalhos.js';
import { CASOS, atendimento } from './atendimentos.js';
import { PLANTOES,serviceOrders,cleanShiftLog,addShiftLog } from './plantao53.js';
import { TRABALHOS, CARGOS, QUESTS, QID, xpParaNivel, trabalhoDoMorador } from './quests.js';
import { ITENS, PLANTAS, RECEITAS, UPGRADES } from './economia.js';
import { ILHAS, BICHOS } from './ilhas.js';
import { tutorial } from './tutoriais.js';
import { loadCity } from './data.js';
import * as multiplayer from './online.js';
import {meetingTarget,meetingLink} from './salas.js';
import { gerarCartao, gerarConquista } from './card.js';
import { esc, fmt, semAcento, brtNow, pixelText } from './util.js';
import { eventoAgora, proximoEvento, multEvento } from './eventos.js';
import { QG_PORTA } from './policia.js';

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
const VIDEO = params.has('video');            // ?video  (sem interface)   ?video=manual (quadro a quadro via GP.render)
const MANUAL = params.get('video') === 'manual';
// modo leve: celular fraco (pouca memória/poucos núcleos), ou escolhido no perfil
const QUAL = (() => { try { return localStorage.getItem('gp_qualidade'); } catch { return null; } })();
const QUALITY=graphicMode(params.has('leve')?'leve':QUAL),settings=graphicSettings(QUALITY,{memory:navigator.deviceMemory||8,cores:navigator.hardwareConcurrency||8});
const LEVE=settings.light;
document.body.classList.toggle('graphics-light', LEVE);
setActivityQuality(LEVE);
let forcedHour = params.has('hora') ? Number(params.get('hora')) : null;
if (VIDEO) document.body.classList.add('video');

const WORLD_W = MAP_W * TS, WORLD_H = MAP_H * TS;
const cv = $('#map'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
const cam = { x: 0, y: 0, z: 2 };   // z = px de tela (CSS) por px do mundo
let fly = null, highlight = null;
let city, world, staticCv, live, stats, byU = new Map(), info, gente = null, follow = null, jogo = null;
const jogando = () => !!jogo?.on;
const naPraca = () => document.body.classList.contains('na-praca');

// ---------- câmera (zoom em degraus inteiros = pixels sempre nítidos) ----------
const lvlMin = () => Math.max(1, Math.ceil((W * DPR) / WORLD_W));
const lvlMax = () => Math.round(8 * DPR);
const zOf = lvl => lvl / DPR;
const snapZ = z => zOf(Math.max(lvlMin(), Math.min(lvlMax(), Math.round(z * DPR))));
function clampCam() {
  const vw = W / cam.z, vh = H / cam.z;
  cam.x = vw >= WORLD_W ? (WORLD_W - vw) / 2 : Math.max(0, Math.min(WORLD_W - vw, cam.x));
  cam.y = vh >= WORLD_H ? (WORLD_H - vh) / 2 : Math.max(0, Math.min(WORLD_H - vh, cam.y));
}
function resize() {
  if (VIDEO) {
    // resolução fixa de produção, independente da janela (o vídeo sai sempre igual)
    DPR = 1; W = Number(params.get('w')) || 1080; H = Number(params.get('h')) || 1920;
    cv.width = W; cv.height = H;
    const k = Math.min(innerWidth / W, innerHeight / H);
    Object.assign(cv.style, { width: W * k + 'px', height: H * k + 'px', left: (innerWidth - W * k) / 2 + 'px', top: (innerHeight - H * k) / 2 + 'px' });
    return;
  }
  const mobile=matchMedia('(max-width:759px), (pointer:coarse) and (max-height:540px)').matches;
  DPR=graphicSettings(QUALITY,{memory:navigator.deviceMemory||8,cores:navigator.hardwareConcurrency||8,mobile,dpr:window.devicePixelRatio||1}).ratio;
  const rect=cv.getBoundingClientRect();W=Math.max(1,Math.round(rect.width||innerWidth));H=Math.max(1,Math.round(rect.height||innerHeight));
  const cw=Math.round(W*DPR),ch=Math.round(H*DPR);if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch;}
  cam.z = snapZ(cam.z); clampCam();
}
function zoomAt(sx, sy, nz, snap = true) {
  nz = Math.max(zOf(lvlMin()), Math.min(zOf(lvlMax()), nz));
  if (snap) nz = snapZ(nz);
  const wx = cam.x + sx / cam.z, wy = cam.y + sy / cam.z;
  cam.z = nz; cam.x = wx - sx / nz; cam.y = wy - sy / nz; clampCam();
}
const stepZ = (dir) => zOf(Math.max(lvlMin(), Math.min(lvlMax(), Math.round(cam.z * DPR) + dir * Math.max(1, Math.round(DPR)))));
function sheetOpen() { return !$('#sheet').classList.contains('hidden'); }
function flyTo(wx, wy, z = cam.z, ms = 900) {
  z = snapZ(z);
  const mobile = W < 760;
  const fy = sheetOpen() && mobile ? H * 0.3 : H / 2;
  const fx = sheetOpen() && !mobile ? (W - 420) / 2 : W / 2;
  fly = { t0: performance.now(), ms, from: { ...cam }, to: { z, x: wx - fx / z, y: wy - fy / z } };
}
function stepFly(now) {
  if (!fly) return;
  const k = Math.max(0, Math.min(1, (now - fly.t0) / fly.ms)), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
  // interpola em escala logarítmica para o zoom parecer natural
  cam.z = Math.exp(Math.log(fly.from.z) + (Math.log(fly.to.z) - Math.log(fly.from.z)) * e);
  cam.x = fly.from.x + (fly.to.x - fly.from.x) * e; cam.y = fly.from.y + (fly.to.y - fly.from.y) * e;
  if (k >= 1) { cam.z = fly.to.z; cam.x = fly.to.x; cam.y = fly.to.y; fly = null; }
  clampCam();
}

// ---------- seguir um morador ----------
function stepFollow() {
  if (!follow || fly) return;
  const st = gente.cur.get(follow); if (!st) return;
  const mobile = W < 760, fy = sheetOpen() && mobile ? H * 0.3 : H / 2, fx = sheetOpen() && !mobile ? (W - 420) / 2 : W / 2;
  const tx = st.x - fx / cam.z, ty = st.y - fy / cam.z;
  cam.x += (tx - cam.x) * 0.12; cam.y += (ty - cam.y) * 0.12; clampCam();
}
function startFollow(m) {
  const st = gente?.cur.get(m); if (!st) return;
  follow = st.hidden ? null : m; gente.focus = m; highlight = null;
  if (st.hidden && m.home) highlight = { x: m.home.x * TS, y: m.home.y * TS, top: buildingTop(m.home) };
  flyTo(st.x, st.y, Math.max(cam.z, 6), 1000);
  updFollowChip();
}
function stopFollow() { if (!follow) return; follow = null; updFollowChip(); }
function updFollowChip() {
  const el = $('#seguindo');
  if (!follow) { el.hidden = true; return; }
  const st = gente.cur.get(follow);
  el.hidden = false;
  el.querySelector('span').innerHTML = `📍 <b>@${esc(follow.u)}</b> · ${st ? st.emoji + ' ' + esc(st.nome) : ''}`;
}

// ---------- entrada ----------
const ptrs = new Map();
let drag = null, pinch = null, tap = null;
cv.addEventListener('pointerdown', e => {
  try { cv.setPointerCapture(e.pointerId); } catch {}
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); fly = null; hideHint();
  if (ptrs.size === 1) { drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; tap = { x: e.clientX, y: e.clientY, t: performance.now() }; }
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z }; tap = null; drag = null; }
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, false);
    pinch.mx = (a.x + b.x) / 2; pinch.my = (a.y + b.y) / 2;
  } else if (drag && !jogando()) {
    cam.x = drag.cx - (e.clientX - drag.x) / cam.z; cam.y = drag.cy - (e.clientY - drag.y) / cam.z; clampCam();
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) { tap = null; stopFollow(); }
  }
});
const up = e => {
  if (e.type === 'pointerup' && tap && ptrs.size === 1 && performance.now() - tap.t < 450) onTap(e.clientX, e.clientY);
  if (pinch && ptrs.size === 2) zoomAt(pinch.mx ?? W / 2, pinch.my ?? H / 2, cam.z, true); // encaixa no degrau nítido
  ptrs.delete(e.pointerId); tap = null;
  if (ptrs.size < 2) pinch = null;
  if (ptrs.size === 1) { const [p] = ptrs.values(); drag = { x: p.x, y: p.y, cx: cam.x, cy: cam.y }; } else drag = null;
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
let wheelLock = 0;
cv.addEventListener('wheel', e => {
  e.preventDefault(); fly = null;
  const now = performance.now(); if (now - wheelLock < 90) return; wheelLock = now;
  zoomAt(e.clientX, e.clientY, stepZ(e.deltaY < 0 ? 1 : -1));
}, { passive: false });
cv.addEventListener('dblclick', e => zoomAt(e.clientX, e.clientY, stepZ(2)));

function buildingTop(lot) {
  const f = lot.moradores?.length || 0, bottom = lot.y * TS + 15;
  return f <= 1 ? bottom - 17 : f === 2 ? bottom - 20 : bottom - (4 * Math.min(f, 14) + 3) - 4;
}
function onTap(sx, sy) {
  if (jogando() && (sheetOpen() || !$('#dlg').hidden || !$('#chatBox').hidden || $('#mg') || $('#tut') || $('#accountDialog')?.open)) return;
  const wx = cam.x + sx / cam.z, wy = cam.y + sy / cam.z;
  if (jogando() && jogo.dentro) return jogo.tapDentro(sx * DPR, sy * DPR);
  if (jogando() && jogo.ilha) return jogo.tapIlha(sx * DPR, sy * DPR);
  if (jogando()) {
    const marker=poiHits.find(p=>Math.hypot(sx-p.sx,sy-p.sy)<p.r);if(marker)return openPoint(marker.id);
    const who = gente?.hit(wx, wy, Math.max(5, 16 / cam.z));
    if (who && Math.hypot(gente.cur.get(who).x - jogo.p.x, gente.cur.get(who).y - jogo.p.y) < 40) return falarCom(who);
    return jogo.tap(wx, wy);
  }
  const who = gente?.hit(wx, wy, Math.max(5, 16 / cam.z));
  if (who) return openPerfil(who, true);
  if (Math.hypot(wx - live.crab.x, wy - live.crab.y) < 12) { toast('🦀 "' + FRASES_MONAZITO[Math.floor(Math.random() * FRASES_MONAZITO.length)] + '"'); return; }
  const tx = Math.floor(wx / TS);
  for (let dy = 0; dy <= 8; dy++) {
    const ty = Math.floor(wy / TS) + dy;
    if (ty >= MAP_H || tx < 0 || tx >= MAP_W) break;
    const id = world.lotMap[ty * MAP_W + tx];
    if (id < 0) continue;
    const lot = world.lots[id];
    if (lot.moradores?.length && wy >= buildingTop(lot) - 2) return openLote(lot);
    if (dy === 0) return openBairro(BAIRRO[lot.b]);
  }
  const txx = wx / TS, tyy = wy / TS;
  const hit = [...LANDMARKS, ...AREAS_INFO].find(l => txx >= l.x && txx < l.x + l.w && tyy >= l.y && tyy < l.y + l.h);
  if (hit) return openLandmark(hit);
  const b = BAIRROS.find(b => b.bx0 != null && txx >= b.bx0 - 1 && txx <= b.bx1 + 1 && tyy >= b.by0 - 1 && tyy <= b.by1 + 1);
  if (b) openBairro(b);
}

// ---------- luz (hora real de Guarapari) ----------
function lightAt(h) {
  let night = 0;
  if (h >= 19.5 || h < 4.5) night = 1;
  else if (h >= 18) night = (h - 18) / 1.5;
  else if (h < 6) night = 1 - (h - 4.5) / 1.5;
  const golden = Math.max(0, 1 - Math.abs(h - 17.6) / 1.1) + 0.6 * Math.max(0, 1 - Math.abs(h - 5.8) / 0.8);
  return { night, golden: Math.min(1, golden) };
}
const brtOff = Math.round((brtNow().getTime() - Date.now()) / 60000) * 60000;
function clockNow() { // segundos do dia em Guarapari (contínuo) + fim de semana
  if (forcedHour != null) { const s = forcedHour * 3600 + performance.now() / 1000; return { s: s % 86400, fds: params.has('fds') }; }
  const d = new Date(Date.now() + brtOff);
  return { s: d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000, fds: params.has('fds') || d.getDay() === 0 || d.getDay() === 6 };
}
function hourNow() { if (forcedHour != null) return forcedHour; const d = brtNow(); return d.getHours() + d.getMinutes() / 60; }

// ---------- renderização ----------
let poiHits=[],poiCache=[],poiTime=0;
function drawPoints(toScreen){
 poiHits=[];if(!jogo?.on||jogo.dentro||jogo.ilha||jogo.corrida||sheetOpen()||!$('#chatBox').hidden||$('#mg')||$('#tut')||$('#accountDialog')?.open)return;
 if(performance.now()-poiTime>500||!poiCache.length){poiCache=jogo.pontosGuia();poiTime=performance.now();}
 const candidates=poiCache.map(p=>{const [sx,sy]=toScreen(p.x,p.y-10);return {...p,sx,sy,d:Math.hypot(p.x-jogo.p.x,p.y-jogo.p.y)};}).filter(p=>p.sx>20&&p.sx<W-20&&p.sy>Math.min(205,H*.32)&&p.sy<H-126).sort((a,b)=>Number(b.id==='trabalho'||b.id==='casa')-Number(a.id==='trabalho'||a.id==='casa')||a.d-b.d);
 ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.textAlign='center';ctx.textBaseline='middle';
 for(const p of candidates){if(poiHits.length>=6||poiHits.some(q=>Math.hypot(p.sx-q.sx,p.sy-q.sy)<48))continue;poiHits.push({...p,r:20});const near=p.d<p.limite&&jogo.p.modo==='pe';ctx.fillStyle='#0B1730';ctx.fillRect(p.sx-16,p.sy-16,32,32);ctx.fillStyle=near?'#FFD166':'#13315C';ctx.fillRect(p.sx-13,p.sy-13,26,26);ctx.font='17px sans-serif';ctx.fillText(p.emoji,p.sx,p.sy+1);if(near){ctx.font='bold 12px sans-serif';const w=ctx.measureText(p.nome).width+12;ctx.fillStyle='#0B1730';ctx.fillRect(p.sx-w/2,p.sy+18,w,19);ctx.fillStyle='#FFD166';ctx.fillText(p.nome,p.sx,p.sy+27);}}
 ctx.restore();
}
function openPoint(id){
 const p=jogo.pontosGuia().find(x=>x.id===id);if(!p)return;
 if(p.tipo==='onibus')return openViajar();
 const near=!!jogo.acaoPonto(id);
 openSheet(`<h2>${p.emoji} ${esc(p.nome)}</h2><p>${esc(p.label)}</p><p class="hint">${near?'Você está no local.':jogo.p.modo!=='pe'?'Desça do veículo ao chegar para interagir.':'Trace a rota e aproxime-se do marcador.'}</p><button class="btn primary wide" id="poiGo">${near?'▶ '+esc(p.label):'🧭 Ir até aqui'}</button><button class="btn wide" id="poiStar">${savedPlaces().includes(p.id)?'★ Remover dos favoritos':'☆ Salvar local'}</button><button class="btn wide" id="poiAll">📍 Outros locais</button>`,'point');
 $('#poiGo').onclick=()=>{if(jogo.acaoPonto(id)){closeSheet();interagir(id);}else{if(jogo.dentro||jogo.ilha)return toast('Saia para a cidade primeiro.');navigateTo(p,p.nome);if(jogo.alvoFixo)jogo.alvoFixo.ponto=id;}};
 $('#poiAll').onclick=openPointList;$('#poiStar').onclick=()=>{savePlace(p.id);openPoint(p.id);};
}
function savedPlaces(){try{return cleanPlaces(JSON.parse(localStorage.getItem('gp_locais_favoritos')||'[]'));}catch{return [];}}
function savePlace(id){localStorage.setItem('gp_locais_favoritos',JSON.stringify(togglePlace(savedPlaces(),id)));multiplayer.scheduleSave();}
function openPointList(){
 const list=jogo.pontosGuia().sort((a,b)=>Math.hypot(a.x-jogo.p.x,a.y-jogo.p.y)-Math.hypot(b.x-jogo.p.x,b.y-jogo.p.y));
 openSheet('<h2>📍 Locais da cidade</h2><p class="hint">Busque um local ou atividade. Os mais próximos aparecem primeiro.</p><input id="poiSearch" type="search" autocomplete="off" placeholder="Ex.: mercado, trabalho, casa" aria-label="Buscar local ou atividade"><button class="btn wide" id="poiSaved">⭐ Locais favoritos e GPS</button><div id="poiResults"></div>','point');
 $('#poiSaved').onclick=openNavigationHub;
 const render=()=>{const el=$('#poiResults');if(!el)return;el.innerHTML=filtrarPontos(list,$('#poiSearch').value).map(p=>`<button class="activity" data-poi="${esc(p.id)}"><span>${p.emoji}</span><div><b>${esc(p.nome)}</b><small>${esc(p.label)} · ${Math.ceil(Math.hypot(p.x-jogo.p.x,p.y-jogo.p.y)/TS)} blocos</small></div><strong>›</strong></button>`).join('')||'<p class="hint">Nenhum local encontrado. Experimente outro termo.</p>';el.querySelectorAll('[data-poi]').forEach(b=>b.onclick=()=>openPoint(b.dataset.poi));};$('#poiSearch').oninput=render;render();
}
function drawLabels() {
  if (VIDEO) return; // no filme, apenas o diretor desenha textos e cards
  const s = cam.z * DPR, ox = Math.round(cam.x * s), oy = Math.round(cam.y * s);
  const toScreen = (wx, wy) => [(wx * s - ox) / DPR, (wy * s - oy) / DPR];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const z = cam.z;
  const label = (txt, x, y, size, color) => {
    ctx.font = `${size}px "Press Start 2P"`; ctx.lineWidth = Math.max(3, size * 0.45); ctx.strokeStyle = 'rgba(11,37,69,.92)';
    ctx.strokeText(txt, x, y); ctx.fillStyle = color; ctx.fillText(txt, x, y);
  };
  if (z < 3.6) for (const b of BAIRROS) {
    if (b.id === 'outros') continue;
    const [sx, sy] = toScreen(b.lx * TS, b.ly * TS);
    if (sx < -120 || sx > W + 120 || sy < -30 || sy > H + 30) continue;
    const st = stats[b.id];
    const size = Math.round(Math.max(8, Math.min(12, 6 + z * 2)));
    label(b.nome.toUpperCase(), sx, st.fundado ? sy : sy - 26, size, st.fundado ? '#FFFFFF' : '#FFD166');
  }
  if (z >= 4) for (const l of [...LANDMARKS, ...AREAS_INFO]) {
    if (l.id === 'rodovia' || l.id === 'placa' || l.id === 'tres-ilhas') continue;
    const [sx, sy] = toScreen((l.x + l.w / 2) * TS, (l.y + l.h) * TS);
    if (sx < -80 || sx > W + 80 || sy < -20 || sy > H + 20) continue;
    label(l.nome, sx, sy + 10, 8, '#FFE8D6');
  }
  if (z >= 3.5 && info.fundadoresSlots) { // Placa dos Fundadores: nomes em letra nítida, com número
    const fund = city.moradores.filter(m => m.fundador).sort((a, b) => a.fundador - b.fundador);
    const [px0, py0] = toScreen(info.fundadoresSlots[0][0], info.fundadoresSlots[0][1]);
    if (px0 > -400 && px0 < W + 50 && py0 > -500 && py0 < H + 50) {
      const fs = Math.max(9, Math.min(22, Math.floor(z * 3.6)));
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      info.fundadoresSlots.forEach(([wx, wy], i) => {
        const [sx, sy] = toScreen(wx - 2, wy - 1), [ex, ey] = toScreen(wx + 38, wy + 5);
        ctx.fillStyle = '#2B2A31'; ctx.fillRect(sx, sy, ex - sx, ey - sy);
        const m = fund[i]; if (!m) return;
        ctx.font = `600 ${fs}px "Pixelify Sans", sans-serif`;
        let txt = `${i + 1}. ${m.n}`; while (ctx.measureText(txt).width > ex - sx - 4 && txt.length > 4) txt = txt.slice(0, -2) + '…';
        ctx.fillStyle = i === 0 ? '#FFD166' : '#FFFFFF'; ctx.fillText(txt, sx + 2, (sy + ey) / 2 + 1);
      });
      ctx.textAlign = 'center';
    }
  }
  if (gente) gente.labels(ctx, toScreen, z, W, H);
  if (jogo) { jogo.labels(ctx, toScreen); multiplayer.labels(ctx, toScreen); multiplayer.baloes(ctx, toScreen); }
  if(jogando()&&!VIDEO)drawPoints(toScreen);
  if (!VIDEO && live.somPos && z >= 3 && city.anuncios?.length) {
    const [sx, sy0] = toScreen(live.somPos[0], live.somPos[1]); const sy = sy0 - 16;
    if (sx > -50 && sx < W + 50 && sy > 40 && sy < H - 80) {
      const txt = '📢 ' + city.anuncios[Math.floor(performance.now() / 6000) % city.anuncios.length];
      ctx.font = '8px "Press Start 2P"'; const w = ctx.measureText(txt).width + 14;
      const bx = Math.max(4, Math.min(W - w - 4, sx - w / 2));
      ctx.fillStyle = '#000'; ctx.fillRect(bx - 2, sy - 13, w + 4, 24);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(bx, sy - 11, w, 20);
      ctx.fillStyle = '#0B2545'; ctx.fillText(txt, bx + w / 2, sy);
    }
  }
}
let lastNpc=-Infinity;
function render(tMs) {
  const t = tMs / 1000;
  if(gente){if(t<lastNpc||t-lastNpc>=1/settings.npcHz){const c=clockNow();gente.update(c.s,c.fds,t);lastNpc=t;}stepFollow();}
  if (jogando()) { if (!sheetOpen() && $('#chatBox').hidden && !$('#mg') && !$('#tut') && !$('#accountDialog')?.open) jogo.update(t - (lastT ?? t), t); if (!jogo.dentro && !jogo.ilha && !jogo.cinema) seguirJogador(t-(lastT??t)); updateExploreHud(t); } atualizarPainelCarro();
  if(jogando())trackStarter();
  lastT = t;
  if (jogo?.dentro) { jogo.renderDentro(ctx, cv.width, cv.height, t, DPR); return; }
  if (jogo?.ilha) { jogo.renderIlha(ctx, cv.width, cv.height, t, DPR, W < 760 ? 5 : 6); return; }
  const s = cam.z * DPR, ox = Math.round(cam.x * s), oy = Math.round(cam.y * s);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#124C72'; ctx.fillRect(0, 0, cv.width, cv.height);
  const vw = W / cam.z, vh = H / cam.z;
  const sx = Math.max(0, Math.floor(cam.x)), sy = Math.max(0, Math.floor(cam.y));
  const sw = Math.min(WORLD_W, Math.ceil(cam.x + vw) + 1) - sx, sh = Math.min(WORLD_H, Math.ceil(cam.y + vh) + 1) - sy;
  ctx.setTransform(s, 0, 0, s, -ox, -oy);
  const R = staticCv.R || 1;
  ctx.drawImage(staticCv, sx * R, sy * R, sw * R, sh * R, sx, sy, sw, sh);
  live.focos=!LEVE&&jogando()&&!jogo.dentro&&!jogo.ilha?[{x:jogo.p.x,y:jogo.p.y-4,r:38},...multiplayer.presence().players.filter(q=>q.x>=cam.x-30&&q.x<=cam.x+vw+30&&q.y>=cam.y-30&&q.y<=cam.y+vh+30).slice(0,24).map(q=>({x:q.x,y:q.y-4,r:22,f:.7}))]:[];
  const luzAgora = lightAt(hourNow()), janela = { x: cam.x, y: cam.y, w: vw, h: vh };
  if (!LEVE && jogo) live.focos = [...live.focos, ...focosObras(jogo.trilhos(), world, janela)];
  live.draw(ctx, t, janela, luzAgora, highlight);
  if (!VIDEO) acenderRadium(ctx, RADIUM, janela, t, luzAgora.night, pixelText);
  if (!VIDEO) luzesNatal(ctx, world, t, janela, LEVE ? 0 : luzAgora.night, casasNatal);
  if (jogando() && !jogo.dentro && !jogo.ilha && !sheetOpen() && jogo.alvo) {
    ctx.save(); ctx.setTransform(s,0,0,s,-ox,-oy);ctx.strokeStyle='#FFD166';ctx.lineWidth=0.8;ctx.setLineDash([2,2]);ctx.beginPath();ctx.moveTo(jogo.p.x,jogo.p.y);for(const q of [jogo.alvo,...jogo.rota])ctx.lineTo(q.x,q.y);ctx.stroke();ctx.restore();
  }
  if (!VIDEO || params.has('labels')) drawLabels(); // no vídeo, os textos entram na edição
  if (!VIDEO && !LEVE) vinheta();
  if(!VIDEO&&!LEVE&&jogando()&&!sheetOpen())drawWeather(t);
}
function weatherNow(){const h=Math.floor(Date.now()/1800000);return h%11===3||h%11===4?'chuva':h%11===7?'nublado':'limpo';}
function drawWeather(t){
  const weather=weatherNow();if(weather==='limpo')return;
  ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle=weather==='chuva'?'rgba(27,50,80,.14)':'rgba(66,92,115,.08)';ctx.fillRect(0,0,W,H);
  if(weather==='chuva'){ctx.strokeStyle='rgba(190,222,247,.34)';ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<65;i++){const x=((i*101.27+t*55)%(W+30))-15,y=((i*73.13+t*205)%(H+30))-15;ctx.moveTo(x,y);ctx.lineTo(x-4,y+13);}ctx.stroke();}
  ctx.restore();
}
let lastT = null, VIN = null;
function vinheta() { // bordas levemente escuras: dá profundidade e foco no centro
  if (!VIN || VIN.w !== cv.width || VIN.h !== cv.height) {
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d');
    const r = g.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.35, c.width / 2, c.height / 2, Math.hypot(c.width, c.height) * 0.6);
    r.addColorStop(0, 'rgba(8,16,40,0)'); r.addColorStop(1, 'rgba(8,16,40,.32)'); g.fillStyle = r; g.fillRect(0, 0, c.width, c.height);
    VIN = { c, w: cv.width, h: cv.height };
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(VIN.c, 0, 0);
}
function seguirJogador(dt){if(fly)return;const target=cameraTarget(jogo.p,W,H,cam.z);cam.x=smoothCamera(cam.x,target.x,dt);cam.y=smoothCamera(cam.y,target.y,dt);clampCam();}
let ultimoQuadro = 0;
function loop(now){requestAnimationFrame(loop);if(document.hidden||naPraca()||(!VIDEO&&$('#mg'))){lastT=null;return;}if(!VIDEO&&now-ultimoQuadro<1000/settings.fps-2)return;ultimoQuadro=now;stepFly(now);render(now);}

// ---------- UI ----------
const sheet = $('#sheet'), body = $('#sheetBody');
function openSheet(html, cls = '') {
  $('#gGestosPanel').hidden=true;$('#gGestos').setAttribute('aria-expanded','false');hideHint();
  if (!$('#chatBox').hidden) $('#chatX').click();
  if (jogando()) { document.dispatchEvent(new Event('gp:reset-controls'));jogo.keys.clear(); jogo.joy = { x: 0, y: 0 }; jogo.stopRoute(false);if(jogo.p)jogo.p.moving=false; $('#joy i').style.transform = ''; }
  body.innerHTML = html; sheet.className = 'sheet ui ' + cls; body.scrollTop = 0;
  document.querySelectorAll('#dock button').forEach(b => b.classList.toggle('on', b.dataset.p === cls));
}
function closeSheet() {
  sheet.classList.add('hidden'); highlight = null;
  if (gente && !follow) gente.focus = null;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  document.querySelectorAll('#dock button').forEach(b => b.classList.remove('on'));
}
$('#sheetClose').onclick = closeSheet;
$('#gAirport').onclick=()=>openAirport();
$('#gQuartel').onclick=()=>openBrigada();
addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '');
  if (e.key === 'Escape') { if ($('#mg')) { $('#mg .mgx')?.click(); return; } if(cancelarCargaBrigada)return cancelarCargaBrigada(); if ($('#accountDialog')?.open) return; if (!$('#chatBox').hidden) return $('#chatX').click(); if (sheetOpen()) return closeSheet(); if (!$('#dlg').hidden) return fecharDlg(); if (jogando()) return sairJogo(); }
  if (naPraca() || !jogando() || typing || sheetOpen() || !$('#chatBox').hidden || $('#mg') || $('#tut') || $('#accountDialog')?.open) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd', 'Shift'].includes(k)) { jogo.keys.add(k); e.preventDefault(); }
  if(k===' '&&jogo.p.modo==='carro'){e.preventDefault();if(!e.repeat){jogo.brakeCar();document.dispatchEvent(new Event('gp:reset-controls'));}jogo.keys.add(' ');return;}
  if (k === 'e' || k === ' ' || k === 'Enter') { e.preventDefault(); if (!$('#dlg').hidden) proximaFala(); else interagir(); }
  if (k === 'f') tirarFoto();
  if (k === 'h' && jogo.p.modo === 'carro') jogo.som('buzina');
  if (k === 'm') openMissoes();
  if (k === 'i' || k === 'b') openMochila();
});
addEventListener('keyup', e => { if (jogo) { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; jogo.keys.delete(k); } });
addEventListener('blur', () => jogo?.keys.clear());

let toastT;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 3200); }
function hideHint() { const h = $('#hint'); if (h && !h.hidden) { h.hidden = true; try { localStorage.setItem('gp_hint', '1'); } catch {} } }

const igUrl = () => `https://www.instagram.com/${SITE.instagram}/`;
const profOf = m => { if (m.s === 'ilha_rasa') return { emoji: '🚔', nome: profTxt(m) }; const p = PROF[m.p] || PROF['faz-tudo']; return m.pt ? { ...p, nome: m.pt } : p; }; // pt = profissão como a pessoa escreveu
const linkMorador = m => `${location.origin}${location.pathname}#m/${encodeURIComponent(m.u)}`;
const avCache = new Map();
function avatarImg(m, s = 4) {
  const k = m.u + s; if (avCache.has(k)) return avCache.get(k);
  const c = document.createElement('canvas'); c.width = Math.round(s * 1.5) * 11; c.height = Math.round(s * 1.5) * 16;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; avatarFantasia(drawAvatar, x, 0, 0, s, m);
  const url=c.toDataURL();if(avCache.size>=250)avCache.delete(avCache.keys().next().value);avCache.set(k,url);return url;
}
function linhaMorador(m, prefix = '') {
  const p = profOf(m);
  return `<button class="row" data-u="${esc(m.u)}">${prefix}<img src="${avatarImg(m, 2)}" alt="" width="32" height="48">
    <span><b>${esc(m.n)}</b><br><small>${p.emoji} ${esc(p.nome)} · ${esc(BAIRRO[m.b]?.nome || '')}</small></span></button>`;
}
function bindRows() { body.querySelectorAll('.row[data-u]').forEach(el => el.onclick = () => openPerfil(byU.get(el.dataset.u))); }

function openBusca(q = '') {
  let mode='all',limit=30;
  openSheet(`<h2>🔎 Moradores da cidade</h2><input id="q" type="search" placeholder="Nome, @, profissão ou bairro" value="${esc(q)}" autocomplete="off" enterkeyhint="search"><div class="gp44-filters" role="group" aria-label="Filtrar moradores"><button data-rfilter="all" class="on">Todos</button><button data-rfilter="favorites">⭐ Favoritos</button><button data-rfilter="online">🟢 Online visíveis</button><button data-rfilter="houses">🏠 Com casa</button></div><div id="res"></div>`,'busca');
  const run=()=>{
    const query=$('#q').value,list=findResidents(city.moradores,query,m=>profOf(m).nome+' '+(BAIRRO[m.b]?.nome||''),mode,favoritosCidade(),multiplayer.liveStatus().players.map(p=>p.nome));
    $('#res').innerHTML=`<p class="hint">${fmt(list.length)} morador(es)${mode==='online'?' na área visível':''}</p>`+(list.length?list.slice(0,limit).map(m=>linhaMorador(m)).join('')+(list.length>limit?'<button class="btn wide" id="moreResidents">Mostrar mais</button>':''):'<p class="empty">Nenhum morador encontrado com esse filtro.</p><button class="btn wide" id="resetResidentFilter">Limpar filtros</button>');
    bindRows();$('#moreResidents')?.addEventListener('click',()=>{limit+=30;const top=body.scrollTop;run();body.scrollTop=top;});$('#resetResidentFilter')?.addEventListener('click',()=>{$('#q').value='';mode='all';limit=30;sync();run();});
  };
  const sync=()=>body.querySelectorAll('[data-rfilter]').forEach(b=>{b.classList.toggle('on',b.dataset.rfilter===mode);b.setAttribute('aria-pressed',String(b.dataset.rfilter===mode));});
  body.querySelectorAll('[data-rfilter]').forEach(b=>b.onclick=()=>{mode=b.dataset.rfilter;limit=30;sync();run();});
  $('#q').oninput=()=>{limit=30;run();};sync();run();if(W>=760)$('#q').focus();
}

function openPerfil(m) {
  if (!m) return;
  const st0 = gente?.cur.get(m);
  history.replaceState(null, '', location.pathname + location.search + '#m/' + encodeURIComponent(m.u));
  const p = profOf(m), b = BAIRRO[m.b];
  let casa;
  if (m.s === 'ilha_rasa') casa = Date.now() >= Date.parse('2026-12-03T19:00:00-03:00') ? `🦇 <b>Fugiu da Ilha Rasa</b> com o Dr. Maré! Tá no beco do Gothampari. Depois volta pra cidade como morador.` : `🚔 Na <b>cadeia da Ilha Rasa</b>. Pediu profissão de bandido e foi direto pra cá.`;
  else if (!m.home) casa = `🏠 Mora em ${esc(b?.nome)}`;
  else casa = m.andar > 1 ? `🏢 ${m.andar}º andar · ${esc(b?.nome)}` : `🏠 Casa em ${esc(b?.nome)}`;
  openSheet(`<div class="perfil">
      <img class="av" src="${avatarImg(m, 5)}" width="80" height="120" alt="">
      <div><h2>${esc(m.n)}</h2><p class="prof">${p.emoji} ${esc(p.nome)}</p>
      ${m.c ? `<p class="cargo">${esc(m.c)}</p>` : ''}<p class="at">Morador nº ${fmt(m.o + 1)} · chegou no dia ${m.d ?? '?'}</p></div>
    </div>
    ${st0 ? `<p class="agora" id="agoraM"></p>` : ''}
    <p class="casa">${casa}</p>
    <div class="acts">
      <button id="bCard" class="primary">📸 Postar nos Stories</button>
      <button id="bShare">🔗 Mandar link</button>
    </div>
    ${b && !stats[m.b].fundado ? `<button class="btn wide" id="bViz">📣 Faltam ${SITE.fundacaoMinima - stats[m.b].count} para fundar ${esc(b.nome)}</button>` : ''}`, 'perfil');
  if(jogando()&&m.home){
    const actions=document.createElement('div');actions.className='gp43-profile-actions';
    actions.innerHTML='<button class="btn primary wide" id="visitResident">🧭 Caminhar até a casa</button><button class="btn wide" id="inviteResidentHome">🔗 Compartilhar encontro nesta casa</button><button class="btn wide" id="favoriteResident">⭐ '+(favoritosCidade().includes('@'+m.u)?'Remover dos favoritos':'Salvar nos favoritos')+'</button>';
    body.appendChild(actions);
    $('#visitResident').onclick=()=>goMeetingHome(m);
    $('#inviteResidentHome').onclick=()=>shareMeetingHome(m);
    $('#favoriteResident').onclick=()=>{alternarFavorito('@'+m.u);$('#favoriteResident').textContent=favoritosCidade().includes('@'+m.u)?'★ Remover dos favoritos':'☆ Salvar nos favoritos';};
  }
  $('#bShare').onclick = () => share(`Eu moro em Guarapari Pixel! ${p.emoji} ${m.n}, ${p.nome} em ${b?.nome}.`, linkMorador(m));
  $('#bViz')?.addEventListener('click', () => convidar(b));
  $('#bCard').onclick = async () => {
    const btn = $('#bCard'); btn.textContent = 'Gerando…'; btn.disabled = true;
    try {
      const blob = await gerarCartao(m, staticCv);
      const file = new File([blob], `guarapa-pixel-${m.u}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [file] }); } catch {} }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); toast('Imagem salva! Poste nos Stories e marque @' + SITE.instagram); }
    } finally { btn.textContent = '📸 Postar nos Stories'; btn.disabled = false; }
  };
  if (st0) {
    startFollow(m);
    const upd = () => {
      const el = $('#agoraM'), st = gente.cur.get(m); if (!el || !st) return false;
      el.innerHTML = `<b>Agora:</b> ${st.emoji} ${esc(st.nome)}`; return true;
    };
    upd(); clearInterval(perfilT); perfilT = setInterval(() => { if (!upd()) clearInterval(perfilT); }, 1000);
  } else if (m.home) {
    const lot = m.home; highlight = { x: lot.x * TS, y: lot.y * TS, top: buildingTop(lot) };
    flyTo(lot.x * TS + 8, lot.y * TS + 4, Math.max(cam.z, 5));
  } else if (b) { highlight = null; flyTo(b.lx * TS, b.ly * TS, Math.max(cam.z, 3)); }
}
let perfilT;

// ---------- agora: o que a cidade está fazendo neste minuto ----------
const GRUPOS = [['praia', '🏖️ Na praia'], ['trabalho', '💼 Trabalhando'], ['almoco', '🍽️ Almoçando'], ['indo', '🚶 No caminho'],
  ['orla', '🌙 Curtindo a orla'], ['casa', '🏠 Em casa'], ['dormindo', '😴 Dormindo'], ['cadeia', '🚔 Na cadeia']];
function horaTxt() { const s = clockNow().s; return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`; }
function updAgoraChip() {
  if (!gente) return;
  const g = gente.resumo(), n = k => g[k]?.length || 0;
  const acord = gente.cur.size - n('dormindo') - n('cadeia');
  $('#agoraChip').innerHTML = `🕐 <b>${horaTxt()}</b> · ${acord ? `🏖️ ${n('praia')} · 💼 ${n('trabalho')} · 😴 ${n('dormindo')}` : `😴 todo mundo dormindo`}`;
  updFollowChip();
}
function openAgora() {
  const g = gente.resumo();
  const acordados = [...gente.cur.entries()].filter(([m, st]) => !st.hidden && m.s !== 'ilha_rasa').map(([m]) => m);
  openSheet(`<h2>📍 Agora em Guarapari Pixel</h2>
    <p class="hint">São ${horaTxt()} em Guarapari. Cada morador tem a sua rotina: trabalha, almoça na orla, vai pra praia no fim da tarde e dorme à noite.</p>
    ${acordados.length ? `<button class="btn primary wide" id="bSorte">🎲 Seguir alguém aleatório</button>` : ''}
    ${GRUPOS.filter(([k]) => g[k]?.length).map(([k, nome], i) => `<details ${i === 0 ? 'open' : ''}><summary><b>${nome}</b> · ${g[k].length}</summary>
      ${g[k].map(m => linhaMorador(m)).join('')}</details>`).join('')}`, 'agora');
  bindRows();
  $('#bSorte')?.addEventListener('click', () => openPerfil(acordados[Math.floor(Math.random() * acordados.length)]));
}

function openLote(lot) {
  const ms = lot.moradores;
  if (ms.length === 1) return openPerfil(ms[0]);
  highlight = { x: lot.x * TS, y: lot.y * TS, top: buildingTop(lot) };
  // ms[0] chegou primeiro = 1º andar. Lista de cima (último andar) para baixo.
  const rows = ms.map((m, i) => linhaMorador(m, `<span class="andar">${i + 1}º</span>`)).reverse().join('');
  openSheet(`<h2>🏢 Prédio em ${esc(BAIRRO[lot.b].nome)}</h2><p class="hint">${ms.length} andares</p>${rows}`, 'lote');
  bindRows();
}

function convidar(b) {
  const st = stats[b.id], falta = Math.max(0, SITE.fundacaoMinima - st.count);
  share(st.fundado ? `${b.nome} já tem ${st.count} moradores em Guarapari Pixel. Vem morar também!`
    : `Bora fundar ${b.nome} em Guarapari Pixel? Faltam ${falta}! Segue @${SITE.instagram} e comenta NOME + PROFISSÃO + ${b.nome}`,
    `${location.origin}${location.pathname}#b/${b.id}`);
}

function openBairro(b) {
  const st = stats[b.id];
  history.replaceState(null, '', location.pathname + location.search + '#b/' + b.id);
  const ms = city.moradores.filter(m => m.b === b.id);
  const falta = Math.max(0, SITE.fundacaoMinima - st.count);
  openSheet(`<h2>${st.fundado ? '🏘️' : '🚧'} ${esc(b.nome)}</h2>
    ${st.fundado ? `<p class="big">${fmt(st.count)} <small>moradores</small></p>`
      : `<p class="big">${st.count}<small>/${SITE.fundacaoMinima}</small></p><div class="bar"><i style="width:${st.count / SITE.fundacaoMinima * 100}%"></i></div>
         <p>Faltam <b>${falta}</b> moradores para ${esc(b.nome)} ser fundado oficialmente e sair do loteamento.</p>`}
    <button id="bConv" class="btn primary wide">📣 Chamar vizinhos</button>
    ${ms.length ? `<h3>Chegaram por último</h3>${ms.slice(-12).reverse().map(m => linhaMorador(m)).join('')}` : `<p class="empty">Seja o primeiro de ${esc(b.nome)}!</p>`}`, 'bairro');
  bindRows();
  $('#bConv').onclick = () => convidar(b);
  flyTo(b.lx * TS, b.ly * TS, Math.min(Math.max(cam.z, 2.5), 4));
}

function openBairros() {
  const list = BAIRROS.filter(b => b.id !== 'outros').map(b => ({ b, ...stats[b.id] }))
    .sort((a, c) => (a.fundado === c.fundado ? c.count - a.count : a.fundado ? 1 : -1));
  const corrida = list.filter(r => !r.fundado), fund = list.filter(r => r.fundado);
  openSheet(`<h2>🏆 Corrida dos Bairros</h2>
    <p class="hint">Juntou ${SITE.fundacaoMinima} moradores, o bairro é fundado e sai do loteamento.</p>
    ${corrida.map((r, i) => `<button class="rank" data-b="${r.b.id}"><span class="pos">${i + 1}</span>
      <span class="nm">${esc(r.b.nome)}</span><span class="ct">${r.count}/${SITE.fundacaoMinima}</span>
      <span class="bar"><i style="width:${Math.min(100, r.count / SITE.fundacaoMinima * 100)}%"></i></span></button>`).join('')}
    ${fund.length ? `<h3>✅ Já fundados</h3><div class="fund">${fund.map(r => `<button class="tag" data-b="${r.b.id}">${esc(r.b.nome)} · ${fmt(r.count)}</button>`).join('')}</div>` : ''}`, 'bairros');
  body.querySelectorAll('[data-b]').forEach(el => el.onclick = () => openBairro(BAIRRO[el.dataset.b]));
}

// ---------- ELEIÇÃO: apuração ao vivo ----------
function openEleicao() {
  const e = city.eleicao; if (!e) return;
  const tot = Math.max(1, e.total), ord = [...e.candidatos].sort((a, b) => b.votos - a.votos);
  const fecha = new Date(e.fecha), falta = fecha - Date.now();
  const tempo = falta > 0 ? `Fecha em ${Math.floor(falta / 3600e3)}h${String(Math.floor(falta / 60e3) % 60).padStart(2, '0')}` : 'Votação encerrada';
  const eleito = !e.aberta && e.total ? ord[0] : null;
  openSheet(`<h2>🗳️ Eleição para prefeito</h2>
    <p class="hint">${e.aberta ? '🔴 AO VIVO · ' : ''}${tempo} · <b>${e.total.toLocaleString('pt-BR')}</b> votos${e.aberta ? ' · atualiza sozinho' : ''}</p>
    ${eleito ? `<p class="hint">🏛️ <b>${esc(eleito.n)} (${eleito.num}) eleito prefeito</b> com ${eleito.votos} votos. 🚊 O VLT das praias já está rodando!</p>` : ''}
    ${ord.map((c, i) => { const m = byU.get(c.u), pct = Math.round(c.votos / tot * 100);
      return `<div class="cand ${i === 0 && e.total ? 'lider' : ''}">${m ? `<img src="${avatarImg(m, 2)}" width="33" height="48" alt="">` : ''}
        <span class="nm"><b>${c.num} · ${esc(c.n)}</b> <small>@${esc(c.u)}</small><br><small>📜 ${esc(c.promessa)}</small>
        <div class="bar"><i style="width:${pct}%"></i></div></span><span class="ct">${pct}%<br><small>${c.votos}</small></span></div>`; }).join('')}
    ${e.aberta ? `<div class="comovota"><b>Como votar:</b> comente <code>VOTO</code> + o número do candidato no último vídeo da <a href="https://www.instagram.com/${SITE.instagram}/" target="_blank" rel="noopener">@${SITE.instagram}</a>. Um voto por pessoa.</div>
      <p class="hint small">Só morador vota. Quem ganhar vê a promessa virar de verdade no mapa.</p>` : ''}`, 'eleicao');
}
// ---------- POSTO DE SAÚDE (votado pelos moradores nos Stories) ----------
const DICAS_SAUDE = ['Bebe água! Guarapari no verão não perdoa.', 'Protetor solar de 2 em 2 horas, hein.', 'Caminhada na orla de manhã faz bem pro coração.', 'Dormir bem conta como remédio.', 'Fruta da estação: tem acerola e coco por aqui.', 'Mergulho depois de comer? Espera um pouquinho.'];
const hojeData = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
function openPosto() {
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), feito = localStorage.getItem('gp_checkup') === hoje;
  const equipe = city.moradores.filter(m => m.s === 'ativo' && (PROF[m.p]?.setor === 'saude'));
  openSheet(`<h2>🏥 Posto de Saúde</h2>
    <p class="hint">Construído porque <b>vocês votaram nos Stories</b>. Os profissionais de saúde da cidade atendem aqui.</p>
    <button class="btn primary wide" id="pCheck" ${feito ? 'disabled' : ''}>${feito ? '✅ Check-up de hoje feito' : '🩺 Fazer o check-up do dia (+XP e moedas)'}</button>
    <h3>👩‍⚕️ Equipe (${equipe.length})</h3>${equipe.slice(0, 30).map(m => linhaMorador(m)).join('') || '<p class="empty">Nenhum profissional ainda. É médico(a), enfermeiro(a) ou dentista? Comenta no Instagram!</p>'}
    <p class="hint small">A cidade precisa de mais gente da saúde: comenta NOME + PROFISSÃO no Instagram da @${SITE.instagram}.</p>`, 'posto');
  bindRows();
  $('#pCheck')?.addEventListener('click', () => {
    if (localStorage.getItem('gp_checkup') === hoje) return;
    $('#pCheck').disabled = true;
    try { localStorage.setItem('gp_checkup', hoje); } catch {}
    const m = equipe[Math.floor(Math.random() * equipe.length)];
    jogo?.som('missao'); prog.ganhar(30, 25, '🩺 Check-up feito'); jogo?.evento('checkup');
    toast(`🩺 ${m ? m.n + ' (@' + m.u + ')' : 'A equipe'} te atendeu: "${DICAS_SAUDE[Math.floor(Math.random() * DICAS_SAUDE.length)]}"`);
    openPosto();
  });
}
function updEleChip() {
  const b = $('#eleChip'), e = city?.eleicao; if (!b) return;
  if (!e || !e.candidatos?.length) { b.hidden = true; return; }
  b.hidden = false; const l = [...e.candidatos].sort((a, c) => c.votos - a.votos)[0], pct = e.total ? Math.round(l.votos / e.total * 100) : 0;
  b.innerHTML = e.aberta ? `🗳️ <b>AO VIVO</b> · ${esc(l.n)} ${pct}% · ${e.total} votos` : `🏛️ Prefeito ${esc(l.n)} · ${e.total} votos`;
}


// ================= QUESTS, PROFISSÕES E TÍTULOS =================
const premioTxt = p => [p.moedas ? `🪙 ${p.moedas}` : '', p.xp ? `⭐ ${p.xp} XP` : '', p.titulo ? `🏅 título «${esc(p.titulo)}»` : ''].filter(Boolean).join(' · ');
function ofertaQuest(q, m) {
  openSheet(`<h2>❗ ${esc(q.titulo)}</h2>
    <div class="qgiver">${m ? `<img src="${avatarImg(m, 2)}" width="33" height="48" alt="">` : ''}<div>${m ? `<b>${esc(m.u.startsWith('npc:') ? m.n : '@' + m.u)}</b>` : ''}<p>"${esc(q.desc)}"</p></div></div>
    <h3>O que fazer</h3>${q.passos.map((p, i) => `<div class="miss"><span>${i + 1}. ${esc(p.txt)}</span><span class="ct">${p.meta > 1 ? '0/' + p.meta : ''}</span></div>`).join('')}
    <p class="qpremio">🎁 Recompensa: ${premioTxt(q.premio)}</p>
    <button class="btn primary wide" id="qAceita">✅ Aceitar quest</button><button class="btn wide" id="qDepois">Agora não</button>`, 'quest-oferta');
  $('#qAceita').onclick = () => { if (!jogo.quests.aceitar(q.id)) return; jogo.repararMissoes(); jogo.alvoFixo=null; jogo.som('missao'); closeSheet(); jogoUI.banner('📜 Quest aceita!', q.titulo); toast('🧭 Siga a seta azul. Seu diário de quests fica no botão 📜'); jogoUI.hud(); };
  $('#qDepois').onclick = closeSheet;
}
function entregarQuest(q, m) {
  const pr = jogo.quests.entregar(q.id); if (!pr) return;
  jogo.som('missao'); prog.ganhar(pr.xp || 0, pr.moedas || 0, `📜 ${q.titulo}`);
  if (pr.item) { jogo.eco.add(pr.item); setTimeout(() => toast(`🎒 Ganhou: ${ITENS[pr.item]?.e || ''} ${ITENS[pr.item]?.n || pr.item}`), 1800); }
  jogoUI.banner('🏆 Quest concluída!', pr.titulo ? `Novo título: «${pr.titulo}»` : q.titulo);
  if (pr.titulo) setTimeout(() => toast('🏅 Troque o título que aparece no seu nome em ⭐ Perfil'), 2600);
  jogoUI.hud();
}
function openQuests() {
  jogo.repararMissoes();
  const at = jogo.quests.ativas(), disp = jogo.quests.disponiveis(city.moradores), rast = jogo.quests.d.rastreada;
  const onde = m => { const b = BAIRRO[m.b]; return b && m.b !== 'outros' ? b.nome : 'na cidade'; };
  openSheet(`<h2>📜 Diário de missões</h2>
    <button class="btn wide" id="airStory">✈️ Linha do horizonte · ${AIR_STAGES.filter(id=>(jogo.aviacao.records[id]||0)>=70).length}/5 etapas</button>
    <button class="btn wide" id="brigadaStory">🚒 Guarda da Costa · ${jogo.carreira.brigada.total}/4 chamados</button>
    <h3>Em andamento (${at.length})</h3>
    ${at.length ? at.map(({ q, st }) => { const pronta = jogo.quests.pronta(q.id), m = jogo.quests.doador(q, city.moradores);
      return `<div class="quest ${rast === q.id ? 'foco' : ''}"><b>${esc(q.titulo)}</b>
        ${q.passos.map((p, i) => `<div class="qp ${i < st.passo ? 'ok' : i === st.passo ? 'agora' : ''}">${i < st.passo ? '✅' : i === st.passo ? '▶' : '⬜'} ${esc(p.txt)}${i === st.passo && p.meta > 1 ? ` (${st.n}/${p.meta})` : ''}</div>`).join('')}
        ${pronta ? `<div class="qp agora">❓ Volte e fale com ${esc(m?.u?.startsWith('npc:') ? m.n : '@' + (m?.u || ''))}</div>` : ''}
        <p class="qpremio">🎁 ${premioTxt(q.premio)}</p>
        <div class="acts"><button data-rast="${q.id}">${rast === q.id ? '🧭 Parar de seguir' : '🧭 Seguir com a seta'}</button><button data-larga="${q.id}">Desistir</button></div></div>`; }).join('') : '<p class="empty">Nenhuma. Procure os moradores com ❗ em cima da cabeça!</p>'}
    <h3>Pra pegar (${disp.length})</h3>
    ${disp.map(({ q, m }) => { const npc = jogo.npcs?.find(n => n.u === m.u), quem = npc ? npc.n : '@' + m.u;
      return `<div class="row" ${npc ? '' : `data-u="${esc(m.u)}"`}><img src="${avatarImg(npc ? { u: npc.u, look: npc.look } : m, 2)}" width="22" height="32" alt=""><span class="nm"><b>❗ ${esc(q.titulo)}</b><br><small>Fale com ${esc(quem)}${npc ? '' : ' · ' + esc(onde(m))}</small></span><button class="tag" data-ir="${esc(m.u)}">🧭</button></div>`; }).join('') || '<p class="empty">Você pegou todas as quests de agora. Volte depois!</p>'}
    <p class="hint">Concluídas: ${jogo.quests.d.feitas.length}/${QUESTS.length} · Títulos: ${jogo.quests.t.tem.length}</p>`, 'quests');
  $('#airStory').onclick=()=>openAirport();
  $('#brigadaStory').onclick=()=>openBrigada();
  body.querySelectorAll('[data-rast]').forEach(b => b.onclick = () => { jogo.quests.rastrear(b.dataset.rast); jogo.alvoFixo=null; if(jogo.quests.d.rastreada){jogo.dia.foco=null;jogo.salvarDia();} closeSheet(); toast(jogo.quests.d.rastreada ? '🧭 Siga a seta azul!' : '🧭 Seta desligada'); });
  body.querySelectorAll('[data-larga]').forEach(b => b.onclick = () => { if (confirm('Desistir dessa quest? Dá pra pegar de novo depois.')) { jogo.quests.abandonar(b.dataset.larga); openQuests(); } });
  body.querySelectorAll('[data-ir]').forEach(b => b.onclick = e => { e.stopPropagation();
    const npc = jogo.npcs?.find(n => n.u === b.dataset.ir); if (npc) { jogo.alvoFixo = { x: npc.x, y: npc.y }; closeSheet(); return toast(`🧭 A seta te leva até ${npc.n}`); }
    const m = byU.get(b.dataset.ir), st = m && gente.cur.get(m);
    jogo.alvoFixo = st && !st.hidden ? { x: st.x, y: st.y, u: m.u } : m?.home ? { x: m.home.x * TS + 8, y: m.home.y * TS + 16, u: m.u } : null; closeSheet(); toast(`🧭 A seta te leva até @${m?.u}`); });
}
async function previewCareer(id) {
  if (!jogando() || shiftBusy || !Object.hasOwn(TRABALHOS,id)) return;
  if (id==='aviador') return openAirport();
  if (id==='bombeiro') return openBrigada('patio');
  if (id==='pizzaiolo') {closeSheet();return openMozer(true);}
  shiftBusy=true;
  try {
    const job=TRABALHOS[id];
    closeSheet();
    const result=await jogoUI.minigame(job.jogo,{nv:1});
    if (result && jogando()) toast('Treino concluído. Escolha a profissão na Agência quando quiser.');
  } finally { shiftBusy=false; }
}
function openAgencia() {
  const c = jogo.carreira, preco = c.precoTroca(), sug = trabalhoDoMorador(jogo.morador);
  openSheet(`<h2>💼 Agência do Trabalhador</h2>
    <p>${c.atual ? `Hoje você é <b>${esc(c.cargo())}</b> · ${c.turnosHoje()}/4 turnos pagos hoje` : 'Escolha uma profissão: cada uma tem seu jogo, seu lugar de trabalho e seu salário. Quanto mais você trabalha, mais sobe de cargo e mais ganha!'}</p>
    ${Object.entries(TRABALHOS).map(([id, t]) => { const nv = c.nivel(id), xp = c.d.xp[id] || 0, prox = xpParaNivel(nv + 1), base = xpParaNivel(nv);
      return `<div class="trab ${c.atual === id ? 'on' : ''}"><span class="em">${t.emoji}</span><span class="nm"><b>${t.nome}</b>${sug === id ? ' <small class="tag">tua profissão no Instagram</small>' : ''}<br>
        <small>📍 ${esc(t.lugar)} · 🪙 ~${Math.round(t.salario * (1 + 0.08 * (nv - 1)))}/turno · ${CARGOS[nv - 1]}</small>
        ${xp ? `<div class="bar"><i style="width:${nv >= 10 ? 100 : Math.round((xp - base) / (prox - base) * 100)}%"></i></div>` : ''}</span>
        ${c.atual === id ? `<button class="tag" data-irtrab="${id}">🧭 Ir</button>` : `<div class="careerActions"><button class="tag" data-trab="${id}">${preco && c.atual ? `Trocar · ${preco}🪙` : 'Escolher'}</button><button class="tag" data-trial-job="${id}">Experimentar</button></div>`}</div>`; }).join('')}
    <button class="btn primary wide" id="careerGoals">🏅 Contratos e metas da profissão</button><button class="btn wide" id="careerDesk">📋 Central de trabalho</button><p class="hint small">Os 4 primeiros turnos pagam salário cheio; do 5º ao 8º pagam 45%; depois 20%. Turnos de experiência também contam. Turnos de qualidade dão mais moedas.</p>`, 'agencia');
  $('#careerGoals').onclick=()=>openCareerGoals();$('#careerDesk').onclick=openWorkDesk;
  body.querySelectorAll('[data-trial-job]').forEach(b=>b.onclick=()=>previewCareer(b.dataset.trialJob));
  body.querySelectorAll('[data-trab]').forEach(b => b.onclick = () => {
    const id = b.dataset.trab, custo = c.atual ? preco : 0;
    if (custo && prog.moedas < custo) return toast(`Faltam ${custo - prog.moedas} 🪙 pra trocar de profissão.`);
    if (custo && !confirm(`Trocar pra ${TRABALHOS[id].nome} por ${custo} 🪙? Teu nível nas outras profissões fica guardado.`)) return;
    if(!c.trocar(id))return;if(id!=='policial')jogo.policia.cancelarPerseguicao();
    if (custo) { prog.moedas -= custo; prog.salvar(); }campoCancelarRota();jogo.som('missao'); jogoUI.banner(`${TRABALHOS[id].emoji} Agora você é ${TRABALHOS[id].nome}!`, `Trabalho em: ${TRABALHOS[id].lugar}`); jogoUI.hud();
    if(id==='bombeiro')return openBrigada();
    navigateTo(jogo.localTrabalho(),TRABALHOS[c.atual].lugar);
  });
  body.querySelectorAll('[data-irtrab]').forEach(b => b.onclick = () => { navigateTo(jogo.localTrabalho(),TRABALHOS[c.atual].lugar); });
}
function escolherTurno(id,nv){
 if(!PLANTOES[id]&&(nv<2||!CASOS[id]))return Promise.resolve('classico');
 const c=jogo.carreira,h=brtNow().getHours(),range=c.estimativa(id,0,h)+'–'+c.estimativa(id,3,h);
 const field = id === 'entregador' ? '<button class="caseOption" data-mode="entregas">📦 Entregas pela cidade</button>' : id === 'cozinheiro' ? '<button class="caseOption" data-mode="comandas">🍲 Duas mesas · cozinha de comandas</button>' : '';
 return new Promise(resolve=>{
 const el=document.createElement('div');el.id='mg';el.className='casosTurno';el.innerHTML='<div class="mgbox"><div class="mghead"><b>Escolha seu turno</b><button class="mgx" aria-label="Fechar">✕</button></div><div class="caseBody"><p>Escolha uma atividade. Pagamento estimado: '+range+' moedas, conforme desempenho.</p>'+field+'<button class="caseOption" data-mode="classico">🎮 Atividade prática</button>'+(nv>=2&&CASOS[id]?'<button class="caseOption" data-mode="casos">📋 '+esc(CASOS[id].nome)+'</button>':'')+(PLANTOES[id]?'<button class="caseOption" data-mode="ordens">🗂️ '+esc(PLANTOES[id].title)+' · ordens de serviço</button>':'')+'</div></div>';document.body.append(el);
 const done=onceResult(v=>{el.remove();resolve(v);});el.querySelector('.mgx').onclick=()=>done(null);el.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>done(b.dataset.mode));
 });
}
let shiftBusy=false;
let turnoBrigada=0;
let cancelarCargaBrigada=null;
function irQuartel(){
  if(jogo.dentro?.brigada)return openBrigada();
  if(jogo.acaoPonto(QUARTEL.id))return jogo.entrarQuartel();
  navigateTo(QUARTEL_PORTA,QUARTEL.nome,QUARTEL.id);
}
function noPostoBrigada(id){
  return jogo.acaoPonto('brigada-'+id)?.tipo==='brigada:posto';
}
function usarPostoBrigada(id,action){
  if(noPostoBrigada(id))return action();
  if(!jogo.dentro?.brigada)return irQuartel();
  closeSheet();
  if(jogo.andarNoQuartel(id))toast('Ao chegar, toque em '+QUARTEL_POSTOS[id].label+'.');
}
function irChamadoBrigada(){
  const target=jogo.alvoBrigada();
  if(!target)return openBrigada();
  if(jogo.acaoPonto(target.ponto))return jogarChamadoBrigada();
  if(jogo.dentro?.brigada)jogo.sairDeCasa();
  navigateTo(target,target.label,target.ponto);
}
function limparChamadoBrigada(){
  if(jogo.alvoFixo?.ponto==='brigada-campo')jogo.stopRoute();
  jogoUI.limparChegada();
}
function openBrigada(area='radio',report=''){
  if(!jogando())return;
  const c=jogo.carreira,s=c.brigada,inside=!!jogo.dentro?.brigada,employed=c.atual==='bombeiro';
  const active=CHAMADOS[s.ativo],pitch=name=>noPostoBrigada(name)?'':' · ir ao posto';
  const letters={radio:'Central',patio:'Pátio',armario:'Carreira'};
  const scene=area==='radio'?`
    <p>Mara acompanha os chamados. Passe no pátio com Theo para receber sua primeira credencial.</p>
    ${active?`<div class="brigadaReceipt" role="status"><b>Em andamento · ${esc(active.nome)}</b><small>${esc(active.local)}</small></div>
      <button class="btn primary wide" id="bbFollow">${jogo.acaoPonto('brigada-campo')?'Começar resgate':'Seguir para o chamado'}</button>
      <button class="btn wide" id="bbCancel">Cancelar chamado</button>`:''}
    ${Object.entries(CHAMADOS).map(([id,op])=>{
      const record=s.records[id]||0,available=chamadoDisponivel(s,id);
      return `<section class="brigadaCard"><small>${esc(op.local)}${record?' · Recorde '+record+'/100':''}</small><h3>${esc(op.nome)}</h3>
      <p>${esc(op.briefing)}</p><button class="btn wide" data-chamado="${id}" ${!available||active?'disabled':''}>${!available?(s.treino?'Conclua o chamado anterior':'Passe no treino do pátio'):active?'Em plantão':'Aceitar chamado'+pitch('radio')}</button></section>`;
    }).join('')}`
    :area==='patio'?`
      <section class="brigadaCard"><h3>Linha d’água</h3><p>Theo deixou a linha desmontada. Gire os trechos e leve a água até a saída.</p>
        ${s.treino?`<small>Credencial de pátio · Recorde ${s.treino}/100</small>`:''}
        <button class="btn primary wide" id="bbTrain">Montar linha${pitch('patio')}</button></section>
      <details class="brigadaCard"><summary>Exercícios clássicos</summary>
        <p>Pratique a pontaria, a separação de material ou decisões da equipe.</p>
        <button class="btn wide" data-bb-legacy="classico">Janelas em chamas</button>
        <button class="btn wide" data-bb-legacy="ordens">Inventário do quartel</button>
        <button class="btn wide" data-bb-legacy="casos">Atendimento de ocorrências</button></details>`
    :`
      <p>Iara cuida do vestiário. Complete os chamados para subir de patente e receber o uniforme de serviço.</p>
      <ul class="brigadaRanks">${['Treino de pátio',...Object.values(CHAMADOS).map(op=>op.nome)].map((name,i)=>`<li>${(i===0?s.treino:i<=s.total)?'✓':'○'} ${esc(name)}</li>`).join('')}</ul>
      ${s.total&&employed?`<button class="btn wide" id="bbUniform" aria-pressed="${s.uniform}">${s.uniform?'Guardar uniforme':'Vestir uniforme'}${pitch('armario')}</button>`:''}
      ${employed?`<p class="hint">Nível profissional ${c.nivel('bombeiro')} · ${c.turnosHoje()} turnos hoje</p><button class="btn wide" id="bbLog">Histórico de trabalho</button><button class="btn wide" id="bbGoals">Contratos profissionais</button>`:
        '<p class="hint">Visitantes podem treinar e atender chamados. Escolha Bombeiro(a) na Agência para receber salários pelos resgates.</p><button class="btn wide" id="bbHire">Agência do Trabalhador</button>'}`;
  openSheet(`<header class="brigadaHero"><h2>🚒 Guarda da Costa</h2><small>${esc(nivelBrigada(s))} · ${s.total}/4 chamados certificados</small></header>
    <nav class="airNav brigadaNav" aria-label="Áreas do quartel">${Object.entries(letters).map(([id,label])=>`<button data-bb-area="${id}" aria-pressed="${area===id}">${label}</button>`).join('')}</nav>
    ${report?`<div class="brigadaReceipt" role="status">${esc(report)}</div>`:''}
    ${!inside?`<button class="btn ${active?'':'primary'} wide" id="bbEnter">${jogo.acaoPonto(QUARTEL.id)?'Entrar no quartel':'Traçar rota ao quartel'}</button>`:''}
    ${scene}
    ${inside?'<button class="btn wide" id="bbExit">Sair do quartel</button>':''}`,'brigadaSheet');
  for(const button of body.querySelectorAll('[data-bb-area]'))button.onclick=()=>{
    openBrigada(button.dataset.bbArea);
    body.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  };
  $('#bbEnter')?.addEventListener('click',irQuartel);
  $('#bbExit')?.addEventListener('click',()=>{closeSheet();jogo.sairDeCasa();});
  $('#bbFollow')?.addEventListener('click',irChamadoBrigada);
  $('#bbCancel')?.addEventListener('click',()=>{
    c.salvarBrigada({...c.brigada,ativo:null});limparChamadoBrigada();openBrigada('radio','Chamado liberado. Seu progresso foi guardado.');
  });
  for(const b of body.querySelectorAll('[data-chamado]'))b.onclick=()=>usarPostoBrigada('radio',()=>{
    const id=b.dataset.chamado;
    if(c.brigada.ativo||!chamadoDisponivel(c.brigada,id))return;
    c.salvarBrigada({...c.brigada,ativo:id});irChamadoBrigada();
  });
  $('#bbTrain')?.addEventListener('click',()=>usarPostoBrigada('patio',treinoBrigada));
  $('#bbUniform')?.addEventListener('click',()=>usarPostoBrigada('armario',()=>{
    c.salvarBrigada({...c.brigada,uniform:!c.brigada.uniform});openBrigada('armario');
  }));
  $('#bbLog')?.addEventListener('click',openWorkDesk);
  $('#bbGoals')?.addEventListener('click',()=>openCareerGoals('bombeiro'));
  $('#bbHire')?.addEventListener('click',()=>{openAgencia();body.querySelector('[data-trab="bombeiro"]')?.scrollIntoView({block:'nearest'});});
  for(const button of body.querySelectorAll('[data-bb-legacy]'))button.onclick=()=>usarPostoBrigada('patio',()=>exercicioBrigada(button.dataset.bbLegacy));
}
async function jogarBrigada(area,play){
  if(shiftBusy||$('#mg'))return;
  const career=jogo.carreira,room=jogo.dentro,player=jogo.p;
  let canceled=false;
  const active=()=>!canceled&&jogando()&&jogo.p===player&&jogo.carreira===career&&jogo.dentro===room;
  const cancel=()=>{
    if(!active())return;
    canceled=true;
    cancelarCargaBrigada=null;shiftBusy=false;
    openBrigada(area);
  };
  shiftBusy=true;jogo.stopRoute(false);closeSheet();
  cancelarCargaBrigada=cancel;
  const loaded=()=>{if(cancelarCargaBrigada===cancel)cancelarCargaBrigada=null;};
  try {
    const report=await play(career,active,loaded);
    if(active()&&!sheetOpen())openBrigada(area,report);
  } catch {
    if(!canceled){
      $('#mg .mgx')?.click();
      toast('Atividade indisponível. Você pode retomar pelo painel do quartel.');
    }
  } finally {
    loaded();
    if(!canceled)shiftBusy=false;
  }
}
function treinoBrigada(){
  if(!noPostoBrigada('patio'))return;
  return jogarBrigada('patio',async(c,active,loaded)=>{
    const {linhaBrigada}=await import('./brigada-jogos.js');
    loaded();
    let replay,report;
    do {
      replay=false;report='';
      if(!active())break;
      await linhaBrigada(++turnoBrigada,t=>jogo.som(t),{
        onReplay:()=>{replay=true;},
        onFinish:res=>{
          if(!active())return;
          if(res.pontos>c.brigada.treino)c.salvarBrigada({...c.brigada,treino:res.pontos});
          report='Credencial de pátio · '+res.pontos+'/100. Os chamados estão na Central.';
        }
      });
    }while(replay);
    return report;
  });
}
function jogarChamadoBrigada(){
  const id=jogo.carreira.brigada.ativo;
  if(!id||!jogo.acaoPonto('brigada-campo'))return;
  return jogarBrigada('radio',async(c,active,loaded)=>{
    const {resgateBrigada}=await import('./brigada-jogos.js');
    loaded();
    let replay,report;
    do {
      replay=false;report='';
      if(!active()||c.brigada.ativo!==id)break;
      await resgateBrigada(id,++turnoBrigada,t=>jogo.som(t),{
        local:CHAMADOS[id].local,
        onReplay:()=>{replay=c.brigada.ativo===id;},
        onFinish:res=>{
          if(!active())return;
          const next=atualizarChamado(c.brigada,id,res.pontos);
          if(next===c.brigada){report='O chamado segue disponível para outra tentativa.';return;}
          c.salvarBrigada(next);limparChamadoBrigada();
          const pay=c.atual==='bombeiro'?finalizarTurno('bombeiro','brigada',res):null;
          if(next.total===4)jogo.quests.ganharTitulo('Guarda da Costa');
          report='Resgate concluído · '+res.pontos+'/100'+(pay?' · +'+pay.moedas+' moedas e +'+pay.xp+' XP':'');
        }
      });
    }while(replay);
    return report;
  });
}
function exercicioBrigada(mode){
  return jogarBrigada('patio',async(c,active,loaded)=>{
    loaded();
    const nv=c.nivel('bombeiro');
    const res=mode==='ordens'?await serviceOrders('bombeiro',nv,t=>jogo.som(t)):mode==='casos'?await atendimento('bombeiro',nv,t=>jogo.som(t)):await jogoUI.minigame('fogo',{nv});
    if(!res||!active()||!c.atual||c.atual!=='bombeiro')return;
    finalizarTurno('bombeiro',mode,res);
  });
}
function atAirport(id) {
  return jogo.acaoPonto('aero-'+id)?.tipo==='aviacao';
}
const AIR_DESKS = {solo:'balcão de check-in',cabine:'portão leste',voo:'hangar',torre:'torre'};
const airDesk = id => (id==='torre'?'a ':'o ')+AIR_DESKS[id];
function goAirport(id) {
  if(jogo.dentro?.aero){
    if(id==='mirante'||id==='bus'){jogo.sairDeCasa();if(id==='bus')return openViajar();}
    else {
      closeSheet();
      if(jogo.andarNoAeroporto(id))toast('Seguindo para '+airDesk(id)+'. Ao chegar, toque no botão de interação.');
      return;
    }
  }
  const here=jogo.acaoPonto('aero-'+id);
  if(here?.tipo==='aeroIn')return jogo.entrarAeroporto(id);
  navigateTo(AIR_STATIONS[id],AIR_STATIONS[id].nome,'aero-'+id);
}

let airBoardTimer;
function openAirport(station=null,result=null,area=null) {
  if(!jogando())return;
  $('#toast').classList.remove('show');
  const state=jogo.aviacao,career=jogo.carreira,employed=career.atual==='aviador';
  const next=airStage(state), day=airDay(), daily=dailyFlight(day);
  const done=AIR_STAGES.filter(id=>(state.records[id]||0)>=70).length;
  const last=AIR_STAGES.slice(0,next?AIR_STAGES.indexOf(next):AIR_STAGES.length).at(-1);
  const rank=last?AIR_JOBS[last].name:'Visitante';
  const inTerminal=!!jogo.dentro?.aero;
  const use=(id,action)=>atAirport(id)?action():goAirport(id);
  const activeArea=area||result?.area||({solo:'carreira',cabine:'visita',voo:'voos',torre:'torre'}[station])||'visita';
  const label=id=>atAirport(id)?'Jogar missão':!inTerminal&&id==='solo'?'Ir à entrada':'Ir para '+airDesk(id);
  const routes=AIR_STAGES.map(id=>{
    const job=AIR_JOBS[id],points=state.records[id]||0;
    const available=airAvailable(state,id);
    return `<section class="airCard"><small>${esc(job.name)}</small><h3>${esc(job.title)}</h3>
    <p class="hint">${points>=70?'✓ '+esc(job.badge)+' · ':''}${points?'Recorde '+points+'/100':'Meta: 70/100'}${!available?' · etapa anterior necessária':''}</p>
    ${available?`<p>${esc(job.briefing)}</p>`:''}
    <button class="btn wide" data-air="${id}" ${available?'':'disabled'}>${available?label(job.station):'Bloqueada'}</button></section>`;
  }).join('');
  const choose=id=>use(AIR_JOBS[id].station,()=>startAirMission(id));
  const summary=result?`<div class="guideAsset" role="status"><b>${esc(result.label)} · ${result.points}/100</b>${result.pay?'<p>+'+result.pay.moedas+' moedas · +'+result.pay.xp+' XP</p>':''}</div>`:'';
  const uniform=employed&&state.records.solo>=70?`<button class="btn wide" id="airUniform" aria-pressed="${state.uniform}">${state.uniform?'Guardar uniforme':'Vestir uniforme no aeroporto'}</button>`:'';
  const employment=employed?`<p class="hint">Nível profissional ${career.nivel('aviador')} · ${career.turnosHoje()} turnos hoje · ${career.estimativa('aviador',2,12)} a ${career.estimativa('aviador',3,12)} moedas por turno aprovado.</p><button class="btn wide" id="airWorkLog">Ver histórico profissional</button>`:'<p class="hint">O aeroporto está aberto a visitantes. A Agência habilita os turnos pagos da carreira.</p><button class="btn wide" id="airHire">💼 Agência do Trabalhador</button>';
  const airspace=`<section class="airCard"><h3>Voo livre</h3><p>Pilote sobre a cidade, encontre pontos da costa e volte para pousar quando quiser.</p><p class="hint">${state.spots.length}/${AIR_SPOT_IDS.length} pontos avistados · ${state.landings} pousos no voo livre</p>
    <button class="btn primary wide" id="airFree">Voo livre</button></section>
    <section class="airCard"><h3>Escola de aviação</h3><p>Aprenda a controlar a altura e praticar a descida.</p><button class="btn wide" id="airPractice">Treino de pouso</button>
    ${state.records.voo>=70?`<p class="hint">Voo do dia · ${AIR_JOBS[daily.id].title} · ${daily.name}${state.days[day]?' · '+state.days[day]+'/100':''}</p><button class="btn wide" id="airDaily">Voar no circuito do dia</button>`:'<p class="hint">A licença de cadete libera o circuito do dia.</p>'}
    </section>`;
  const locked=state.records.solo>=70?'':'disabled';
  const operations=`${locked?'<p class="hint">Passe em Malas para Setiba para liberar a torre.</p>':''}
    <section class="airCard"><h3>Escala de pista</h3><p>Monte o horário de quatro voos no seu ritmo.${state.tower?' Recorde '+state.tower+'/100.':''}</p>
      <button class="btn wide" id="airTower" ${locked}>Planejar escala</button></section>
    <section class="airCard"><h3>Rádio Costa do Sol</h3><p>Autorize partidas e pousos em tempo real. São três turnos, com treino opcional.</p>
      <button class="btn primary wide" id="airTraffic" ${locked}>Escolher turno</button></section>`;
  const paint=`<div class="airFlightProfile"><canvas id="airLiveryPreview" width="96" height="58" aria-label="Prévia do avião"></canvas><div><label for="airLivery">Pintura do avião</label><br><select id="airLivery">${Object.entries(AIR_LIVERIES).map(([id,item])=>`<option value="${id}" ${state.livery===id?'selected':''} ${airLiveries(state).includes(id)?'':'disabled'}>${item.name}</option>`).join('')}</select></div></div>`;
  const areas={visita:'Visita',carreira:'Carreira',voos:'Voos',torre:'Torre'};
  const panel=(id,contents)=>`<div id="air-${id}" data-air-panel="${id}" ${id===activeArea?'':'hidden'}>${contents}</div>`;
  const nextStep=next?AIR_JOBS[next]:null;
  openSheet(`<div class="airHero"><h2>✈️ ${esc(AIRPORT.name)}</h2><small>${station&&station in AIR_DESKS&&atAirport(station)?'Você está n'+airDesk(station):inTerminal?'Terminal aberto':'Em Guarapari'}</small></div>
    <nav class="airNav" aria-label="Áreas do aeroporto">${Object.entries(areas).map(([id,name])=>`<button type="button" data-air-area="${id}" aria-controls="air-${id}" aria-pressed="${id===activeArea}">${name}</button>`).join('')}</nav>${summary}
    ${panel('visita',`
      ${!inTerminal&&station!=='mirante'?'<button class="btn primary wide" id="airEnter">'+(jogo.acaoPonto('aero-solo')?.tipo==='aeroIn'?'Entrar no terminal':'Traçar rota até a entrada')+'</button>':''}
      ${station==='mirante'?'<button class="btn primary wide" id="airObserve">Voltar ao mirante</button>':''}
      <section class="airCard"><h3>Passeio panorâmico</h3><p>Embarque no portão leste e veja a costa pela janela. O piloto guia todo o passeio.</p><button class="btn wide" id="airTour">Escolher passeio</button>
      ${atAirport('cabine')&&airAvailable(state,'cabine')?'<button class="btn wide" id="airCabin">Atender passageiros</button>':''}</section>
      <section class="airCard"><h3>Mirante da pista</h3><div class="airBoard"><b data-air-traffic></b><time data-air-time></time></div>
      <button class="btn wide" id="airLook">Ir ao mirante</button></section>
      <button class="btn wide" id="airBus">${inTerminal?'Sair para pegar o ônibus':'🚌 Ônibus para o aeroporto'}</button>`)}
    ${panel('carreira',`
      <div class="airCareer"><b>${esc(rank)}</b><small>${done} de ${AIR_STAGES.length} certificações</small><progress value="${done}" max="${AIR_STAGES.length}" aria-label="Certificações da carreira"></progress>
        ${nextStep?`<p>Próxima licença · ${esc(nextStep.badge)}</p><button class="btn primary wide" id="airNext">${atAirport(nextStep.station)?'Jogar':'Ir para '+airDesk(nextStep.station)} · ${esc(nextStep.title)}</button>`:state.story?'<p>🏅 Linha do horizonte concluída.</p>':`<button class="btn primary wide" id="airClaim">${atAirport('solo')?'Receber formatura · 180 moedas e 120 XP':'Ir ao balcão para a formatura'}</button>`}</div>
      ${employment}${uniform}${routes}`)}
    ${panel('voos',airspace+paint)}
    ${panel('torre',operations)}`, 'aeroporto');
  for(const button of body.querySelectorAll('[data-air-area]'))button.onclick=()=>{
    for(const item of body.querySelectorAll('[data-air-area]'))item.setAttribute('aria-pressed',String(item===button));
    for(const item of body.querySelectorAll('[data-air-panel]'))item.hidden=item.dataset.airPanel!==button.dataset.airArea;
    body.scrollTop=0;
    if(button.dataset.airArea==='visita')updateBoard();
  };
  clearInterval(airBoardTimer);
  const radio=$('[data-air-traffic]'), time=$('[data-air-time]');
  function updateBoard(){
    if(!radio.isConnected||!sheet.classList.contains('aeroporto')||!sheetOpen()){clearInterval(airBoardTimer);return;}
    if(radio.closest('[hidden]')||document.hidden)return;
    const arrival=airBoard(jogo.t||0);
    radio.textContent=arrival.label;
    time.textContent=arrival.countdown?'Pouso em '+arrival.countdown+' s':'Na pista';
  }
  airBoardTimer=setInterval(updateBoard,1000);
  updateBoard();
  const preview=$('#airLiveryPreview').getContext('2d');
  paintAircraft(preview,48,28,-.22,2.15,AIR_LIVERIES[state.livery].color);
  $('#airLivery').onchange=()=>{
    const livery=$('#airLivery').value;
    if(!airLiveries(jogo.aviacao).includes(livery))return;
    jogo.salvarAviacao({...jogo.aviacao,livery});
    preview.clearRect(0,0,96,58);
    paintAircraft(preview,48,28,-.22,2.15,AIR_LIVERIES[livery].color);
  };
  body.querySelectorAll('[data-air]').forEach(button=>button.onclick=()=>choose(button.dataset.air));
  $('#airEnter')?.addEventListener('click',()=>goAirport('solo'));
  $('#airNext')?.addEventListener('click',()=>choose(next));
  $('#airCabin')?.addEventListener('click',()=>choose('cabine'));
  $('#airLook').onclick=()=>goAirport('mirante');
  $('#airObserve')?.addEventListener('click',closeSheet);
  $('#airPractice').onclick=()=>use('voo',()=>startAirMission('voo','practice'));
  $('#airDaily')?.addEventListener('click',()=>use('voo',()=>startAirMission(daily.id,'daily')));
  $('#airFree').onclick=()=>use('voo',()=>runAirActivity('voo',async ({freeFlight},active)=>{
    let replay;
    do {
      replay=false;
      await freeFlight(staticCv,AIR_LIVERIES[jogo.aviacao.livery].color,t=>jogo.som(t),{
        onSpot:spot=>{if(active()&&!jogo.aviacao.spots.includes(spot.id))jogo.salvarAviacao({...jogo.aviacao,spots:[...jogo.aviacao.spots,spot.id]});},
        onLanding:()=>{if(active())jogo.salvarAviacao({...jogo.aviacao,landings:jogo.aviacao.landings+1});},
        onReplay:()=>{replay=true;}
      });
    }while(replay&&active());
  }));
  $('#airTower').onclick=()=>use('torre',()=>runAirActivity('torre',async ({towerGame},active)=>{
    let report,replay;
    do {
      replay=false;report=undefined;
      await towerGame(towerSchedule(++airAttempts),t=>jogo.som(t),res=>{
        if(!active())return;
        if(res.pontos>jogo.aviacao.tower)jogo.salvarAviacao({...jogo.aviacao,tower:res.pontos});
        report={label:'Operação de pista concluída',points:res.pontos,area:'torre'};
      },()=>{replay=true;});
    }while(replay&&active());
    return report;
  }));
  $('#airTraffic').onclick=()=>use('torre',openTrafficDesk);
  $('#airTour').onclick=()=>use('cabine',()=>runAirActivity('cabine',async ({airTour},active)=>{
    let replay;
    do {
      replay=false;
      await airTour(staticCv,()=>{replay=true;});
    }while(replay&&active());
  }));
  $('#airWorkLog')?.addEventListener('click',openWorkDesk);
  $('#airUniform')?.addEventListener('click',()=>{jogo.salvarAviacao({...jogo.aviacao,uniform:!jogo.aviacao.uniform});openAirport(station,null,'carreira');});
  $('#airHire')?.addEventListener('click',()=>{openAgencia();body.querySelector('[data-trab="aviador"]')?.scrollIntoView({block:'nearest'});});
  $('#airBus').onclick=()=>{
    if(inTerminal)return goAirport('bus');
    if(jogo.dentro||jogo.ilha||jogo.corrida)return toast('Volte à cidade para pegar o ônibus.');
    const origin=paradaMaisProxima(world.paradas,jogo.p);
    if(origin?.id==='bus-aeroporto')return goAirport('solo');
    destinoOnibus='bus-aeroporto';
    jogo.alvoFixo={...AIR_STATIONS.solo,label:'Entrada do aeroporto',ponto:'aero-solo'};
    openBusMap();
  };
  $('#airClaim')?.addEventListener('click',()=>use('solo',()=>{
    if(airStage(jogo.aviacao)||jogo.aviacao.story)return;
    jogo.salvarAviacao({...jogo.aviacao,story:true});
    prog.ganhar(120,180,'✈️ Linha do horizonte concluída');
    jogo.som('missao');
    openAirport('solo');
  }));
}

function openTrafficDesk() {
  if(!atAirport('torre')||jogo.aviacao.records.solo<70)return;
  const records=jogo.aviacao.traffic?.records||{};
  const equipment=availableTrafficEquipment(jogo.aviacao.traffic);
  openSheet(`<h2>📡 Rádio Costa do Sol</h2>
    <p>Uma pista para pousos e partidas. Escolha um turno e atenda os voos antes que o prazo de cada um acabe.</p>
    <details id="trafficSettings"><summary>Opções do turno <small id="trafficConfig"></small></summary>
      <label for="trafficGear">Equipamento</label>
      <select id="trafficGear">${Object.entries(TRAFFIC_EQUIPMENT).map(([id,item])=>`<option value="${id}" ${equipment.includes(id)?'':'disabled'}>${item.name}</option>`).join('')}</select>
      <p class="hint" id="trafficGearHint"></p>
      <p class="hint">80 pontos em um turno liberam as luzes da cabeceira. Em dois turnos diferentes liberam uma janela reserva.</p>
      <label class="trafficPractice"><input type="checkbox" id="trafficPractice"> Treino com relógio mais lento</label>
    </details>
    ${Object.entries(TRAFFIC_SHIFTS).map(([id,shift],index)=>`<section class="airCard"><h3>${shift.name}</h3><p>${shift.briefing}</p>
      <p class="hint">${shift.schedule.length} voos · ${records[id]?'Recorde '+records[id]+'/100':['Para começar','Intermediário','Avançado'][index]}</p>
      <button class="btn wide" data-traffic-shift="${id}">Iniciar ${shift.name}</button></section>`).join('')}
    <button class="btn wide" id="trafficBack">Voltar à torre</button>`,'aeroporto');
  const gear=$('#trafficGear');
  const training=$('#trafficPractice');
  const showGear=()=>{
    const info=TRAFFIC_EQUIPMENT[gear.value];
    $('#trafficGearHint').textContent=info?.description||'Operação com os tempos normais da pista.';
    $('#trafficConfig').textContent=(training.checked?'Treino · ':'')+info.name;
  };
  gear.onchange=showGear;
  training.onchange=showGear;
  showGear();
  $('#trafficBack').onclick=()=>openAirport('torre');
  for(const b of body.querySelectorAll('[data-traffic-shift]'))b.onclick=()=>{
    const id=b.dataset.trafficShift, practice=$('#trafficPractice').checked;
    const chosen=gear.value;
    if(!equipment.includes(chosen))return;
    void runAirActivity('torre',async (_games,active)=>{
      const {trafficGame}=await import('./trafego-ui.js');
      if(!active())return;
      let report,replay;
      do {
        replay=false;report=undefined;
        await trafficGame(staticCv,{id,seed:++airAttempts,equipment:chosen,practice},t=>jogo.som(t),{
          onReplay:()=>{replay=true;},
          onFinish:res=>{
            if(!active())return;
            const saved=jogo.aviacao.traffic;
            if(!practice&&res.points>(saved?.records?.[id]||0)){
              jogo.salvarAviacao({...jogo.aviacao,traffic:recordTrafficShift(saved,id,res.points)});
            }
            report={label:practice?'Treino encerrado':'Turno de tráfego concluído',points:res.points};
          }
        });
      }while(replay&&active());
      return report;
    });
  };
}

let airAttempts=0;
async function runAirActivity(station,play) {
  if(shiftBusy||$('#mg')||!atAirport(station))return;
  const room=jogo.dentro,player=jogo.p,active=()=>jogando()&&jogo.p===player&&jogo.dentro===room&&atAirport(station);
  shiftBusy=true;
  jogo.stopRoute(false);
  closeSheet();
  try {
    const games=await import('./aviacao-jogos.js');
    if(!active()||$('#mg'))return;
    const report=await play(games,active);
    if(active())openAirport(station,report);
  } catch {
    $('#mg .mgx')?.click();
    toast('A atividade está indisponível. Tente novamente pelo terminal.');
  } finally {
    shiftBusy=false;
  }
}

function startAirMission(id,mode='career') {
  const job=AIR_JOBS[id];
  if(!job||mode==='career'&&!airAvailable(jogo.aviacao,id)||mode==='daily'&&jogo.aviacao.records.voo<70)return;
  return runAirActivity(job.station,async ({aviationGame},active)=>{
    const practice=mode==='practice',daily=mode==='daily'?dailyFlight(airDay()):null;
    let replay=false,report;
    do {
      replay=false;report=undefined;
      await aviationGame(daily?.id||id,t=>jogo.som(t),++airAttempts,{
        title:practice?'Treino de pouso':daily?'Voo do dia · '+daily.name:job.title,
        rules:daily?.rules,practice,livery:AIR_LIVERIES[jogo.aviacao.livery].color,
        onReplay:()=>{replay=true;},
        onFinish:res=>{
          if(!active())return;
          if(practice){
            report={points:res.pontos,label:res.pontos?'Pouso de treino concluído':'Treino encerrado',area:'voos'};
            return;
          }
          const before=jogo.aviacao;
          const next=daily?recordAirDay(before,daily.day,res.pontos):airComplete(before,id,res.pontos);
          if(next!==before)jogo.salvarAviacao(next);
          const pay=!daily&&jogo.carreira.atual==='aviador'&&res.pontos>=70?finalizarTurno('aviador','aviacao',res):null;
          report={points:res.pontos,pay,area:daily?'voos':'carreira',label:daily?'Voo do dia registrado':res.pontos>=70?'Missão aprovada':'Treino registrado'};
        }
      });
    } while(replay&&active());
    return report;
  });
}

async function fazerTurno(como = null) {
  if(!jogando()||shiftBusy)return;
  const c=jogo.carreira,id=como||c.atual,tr=TRABALHOS[id];if(!tr)return openAgencia();
  if(id==='aviador')return openAirport('solo');
  if(id==='bombeiro'&&!como)return openBrigada();
  if(id==='pizzaiolo')return openMozer();
  const player=jogo.p,still=()=>jogando()&&jogo.p===player&&jogo.carreira===c;shiftBusy=true;try{
  await tutorial('turno');if(!still())return;
  const nv=c.nivel(id)||1, modo=como&&como!==c.atual?'classico':await escolherTurno(id,nv);if(!modo||!still())return;
  if (modo === 'entregas') return openDelivery(true);
  let res=modo==='ordens'?await serviceOrders(id,nv,t=>jogo.som(t)):modo==='casos'?await atendimento(id,nv,t=>jogo.som(t)):await jogoUI.minigame(modo==='comandas'?'comandas':tr.jogo,{nv});
  if(!res||!still())return;
  if (modo==='classico' && tr.jogo === 'pescar') { const v = { comum: 1, bom: 2, raro: 3, 'LENDÁRIO': 3 }[res.raro] || 1; jogo.recordePeixe(res); jogo.eco.add(res.id); res = { pontos: 10 * v + Math.round(res.cm / 10), estrelas: v }; }
  if (modo==='classico' && tr.jogo === 'surf') res = { pontos: res.pontos, estrelas: res.pontos >= 60 ? 3 : res.pontos >= 35 ? 2 : res.pontos >= 15 ? 1 : 0 };
  finalizarTurno(id, modo, res, como);
  }finally{shiftBusy=false;}
}

function finalizarTurno(id, modo, res, como = null) {
  const c = jogo.carreira, tr = TRABALHOS[id];
  const still = () => jogando() && jogo.carreira === c;
  const pg = c.pagar(res, brtNow().getHours(), como, modo);if(!pg)return;
  const evm = multEvento('trabalho'); if (evm > 1) { pg.xp *= evm; pg.moedas *= evm; }
  jogo.som('missao'); prog.ganhar(pg.xp, pg.moedas, `${tr.emoji} Turno de ${tr.nome}${pg.visita ? ' (experiência)' : ''}${pg.noite ? ' (noite!)' : ''}${pg.extra ? ' (hora extra)' : ''}${evm > 1 ? ' · 💼 evento 2x' : ''}`);
  if (pg.visita) setTimeout(()=>{if(still())toast(`💼 Gostou? Vire ${tr.nome} de verdade na Agência do Trabalhador (Câmara) e ganhe salário cheio.`);},2600);
  jogo.evento(`turno:${id}:${res.estrelas || 0}`);markStarter('turno');
  if(id==='dj'&&res.pontos>0)jogo.evento('festival:dj');
  if (pg.subiu && id!=='aviador') { jogoUI.banner(`📈 Promoção!`, `Agora você é ${c.cargo()}`); if (pg.subiu >= 3) jogo.evento('cargo3'); }
  if(modo==='casos')c.registrarAtendimento(id,res.estrelas);c.registrarTurno(id,modo,res,pg);jogoUI.hud();if(id==='aviador'||modo==='brigada')return pg;showShiftResult(tr,pg,res);
}

// ---------- PRAÇA (sala leve: trio, bexiga e festa) ----------
async function abrirPracaDaCidade() {
  if (naPraca()) return;
  if (jogando() && (jogo.ilha || jogo.corrida || jogo.policia?.ativa || jogo.mozerDelivery)) return toast('Termine o que você está fazendo pra ir à praça.');
  closeSheet(); if (!$('#chatBox').hidden) $('#chatX').click();
  if (jogando()) { document.dispatchEvent(new Event('gp:reset-controls')); jogo.keys.clear(); jogo.stopRoute(false); }
  const { abrirPraca } = await import('./praca.js');
  const r = await abrirPraca({ look: jogando() ? jogo.p.look : null, prog, voltar: 'Voltar' });
  lastT = null; if (r?.look && jogando()) { jogo.setLook(r.look); jogoUI.hud(); }
  if (r?.destino && r.destino !== 'voltar' && (r.destino !== 'cidade' || !jogando())) chegarEm(r.destino);
}
// quem sai da praça por um lugar do Mapa já começa jogando lá
function chegarEm(destino) {
  if (!jogando()) {
    let salvo; try { salvo = JSON.parse(localStorage.getItem('gp_eu')); } catch {}
    const meu = multiplayer.meuArroba(), m = meu && byU.get(meu.u); jogoUI._destino = destino !== 'cidade';
    iniciarJogo(m ? { u: m.u } : salvo && !salvo.u ? salvo : { nome: 'Visitante', v: Math.floor(Math.random() * 1e6) });
  }
  if (destino === 'cidade') return; if (jogo.dentro) jogo.sairDeCasa();
  const q = destino === 'praia' ? jogo.beira(false) : destino === 'petshop' ? jogo.pontosGuia().find(x => x.id === 'petshop') : null;
  if (q) { Object.assign(jogo.p, { x: q.x, y: q.y, vx: 0, vy: 0, modo: 'pe', veic: null }); jogo.stopRoute(false); flyTo(q.x, q.y, cam.z, 500); toast(destino === 'praia' ? '🏖️ Praia do Morro: frescobol, surfe e pesca' : '🐶 Pet Shop Caramelo'); }
  if (destino === 'casa') setTimeout(() => { if (jogando()) openMyHome(); }, 700);
}
async function atualizarPracaChip() {
  const b = $('#pracaChip'); if (document.hidden || naPraca()) return;
  try { const r = await multiplayer.request('/api/praca'); const { quando } = await import('./praca.js'); b.hidden = false; b.textContent = r.festa.ativa ? `🎉 Festa na praça agora!` : r.pessoas ? `🎉 Praça · ${r.pessoas} lá` : `🎉 Praça · ${quando(r.festa).replace('Festa', 'festa')}`; } catch { b.hidden = true; }
}

// ---------- CHAT DA CIDADE ----------
function ligarChat() {
  const box=$('#chatBox'),log=$('#chatLog'),inp=$('#chatIn'),notice=$('#chatNotice'),state=$('#chatState'),send=$('#chatForm button');let naoLidas=0,pending=null,timer=null,feedback='';
  const hora=t=>new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  function controls(){const ok=multiplayer.conectadoChat();state.textContent=ok?'● Conectado':'○ Reconectando';state.dataset.connected=String(ok);send.disabled=!!pending||!ok;box.querySelectorAll('[data-say]').forEach(b=>b.disabled=!!pending||!ok);notice.textContent=pending?'Enviando… aguardando confirmação da cidade':feedback||(!ok?'Sem conexão. Seu texto será mantido.':'');}
  // Modo seguro (padrão): só envia e só mostra frases prontas. Quem quiser escrever e ler texto livre liga por conta própria.
  const prontas=new Set([...box.querySelectorAll('[data-say]')].map(b=>b.dataset.say)),modo=$('#chatModo');
  const seguro=()=>localStorage.getItem('gp_chat_livre')!=='1',visivel=m=>m.admin||multiplayer.souEu(m.de)||!seguro()||prontas.has(m.texto);
  function aplicarModo(){$('#chatForm').hidden=seguro();modo.textContent=seguro()?'🔒 Só frases prontas · mudar':'✏️ Texto livre ligado · voltar pras frases prontas';}
  modo.onclick=()=>{if(seguro()){if(!confirm('Ligar o texto livre? Você vai ler e escrever mensagens de outros jogadores. Recomendado só pra maiores de 16 anos.'))return;localStorage.setItem('gp_chat_livre','1');}else localStorage.removeItem('gp_chat_livre');multiplayer.scheduleSave();aplicarModo();desenha();};
  aplicarModo();
  function desenha(){
    log.innerHTML=multiplayer.chat().filter(visivel).slice(-30).map(m=>{const own=multiplayer.souEu(m.de);return `<div class="chm ${own?'eu':''}${m.admin?' adm':''}"><div class="chmeta"><button class="chn" data-de="${esc(m.de)}" data-nome="${esc(m.nome)}">${own?'Você':esc(m.nome)}</button><small>${hora(m.at)}${own?' · ✓':''}</small></div><span>${esc(m.texto)}</span></div>`;}).join('')||'<p class="empty">Ainda não há mensagens por aqui. 👋</p>';
    log.scrollTop=log.scrollHeight;
    log.querySelectorAll('.chn').forEach(b=>b.onclick=()=>{if(multiplayer.souEu(b.dataset.de))return;const op=prompt(b.dataset.nome+'\\n1 — Silenciar\\n2 — Denunciar (ofensa, assédio ou pedido de contato)');if(op==='1'){multiplayer.silenciar(b.dataset.de);feedback='Jogador silenciado.';}else if(op==='2'){multiplayer.denunciar(b.dataset.de);feedback='Denúncia enviada.';}controls();});
    controls();
  }
  const badge=()=>{const n=$('#gChatN');n.hidden=!naoLidas;n.textContent=naoLidas>9?'9+':naoLidas;};
  function finish(ok,msg){clearTimeout(timer);const sent=pending;pending=null;feedback=msg;if(ok&&sent&&inp.value.trim()===sent.text)inp.value='';controls();}
  async function submit(t){t=String(t||'').trim();if(!t||pending)return;if(!multiplayer.conectadoChat()){feedback='Sem conexão. Tente novamente quando conectar.';controls();return;}
    const sent={text:t,at:Date.now(),cid:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,12)};pending=sent;feedback='';controls();timer=setTimeout(()=>{if(pending===sent)finish(false,multiplayer.chatHttp()?'Sem confirmação. Confira a conversa antes de tentar novamente.':'Servidor antigo não confirmou o chat. A atualização do servidor é necessária.');},16000);if(!await multiplayer.enviarChat(t,sent.cid)&&pending===sent)finish(false,'Não foi possível enviar. Seu texto foi mantido.');
  }
  const feed=$('#chatFeed');
  function noFeed(m){if(!feed||!box.hidden||!jogo?.on)return;const el=document.createElement('div');el.className='cf'+(multiplayer.souEu(m.de)?' eu':'')+(m.admin?' adm':'');
    el.innerHTML=`<b>${multiplayer.souEu(m.de)?'Você':esc(m.nome)}</b> ${esc(m.texto)}`;feed.appendChild(el);while(feed.children.length>4)feed.firstChild.remove();
    const dur=multiplayer.tempoBalao(m.texto)+3000;setTimeout(()=>el.classList.add('sai'),dur);setTimeout(()=>el.remove(),dur+700);}
  if(feed)feed.onclick=()=>toggle(true);
  multiplayer.filtrarBaloes?.(visivel);
  multiplayer.aoChat(m=>{if(m?.type==='chat'&&!visivel(m))return;if(m?.type==='chat'&&Date.now()-Number(m.at||Date.now())<60000)noFeed(m);if(m?.type==='chat_aviso'){if(pending&&(!m.cid||m.cid===pending.cid))finish(false,m.texto);else{feedback=m.texto;controls();}return;}
    if(m?.type==='chat'&&multiplayer.souEu(m.de)&&pending&&(m.cid?m.cid===pending.cid:Number(m.at)>=pending.at-5000&&m.texto===pending.text))finish(true,'✓ Mensagem entregue à cidade.');
    if(pending&&!multiplayer.conectadoChat())finish(false,'Conexão caiu antes da confirmação. Seu texto foi mantido.');
    if(box.hidden&&m?.type==='chat'&&!multiplayer.souEu(m.de)&&Date.now()-Number(m.at)<30000){naoLidas++;badge();}if(!box.hidden)desenha();else controls();
  });
  function toggle(open){box.hidden=!open;document.body.classList.toggle('chat-open',open);if(open){closeSheet();naoLidas=0;badge();if(jogo?.on){document.dispatchEvent(new Event('gp:reset-controls'));jogo.keys.clear();jogo.stopRoute(false);jogo.p.moving=false;$('#joy i').style.transform='';}desenha();multiplayer.atualizarChat();}else inp.blur();}
  $('#gChat').onclick=()=>toggle(box.hidden);$('#chatX').onclick=()=>toggle(false);
  inp.addEventListener('keydown',e=>e.stopPropagation());inp.addEventListener('keyup',e=>e.stopPropagation());
  $('#chatQuick').querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>submit(b.dataset.say));
  $('#chatForm').onsubmit=e=>{e.preventDefault();submit(inp.value);};
  const viewport=window.visualViewport;if(viewport){const fit=()=>box.style.setProperty('--keyboard',Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)+'px');viewport.addEventListener('resize',fit);viewport.addEventListener('scroll',fit);fit();}
  setInterval(()=>{if(!document.hidden&&(!box.hidden||jogo?.on))multiplayer.atualizarChat();},4000);controls();
}

function openJornal() {
  const [ult, ...ant] = city.episodios || [];
  const mi = city.misterio, v = city.votacao;
  const pref = city.prefeito && byU.get(city.prefeito);
  const tot = v ? v.opcoes.reduce((s, o) => s + (o.votos || 0), 0) || 1 : 1;
  openSheet(`<h2>📰 Hoje em Guarapari Pixel</h2>
    ${city.eleicao ? `<button class="btn primary wide" id="jEle">🗳️ ${city.eleicao.aberta ? 'Apuração ao vivo da eleição' : 'Resultado da eleição'}</button>` : ''}
    ${ult ? `<article class="ep"><small>EPISÓDIO ${ult.n}</small><h3>${esc(ult.titulo)}</h3>
      <ul>${ult.resumo.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      ${ult.url ? `<a class="btn primary wide" href="${esc(ult.url)}" target="_blank" rel="noopener">▶ Assistir</a>` : ''}</article>`
      : `<p class="empty">O primeiro episódio sai em breve.</p>`}
    ${v ? `<div class="vote"><h3>🗳️ ${esc(v.pergunta)}</h3>
      ${v.opcoes.map(o => `<div class="opt"><span><b>${esc(o.id)}</b> ${esc(o.texto)}</span><span class="pct">${Math.round((o.votos || 0) / tot * 100)}%</span>
        <div class="bar"><i style="width:${(o.votos || 0) / tot * 100}%"></i></div></div>`).join('')}
      <p class="hint">${esc(v.como)} até ${esc(v.fecha)}.</p></div>` : ''}
    ${mi ? `<div class="misterio"><h3>🔦 ${esc(mi.titulo)}</h3><p>${esc(mi.texto)}</p>
      <ol>${mi.pistas.map(p => `<li class="${p.revelada ? '' : 'lock'}">${p.revelada ? esc(p.texto) : '🔒 episódio ' + p.ep}</li>`).join('')}</ol></div>` : ''}
    ${pref ? `<p class="hint">👑 Prefeitura: <button class="lk" data-u="${esc(pref.u)}">${esc(pref.n)}</button> · ◆ ${fmt(city.tesouro)} no cofre</p>` : ''}
    ${ant.length ? `<h3>Episódios anteriores</h3>${ant.map(e => `<details><summary>#${e.n} · ${esc(e.titulo)}</summary><ul>${e.resumo.map(r => `<li>${esc(r)}</li>`).join('')}</ul></details>`).join('')}` : ''}`, 'jornal');
  body.querySelectorAll('.lk').forEach(el => el.onclick = () => openPerfil(byU.get(el.dataset.u)));
  $('#jEle')?.addEventListener('click', openEleicao);
}

function openEntrar() {
  const falta = (city.profissoes_em_falta || []).map(id => PROF[id]).filter(Boolean);
  openSheet(`<h2>🏠 Quero morar aqui</h2>
    <ol class="steps">
      <li><b>Siga</b> <a href="${igUrl()}" target="_blank" rel="noopener">@${SITE.instagram}</a></li>
      <li><b>Comente</b> no último vídeo:<br><code>NOME + PROFISSÃO + BAIRRO</code></li>
      <li>Até <b>23h59</b>: amanhã você aparece no vídeo e ganha casa aqui.</li>
    </ol>
    ${falta.length ? `<p class="falta">A cidade precisa de: ${falta.map(p => `${p.emoji} ${esc(p.nome)}`).join(' · ')}</p>` : ''}
    <a class="btn primary wide" href="${igUrl()}" target="_blank" rel="noopener">Abrir o Instagram</a>
    <p class="hint small">Ao comentar, você topa virar personagem. <a href="privacidade.html">Privacidade</a> · <a href="sair.html">Sair</a></p>`, 'entrar');
}

function openLandmark(l) {
  let extra = '';
  if (l.id === 'caixa') extra = `<p class="big">${city.agua_setiba ?? 100}<small>% de água</small></p>`;
  if (l.id === 'camara') {
    const v = city.moradores.filter(m => m.o < 15);
    extra = `${city.prefeito ? `<p>🏛️ Prefeito: <b>${esc(byU.get(city.prefeito)?.n || city.prefeito)}</b>. </p>` : ''}<button class="btn primary wide" id="bObras">🏛️ Ver as obras do prefeito</button>${v.length ? `<h3>Vereadores fundadores</h3>${v.map(m => linhaMorador(m)).join('')}` : '<p class="empty">15 cadeiras vazias. Os 15 primeiros sentam aqui.</p>'}`;
  }
  if (l.id === 'ilha-rasa') {
    const v = city.moradores.filter(m => m.s === 'ilha_rasa');
    extra = v.length ? `<h3>${Date.now() >= Date.parse('2026-12-03T19:00:00-03:00') ? '🦇 Fugiram com o Dr. Maré (estão no Gothampari)' : 'Na cadeia agora'}</h3>${v.map(m => linhaMorador(m)).join('')}` : '';
  }
  if (l.id === 'fundadores') {
    const f = city.moradores.filter(m => m.fundador).sort((a, b) => a.fundador - b.fundador);
    extra = f.length ? `<h3>Os ${f.length} fundadores</h3>${f.map(m => linhaMorador(m, `<span class="andar">${m.fundador}º</span>`)).join('')}` : '<p class="empty">20 vagas. Os 20 primeiros moradores entram aqui.</p>';
  }
  if (l.id === 'posto-saude') return openPosto();
  if (l.id === 'mozer' && jogando()) return openMozer();
  if (l.id === QUARTEL.id && jogando()) return openBrigada();
  if (l.id === 'placa') extra = `<p class="big">${fmt(city.populacao)} <small>moradores</small></p>`;
  if (l.id === 'petshop' || l.id === 'vlt-obras') extra = `<button class="btn primary wide" id="bObra">${l.id === 'petshop' ? '🐶 Conhecer o Pet Shop' : '🚊 Ir à estação mais próxima'}</button>`;
  if (l.id === 'radium' && city.misterio) extra = `<button class="btn primary wide" id="bMist">🔦 Ver as pistas</button>`;
  openSheet(`<h2>${esc(l.nome)}</h2><p>${esc(l.info)}</p>${extra}`, 'landmark');
  bindRows();
  $('#bMist')?.addEventListener('click', openJornal);
  $('#bObras')?.addEventListener('click', telas.obras);
  $('#bObra')?.addEventListener('click', () => l.id === 'petshop' && jogando() ? openPoint('petshop') : telas.irAte(l.id === 'petshop' ? 'petshop' : 'vlt-praia-do-morro'));
}

function receberMozer(r) {
  if(!jogando())return;
  const c=jogo.carreira, res={...r,estrelas:r.pontos>=90?3:r.pontos>=65?2:r.pontos>=35?1:0};
  const pay=c.pagar(res,brtNow().getHours(),'pizzaiolo','mozer');
  if(pay){if(r.profile){c.d.xp.pizzaiolo=r.profile.xp;c.salvar();}prog.ganhar(pay.xp,pay.moedas,'🍕 Turno na pizzaria');c.registrarTurno('pizzaiolo','mozer',res,pay);jogo.evento('turno:pizzaiolo:'+res.estrelas);markStarter('turno');}
  jogoUI.hud();
}
function openMozer(treino=false) {
  if (!jogando() || $('#mg') || jogo.mozerDelivery) return;
  closeSheet();
  if(!jogo.dentro?.mozer){if(jogo.dentro||jogo.ilha)return toast('Saia para a cidade primeiro.');if(jogo.acaoPonto('mozer'))return jogo.entrarMozer();return navigateTo(MOZER_DOOR,'Pizzaria Pixel','mozer');}
  return turnoMozer({
    moradores: city.moradores,
    world,
    look: jogo.p.look,
    som: tipo => jogo.som(tipo),
    audio: () => jogo.mudo ? null : (jogo.audio ||= new (window.AudioContext || window.webkitAudioContext)()),
    entregaCidade: treino?null:info => jogo.iniciarEntregaMozer(info),
    livreMoto: (x,y)=>jogo.livre(x,y,'moto'), notify:toast, treino:treino===true,
    replayTurn: ()=>jogo.dentro?.mozer?openMozer(treino):irParaMozer(),
    recompensa: receberMozer,
  });
}

// Quem chega pelo anúncio (?pizzaria) cai direto na cozinha: um toque e já está fazendo a primeira pizza.
function irParaMozer() {
  closeSheet();
  if (jogo.ilha || jogo.mozerDelivery) return openMozer();
  if (jogo.dentro && !jogo.dentro.mozer) jogo.sairDeCasa();
  if (!jogo.dentro?.mozer && !jogo.entrarMozer(true)) return openMozer();
  jogoUI._arrival = null; closeSheet(); setTimeout(() => { if (jogando() && jogo.dentro?.mozer) { closeSheet(); openMozer(); } }, 350);
}
function continuarMozer({ destino, ganhos = [] }) { // a cozinha já rodou antes da cidade (mozer-chegada.js)
  if (destino !== 'salao') return openQuem();
  let salvo; try { salvo = JSON.parse(localStorage.getItem('gp_eu')); } catch {}
  const meu = multiplayer.meuArroba(), mor = meu && byU.get(meu.u);
  iniciarJogo(mor ? { u: mor.u } : salvo && !salvo.u ? salvo : { nome: 'Visitante', v: Math.floor(Math.random() * 1e6) });
  jogo.entrarMozer(true); jogoUI._arrival = null; ganhos.forEach(receberMozer);
}

async function openMozerMenu(){
 if(!jogando()||!jogo.dentro?.mozer)return;
 openSheet('<h2>🍕 Pizzaria Pixel</h2><p>Bem-vindo à pizzaria! Escolha como participar.</p><div id="mozerStats" class="mozerStats">Carregando carreira…</div><button class="btn primary wide" id="mozerWork">🍕 Preparar pedido</button><button class="btn wide" id="mozerPractice">🎓 Treinar (com corrida de moto)</button><button class="btn wide" id="mozerLeader">🏆 Ranking semanal</button><h3>Cardápio virtual</h3>'+RECIPES.map((r,i)=>'<div class="row"><span class="em">🍕</span><span class="nm"><b>'+esc(r.nome)+'</b><br><small>'+esc(r.itens.join(', '))+'</small></span><button class="tag" data-mozer-buy="'+i+'">'+(12+i*2)+' 🪙</button></div>').join('')+'<p class="hint">Preços e receitas fictícios, válidos apenas no jogo.</p><div id="mozerLeaderboard"></div>','mozer');
 const stats=$('#mozerStats');$('#mozerWork').onclick=()=>openMozer(false);$('#mozerPractice').onclick=()=>openMozer(true);
 for(const b of body.querySelectorAll('[data-mozer-buy]'))b.onclick=()=>{if(!jogo.dentro?.mozer)return;const i=Number(b.dataset.mozerBuy),cost=12+i*2,r=RECIPES[i];if(!r)return;if(prog.moedas<cost)return toast('Você precisa de '+cost+' moedas.');if(!confirm('Pedir '+r.nome+' por '+cost+' moedas virtuais?'))return;prog.moedas-=cost;prog.salvar();jogoUI.hud();jogo.som('concha');toast('🍕 '+r.nome+' servida! Bom apetite.');};
 $('#mozerLeader').onclick=()=>{const area=$('#mozerLeaderboard');area.innerHTML='<label>Classificação <select id="mozerRankType"><option value="quality">Qualidade média (3 turnos)</option><option value="best">Recorde individual</option><option value="total">Produtividade</option><option value="delivery">Delivery (3 entregas)</option></select></label><div id="mozerRankRows"></div>';const sel=$('#mozerRankType');async function load(){const v=sel.value,rows=$('#mozerRankRows');rows.textContent='Carregando…';try{const rank=await multiplayer.request('/api/mozer/ranking?kind='+v);if(!rows.isConnected||sel.value!==v)return;rows.textContent='';for(const r of rank.top){const el=document.createElement('div');el.className='row';el.textContent='#'+r.pos+' '+r.nome+' · '+(v==='quality'?r.media:v==='best'?r.recorde:v==='delivery'?r.delivery:r.pontos)+' pts';rows.append(el);}if(!rank.top.length)rows.textContent='Ainda sem classificados.';}catch{if(rows.isConnected)rows.textContent='Ranking indisponível.';}}sel.onchange=load;load();};
 try{const p=await multiplayer.request('/api/mozer/profile');if(!stats.isConnected)return;const c=jogo.carreira;c.d.xp.pizzaiolo=p.xp;c.salvar();stats.textContent='Nível '+p.nivel+' · '+p.turnos+' turnos · recorde '+p.recorde+'/100';const goals=[['Primeira fornada',p.daily.turns,3],['Excelência',p.daily.perfect,3],['Entregador do dia',p.daily.deliveries,5]];for(const [label,value,max] of goals){const row=document.createElement('div');row.className='mozerGoal';row.textContent=label+' · '+Math.min(max,value)+'/'+max;const meter=document.createElement('progress');meter.max=max;meter.value=Math.min(max,value);row.append(meter);stats.append(row);}}catch{if(stats.isConnected)stats.textContent='Carreira offline · treino disponível.';}
}

async function share(text, url) {
  if (navigator.share) { try { await navigator.share({ title: 'Guarapari Pixel', text, url }); } catch {} return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link copiado! Cole no WhatsApp.'); }
  catch { prompt('Copie o link:', url); }
}

// ---------- HUD ----------
function hud() {
  $('#sPop').textContent = fmt(city.populacao);
  const hoje = city.moradores.filter(m => m.d === city.dia).length;
  $('#sHoje').textContent = hoje ? `+${fmt(hoje)} hoje` : 'moradores';
  $('#demo').hidden = !city.demo;
}
function tick() {
  const n = brtNow(), end = new Date(n); end.setHours(23, 59, 59, 0);
  const s = Math.max(0, Math.floor((end - n) / 1000));
  $('#cd').textContent = `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
let tickerT;
function tickerShow(m) {
  const el = $('#ticker'), p = profOf(m);
  el.innerHTML = `<img src="${avatarImg(m, 1)}" width="16" height="24" alt=""><span><b>${esc(m.n)}</b> chegou · ${p.emoji} ${esc(BAIRRO[m.b]?.nome || '')}</span>`;
  el.onclick = () => openPerfil(m);
  el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
}
function ticker() {
  clearInterval(tickerT);
  const ult = city.moradores.slice(-15).reverse();
  const el = $('#ticker');
  if (!ult.length) { el.textContent = '🦀 População: 0. Seja o primeiro!'; el.onclick = openEntrar; return; }
  let i = 0;
  const show = () => tickerShow(ult[i++ % ult.length]);
  show(); tickerT = setInterval(show, 4500);
}
function route() {
  let h;try{h=decodeURIComponent(location.hash.slice(1));}catch{return false;}
  if (h.startsWith('m/')) {
    const m = byU.get(h.slice(2));
    if (m) openPerfil(m); else { openBusca(h.slice(2)); toast('Esse @ ainda não chegou. Comentou depois das 23h59? Entra no próximo!'); }
    return true;
  }
  if (h.startsWith('b/') && BAIRRO[h.slice(2)]) { openBairro(BAIRRO[h.slice(2)]); return true; }
  return false;
}

// ---------- API para gerar vídeos (Playwright/Remotion chamam isto) ----------
let readyResolve; const ready = new Promise(r => (readyResolve = r));
window.GP = {
  ready,
  /** posiciona a câmera: centro em tiles e zoom (px de tela por px do mundo) */
  camera(tx, ty, z = cam.z) { fly = null; cam.z = snapZ(z); cam.x = tx * TS - W / cam.z / 2; cam.y = ty * TS - H / cam.z / 2; clampCam(); },
  focus(u, z = 6) { const m = byU.get(u); if (m?.home) { highlight = { x: m.home.x * TS, y: m.home.y * TS, top: buildingTop(m.home) }; this.camera(m.home.x + 1, m.home.y + 1, z); } return !!m; },
  hour(h) { forcedHour = h; },
  render(tSec) { render(tSec * 1000); },
  /** câmera contínua (sem encaixe), para movimentos de câmera do diretor */
  cameraRaw(tx, ty, z) { fly = null; cam.z = z; cam.x = tx * TS - W / z / 2; cam.y = ty * TS - H / z / 2; clampCam(); },
  view: () => ({ W, H, cam: { ...cam }, s: cam.z * DPR }),
  /** troca a camada estática (ex.: cidade vazia -> cidade cheia num vídeo) */
  setStatic(c) { staticCv = c; },
  state: () => ({ city, stats, staticCanvas: staticCv, world, live, info, ctx, canvas: cv, gente, jogo }),
};

// ---------- boot ----------
const RADIUM = LANDMARKS.find(l => l.id === 'radium');
let casasNatal = [];
function montar() {
  const focoU = gente?.focus?.u, seguirU = follow?.u, novos = gente?.novos;
  byU = new Map(city.moradores.map(m => [m.u, m]));
  world = afastarDoTrilho(buildWorld());
  stats = assignHomes(world, city.moradores, city.fundados_iniciais || []);
  const fundadores = city.moradores.filter(m => m.fundador).sort((a, b) => a.fundador - b.fundador).map(m => m.n);
  ({ canvas: staticCv, info } = paintStatic(world, stats, city.populacao, fundadores, { fences: !VIDEO, hd: VIDEO || LEVE ? 1 : 2, city52:!VIDEO }));
  live = new Live(world, city, info, VIDEO ? { video:true,crowd: Number(params.get('crowd')) || 0 } : {small:LEVE});
  if (LEVE) { live.nuvens = false; live.leve = true; }
  lastNpc=-Infinity;
  if (!VIDEO) {
    gente = new Gente(world, city, info); live.extra = (c, t, P, v) => gente.draw(c, t, P, v);
    if (novos) gente.novos = novos;
    const c = clockNow(); gente.update(c.s, c.fds, performance.now() / 1000);
    gente.focus = focoU ? byU.get(focoU) || null : null; follow = seguirU ? byU.get(seguirU) || null : null;
    if (jogando()) gente.oculto = jogo.morador?.u || null;
    if (!jogo) { jogo = new Jogo({ world, gente, live, city }, jogoUI); jogo.prog = prog; }
    else { jogo.setRefs({ world, gente, live, city }); if (jogo.morador) jogo.morador = byU.get(jogo.morador.u) || null; }
    multiplayer.attach(jogo);
    live.extra = (c, t, P, v) => { gente.draw(c, t, P, v); jogo.draw(c, t, P, v); multiplayer.draw(c, t, P, v); desenharPortal(P, v); };
    casasNatal = world.lots.filter(l => l.moradores?.length);
  }
}

// ---------- JOGAR ----------
let ganhoT = null;
const progUI = {
  ganho(msg) { const el = document.createElement('div'); el.className = 'ganho'; el.textContent = msg; $('#ganhos').appendChild(el); setTimeout(() => el.remove(), 2600); },
  subiu(n, tit, bonus) { jogo?.som('missao'); jogoUI.banner(`⭐ Nível ${n}!`, `Agora você é ${tit} · +${bonus} 🪙`); },
  hud() { jogoUI.hud(); },
};
multiplayer.markHydrated();
const prog = new Progresso(progUI);
prog.extra = () => jogo?.p ? { nome: jogo.p.nome, u: jogo.morador?.u || null,
  n: { peixes: Object.values(jogo.peixes).reduce((a, b) => a + b, 0), fresco: jogo.frescoBest, conchas: jogo.conchasPegas.size, album: jogo.album.size } } : null;
function executarGesto(id){if(!jogando())return;if(id==='stop'){jogo.stopGesture();$('#gGestosPanel').hidden=true;$('#gGestos').setAttribute('aria-expanded','false');return;}const ok=jogo.gesto(id,multiplayer.presence().players);if(!ok){toast(id==='sit'?'Aproxime-se de um banco livre na praça.':'Pare e fique a pé na cidade ou em uma casa para usar gestos.');return;}document.dispatchEvent(new Event('gp:reset-controls'));$('#gGestosPanel').hidden=true;$('#gGestos').setAttribute('aria-expanded','false');}
$('#gGestos').onclick=()=>{const panel=$('#gGestosPanel');if(panel.hidden)renderGestos();panel.hidden=!panel.hidden;$('#gGestos').setAttribute('aria-expanded',String(!panel.hidden));};
function renderGestos(){const panel=$('#gGestosPanel');panel.innerHTML='<div class="gestureHeading"><b>Interagir</b><small>Escolha um gesto · mova-se para cancelar</small></div>'+Object.entries(GESTOS).filter(([id])=>canGesture(jogo?.morador?.u,id)).map(([id,g])=>`<button data-gesto="${id}" aria-label="${g.nome}"><span>${g.emoji}</span>${g.nome}</button>`).join('')+'<button class="gestureStop" data-gesto="stop"><span>✕</span>Parar gesto</button>';panel.querySelectorAll('[data-gesto]').forEach(b=>b.onclick=()=>executarGesto(b.dataset.gesto));}
const telas = telasObras({ $, body, openSheet, closeSheet, toast, esc, prog, getJogo: () => jogo, interagir: id => interagir(id), banner: (a, b) => jogoUI.banner(a, b),
  panorama: () => jogoUI.mirante('🌅 Do terraço do Radium dá pra ver Guarapari Pixel inteira!'),
  irAte(id) { const q = jogo?.pontosGuia().find(x => x.id === id); if (!q) return; if (!jogando()) { closeSheet(); return flyTo(q.x, q.y, snapZ(5), 900); } if (jogo.dentro || jogo.ilha) return toast('Saia para a cidade primeiro.'); navigateTo(q, q.nome); if (jogo.alvoFixo) jogo.alvoFixo.ponto = id; } });
const jogoUI = {
  mozer:openMozer,
  mozerMenu:openMozerMenu,
  gesto:executarGesto,
  meeting:openMeetingPlace,
  toast: m => toast(m),
  marcoInicial:key=>markStarter(key),
  registrarTesouro:()=>multiplayer.scheduleSave(),
  onibus:()=>openViajar(),
  petshop:()=>telas.petshop(),trilho:(id,q)=>telas.trilho(id,q),passeio:v=>telas.passeio(v),radium:()=>telas.radium(),
  natal:()=>openNatal(),showroom:()=>openPatrimonio(),tours:()=>openTours(),
  chegou(d){if(d.bus){toast('🚌 Você chegou ao ponto! Escolha seu destino.');setTimeout(()=>{if(jogando()&&!jogo.policia.ativa&&!sheetOpen()&&!jogo.dentro&&!jogo.ilha&&!jogo.corrida&&$('#chatBox').hidden&&!$('#mg')&&!$('#tut')&&!$('#accountDialog')?.open&&podeEmbarcar(paradaMaisProxima(world.paradas||[],jogo.p),jogo.p))openViajar();},150);}if(d.campo)toast('📍 Chegou à parada! Abra Roteiros profissionais para registrar a visita a pé.');if(d.ponto){jogoUI._arrival=d.ponto;const ac=jogo.acaoPonto(d.ponto);if(ac)toast('📍 Chegou! Toque em '+ac.label);jogoUI.prompt();}},
  banner(t, sub) { const el = $('#banner'); el.innerHTML = `<b>${esc(t)}</b><small>${esc(sub)}</small>`; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); },
  lugar(l) { toast(`📍 ${l.nome}`); },
  hud() {
    if (!jogo) return;
    const ms = jogo.missoes(), feitas = ms.filter(m => m.ok).length;
    $('#gMissN').textContent = `${feitas}/${ms.length}`;
    $('#gAlbumN').textContent = `${jogo.album.size}`;
    { const na = jogo.quests.ativas().length, nd = jogo.quests.disponiveis(city.moradores).length; $('#gQuestN').textContent = na ? `${na}` : nd ? '!' : '0'; }
    $('#gConchasN').textContent = `${jogo.conchasPegas.size}/${N_CONCHAS}`;
    const fx = prog.faixa(); $('#gNivN').textContent = fx.n; $('#gMoedasN').textContent = prog.moedas.toLocaleString('pt-BR');
    $('#gXpBar').style.width = Math.round(fx.de / fx.ate * 100) + '%';
  },
  limparChegada(){jogoUI._arrival=null;jogoUI._poi=null;},
  prompt(p) {
    const id = jogoUI._arrival;
    if (id && !jogo.acaoPonto(id)) jogoUI.limparChegada();
    const acoes = jogo.acoesPerto(jogoUI._arrival), preferred = acoes.find(a => a.tipo === jogo.introActivity);
    const first = preferred || acoes[0];
    const key = first ? chaveAcao(first) + '|' + first.label : '';
    const extra = acoes.length - 1;
    if (key === jogoUI._k && extra === jogoUI._extra) return;
    jogoUI._k = key;
    jogoUI._extra = extra;
    jogoUI._primary = first && chaveAcao(first);
    const b = $('#gFalar'), more = $('#gMore');
    b.hidden = !first;
    more.hidden = extra < 1;
    more.setAttribute('aria-label', extra + ' outras ações próximas');
    if (!first) return;
    b.textContent = first.label;
    b.title = first.label;
    b.dataset.kind = first.tipo;
  },
  falar: m => falarCom(m),
  varalChoice() {
    openSheet('<h2>O varal de Perocão</h2><p>Tito tem espaço para mais uma lembrança. O que você quer pendurar no varal?</p><button class="btn primary wide" data-varal="foto">Fotografar o Marlim</button><button class="btn wide" data-varal="pesca">Pescar no píer</button>', 'varal');
    body.querySelectorAll('[data-varal]').forEach(button=>button.onclick=()=>{
      if (!jogo.quests.escolherVaral(button.dataset.varal)) return;
      jogo.quests.d.rastreada='varal-perocao';
      jogo.quests.salvar();
      closeSheet();
      toast('Lembrança escolhida. Siga a seta para continuar.');
    });
  },
  eleicao: () => openEleicao(),
  posto: () => openPosto(),
  agencia: () => openAgencia(),
  turno: como => fazerTurno(como),
  aviacao: station => openAirport(station),
  brigada: posto => openBrigada(posto),
  resgateBrigada: jogarChamadoBrigada,
  delivery: () => openDelivery(),
  async festivalDJ() {
    const result = await this.minigame('ritmo', { nv: 1 });
    if (result?.pontos > 0) jogo.evento('festival:dj');
  },
  tutorial: k => tutorial(k),
  escolherSemente(c) {
    const s = jogo.eco.lista('semente');
    if (!s.length) return toast('🌱 Sem sementes! Compre na Casa da Lavoura, ao lado da horta.');
    openSheet(`<h2>🌱 O que plantar?</h2>${s.map(it => `<button class="row" data-id="${it.id}"><span style="font-size:26px">${it.e}</span><span><b>${esc(it.n)}</b> × ${it.qtd}<br><small>Fica pronto em ${PLANTAS[it.planta].min} min · rende ${esc(ITENS[it.planta].n)} (${ITENS[it.planta].v} 🪙)</small></span></button>`).join('')}`, 'plantar');
    body.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { if (jogo.eco.plantar(c, b.dataset.id)) { closeSheet(); jogo.som('oi'); prog.ganhar(5, 0, '🌱 Plantado'); jogo.evento('plantar'); toast('🌱 Plantado! Rega pra crescer mais rápido e render o dobro.'); } });
  },
  lavoura() { openLavoura(); }, mercado() { openMercado(); }, pedidos() { openPedidos(); }, museu() { openMuseu(); }, cozinha() { openCozinha(); },
  shake() { document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); },
  zoom(d) { const nz = stepZ(d); cam.z = nz; clampCam(); },
  monazito() { jogo.som('oi'); toast('🦀 "' + FRASES_MONAZITO[Math.floor(Math.random() * FRASES_MONAZITO.length)] + '"'); },
  escolherApto(lot, cb) {
    openSheet(`<h2>🏢 Prédio em ${esc(BAIRRO[lot.b].nome)}</h2><p class="hint">Qual apartamento você quer visitar?</p>
      ${lot.moradores.map((m, i) => linhaMorador(m, `<span class="andar">${i + 1}º</span>`)).reverse().join('')}`, 'apto');
    body.querySelectorAll('.row[data-u]').forEach(el => el.onclick = () => { closeSheet(); cb(byU.get(el.dataset.u)); });
  },
  entrou(D, fora) {
    closeSheet(); document.body.classList.add('dentro');
    if(D.minha)return toast(multiplayer.homeSupported()?'🏠 Bem-vindo(a)! Outros jogadores na casa aparecem em tempo real.':'🏠 Bem-vindo(a)! Toque no chão para andar e aproxime-se dos móveis para interagir.');
    toast(fora ? `🏠 Casa de @${D.dono.u}. Ninguém em casa: ${fora.emoji} ${fora.nome.toLowerCase()}.` : D.dormindo ? `🤫 Shhh… @${D.dono.u} tá dormindo.` : `🏠 Você entrou na casa de @${D.dono.u}!`);
  },
  saiu() { document.body.classList.remove('dentro','dentroAeroporto','dentroQuartel'); fecharDlg(); this.prompt(); },
  entrouMozer() {closeSheet();document.body.classList.add('dentro');toast('🍕 Bem-vindo à Pizzaria Pixel!');},
  entrouQuartel() {
    closeSheet();document.body.classList.add('dentro','dentroQuartel');
    toast('🚒 Abra Quartel ou caminhe até a Central, o Pátio e o Vestiário.');
  },
  entrouAeroporto() {
    closeSheet();document.body.classList.add('dentro','dentroAeroporto');
    toast('✈️ Toque no piso para andar. Procure o balcão, o portão, a torre ou o hangar.');
  },
  entrouQG(D, pol) { closeSheet(); document.body.classList.add('dentro');
    const efetivo = D.npcs.map(n => '@' + n.m.u).join(', ');
    if (!localStorage.getItem('gp_qg_visto')) { try { localStorage.setItem('gp_qg_visto', '1'); } catch {} jogoUI.banner('🚓 QG da Polícia', pol.sou ? 'Pegue uma ocorrência no quadro (no meio)' : 'Aliste-se na recepção, à esquerda'); setTimeout(() => toast('🧭 Os anéis azuis no chão são os lugares onde dá pra interagir.'), 2600); }
    else toast(pol.promo() ? '🎖️ O Comandante te espera no gabinete (à direita)!' : pol.sou ? `👮 ${pol.pat.n} · ${pol.abertas().length} ocorrências no quadro` : `🚓 QG da Polícia${efetivo ? ' · de serviço: ' + efetivo : ''}`); },
  entrouPosto(D) { closeSheet(); document.body.classList.add('dentro'); toast(`🏥 Posto de Saúde · hoje atendem ${D.npcs.filter(n => !n.sentado).map(n => '@' + n.m.u).join(', ') || 'os voluntários'}`); },
  escolherNpc(lista) { // várias pessoas juntas: escolhe com quem falar
    openSheet(`<h2>💬 Falar com quem?</h2>${lista.map(m => { const mk = jogo.quests.marcador(m.u, city.moradores);
      return `<button class="row" data-fala="${esc(m.u)}"><img src="${avatarImg(m, 2)}" width="22" height="32" alt=""><span class="nm"><b>${mk ? (mk === '?' ? '❓ ' : mk === '💬' ? '💬 ' : '❗ ') : ''}@${esc(m.u)}</b><br><small>${esc(profOf(m).emoji + ' ' + profOf(m).nome)}</small></span></button>`; }).join('')}`, 'escolher');
    body.querySelectorAll('[data-fala]').forEach(b => b.onclick = () => { closeSheet(); falarCom(byU.get(b.dataset.fala)); });
  },
  falarNpc(n, c) { // pescadores e mergulhadores das pistas
    dlg = { m: { u: n.u, n: n.n, look: n.look }, linhas: c.linhas, i: 0, quest: c.quest };
    $('#dlgAv').src = avatarImg({ u: n.u, look: n.look }, 3); $('#dlgNome').textContent = n.n; $('#dlgSub').textContent = '🌊 ' + n.titulo;
    $('#dlgGift').onclick = e => { e.stopPropagation(); toast('🙂 Valeu, mas eu tô bem!'); };
    $('#dlg').hidden = false; mostrarFala();
  },
  farmacia() {
    const tem = jogo.eco.qtd?.('protetor') || 0;
    openSheet(`<h2>💊 Farmacinha do Posto</h2><p>Protetor solar: com ele, o surf da Guaibura e o frescobol rendem mais moedas no dia.</p>
      <p class="hint">Você tem 🪙 ${prog.moedas.toLocaleString('pt-BR')}</p>
      <button class="btn primary wide" id="fProt">🧴 Comprar protetor solar · 25 🪙</button>`, 'farmacia');
    $('#fProt').onclick = () => { if (prog.moedas < 25) return toast('Faltam moedas 🪙'); prog.moedas -= 25; prog.salvar(); try { localStorage.setItem('gp_protetor', hojeData()); } catch {} jogo.som('concha'); toast('🧴 Passou protetor! Hoje surf e frescobol rendem +30%.'); closeSheet(); jogoUI.hud(); };
  },
  barco() {
    openSheet(`<h2>⛵ Barco para as ilhas</h2><p class="hint">Ida e volta: 20 🪙. Você tem ${prog.moedas.toLocaleString('pt-BR')} 🪙.</p>
      ${Object.entries(ILHAS).map(([id, d]) => `<button class="row" data-ilha="${id}"><span style="font-size:28px">${id === 'escalvada' ? '🗼' : '🏝️'}</span><span><b>${esc(d.nome)}</b><br><small>${esc(d.desc)}</small></span></button>`).join('')}`, 'barco');
    body.querySelectorAll('[data-ilha]').forEach(b => b.onclick = () => {
      if (prog.moedas < 20) return toast('Faltam moedas pro barco (20 🪙). Venda algo no Mercado do Peixe!');
      prog.moedas -= 20; prog.salvar(); jogoUI.hud(); closeSheet();
      const v = $('#viagem'); v.querySelector('b').textContent = '⛵ Navegando para ' + ILHAS[b.dataset.ilha].nome + '…'; v.hidden = false; jogo.som('motor');
      setTimeout(() => { jogo.irIlha(b.dataset.ilha); setTimeout(() => (v.hidden = true), 300); }, 1400);
    });
  },
  entrouIlha(il) { document.body.classList.add('na-ilha'); toast(`🏝️ ${il.def.nome}! Explore: poças de maré, ${il.def.obj.map(o => ({ farol: 'farol', tesouro: 'um X na areia', naufragio: 'um naufrágio', mirante: 'um mirante' }[o.tipo])).join(', ')}.`); },
  saiuIlha() { document.body.classList.remove('na-ilha'); toast('⛵ De volta ao Píer de Perocão.'); },
  mirante(frase = '🔭 Lá de cima do Morro da Pescaria dá pra ver Guarapari Pixel inteira!') {
    // voo panorâmico: a cidade inteira lá de cima, e volta
    jogo.cinema = true; closeSheet();
    const z0 = cam.z; flyTo(48 * TS, 120 * TS, zOf(lvlMin()), 1600);
    toast(frase);
    setTimeout(() => { flyTo(jogo.p.x, jogo.p.y, z0, 1400); setTimeout(() => (jogo.cinema = false), 1500); }, 3600);
  },
  async gotham() {
    jogo.keys.clear(); jogo.joy = { x: 0, y: 0 }; jogo.alvo=null;jogo.rota=[];if(jogo.p){jogo.p.vx=0;jogo.p.vy=0;}
    const { gothampari } = await import('./gotham.js');
    const a = multiplayer.meuArroba();
    const r = await gothampari({ som: t => jogo.som(t), look: jogo.p?.look, nome: jogo.p?.nome || 'Você', arroba: a?.u || null, online: multiplayer });
    if (r?.zerou && !localStorage.getItem('gp_gotham_premio')) { try { localStorage.setItem('gp_gotham_premio', '1'); } catch {} prog.ganhar(300, 500, '🦇 Zerou Gothampari'); jogo.quests?.ganharTitulo?.('Morcego das Ondas'); }
  },
  async minigame(tipo, op = {}) {
    if($('#mg'))return null;
    document.dispatchEvent(new Event('gp:reset-controls'));jogo.keys.clear();jogo.joy={x:0,y:0};jogo.stopRoute(false);if(jogo.p)jogo.p.moving=false;$('#joy i').style.transform='';
    if(['pistaTesouro','escavaTesouro'].includes(tipo))return aventura(tipo,t=>jogo.som(t),op);
    if (tipo === 'pescar') {
      const pe = await pescar(t => jogo.som(t), { vara: jogo.eco.upg.has('vara'), look: jogo.p?.look, ...op });
      if (pe) toast(`🐟 ${pe.nome} de ${pe.cm} cm pro balde!`);
      return pe;
    }
    if (JOGOS_TRABALHO[tipo]) return JOGOS_TRABALHO[tipo](t => jogo.som(t), op.nv || 1);
    if (tipo === 'surf') return surf(t => jogo.som(t), { look: jogo.p?.look, recorde: jogo.recordes?.surf || 0, ...op });
    if (tipo === 'carang') return caranguejos(t => jogo.som(t), { recorde: jogo.recordes?.carang || 0, ...op });
    if (tipo !== 'fresco') return null;
    return frescobol(t => jogo.som(t), { look: jogo.p?.look, recorde: jogo.frescoBest || 0, ...op });
  },
};
function iniciarJogo(eu) {
  closeSheet(); stopFollow(); if (gente) gente.focus = null;
  $('#gGestosPanel').hidden=true;jogo.start(eu,multiplayer.fundadorAtivo());const invitation=meetingTarget(params);if(invitation&&!jogoUI._meetingOpened){jogoUI._meetingOpened=true;setTimeout(()=>{if(jogando()){if(invitation.kind==='praca')openMeetingPlace();else openHomeInvitation(invitation.u);}},1500);}$('#gCorrer').classList.toggle('on',jogo.run);if(arrobaFundador(eu.u)&&!jogo.fundador)setTimeout(()=>toast('🔒 Skin Hokage disponível. PIN no Perfil protege os privilégios especiais do fundador.'),1800);jogoUI._arrival=null;starterPos=null;starterDistance=0;poiCache=[];
  gente.oculto = jogo.morador?.u || null;
  document.body.classList.add('jogando'); $('#game').hidden = false; hideHint();
  const z = snapZ(W < 760 ? (W<350?4.5:5) : 6);
  flyTo(jogo.p.x, jogo.p.y, z, 900);
  jogoUI._k = null; jogoUI.hud();
  if (!prog.apelido) prog.apelido = jogo.p.nome;
  const primeira = !localStorage.getItem('gp_jogou');
  const premio = prog.premioDiario();
  if (primeira) {
    try { localStorage.setItem('gp_jogou', '1'); } catch {}
    markStarter('ativo');
    if (!jogoUI._destino) setTimeout(() => { if (jogando() && !jogo.dentro && !sheetOpen() && !$('#mg')) openFirstPlay(); }, 700);
  }
  else toast(`🎮 Bem-vindo(a) de volta, ${jogo.p.nome}!`);
  // na 1ª vez o prêmio do dia espera a tela de boas-vindas fechar (uma coisa de cada vez)
  const player=jogo.p;const stillPlaying=()=>jogando()&&jogo.p===player;
  const quandoLivre=f=>setTimeout(()=>{if(!stillPlaying())return;const k=setInterval(()=>{if(!stillPlaying()){clearInterval(k);return;}if(sheet.classList.contains('hidden')){clearInterval(k);setTimeout(()=>{if(stillPlaying())f();},500);}},400);},1600);
  if (premio) (primeira ? quandoLivre : f => setTimeout(f, 900))(() => { if(!stillPlaying())return;jogo.som('missao'); jogoUI.banner('🎁 Boas-vindas à cidade!', `+${premio.moedas} 🪙 · boas aventuras pela cidade!`); jogoUI.hud(); });
  if (!primeira && !params.has('pizzaria') && !meetingTarget(params)) setTimeout(() => quandoLivre(() => telas.anunciar()), 2500);
  jogoUI.hud(); prog.enviar(true);
}
function sairJogo() {
  if (!jogo) return;
  $('#chatX').click();document.dispatchEvent(new Event('gp:reset-controls')); jogo.stop(); fecharDlg(); closeSheet(); gente.oculto = null;
  if (jogo.p?.modo === 'carro') zoomAt(W / 2, H / 2, stepZ(1));
  document.body.classList.remove('jogando', 'dentro','dentroAeroporto','dentroQuartel'); $('#game').hidden = true;
  zoomAt(W / 2, H / 2, snapZ(W < 760 ? 3 : 4));
}
function openQuem() {
  let salvo; try { salvo = JSON.parse(localStorage.getItem('gp_eu')); } catch {}
  const meu = multiplayer.meuArroba();
  const mor = meu && byU.get(meu.u);
  openSheet(`<h2>🎮 Entrar na cidade</h2>
    ${mor ? `<button class="btn primary wide" id="qVoltar">▶ Continuar como @${esc(mor.u)}</button>` : salvo && !salvo.u ? `<button class="btn primary wide" id="qVoltar">▶ Continuar como ${esc(salvo.nome || 'Visitante')}</button>` : ''}
    <div class="quickVisit"><label for="qNome">Nome do personagem <small>(opcional)</small></label><input id="qNome" type="text" maxlength="16" placeholder="Visitante" autocomplete="nickname">
    <button class="btn primary wide" id="qVis">Jogar como visitante</button></div>
    <details class="qloginDetails"><summary>Já mora aqui? Entrar com meu @</summary>
    <div class="qlogin"><span>@</span><input id="qU" type="text" inputmode="email" autocapitalize="none" autocomplete="username" spellcheck="false" maxlength="31" placeholder="seu.arroba" value="${esc(meu?.u || '')}"></div>
    <input id="qPin" type="password" inputmode="numeric" maxlength="6" placeholder="PIN (só se você criou um)" hidden>
    <button class="btn primary wide" id="qEntrar">Entrar com meu @</button>
    <p class="hint small" id="qMsg">Seu progresso fica salvo no @: entra de qualquer celular.</p>
    </details>
    <p class="hint small">Andar: setas/WASD, joystick ou toque no mapa.</p>`, 'jogar');
  $('#qVoltar')?.addEventListener('click', () => iniciarJogo(mor ? { u: mor.u } : salvo));
  const msg = (t, erro) => { const el = $('#qMsg'); if(!el)return;el.innerHTML = t; el.style.color = erro ? '#FF8A8A' : ''; };
  const entrar = async () => {
    const u = $('#qU').value.trim().replace(/^@+/, '').toLowerCase(), pin = $('#qPin').value.trim();
    if (!u) return msg('Digite seu @ do Instagram 🙂', true);
    if($('#qEntrar').disabled)return;$('#qEntrar').disabled = true; msg('Entrando…');
    try {
      await multiplayer.entrarComArroba(u, pin);
      msg('✅ Entrou! Carregando teu progresso…'); sessionStorage.setItem('gp_auto', '1'); { const q = new URLSearchParams(location.search); q.set('jogar', ''); location.replace(location.pathname + '?' + q.toString().replace('jogar=', 'jogar')); }
    } catch (e) {
      if(!$('#qEntrar'))return;$('#qEntrar').disabled = false;
      if (e.data?.naoMora) { msg(`@${esc(u)} ainda não mora na cidade. Comenta <b>NOME + PROFISSÃO</b> no Instagram e em poucos minutos você chega! Enquanto isso, joga como visitante 👇`, true); $('#qNome').focus(); }
      else if (e.data?.precisaPin) { $('#qPin').hidden = false; $('#qPin').focus(); msg(e.data.erro === 'PIN errado' ? '❌ PIN errado. Tenta de novo.' : '🔒 Esse @ tem PIN. Digite o seu PIN.', e.data.erro !== 'Esse @ é protegido por PIN'); }
      else if (e.status === 404 || e.status === 401) { msg('Não foi possível confirmar esta conta. Tente novamente ou entre como visitante.', true); } else msg(esc(e.message || 'Sem conexão. Tenta de novo.'), true);
    }
  };
  $('#qEntrar').onclick = entrar; $('#qU').onkeydown = $('#qPin').onkeydown = e => { if (e.key === 'Enter') entrar(); };
  if (meu && !mor) $('.qloginDetails').open = true;
  $('#qVis').onclick = () => iniciarJogo({ nome: ($('#qNome').value.trim() || 'Visitante').slice(0, 16), v: Math.floor(Math.random() * 1e6) });
}
function openMissoes(boasVindas = false) {
  if (!jogo) return;
  const ms = jogo.missoes();
  openSheet(`<h2>${boasVindas ? '🎮 Bem-vindo(a) a Guarapari Pixel!' : '🎯 Missões de hoje'}</h2>
    ${boasVindas ? `<p>Ande pela cidade, converse com os moradores (cada um é um seguidor de verdade!) e cumpra as missões do dia.</p>` : ''}
    ${ms.map(m => `<div class="miss ${m.ok ? 'ok' : ''} ${jogo.dia.foco === m.id ? 'foco' : ''}" data-m="${m.id}"><span>${m.ok ? '✅' : jogo.dia.foco === m.id ? '🎯' : '⬜'} ${esc(m.txt)}</span><span class="ct">${m.n}/${m.meta}</span>
      <div class="bar"><i style="width:${m.n / m.meta * 100}%"></i></div></div>`).join('')}
    ${!jogo.dia.changed?'<button class="btn wide" id="replaceDaily">Trocar uma missão ainda sem progresso</button>':''}
    <p class="hint">Quer ajuda pra achar? Toque numa missão e uma <b style="color:#8ECAE6">seta azul</b> te leva até lá. Novas missões todo dia, as mesmas pra todo mundo!</p>
    <div class="acts"><button id="mAlbum">📒 Álbum ${jogo.album.size}/${city.moradores.filter(m => m.s === 'ativo').length}</button><button id="mConchas">🎒 Minhas coisas</button></div>
    <button class="btn wide" id="mVisual">🎨 Mudar meu visual</button>
    ${boasVindas ? `<p class="hint">Dá pra pegar bike na orla, dirigir os carros, cavalgar no Haras, adotar um caramelo, entrar nas casas, pescar e jogar frescobol na areia!</p>` : ''}
    ${boasVindas ? `<button class="btn primary wide" id="mBora">Bora!</button>` : ''}
    <p class="hint small">⌨️ Setas/WASD andam · Shift corre · E conversa · F tira foto · M missões · Esc sai</p>`, 'missoes');
  body.querySelectorAll('.miss[data-m]').forEach(el => el.onclick = () => { if (el.classList.contains('ok')) return; const ja = jogo.dia.foco === el.dataset.m; jogo.dia.foco = ja ? null : el.dataset.m; jogo.alvoFixo=null; if(!ja&&jogo.quests.d.rastreada)jogo.quests.rastrear(jogo.quests.d.rastreada); jogo.salvarDia(); closeSheet(); toast(ja ? '🧭 Seta desligada' : '🎯 Siga a seta azul! (toque de novo na missão pra desligar)'); });
  $('#replaceDaily')?.addEventListener('click',()=>{
    const available=ms.filter(m=>!m.ok&&!m.n);
    if(!available.length)return toast('As missões abertas já têm progresso.');
    openSheet(`<h2>Escolha uma missão para trocar</h2>${available.map(m=>`<button class="btn wide" data-replace="${m.id}">${esc(m.txt)}</button>`).join('')}<button class="btn wide" id="replaceBack">Voltar</button>`,'missoes');
    $('#replaceBack').onclick=()=>openMissoes();
    body.querySelectorAll('[data-replace]').forEach(b=>b.onclick=()=>{if(jogo.substituirDiaria(b.dataset.replace))openMissoes();});
  });
  $('#mAlbum').onclick = openAlbum;
  $('#mConchas').onclick = openColecao; $('#mVisual').onclick = openVisual;
  $('#mBora')?.addEventListener('click', closeSheet);
}
function openAlbum() {
  const ativos = city.moradores.filter(m => m.s === 'ativo');
  const conhecidos = ativos.filter(m => jogo.album.has(m.u));
  openSheet(`<h2>📒 Álbum de moradores</h2>
    <p class="big">${conhecidos.length}<small>/${ativos.length} conhecidos</small></p>
    <div class="bar"><i style="width:${conhecidos.length / Math.max(1, ativos.length) * 100}%"></i></div>
    <p class="hint">Converse com um morador para colar a figurinha dele aqui.</p>
    <div class="album">${ativos.map(m => jogo.album.has(m.u)
      ? `<div class="fig" title="@${esc(m.u)}"><img src="${avatarImg(m, 2)}" width="32" height="48" alt=""><small>${esc(m.n.split(' ')[0])}</small><small class="cor">${jogo.eco.coracoes(m.u) ? '❤️' + jogo.eco.coracoes(m.u) : ''}</small></div>`
      : `<div class="fig nao"><span>?</span><small>${m.fundador ? '⭐' : ''}</small></div>`).join('')}</div>`, 'album');
}
let destinoOnibus=null;
function openViajar(){if(!jogando()||jogo.dentro||jogo.ilha||jogo.corrida)return toast('Volte à cidade para pegar o ônibus.');openBusMap();}

// conversa
let dlg = null;
function falarCom(m) {
  const c = jogo.conversar(m);
  dlg = { ...c, i: 0 };
  $('#dlgAv').src = avatarImg(m, 3);
  $('#dlgNome').textContent = '@' + m.u;
  $('#dlgSub').textContent = `${profOf(m).emoji} ${profOf(m).nome}${m.fundador ? ' · ⭐ Fundador nº ' + m.fundador : ''} · ${'❤️'.repeat(Math.max(0, c.coracoes || 0)) || '🤍'}`;
  $('#dlgGift').onclick = e => { e.stopPropagation(); fecharDlg(); openPresente(m); };
  $('#dlg').hidden = false;
  mostrarFala();
  if (c.novo) setTimeout(() => toast(`📒 Figurinha nova no álbum! (${c.total})`), 400);
  if (c.bicoNovo) setTimeout(() => tutorial('bico'), 300);
}
function mostrarFala() { $('#dlgTxt').textContent = dlg.linhas[dlg.i]; $('#dlgNext').textContent = dlg.i < dlg.linhas.length - 1 ? '▶' : '✕'; }
function proximaFala() { if (!dlg) return; if (dlg.i < dlg.linhas.length - 1) { dlg.i++; mostrarFala(); } else fecharDlg(); }
function fecharDlg() {
  const q = dlg?.quest, m = dlg?.m; $('#dlg').hidden = true; dlg = null;
  if (q?.oferta) setTimeout(() => ofertaQuest(q.oferta, m), 150);
  if (q?.entregar) setTimeout(() => entregarQuest(q.entregar, m), 150);
}
function openAcoesPerto(){
 const acoes=jogo.acoesPerto(jogoUI._arrival);if(!acoes.length)return toast('Nenhuma ação disponível por aqui.');
 openSheet(`<h2>O que deseja fazer?</h2><p class="hint">Ações disponíveis neste local.</p>${acoes.map((a,i)=>`<button class="btn wide ${i===0?'primary':''}" data-near="${i}">${esc(a.label)}</button>`).join('')}`,'nearby');
 body.querySelectorAll('[data-near]').forEach(b=>b.onclick=()=>{const a=acoes[+b.dataset.near];closeSheet();interagir(null,chaveAcao(a));});
}
let interacting=false;async function interagir(id=null,acaoId=null) { if(!jogando()||sheetOpen()||interacting||$('#tut')||$('#mg')||!$('#chatBox').hidden||$('#accountDialog')?.open)return;
 if(!id&&!acaoId){acaoId=jogoUI._primary;if(!acaoId)return;}
 interacting=true;try{await jogo.agir(typeof id==='string'?id:null,acaoId,jogoUI._arrival);}catch(e){console.error(e);toast('Não foi possível concluir esta atividade. Tente novamente.');}finally{interacting=false;} }
function openMuralApoiadores(){
 const list=mural();
 openSheet(`<h2>💛 Mural dos apoiadores</h2><p>Obrigado a quem ajuda a manter Guarapari Pixel online. O jogo continua gratuito para todos.</p><p class="hint">Somente apoiadores que autorizaram a publicação do @ aparecem aqui.</p>${list.length?list.map(p=>`<div class="activity"><span>✦</span><div><b>@${esc(p.u)}</b><small>${esc(TIERS[p.tier].name)}</small></div></div>`).join(''):'<p class="empty">O mural está pronto para receber os primeiros apoiadores!</p>'}<button class="btn wide" id="muralCloset">🎨 Meu guarda-roupa</button>`,'apoiadores');
 $('#muralCloset').onclick=openGuardaRoupa;
}
function openGuardaRoupa(){
 if(!jogando())return;const u=jogo.morador?.u,b=benefits(u),l=jogo.p.look||{},gift=skinLegada(u);
 const opt=(key,id,name,on)=>`<button class="btn wide ${on?'primary':''}" data-equip="${key}" data-value="${esc(id)}">${on?'✓ ':''}${esc(name)}</button>`;
 openSheet(`<h2>✨ Guarda-roupa especial</h2><p class="hint">${b?'Apoiador '+esc(TIERS[b.tier].name):'Aqui ficam suas cortesias e itens especiais.'} · Sem custo em moedas.</p><h3>Skins</h3>${opt('supportSkin','', 'Visual normal',!l.supportSkin&&(!gift||l.skinPresente==='normal'))}${gift?opt('skinPresente',gift,gift==='naruto'?'Naruto — Hokage de Guarapari':'KISS — Rockstar',l.skinPresente===gift&&!l.supportSkin):''}${(b?.skins||[]).map(id=>`<div class="activity"><canvas width="68" height="76" data-skin-preview="${id}" style="width:46px;height:52px;flex:none;image-rendering:pixelated"></canvas><div>${opt('supportSkin',id,SKINS[id].name,l.supportSkin===id)}</div></div>`).join('')}<h3>Títulos</h3>${opt('supportTitle','','Título normal da profissão/história',!l.supportTitle)}${(b?.titles||[]).map(id=>opt('supportTitle',id,id,l.supportTitle===id)).join('')}<h3>Efeitos especiais</h3>${b?.aura?opt('supportAura',l.supportAura?'':b.aura,l.supportAura?'Desativar aura':'Equipar aura',!!l.supportAura):''}${b?.accessory?opt('supportAccessory',l.supportAccessory?'':b.accessory,l.supportAccessory?'Remover acessório':'Equipar estrela',!!l.supportAccessory):''}${b?.trail?opt('supportTrail',l.supportTrail?'':'on',l.supportTrail?'Desativar rastro':'Equipar rastro',!!l.supportTrail):''}${b?.gesture?'<p class="hint">✨ Explosão estelar e giro da vitória estão disponíveis no menu de gestos.</p>':''}${!b&&!gift?'<p class="hint">Nenhuma cortesia cadastrada para este @.</p>':''}<button class="btn wide" id="closetMural">💛 Mural dos apoiadores</button><button class="btn wide" id="closetNormal">🎨 Editor de roupas normais</button>`,'apoiadores');
 body.querySelectorAll('[data-skin-preview]').forEach(c=>{const g=c.getContext('2d');g.scale(7,7);drawSupportSkin(g,4.85,9.5,c.dataset.skinPreview,0);});
 body.querySelectorAll('[data-equip]').forEach(el=>el.onclick=()=>{const k=el.dataset.equip,v=el.dataset.value,next={...jogo.p.look};if(v)next[k]=v;else delete next[k];if(k==='supportSkin'){if(gift)next.skinPresente='normal';delete next.fundador;}if(k==='skinPresente'){delete next.supportSkin;delete next.fundador;}jogo.setLook(next);multiplayer.scheduleSave();openGuardaRoupa();});
 $('#closetMural').onclick=openMuralApoiadores;$('#closetNormal').onclick=openVisual;
}
async function openVisual() {
  await tutorial('visual');
  const m = jogo.morador;let festas=[];try{festas=JSON.parse(localStorage.getItem('gp_festas')||'[]');}catch{}
  openSheet(`<h2>🎨 Meu visual <small class="moedas">🪙 ${prog.moedas.toLocaleString('pt-BR')}</small></h2>${temPresenteKiss(m?.u)?`<p class="hint">🎸 Presente especial: visual KISS grátis. Não precisa de código ou PIN.</p><button class="btn wide" id="kissToggle">${jogo.p.look.skinPresente==='kiss'?'Usar roupas normais':'Equipar visual KISS'}</button>`:''}<button class="btn primary wide" id="specialCloset">✨ Guarda-roupa especial</button><div id="avEd"></div>
    ${festas.length?`<button class="btn wide" id="chapeuFesta">${jogo.p.look.festa?'Guardar o chapéu da festa':'🎉 Usar o chapéu da festa'}</button>`:''}<div class="publico">${m ? `<h3>🌎 Mostrar pra todo mundo</h3>
      <p>Para o seu boneco aparecer assim no mapa pra <b>todo mundo</b> (e nas fichas, cards e vídeos), comente este código em qualquer post da <b>@${SITE.instagram}</b>:</p>
      <div class="cod"><code id="avCod"></code><button class="tag" id="avCopiar">📋 Copiar</button></div>
      <a class="btn primary wide" href="https://www.instagram.com/${SITE.instagram}/" target="_blank" rel="noopener">Abrir o Instagram</a>
      <p class="hint small">É pelo comentário que a cidade sabe que é você mesmo. Em uns 2 minutos o boneco muda no mapa.</p>`
      : `<p class="hint">Este visual fica salvo neste aparelho. Para ele aparecer pra todo mundo, primeiro vire morador: comente NOME + PROFISSÃO no Instagram da @${SITE.instagram} e depois jogue com o seu @.</p>`}</div>
    <button class="btn wide" id="avOk">Pronto!</button>`, 'visual');
  $('#specialCloset').onclick=openGuardaRoupa;
  $('#chapeuFesta')?.addEventListener('click',()=>{const l={...jogo.p.look};if(l.festa)delete l.festa;else l.festa=festas.at(-1);jogo.setLook(l);openVisual();});
  $('#kissToggle')?.addEventListener('click',()=>{jogo.setLook({...jogo.p.look,skinPresente:jogo.p.look.skinPresente==='kiss'?'normal':'kiss'});openVisual();});
  const uniforme = m ? visualDoMorador({ ...m, v: null }).fantasia : null;
  const loja = { saldo: () => prog.moedas, nivel: () => prog.nivel, nivelMin: (k, v) => (k === 'fantasia' && v === uniforme ? 0 : prog.nivelMin(k, v)), preco: (k, v) => (k === 'fantasia' && v === uniforme ? 0 : prog.preco(k, v)),
    comprar: (k, v) => { const p = prog.preco(k, v); if (prog.comprar(k, v)) { jogo.som('missao'); toast(`🛍️ Comprado por ${p} 🪙!`); const mo = document.querySelector('#sheetBody .moedas'); if (mo) mo.textContent = '🪙 ' + prog.moedas.toLocaleString('pt-BR'); return true; } toast(`Faltam ${p - prog.moedas} 🪙. Cumpra missões, pesque e ache conchas!`); return false; } };
  const ed = montarEditor($('#avEd'), jogo.p.look, l => { jogo.setLook(l); if ($('#avCod')) $('#avCod').textContent = 'VISUAL ' + codigoVisual(l); }, loja);
  if ($('#avCod')) $('#avCod').textContent = 'VISUAL ' + ed.codigo();
  $('#avCopiar')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#avCod').textContent); toast('📋 Copiado! Cola num comentário da @' + SITE.instagram); } catch { prompt('Copie:', $('#avCod').textContent); } });
  $('#avOk').onclick = closeSheet;
}
function favoritosCidade(){try{const v=JSON.parse(localStorage.getItem('gp_favoritos')||'[]');return Array.isArray(v)?[...new Set(v.filter(u=>typeof u==='string'&&/^@[a-z0-9_.]{1,30}$/i.test(u)))].slice(0,80):[];}catch{return [];}}
function alternarFavorito(nome){if(!/^@[a-z0-9_.]{1,30}$/i.test(nome))return;const s=new Set(favoritosCidade());if(s.has(nome))s.delete(nome);else if(s.size<80)s.add(nome);localStorage.setItem('gp_favoritos',JSON.stringify([...s]));multiplayer.scheduleSave();}
function openFavoritos(){
 const list=favoritosCidade(),visible=new Set(multiplayer.liveStatus().players.map(p=>p.nome));
 openSheet(`<h2>⭐ Moradores favoritos</h2><p class="hint">Sua lista privada. Não envia solicitações de amizade nem mostra a localização de quem não está visível para você.</p>${list.length?list.map((u,i)=>`<div class="activity"><span>⭐</span><div><b>${esc(u)}</b><small>${visible.has(u)?'Visível online agora':'Fora da sua área ou não conectado'}</small></div><button class="tag" data-favprofile="${i}">Ver</button><button class="tag" data-unfav="${i}">Remover</button></div>`).join(''):'<p class="hint">Marque uma estrela ao lado de um jogador no painel Cidade online.</p>'}<button class="btn wide" id="favOnline">👥 Cidade online</button>`,'onlinepanel');
 body.querySelectorAll('[data-favprofile]').forEach(b=>b.onclick=()=>{const m=byU.get(list[+b.dataset.favprofile].slice(1));if(m)openPerfil(m);else toast('Morador não encontrado no mapa.');});body.querySelectorAll('[data-unfav]').forEach(b=>b.onclick=()=>{alternarFavorito(list[+b.dataset.unfav]);openFavoritos();});$('#favOnline').onclick=openOnline;
}
function openOnline(){
  const st=multiplayer.liveStatus();
  openSheet(`<h2>👥 Cidade online</h2><div class="rkself"><b>${st.connected?'🟢 Conectado à cidade':'⚪ Conexão indisponível'}</b><small>${esc(st.message)}</small></div><p class="big">${st.online}<small>Jogadores online</small></p><h3>${jogo?.dentro&&!jogo.dentro.qg&&!jogo.dentro.posto?'Jogadores nesta casa':'Jogadores na sua área'}</h3>${jogo?.dentro&&!jogo.dentro.qg&&!jogo.dentro.posto&&!multiplayer.homeSupported()?'<p class="hint">Multiplayer interno aguarda atualização do servidor.</p>':''}<div id="onlinePlayers"></div><button class="btn wide" id="onlineRefresh">↻ Atualizar</button><button class="btn wide" id="onlineFav">⭐ Moradores favoritos</button>${jogando()?'<button class="btn wide" id="onlineMap">🗺️ Ver jogadores no mapa</button>':''}${jogando()?'<button class="btn primary wide" id="onlineChat">💬 Abrir chat da cidade</button>':''}<button class="btn wide" id="onlineAccount">⚙️ Conta e recuperação</button>`,'onlinepanel');
  function refresh(){const live=multiplayer.liveStatus(),el=$('#onlinePlayers');if(!el)return;el.innerHTML=(live.players.length?live.players.map((p,i)=>`<div class="activity"><span>🟢</span><div><b>${esc(p.nome)}</b><small>${p.nivel?'Nível '+p.nivel:'Online agora'}</small></div>${/^@[a-z0-9_.]{1,30}$/i.test(p.nome)?`<button class="tag" data-fav="${i}" aria-label="Alternar favorito">${favoritosCidade().includes(p.nome)?'★':'☆'}</button><button class="tag" data-profile="${i}" aria-label="Ver perfil">›</button>`:''}</div>`).join(''):'<p class="hint">Nenhum outro jogador visível nesta área agora. Os moradores do mapa que não estão jogando são personagens da cidade.</p>');el.querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>{const p=live.players[+b.dataset.fav];if(p)alternarFavorito(p.nome);refresh();});el.querySelectorAll('[data-profile]').forEach(b=>b.onclick=()=>{const p=live.players[+b.dataset.profile],m=p&&byU.get(p.nome.replace(/^@/,''));if(m)openPerfil(m);else toast('Perfil ainda não cadastrado no mapa.');});}
  refresh();$('#onlineFav').onclick=openFavoritos;$('#onlineRefresh').onclick=openOnline;$('#onlineMap')?.addEventListener('click',openWorldMap);$('#onlineAccount').onclick=()=>{closeSheet();multiplayer.openAccount();};$('#onlineChat')?.addEventListener('click',()=>{closeSheet();$('#gChat')?.click();});
}
document.addEventListener('gp:online',()=>{if(city)openOnline();});
function openGraphics(){
 openSheet(`<h2>🎨 Gráficos e desempenho</h2><div class="gp43-journal"><span>CONFIGURAÇÃO ATUAL</span><b style="font-size:23px">${GRAPHICS[QUALITY].label}</b><small>${LEVE?'Modo leve · até 30 FPS':'Modo alto · até 60 FPS'} · ajuste conforme seu aparelho</small></div>${Object.entries(GRAPHICS).map(([id,v])=>`<button class="activity" data-graphics="${id}" aria-pressed="${QUALITY===id}"><span>${id==='leve'?'🔋':id==='alta'?'✨':'⚙️'}</span><div><b>${v.label}</b><small>${v.desc}</small></div><strong>${QUALITY===id?'✓':'›'}</strong></button>`).join('')}<p class="hint">A alteração recarrega o jogo. Seu progresso será salvo primeiro quando a conexão permitir.</p><h3>Controles</h3><button class="btn wide" id="joySide">Joystick à ${localStorage.getItem('gp_joy_lefty')==='1'?'direita':'esquerda'}</button><button class="btn wide" id="joyKind">Joystick ${localStorage.getItem('gp_joy_free')==='1'?'flutuante':'fixo'}</button><button class="btn wide" id="vibToggle">Vibração ${localStorage.getItem('gp_vibracao')==='0'?'desativada':'ativada'}</button><button class="btn wide" id="graphicsBack">← Perfil</button>`,'graphics52');
 body.querySelectorAll('[data-graphics]').forEach(btn=>btn.onclick=async()=>{const mode=graphicMode(btn.dataset.graphics);if(mode===QUALITY)return;body.querySelectorAll('[data-graphics]').forEach(b=>b.disabled=true);try{await multiplayer.save(true);localStorage.setItem('gp_qualidade',mode);sessionStorage.setItem('gp_auto','1');const url=new URL(location.href);url.searchParams.delete('leve');url.searchParams.set('jogar','');location.href=url.toString();}catch{toast('Não foi possível alterar os gráficos.');body.querySelectorAll('[data-graphics]').forEach(b=>b.disabled=false);}});
 for (const [selector,key] of [['#joySide','gp_joy_lefty'],['#joyKind','gp_joy_free']]) $(selector).onclick=()=>{
   localStorage.setItem(key, localStorage.getItem(key)==='1'?'0':'1');
   document.body.classList.toggle('joy-right',localStorage.getItem('gp_joy_lefty')==='1');
   document.dispatchEvent(new Event('gp:reset-controls'));
   openGraphics();
 };
 $('#vibToggle').onclick=()=>{
   localStorage.setItem('gp_vibracao',localStorage.getItem('gp_vibracao')==='0'?'1':'0');
   openGraphics();
 };
 $('#graphicsBack').onclick=openEu;
}
function openEu() {
  const fx = prog.faixa();
  openSheet(`<h2>⭐ ${esc(jogo.p.nome)}</h2>
    <p class="big">${jogo.fundador?'⚡ '+TITULO_FUNDADOR:'Nível '+fx.n}<small>${jogo.fundador?'Modo fundador · acesso livre · fora do ranking':esc(fx.titulo)}</small></p>${arrobaFundador(jogo.morador?.u)?'<button class="btn primary wide" id="hokageLook">⚡ Equipar manto de chakra</button>':''}
    <div class="bar"><i style="width:${Math.round(fx.de / fx.ate * 100)}%"></i></div><p class="hint">${fx.de}/${fx.ate} XP pro próximo nível</p>
    <div class="fund"><span class="tag">🪙 ${prog.moedas.toLocaleString('pt-BR')} moedas</span><span class="tag">🏡 Patrimônio nível ${jogo.patrimonio().casa}</span>
      <span class="tag">📒 ${jogo.album.size} amigos</span><span class="tag">🐚 ${jogo.conchasPegas.size} conchas</span><span class="tag">🏓 recorde ${jogo.frescoBest}</span></div>
    <h3>🏅 Recordes</h3><div class="fund">
      <span class="tag">🏓 ${jogo.frescoBest || 0} pts</span><span class="tag">🏄 ${jogo.recordes.surf || 0} pts</span><span class="tag">🦀 ${jogo.recordes.carang || 0} pts</span>
      <span class="tag">🏁 ${jogo.recordes.corrida ? (jogo.recordes.corrida / 1000).toFixed(1) + 's' : '—'}</span>
      ${Object.entries(jogo.recordes.peixe || {}).map(([id, cm]) => `<span class="tag">🐟 ${esc((PEIXES.find(p => p.id === id)?.nome || id).toLowerCase())} ${cm} cm</span>`).join('')}</div>
    ${jogo.carreira.atual ? `<p>💼 ${esc(jogo.carreira.cargo())}</p>` : ''}
    <h3>🏅 Títulos (${jogo.quests.t.tem.length})</h3>
    <div class="fund">${jogo.quests.t.tem.map(t => `<button class="tag ${jogo.quests.titulo === t ? 'sel' : ''}" data-tit="${esc(t)}">${esc(t)}</button>`).join('') || '<span class="hint">Complete quests pra ganhar títulos (eles aparecem em cima do teu nome).</span>'}
      ${jogo.quests.t.tem.length ? `<button class="tag" data-tit="">sem título</button>` : ''}</div>
    <button class="btn primary wide" id="eRank">🏆 Ver o ranking</button>
    <button class="btn wide" id="eAccount">🔐 Conta e recuperação</button>
    ${multiplayer.meuArroba() ? `<button class="btn wide" id="ePin">${multiplayer.meuArroba().temPin ? '🔒 Trocar ou tirar meu PIN' : '🔓 Proteger meu @ com um PIN'}</button>` : ''}
    <button class="btn wide" id="eQual">⚙️ Gráficos: ${GRAPHICS[QUALITY].label} · configurar</button>
    <div class="acts"><button id="eVis">🎨 Visual e loja</button><button id="eCol">🎒 Minhas coisas</button></div>
    <p class="hint small">Como ganhar: missões do dia, conchas, peixes (venda no mercado), frescobol, conhecer moradores, visitar lugares e voltar todo dia.</p>`, 'eu');
  $('#hokageLook')?.addEventListener('click',()=>{const next={...jogo.p.look,skinPresente:'naruto'};delete next.supportSkin;jogo.setLook(next);closeSheet();toast('⚡ Manto de chakra equipado!');});
  $('#eRank').onclick = () => openRanking();$('#eAccount').onclick=()=>{closeSheet();multiplayer.openAccount();};
  body.querySelectorAll('[data-tit]').forEach(b => b.onclick = () => { jogo.quests.usarTitulo(b.dataset.tit || null); openEu(); });
  $('#ePin')?.addEventListener('click', async () => {
    const tem = multiplayer.meuArroba()?.temPin;
    const pin = prompt(tem ? 'Novo PIN (4 a 6 números). Deixe vazio pra tirar o PIN:' : 'Crie um PIN de 4 a 6 números. Ele vai ser pedido quando você entrar com seu @ em outro celular:');
    if (pin === null) return;
    try { await multiplayer.definirPin(pin.trim());if(arrobaFundador(jogo.morador?.u)){jogo.fundador=multiplayer.fundadorAtivo();prog.fundador=jogo.fundador;jogo.carreira.fundador=jogo.fundador;jogo.setLook(jogo.p.look);jogo.run=!!jogo.fundador;$('#gCorrer').classList.toggle('on',jogo.run);} toast(pin.trim() ? '🔒 PIN salvo! Só entra no teu @ quem souber ele.' : '🔓 PIN removido.'); openEu(); }
    catch (e) { toast('⚠️ ' + (e.message || 'Não deu pra salvar o PIN')); }
  });
  $('#eQual').onclick=openGraphics; $('#eVis').onclick = openVisual; $('#eCol').onclick = openColecao;
}
const CATS = [['xp', '⭐ Nível'], ['peixes', '🎣 Pescador'], ['fresco', '🏓 Frescobol'], ['album', '📒 Amigos']];
async function openRanking(cat = 'xp') {
  if (!CATS.some(([k]) => k === cat)) cat = 'xp';
  openSheet(`<h2>Ranking de Guarapari Pixel</h2>
    <div class="avtabs">${CATS.map(([k,n]) => `<button class="tag ${k === cat ? 'on' : ''}" data-cat="${k}">${n}</button>`).join('')}</div>
    ${jogo?.fundador?'<p class="hint">Modo Hokage · conta de criação fora da competição.</p>':''}<button class="btn wide" id="rankTreasure">💰 Hall do tesouro de 1677</button><div id="rkLista"><p class="hint">Carregando...</p></div>`, 'ranking');
  body.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => openRanking(b.dataset.cat));
  $('#rankTreasure').onclick=openTreasureHall;
  const el = $('#rkLista');
  async function refresh() {
    if ($('#rkLista') !== el || sheet.classList.contains('hidden')) return;
    await prog.enviar();
    const r = await prog.ranking(cat);if(r){const index=r.top.findIndex(x=>x.nome==='@o.yagoporto');if(index>=0){r.top=r.top.filter(x=>x.nome!=='@o.yagoporto');r.total=Math.max(0,r.total-1);if(r.voce?.pos>index+1)r.voce.pos--; }if(r.voce?.nome==='@o.yagoporto')r.voce=null;}
    if ($('#rkLista') !== el || sheet.classList.contains('hidden')) return;
    if (!r) { el.innerHTML = '<p class="empty">Ranking temporariamente indispon\u00edvel. Confira o indicador de salvamento e tente novamente.</p>'; }
    else {
      const val = x => cat === 'xp' ? `Nv ${x.nivel} \u00b7 ${x.xp.toLocaleString('pt-BR')} XP` : (x[cat] || 0).toLocaleString('pt-BR');
      const score = x => Number(cat === 'xp' ? x.xp : x[cat]) || 0;
      const next = r.voce && r.voce.pos > 1 && r.voce.pos <= r.top.length ? r.top[r.voce.pos - 2] : null;
      const podium = r.top.slice(0,3).map((x,i) => `<div class="rkpod p${i+1}"><span>${['🥇','🥈','🥉'][i]}</span><b>${esc(x.nome)}</b><small>${val(x)}</small></div>`).join('');
      el.innerHTML = `${r.top.length ? `<div class="rkpodium">${podium}</div>` : '<p class="hint">Ainda não há pontuações nesta categoria.</p>'}${r.voce ? `<div class="rkself"><b>Você está em #${r.voce.pos}</b><small>${next ? `${Math.max(1,score(next)-score(r.voce)+1).toLocaleString('pt-BR')} ${cat==='xp'?'XP':'pontos'} para superar a próxima posição` : r.voce.pos===1?'Liderança nesta categoria!':'Seu progresso aparece no ranking.'}</small></div>` : ''}${r.top.map((x,i) => `<div class="rank ${x.eu ? 'eu' : ''}"><span class="pos">${i+1}</span><span class="nm">${esc(x.nome)}</span><span class="ct">${val(x)}</span></div>`).join('')}
        ${r.voce && r.voce.pos > r.top.length ? `<div class="rank eu"><span class="pos">${r.voce.pos}</span><span class="nm">${esc(r.voce.nome)} (voc\u00ea)</span><span class="ct">${val(r.voce)}</span></div>` : ''}
        <p class="hint">${r.total.toLocaleString('pt-BR')} jogadores \u00b7 atualizado ${new Date().toLocaleTimeString('pt-BR')}</p>`;
    }
    setTimeout(refresh,15000);
  }
  await refresh();
}
// Painel de exploração: usa apenas dados reais do jogador e do mundo já carregado.
let exploreTick = -Infinity;
function destinationNow() {
  return jogo?.guideTarget() || null;
}
// ---------- EVENTO DA HORA (2x pra todo mundo ao mesmo tempo) ----------
let evSlot = null;
function eventoDestino(ev) {
  const sj = jogo.spotsJogo || {};
  return { pesca: () => jogo.beira(true), fresco: () => jogo.beira(false), surf: () => sj.surf, carang: () => sj.carang, policia: () => QG_PORTA,
    trabalho: () => TRABALHOS[jogo.carreira.atual] ? jogo.localTrabalho() : null }[ev.tipo]?.() || null;
}
function eventoHud() {
  const el = $('#gEvento'); if (!el || !jogo?.p) return;
  const ev = eventoAgora(), dest = eventoDestino(ev), min = Math.max(1, Math.ceil(ev.resta / 60e3));
  let la = 0; if (dest && !jogo.dentro && !jogo.ilha) for (const p of multiplayer.mapaOnline().players) if (Math.hypot(p.x - dest.x, p.y - dest.y) < 140) la++;
  el.hidden = false; $('#gEvIco').textContent = ev.e; $('#gEvNome').textContent = `${ev.nome} · 2x`;
  $('#gEvInfo').textContent = `${ev.desc} · ${min} min${la ? ` · 👥 ${la} lá agora` : ''}`;el.title=ev.nome+' · '+ev.desc+' · '+min+' min';
  el.classList.toggle('acaba', min <= 2);
  if (evSlot !== null && evSlot !== ev.slot) { jogo.som('missao'); jogoUI.banner(`${ev.e} ${ev.nome}!`, `${ev.desc} pelos próximos 15 min. Toque no aviso pra ir até lá.`); }
  evSlot = ev.slot;
}
function irEvento() {
  const ev = eventoAgora(), dest = eventoDestino(ev), prox = proximoEvento();
  if (ev.tipo === 'trabalho' && !TRABALHOS[jogo.carreira.atual]) { toast('💼 Escolha uma profissão na Agência do Trabalhador pra aproveitar a hora extra.'); return openAgencia(); }
  if (!dest) return toast('Evento indisponível aqui. Saia do lugar onde você está e tente de novo.');
  guideRoute(dest, `${ev.e} ${ev.nome}`);
  setTimeout(() => toast(`⏭️ Depois: ${prox.e} ${prox.nome}`), 2200);
}
function updateExploreHud(t) {
  if (t-exploreTick < .25 || !$('#gMiniCanvas') || !jogo?.p) return;
  exploreTick=t; const target=destinationNow(), qid=jogo.quests.d.rastreada, q=QID[qid], step=q&&jogo.quests.passoAtual(qid);
  const daily=jogo.missoes().find(m=>m.id===jogo.dia.foco&&!m.ok), place=jogo.ondeEstou();
  $('#gPlace').textContent=place?.nome||'Guarapari';$('#gMini').title='Mapa · clima do jogo: '+weatherNow();
  if(jogo.dentro?.aero||jogo.dentro?.brigada){
    return;
  }
  const intro=starterState().ativo?starterStep():'livre';
  const hint=({movimento:'Aprenda a andar',casa:'Conheça sua casa',profissao:'Escolha sua profissão',turno:'Faça seu primeiro turno',meta:'Escolha sua primeira conquista'})[intro];
  const delivery=jogo.mozerDelivery;const label=delivery?'🛵 Pizza · @'+String(delivery.cliente?.u||'cliente'):target?.label || (target?.pol ? 'Ocorrência policial' : target?.quest ? step?.txt || 'Entregue a história' : target?.b ? 'Bico em andamento' : daily?.txt || hint || 'Atividades próximas');
  $('#gTargetText').textContent=label;
  const path = target === jogo.alvoFixo && jogo.alvo ? routeDistance(jogo.p, [jogo.alvo, ...jogo.rota]) : null;
  $('#gTargetDistance').textContent = delivery?Math.ceil(Math.hypot(delivery.target.x-jogo.p.x,delivery.target.y-jogo.p.y)/TS)+' blocos · '+Math.round(Math.hypot(jogo.p.vx,jogo.p.vy))+' vel. · '+delivery.hits+' colisões':target ? Math.ceil((path ?? Math.hypot(target.x-jogo.p.x,target.y-jogo.p.y))/TS) + ' blocos · '+(path == null ? 'distância direta' : 'pela rota') : hint ? 'Continuar guia' : 'Escolha o que jogar';
  eventoHud();
  const can=$('#gMiniCanvas'),x=can.getContext('2d'),w=can.width,h=can.height,scale=.46,sw=w/scale,sh=h/scale;
  const left=Math.max(0,Math.min(WORLD_W-sw,jogo.p.x-sw/2)),top=Math.max(0,Math.min(WORLD_H-sh,jogo.p.y-sh/2)),R=staticCv.R||1;
  x.imageSmoothingEnabled=false;x.clearRect(0,0,w,h);x.drawImage(staticCv,left*R,top*R,sw*R,sh*R,0,0,w,h);
  if (target) {x.fillStyle='#FFD166';x.beginPath();x.arc(Math.max(4,Math.min(w-4,(target.x-left)*scale)),Math.max(4,Math.min(h-4,(target.y-top)*scale)),4,0,Math.PI*2);x.fill();}
  if(!jogo.dentro&&!jogo.ilha){for(const p of multiplayer.mapaOnline().players){const px=(p.x-left)*scale,py=(p.y-top)*scale;if(px<0||py<0||px>w||py>h)continue;x.fillStyle='#64E9D3';x.strokeStyle='#10253e';x.lineWidth=1.5;x.beginPath();x.arc(px,py,3.5,0,Math.PI*2);x.fill();x.stroke();}}
  x.strokeStyle='#10253e';x.lineWidth=2;x.fillStyle='#fff';x.beginPath();x.arc((jogo.p.x-left)*scale,(jogo.p.y-top)*scale,4,0,Math.PI*2);x.fill();x.stroke();
  can.style.opacity=jogo.dentro||jogo.ilha?'.55':'1';
}
function goToCurrentTarget() {
  if(jogo.mozerDelivery){jogo.som('buzina');return toast('🛵 Siga a rota amarela. Aproxime-se da entrega.');}
  const target = destinationNow();
  if(target?.ponto==='brigada-campo'&&jogo.acaoPonto(target.ponto))return jogarChamadoBrigada();
  if (target?.bus) return openViajar();
  if (target?.pol && jogo.policia.pertoCena(jogo.p)) return interagir(null, chaveAcao(jogo.policia.pertoCena(jogo.p)));
  if (jogo.corrida || jogo.jetCircuit || jogo.policia.ativa?.fase === 'perseguicao') return toast('Siga o indicador no mapa.');
  if (target?.pol) return jogo.policia.routeToScene();
  if (target) return navigateTo(target, $('#gTargetText').textContent, target.ponto);
  if (starterState().ativo && starterStep() !== 'livre') return openFirstPlay();
  openAdventure();
}
function navigateTo(target,label='Destino', pointId=null) {
  if (!target || !Number.isFinite(target.x) || !Number.isFinite(target.y) || jogo.dentro || jogo.ilha || jogo.corrida) {toast('Saia para a cidade antes de navegar.');return;}
  closeSheet();jogoUI.limparChegada();jogo.alvoFixo={x:target.x,y:target.y,label,ponto:pointId};const ok=jogo.rotaAte(target.x,target.y);
  if(!ok) {toast('🧭 Destino marcado. Use o joystick para se aproximar.');return;}
  toast('🧭 Rota: '+label);
}
function routeToBus(origin) {
  const afterBus = jogo.alvoFixo?.bus ? jogo.alvoFixo.afterBus : jogo.alvoFixo;
  navigateTo(origin, origin.nome, origin.id);
  if (jogo.alvoFixo) Object.assign(jogo.alvoFixo, { bus: true, afterBus });
}
// Dedicated transport layout: no page scrolling, map adapts to remaining viewport.
function openBusMap(){
 if(!jogando()||jogo.dentro||jogo.ilha||jogo.corrida)return toast('Volte à cidade para pegar o ônibus.');
 const paradas=world.paradas||[],origin=paradaMaisProxima(paradas,jogo.p),options=ordenarParadas(paradas,origin);
 let selected=options.find(p=>p.id===destinoOnibus)||null,cam=null,hit=[],labelHit=[],down=null,dragged=false,pointers=new Map(),observer=null;
 openSheet(`<section class="busHeader"><h2>🚌 Para onde vamos?</h2><div class="busOrigin"><span class="busDot"></span><div><small>EMBARQUE</small><b>${esc(nomeParada(origin)||'Sem parada')}</b></div><span class="busStatus">${podeEmbarcar(origin,jogo.p)?'No ponto':origin?Math.ceil(origin.dist/TS)+' blocos':'—'}</span></div><label for="busDestination">Escolha onde desembarcar</label><select id="busDestination" aria-label="Escolha onde desembarcar"><option value="">Toque aqui ou em um ponto do mapa</option>${options.map(p=>`<option value="${esc(p.id)}">${p.numero}. ${esc(nomeParada(p))}</option>`).join('')}</select></section><div class="busMapWrap"><canvas id="busCanvas" aria-label="Mapa com paradas numeradas. Também é possível escolher pela lista."></canvas><div class="busMapTools"><button id="busZoomIn" aria-label="Aumentar zoom">+</button><button id="busZoomOut" aria-label="Diminuir zoom">−</button><button id="busCenter" aria-label="Mostrar ponto de embarque">📍</button><button id="busOverview" aria-label="Mostrar cidade inteira">▣</button></div><span class="busMapHint">Toque em um número · arraste para navegar</span></div><footer class="busFooter"><div class="busTrip"><div><small>DESEMBARQUE</small><b id="busChosen">Escolha uma parada</b></div><span class="busFree">GRÁTIS</span></div><p id="busHelp" role="status"></p><button id="busAction" class="btn primary wide"></button></footer>`,'buspanel');
 const cv=$('#busCanvas'),ctx=cv.getContext('2d'),wrap=cv.parentElement,sel=$('#busDestination'),action=$('#busAction'),help=$('#busHelp');sel.value=selected?.id||'';
 const render=()=>{
 if(!cv.isConnected||sheet.classList.contains('hidden')||!cam)return;
 const {w,h}=cam;hit=[];labelHit=[];ctx.clearRect(0,0,w,h);ctx.fillStyle='#0B2545';ctx.fillRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
 const top=mapaTela(cam,{x:0,y:0});ctx.drawImage(staticCv,top.x,top.y,WORLD_W*cam.escala,WORLD_H*cam.escala);
 // Keep transit symbols dominant. Area names are visible even at overview scale.
 ctx.font='bold 10px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.lineJoin='round';
 for(const b of BAIRROS.filter(b=>b.id!=='outros'&&b.lx!=null)){const q=mapaTela(cam,{x:b.lx*TS,y:b.ly*TS});if(q.x<5||q.x>w-5||q.y<12||q.y>h-12)continue;ctx.lineWidth=3;ctx.strokeStyle='#10253E';ctx.strokeText(b.nome,Math.max(4,Math.min(w-ctx.measureText(b.nome).width-5,q.x-12)),q.y-10);ctx.fillStyle='#E6F2F0';ctx.fillText(b.nome,Math.max(4,Math.min(w-ctx.measureText(b.nome).width-5,q.x-12)),q.y-10);}
 const visible=[];for(const p of [...options,...(origin?[{...origin,numero:0}]:[])]){const q=mapaTela(cam,p);if(q.x<7||q.x>w-7||q.y<7||q.y>h-7)continue;visible.push({p,q});}
 // At city overview keep markers compact and attach short names in two non-overlapping side columns.
 const important=visible.filter(v=>v.p.numero===0||v.p.id===selected?.id||v.p.id==='bus-'+BAIRROS.find(b=>b.nome===v.p.bairro)?.id);
 const labels=cam.zoom<=1.4?important:visible;
 const center=w/2;
 const sides=[labels.filter(v=>v.q.x<center),labels.filter(v=>v.q.x>=center)];
 ctx.font='600 11px sans-serif';ctx.textBaseline='middle';
 for(let side=0;side<2;side++){for(const v of distribuirRotulos(sides[side],h,19)){
 const name=nomeParada(v.p),maxWidth=Math.max(48,Math.min(110,w*.32));let label=name;while(label.length>4&&ctx.measureText(label).width>maxWidth)label=label.slice(0,-2)+'…';
 const tw=ctx.measureText(label).width+12,lx=side===0?5:w-tw-5,ly=v.y,edge=side===0?lx+tw:lx;ctx.strokeStyle='#D6E7ED88';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(v.q.x,v.q.y);ctx.lineTo(edge,ly);ctx.stroke();ctx.fillStyle=v.p.id===selected?.id?'#9C5322':'#102C46';ctx.fillRect(lx,ly-8,tw,16);ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText(label,lx+6,ly);labelHit.push({p:v.p,x:lx,y:ly-8,w:tw,h:16});
 }}
 const drawPin=({p,q})=>{const boarding=p.id===origin?.id,chosen=p.id===selected?.id,r=boarding||chosen?13:cam.zoom>1.4?12:10;
 ctx.fillStyle=boarding?'#FFD166':chosen?'#FF9A53':'#298EE9';ctx.strokeStyle='#F4F9FA';ctx.lineWidth=2;ctx.beginPath();ctx.arc(q.x,q.y,r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle=boarding||chosen?'#10253E':'#fff';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText(boarding?'E':String(p.numero),q.x,q.y+.5);hit.push({p,q,r});};
 for(const v of visible.filter(v=>v.p.id!==selected?.id&&v.p.id!==origin?.id))drawPin(v);for(const v of visible.filter(v=>v.p.id===selected?.id||v.p.id===origin?.id))drawPin(v);
 const me=mapaTela(cam,jogo.p);ctx.fillStyle='#fff';ctx.strokeStyle='#10253E';ctx.lineWidth=2;ctx.beginPath();ctx.arc(me.x,me.y,4,0,Math.PI*2);ctx.fill();ctx.stroke();
 const state=acaoOnibus(origin,selected,jogo.p);$('#busChosen').textContent=selected?nomeParada(selected):'Escolha uma parada';action.textContent=state.tipo==='embarcar'?'🚌 '+state.texto:state.tipo==='caminhar'?'🧭 '+state.texto:state.texto;action.disabled=state.disabled;help.textContent=state.tipo==='caminhar'?'Vá ao ponto mais próximo. O destino ficará salvo.':state.tipo==='veiculo'?'Saia do ônibus, carro ou bicicleta antes de viajar.':state.tipo==='escolher'?'Toque em um ponto azul ou escolha na lista.':'Desembarque diretamente na parada escolhida.';
 };
 function resize(){if(!cv.isConnected)return;const r=wrap.getBoundingClientRect(),w=Math.max(1,Math.floor(r.width)),h=Math.max(1,Math.floor(r.height)),ratio=Math.min(2,window.devicePixelRatio||1);if(w<10||h<10)return;cv.width=Math.round(w*ratio);cv.height=Math.round(h*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);cam=cameraMapa(w,h,WORLD_W,WORLD_H,cam?.zoom||1,cam?.cx??WORLD_W/2,cam?.cy??WORLD_H/2);render();}
 function choose(id,center=false){selected=options.find(p=>p.id===id)||null;destinoOnibus=selected?.id||null;sel.value=destinoOnibus||'';if(center&&selected&&cam)cam=cameraMapa(cam.w,cam.h,WORLD_W,WORLD_H,Math.max(2.4,cam.zoom),selected.x,selected.y);render();}
 sel.onchange=()=>choose(sel.value,true);
 const loc=e=>{const r=cv.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
 cv.onpointerdown=e=>{if(!cam)return;cv.setPointerCapture(e.pointerId);const p=loc(e);pointers.set(e.pointerId,p);if(pointers.size===1){down=p;dragged=false;}else{down=null;dragged=true;}};
 cv.onpointermove=e=>{if(!cam||!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),p=loc(e);if(pointers.size===2){const q=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1],d0=Math.hypot(old.x-q.x,old.y-q.y),d1=Math.hypot(p.x-q.x,p.y-q.y);if(d0>5&&d1>5){cam=zoomMapa(cam,cam.zoom*d1/d0,{x:(old.x+q.x)/2,y:(old.y+q.y)/2});cam=moverMapa(cam,(p.x-old.x)/2,(p.y-old.y)/2);}dragged=true;}else if(down){if(Math.hypot(p.x-down.x,p.y-down.y)>7)dragged=true;if(dragged)cam=moverMapa(cam,p.x-old.x,p.y-old.y);}pointers.set(e.pointerId,p);render();};
 cv.onpointerup=e=>{const p=loc(e);pointers.delete(e.pointerId);if(!dragged&&down){const pin=hit.filter(v=>v.p.id!==origin?.id).sort((a,b)=>Math.hypot(a.q.x-p.x,a.q.y-p.y)-Math.hypot(b.q.x-p.x,b.q.y-p.y))[0];const label=labelHit.find(v=>p.x>=v.x&&p.x<=v.x+v.w&&p.y>=v.y&&p.y<=v.y+v.h&&v.p.id!==origin?.id);if(pin&&Math.hypot(pin.q.x-p.x,pin.q.y-p.y)<=Math.max(18,pin.r+4))choose(pin.p.id);else if(label)choose(label.p.id);}if(!pointers.size)down=null;};
 cv.onpointercancel=e=>{pointers.delete(e.pointerId);down=null;dragged=true;};cv.onlostpointercapture=e=>pointers.delete(e.pointerId);cv.onwheel=e=>{if(!cam)return;e.preventDefault();cam=zoomMapa(cam,cam.zoom*(e.deltaY<0?1.25:.8),loc(e));render();};
 $('#busZoomIn').onclick=()=>{if(cam){cam=zoomMapa(cam,cam.zoom*1.5);render();}};$('#busZoomOut').onclick=()=>{if(cam){cam=zoomMapa(cam,cam.zoom/1.5);render();}};
 $('#busCenter').onclick=()=>{if(cam&&origin){cam=cameraMapa(cam.w,cam.h,WORLD_W,WORLD_H,3,origin.x,origin.y);render();}};$('#busOverview').onclick=()=>{if(cam){cam=cameraMapa(cam.w,cam.h,WORLD_W,WORLD_H);render();}};
 action.onclick=()=>{const st=acaoOnibus(origin,selected,jogo.p);if(st.disabled)return;if(st.tipo==='caminhar'){destinoOnibus=selected?.id||null;routeToBus(origin);return;}if(st.tipo==='embarcar'){if(!jogo.viajarOnibus(origin.id,selected.id))return toast('Aproxime-se do ponto para embarcar.');const name=nomeParada(selected);destinoOnibus=null;closeSheet();jogoUI._arrival=null;jogo.som('motor');toast('🚌 Chegou: '+name);multiplayer.scheduleSave();}};
 // ResizeObserver is disconnected as soon as its map is removed or hidden.
 if(typeof ResizeObserver==='function'){observer=new ResizeObserver(()=>{if(!cv.isConnected||sheet.classList.contains('hidden')){observer.disconnect();return;}resize();});observer.observe(wrap);}
 requestAnimationFrame(resize);resize();
}

function openWorldMap(modo=false){
 if(modo===true)return openBusMap();
 if(!jogo?.p)return;const bus=modo===true,paradas=world.paradas||[],origin=bus?paradaMaisProxima(paradas,jogo.p):null;
 openSheet('<h2>'+(bus?'🚌 Rede de ônibus':'🗺️ Mapa da cidade')+'</h2><div class="mapControls"><button id="mapMinus" aria-label="Diminuir zoom">−</button><button id="mapPlus" aria-label="Aumentar zoom">+</button><button id="mapMe">📍 Eu</button><button id="mapAll">Cidade inteira</button></div><canvas id="cityMap" width="480" height="600" aria-label="Mapa interativo: arraste, use dois dedos ou os botões de zoom"></canvas><div id="mapInfo" class="hint" role="status"></div><p class="hint">'+(bus?'🚌 Azul: paradas · amarelo: embarque · laranja: destino. Toque na parada para desembarcar. Viagem gratuita.':'⚪ Você · 🟢 Online · 🟡 Objetivo · 🚌 Ônibus · ícones: locais. Toque para identificar.')+'</p><button class="btn primary wide" id="mapRoute" disabled>'+(bus?'Escolha uma parada':'🧭 Traçar rota até o ponto')+'</button><button class="btn wide" id="mapSearch">🔎 Buscar '+(bus?'paradas':'locais')+'</button><button class="btn wide" id="mapUrban">📍 Pontos de interesse</button><button class="btn wide" id="mapBus">'+(bus?'🗺️ Mapa normal':'🚌 Viajar de ônibus')+'</button><button class="btn wide" id="mapActivities">Atividades</button>','worldmap'+(bus?' busmap':''));
 const el=$('#cityMap'),x=el.getContext('2d'),w=el.width,h=el.height;let cam=bus?cameraMapa(w,h,WORLD_W,WORLD_H):cameraMapa(w,h,WORLD_W,WORLD_H,2.5,jogo.p.x,jogo.p.y),selected=bus?paradas.find(q=>q.id===destinoOnibus)||null:null,hit=[],down=null,pointers=new Map(),dragged=false;
 const loc=e=>{const r=el.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*w,y:(e.clientY-r.top)/r.height*h};};
 function point(p,color,r,label){if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return;const q=mapaTela(cam,p);if(q.x<0||q.y<0||q.x>w||q.y>h)return;x.fillStyle=color;x.strokeStyle='#10253e';x.lineWidth=2;x.beginPath();x.arc(q.x,q.y,r,0,Math.PI*2);x.fill();x.stroke();if(label){x.font='bold 13px sans-serif';x.strokeStyle='#0B1730';x.lineWidth=3;x.strokeText(label,q.x+9,q.y-7);x.fillStyle='#fff';x.fillText(label,q.x+9,q.y-7);hit.push({p,q});}}
 function marker(p,color,emoji,label){if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return;const q=mapaTela(cam,p);if(q.x<8||q.y<8||q.x>w-8||q.y>h-8)return;x.fillStyle='#10253E';x.fillRect(q.x-10,q.y-10,20,20);x.fillStyle=color;x.fillRect(q.x-8,q.y-8,16,16);x.font='12px sans-serif';x.textAlign='center';x.fillText(emoji,q.x,q.y+4);x.textAlign='left';hit.push({p,q});if(label){x.font='bold 12px sans-serif';x.strokeStyle='#0B1730';x.lineWidth=3;x.strokeText(p.nome,q.x+12,q.y-6);x.fillStyle='#fff';x.fillText(p.nome,q.x+12,q.y-6);}}
 function render(){if(!el.isConnected||$('#sheet').classList.contains('hidden'))return;hit=[];x.fillStyle='#0B2545';x.fillRect(0,0,w,h);const top=mapaTela(cam,{x:0,y:0});x.imageSmoothingEnabled=false;x.drawImage(staticCv,top.x,top.y,WORLD_W*cam.escala,WORLD_H*cam.escala);
  const poi=jogo.pontosGuia().filter(p=>p.tipo!=='onibus');
  if(!bus||cam.zoom>=2){for(const p of poi)marker(p,'#E0E8ED',p.emoji,cam.zoom>=3||selected?.id===p.id);for(const l of [...LANDMARKS,...AREAS_INFO]){if(poi.some(p=>Math.hypot(p.x-(l.x+l.w/2)*TS,p.y-(l.y+l.h/2)*TS)<18))continue;marker({id:'local-'+l.id,nome:l.nome,label:l.praia?'Praia':'Ponto de referência',x:(l.x+l.w/2)*TS,y:(l.y+l.h/2)*TS},'#C6D9DB',l.praia?'🏖️':'📍',cam.zoom>=4||selected?.id==='local-'+l.id);}}
  for(const p of paradas)marker(p,selected?.id===p.id?'#FFB86B':origin?.id===p.id?'#FFD166':'#55A9FF','🚌',cam.zoom>=2.5||selected?.id===p.id);
  for(const b of BAIRROS.filter(b=>b.id!=='outros'&&b.lx!=null)){const q=mapaTela(cam,{x:b.lx*TS,y:b.ly*TS});if(q.x<0||q.y<0||q.x>w||q.y>h)continue;x.font='12px sans-serif';x.strokeStyle='#0B1730';x.lineWidth=3;x.strokeText(b.nome,q.x,q.y);x.fillStyle='#fff';x.fillText(b.nome,q.x,q.y);}
  const live=multiplayer.mapaOnline();if(!bus)for(const p of live.players)point(p,'#64E9D3',6,cam.zoom>=2||selected?.id===p.id?p.nome:null);
  // dots remain selectable at overview zoom
  if(!bus)for(const p of live.players){const q=mapaTela(cam,p);if(!hit.some(z=>z.p.id===p.id)&&q.x>=0&&q.y>=0&&q.x<=w&&q.y<=h)hit.push({p,q});}
  if(!bus&&jogo.alvo){x.save();x.strokeStyle='#FFD166';x.lineWidth=2;x.setLineDash([4,4]);x.beginPath();const start=mapaTela(cam,jogo.p);x.moveTo(start.x,start.y);for(const p of [jogo.alvo,...jogo.rota]){const q=mapaTela(cam,p);x.lineTo(q.x,q.y);}x.stroke();x.restore();}
  if(!bus)point(destinationNow(),'#FFD166',6);if(!jogo.dentro&&!jogo.ilha)point(jogo.p,'#fff',7,'Você');if(selected)point(selected,'#FFB86B',8);
  const info=$('#mapInfo'),action=$('#mapRoute');if(bus){const near=podeEmbarcar(origin,jogo.p);info.textContent=(origin?'Embarque: '+origin.nome+(near?' · você está no ponto':' · '+Math.ceil(origin.dist/TS)+' blocos'):'Sem parada disponível')+(selected?' | Desembarque: '+selected.nome:' | Selecione uma parada')+' · '+Math.round(cam.zoom*100)+'%';action.disabled=!origin||!selected||selected.id===origin.id||!!jogo.dentro||!!jogo.ilha;action.textContent=near?'🚌 Embarcar para '+(selected?.nome||'...'):'🧭 Ir ao ponto de embarque';}else{info.textContent=(selected?'Selecionado: '+(selected.nome||'ponto do mapa')+(selected.label?' · '+selected.label:'')+' · ':'')+Math.round(cam.zoom*100)+'% · '+live.players.length+' jogadores no mapa · '+(live.global?'cidade inteira (áreas públicas)':'jogadores próximos');action.disabled=!selected||!!jogo.dentro||!!jogo.ilha;action.textContent=selected?.tipo==='onibus'?'🧭 Ir ao ponto de ônibus':'🧭 Traçar rota até o ponto';}
 }
 function select(p){const q=hit.filter(z=>z.p.id&&(!bus||z.p.tipo==='onibus')).sort((a,b)=>Math.hypot(a.q.x-p.x,a.q.y-p.y)-Math.hypot(b.q.x-p.x,b.q.y-p.y))[0];if(q&&Math.hypot(q.q.x-p.x,q.q.y-p.y)<20){selected={...q.p};if(bus)destinoOnibus=selected.id;}else if(!bus){const m=mapaMundo(cam,p);if(m.x<0||m.y<0||m.x>=WORLD_W||m.y>=WORLD_H)return;selected=m;}render();}
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);const p=loc(e);pointers.set(e.pointerId,p);if(pointers.size===1){down=p;dragged=false;}else{dragged=true;down=null;}};
 el.onpointermove=e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),p=loc(e);if(pointers.size===2){const q=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1],d0=Math.hypot(old.x-q.x,old.y-q.y),d1=Math.hypot(p.x-q.x,p.y-q.y);if(d0>5&&d1>5){cam=zoomMapa(cam,cam.zoom*d1/d0,{x:(old.x+q.x)/2,y:(old.y+q.y)/2});cam=moverMapa(cam,(p.x-old.x)/2,(p.y-old.y)/2);}dragged=true;}else if(down){if(Math.hypot(p.x-down.x,p.y-down.y)>7)dragged=true;if(dragged)cam=moverMapa(cam,p.x-old.x,p.y-old.y);}pointers.set(e.pointerId,p);render();};
 el.onpointerup=e=>{const p=loc(e);pointers.delete(e.pointerId);if(!dragged&&down)select(p);if(!pointers.size)down=null;};el.onpointercancel=e=>{pointers.delete(e.pointerId);down=null;dragged=true;};el.onlostpointercapture=e=>pointers.delete(e.pointerId);
 el.onwheel=e=>{e.preventDefault();cam=zoomMapa(cam,cam.zoom*(e.deltaY<0?1.25:.8),loc(e));render();};
 $('#mapPlus').onclick=()=>{cam=zoomMapa(cam,cam.zoom*1.5);render();};$('#mapMinus').onclick=()=>{cam=zoomMapa(cam,cam.zoom/1.5);render();};$('#mapMe').onclick=()=>{cam=cameraMapa(w,h,WORLD_W,WORLD_H,3,jogo.p.x,jogo.p.y);render();};$('#mapAll').onclick=()=>{cam=cameraMapa(w,h,WORLD_W,WORLD_H);render();};$('#mapRoute').onclick=()=>{if(!selected)return;if(!bus){navigateTo(selected,selected.nome||'ponto do mapa');if(jogo.alvoFixo&&jogo.pontosGuia().some(p=>p.id===selected.id))jogo.alvoFixo.ponto=selected.id;return;}if(!origin||selected.id===origin.id)return;if(!podeEmbarcar(origin,jogo.p)){if(jogo.p.modo!=='pe')return toast('Desça do veículo antes de embarcar.');destinoOnibus=selected.id;routeToBus(origin);return;}if(!jogo.viajarOnibus(origin.id,selected.id))return toast('Não foi possível embarcar. Aproxime-se do ponto.');destinoOnibus=null;closeSheet();jogo.som('motor');jogoUI._arrival=null;toast('🚌 Chegou: '+selected.nome);};
 $('#mapSearch').onclick=()=>{if(!bus)return openPointList();openSheet('<h2>🔎 Buscar parada</h2><input id="poiSearch" type="search" placeholder="Nome do bairro ou ponto"><div id="poiResults"></div><button class="btn wide" id="busBack">Voltar ao mapa</button>','point');const show=()=>{const e=$('#poiResults');e.innerHTML=filtrarPontos(paradas.map(p=>({...p,label:p.bairro})),$('#poiSearch').value).map(p=>`<button class="activity" data-stop="${esc(p.id)}"><span>🚌</span><div><b>${esc(p.nome)}</b><small>${esc(p.bairro)}</small></div></button>`).join('')||'<p>Nenhuma parada encontrada.</p>';e.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>{destinoOnibus=b.dataset.stop;openWorldMap(true);});};$('#poiSearch').oninput=show;$('#busBack').onclick=openViajar;show();};$('#mapUrban').onclick=openUrban;$('#mapBus').onclick=()=>bus?openWorldMap(false):openViajar();$('#mapActivities').onclick=openAdventure;
 let busy=false;async function refresh(){if(!el.isConnected||$('#sheet').classList.contains('hidden')){clearInterval(timer);return;}if(!busy){busy=true;try{await multiplayer.atualizarMapa();}finally{busy=false;}}if(el.isConnected&&!$('#sheet').classList.contains('hidden'))render();}
 const timer=setInterval(refresh,4000);render();refresh();
}
function openUrban(){
 const list=world.equipamentos||[];
 openSheet(`<h2>🏙️ Infraestrutura urbana</h2><p class="hint">Explore as novas praças, jardins e equipamentos. Pontos de ônibus permitem embarcar e escolher uma parada no mapa.</p>${list.map((e,i)=>`<button class="activity" data-urban="${i}"><span>${({praca:'⛲',jardim:'🌳',bike:'🚲',feira:'🏪',onibus:'🚌'})[e.tipo]}</span><div><b>${esc(e.nome)}</b><small>Traçar rota</small></div><strong>›</strong></button>`).join('')}<button class="btn wide" id="urbanMap">🗺️ Voltar ao mapa</button>`,'urban');
 body.querySelectorAll('[data-urban]').forEach(b=>b.onclick=()=>{const e=list[+b.dataset.urban];navigateTo({x:(e.x+.5)*TS,y:(e.y+.5)*TS},e.nome);});$('#urbanMap').onclick=openWorldMap;
}
let starterPos=null,starterDistance=0,starterCache=null;
function starterState(){if(starterCache)return starterCache;try{starterCache=JSON.parse(localStorage.getItem('gp_primeiros_passos')||'{}')||{};}catch{starterCache={};}return starterCache;}
function markStarter(k){const s=starterState();if(s[k]||s.skip)return;s[k]=true;localStorage.setItem('gp_primeiros_passos',JSON.stringify(s));multiplayer.scheduleSave();}
function starterStep(){return etapaInicial(starterState(),{temCasa:!!jogo.morador?.home,profissao:!!jogo.carreira.atual,trabalhou:jogo.carreira.turnosHoje()>0||Object.values(jogo.carreira.d.xp||{}).some(v=>v>0)});}
function trackStarter(){if(!jogo?.p||jogo.dentro||jogo.ilha||!starterState().ativo||starterState().moveu||starterState().skip){starterPos=null;return;}const pos={x:jogo.p.x,y:jogo.p.y};if(starterPos){const d=Math.hypot(pos.x-starterPos.x,pos.y-starterPos.y);if(d<8)starterDistance+=d;}starterPos=pos;if(starterDistance>=16){markStarter('moveu');toast('✅ Movimento aprendido! Toque em Próximo passo.');}}
function openFirstPlay() {
  if (localStorage.getItem('gp_primeira_orla')) return openStarter();
  openSheet('<h2>Primeira tarde na Praia do Morro</h2><p>Use o joystick ou toque no chão para chegar à areia. Escolha o que quer experimentar.</p><button class="btn primary wide" id="firstPizza">🍕 Fazer uma pizza</button><button class="btn wide" id="firstFish">🎣 A primeira fisgada</button><button class="btn wide" id="firstRally">🏓 O rally de três bolas</button><button class="btn wide" id="starterLater">Explorar livremente</button>', 'firstPlay');
  $('#firstPizza').onclick = irParaMozer;
  $('#firstFish').onclick = () => beginFirstPlay('pescar');
  $('#firstRally').onclick = () => beginFirstPlay('fresco');
  $('#starterLater').onclick = closeSheet;
}
function beginFirstPlay(type) {
  jogo.introActivity = type;
  closeSheet();
  const action = jogo.acoesPerto().find(a => a.tipo === type);
  if (action) return interagir(null, chaveAcao(action));
  const name = type === 'pescar' ? 'Primeira fisgada' : 'Rally de três bolas';
  navigateTo(jogo.beira(type === 'pescar'), name);
  toast('Arraste o joystick para andar. Toque na ação quando chegar à areia.');
}
function openStarter(){
 markStarter('ativo');const step=starterStep(),names=[['movimento','🕹️','Aprenda a andar','Use o joystick ou toque no chão. Ande um pouco para concluir.'],['casa','🏠','Conheça sua casa','Siga a rota e entre na sua casa.'],['profissao','💼','Escolha uma profissão','Escolha a carreira que combina com você.'],['turno','🪙','Faça seu primeiro turno','Vá ao trabalho e complete a atividade.'],['meta','🎯','Escolha uma conquista','Escolha um bem e acompanhe o progresso.']];
 if(step==='livre')return openProgressGuide();
 const k=names.findIndex(x=>x[0]===step),x=names[k];
 openSheet(`<h2>🎮 Primeiros passos</h2><p class="hint">Guia opcional. Aprenda jogando, sem gastar moedas extras.</p><div class="guideNext"><small>ETAPA ${k+1} DE 5</small><h3>${x[1]} ${x[2]}</h3><p>${x[3]}</p><button class="btn primary wide" id="starterGo">▶ Começar</button></div><button class="btn wide" id="starterLater">Jogar livremente</button>`,'progressguide');
 $('#starterGo').onclick=()=>{if(step==='movimento'){closeSheet();toast('🕹️ Arraste o joystick ou toque no chão.');}else if(step==='casa')openPoint('casa');else if(step==='profissao')openAgencia();else if(step==='turno')openPoint('trabalho');else{if(!progressContext().list.length){markStarter('meta');return openProgressGuide();}openGoalChooser();}};
 $('#starterLater').onclick=()=>{markStarter('skip');closeSheet();};
}
function showShiftResult(tr,pg,res){
 if(!jogando())return;const stars=Math.max(0,Math.min(3,Math.floor(res.estrelas||0)));openSheet(`<h2>💼 Turno concluído</h2><div class="guideNext"><h3>${tr.emoji} ${esc(tr.nome)}</h3><p>${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)} · ${Math.round(res.pontos||0)} pontos</p><p>🪙 +${pg.moedas} moedas · ⭐ +${pg.xp} XP</p><small>${pg.extra?'Rendimento reduzido por repetição.':'Turno dentro da faixa integral.'}</small></div><button class="btn primary wide" id="shiftNext">⭐ Ver minha evolução</button><button class="btn wide" id="shiftClose">Continuar na cidade</button>`,'shiftresult');$('#shiftNext').onclick=()=>openProgressGuide();$('#shiftClose').onclick=closeSheet;
}
function progressContext(){
 const c=jogo.carreira, list=metas(PATRIMONIO,jogo.patrimonio(),prog.nivel,prog.moedas,!!jogo.morador?.home),meta=list.find(x=>x.id===localStorage.getItem('gp_meta_bem'))||list[0],q=QID[jogo.quests.d.rastreada],st=q&&jogo.quests.d.ativas[q.id],step=q&&jogo.quests.passoAtual(q.id),ms=jogo.missoes(),daily=ms.find(m=>m.id===jogo.dia.foco&&!m.ok),pending=ms.find(m=>!m.ok),turnos=c.turnosHoje(),tr=TRABALHOS[c.atual];
 const choice=recomendar({manual:!!jogo.alvoFixo,historia:!!st,diaria:!!daily,pronta:meta&&!meta.falta&&!meta.nivelFalta,profissao:!!tr,turnos,pendente:!!pending,meta:!!meta,venda:jogo.eco.lista().some(x=>x.t!=='semente')});
 const options={manual:[jogo.alvoFixo?.label||'Continue até o destino','Siga a rota marcada','Continuar rota'],historia:[step?.txt||'Entregue a história',step&&step.meta>1?st.n+'/'+step.meta+' concluídos':'História em andamento','Continuar história'],diaria:[daily?.txt||'Missão de hoje',daily?daily.n+'/'+daily.meta+' concluídos':'','Continuar missão'],pendente:[pending?.txt||'Complete uma missão',pending?pending.n+'/'+pending.meta+' · 30 moedas + 60 XP':'','Seguir missão'],comprar:['Conquiste '+(meta?.nome||'seu bem'),'Saldo e nível suficientes','Abrir patrimônio'],profissao:['Escolha sua profissão','Ganhe moedas e XP trabalhando','Ver profissões'],trabalho:[tr?'Trabalhe como '+tr.nome:'Faça um turno',tr?'Salário base: '+tr.salario+' moedas · '+Math.min(turnos,4)+'/4 turnos integrais':'Ganhe moedas e XP','Ir ao trabalho'],mercado:['Venda o que coletou','Transforme itens em moedas','Ir ao mercado'],ganhar:['Ganhe moedas e XP',meta?'Faltam '+meta.falta.toLocaleString('pt-BR')+' moedas para '+meta.nome:'Escolha uma atividade','Como ganhar moedas'],explorar:['Explore a cidade','Descubra histórias e recordes','Ver atividades']};
 const [title,short,button]=options[choice];return {choice,title,short,button,meta,list,q,st,step,daily,pending,tr,turnos,ms};
}
function guideRoute(t,label){if(!t){toast('Destino indisponível agora. Escolha outra atividade.');return;}navigateTo(t,label);}
function doGuide(g){
 switch(g.choice){
 case 'manual':return jogo.alvoFixo?.campo?openFieldRoutes():guideRoute(jogo.alvoFixo,g.title);
 case 'historia':{const t=jogo.alvoMissao();return t?guideRoute(t,g.title):openQuests();}
 case 'diaria':case 'pendente':{const m=g.daily||g.pending;if(!m)return openMissoes();jogo.alvoFixo=null;if(jogo.quests.d.rastreada)jogo.quests.rastrear(jogo.quests.d.rastreada);jogo.dia.foco=m.id;jogo.salvarDia();const t=jogo.alvoMissao();return t?guideRoute(t,m.txt):openMissoes();}
 case 'profissao':return openAgencia();
 case 'trabalho':return openPoint('trabalho');
 case 'comprar':return openPatrimonio();
 case 'mercado':return openPoint('mercado');
 case 'ganhar':return openIncomeGuide();
 default:return openAdventure();
 }
}
function openIncomeGuide(){
 const tr=TRABALHOS[jogo.carreira.atual],lg=jogo.eco.lg,items=[['💼','Trabalhar',tr?'Salário base de '+tr.salario+' moedas por turno.':'Escolha uma profissão.',()=>tr?guideRoute(jogo.localTrabalho(),tr.lugar):openAgencia()],['🎣','Pescar e vender','Pesque na praia, depois venda no mercado.',()=>guideRoute(jogo.beira(true),'Pesca na praia')],['🐟','Vender itens','Transforme os itens da mochila em moedas.',()=>guideRoute(lg.mercado,'Mercado do Peixe')],['🏓','Minijogos','Ganhe XP e moedas; varie as atividades.',openAdventure],['🌱','Agricultura','Compre sementes, plante, regue e colha.',()=>guideRoute(lg.lavoura,'Casa da Lavoura')],['📜','Histórias e missões','Receba recompensas ao concluir objetivos.',openQuests]];
 openSheet(`<h2>🪙 Como ganhar dinheiro</h2><p class="hint">Seu saldo: ${prog.moedas.toLocaleString('pt-BR')} moedas. Varie as atividades para aproveitar os melhores rendimentos.</p>${items.map(([ic,n,d],i)=>`<button class="activity" data-income="${i}"><span>${ic}</span><div><b>${n}</b><small>${esc(d)}</small></div><strong>›</strong></button>`).join('')}<button class="btn wide" id="incomeBack">⭐ Minha evolução</button>`,'progressguide');body.querySelectorAll('[data-income]').forEach(b=>b.onclick=()=>items[+b.dataset.income][3]());$('#incomeBack').onclick=()=>openProgressGuide();
}
function openProgressGuide(first=false){
 if(!jogo?.p)return;const g=progressContext(),fx=prog.faixa(),m=g.meta,p=jogo.patrimonio(),done=g.ms.filter(x=>x.ok).length;
 const milestones=[['💼','Ter uma profissão',!!g.tr],['🚲','Comprar bicicleta',p.veiculos.includes('bike')],['🏡','Reformar a casa',p.casa>=1],['🚙','Comprar carro',p.veiculos.includes('popular')],['⭐','Chegar ao nível 20',prog.nivel>=20]].filter((x,i)=>i!==2||jogo.morador?.home);
 openSheet(`<h2>${first?'🎮 Comece sua vida na cidade':'⭐ Minha evolução'}</h2><p class="hint">Trabalhe, explore e conquiste seus bens. Siga a sugestão ou escolha seu próprio caminho.</p><div class="guideStats"><div><small>Nível</small><b>⭐ ${fx.n}</b></div><div><small>Saldo</small><b>🪙 ${prog.moedas.toLocaleString('pt-BR')}</b></div><div><small>Missões hoje</small><b>${done}/${g.ms.length}</b></div></div><div class="guideXP"><div class="bar"><i style="width:${Math.max(0,Math.min(100,fx.de/fx.ate*100))}%"></i></div><small>Faltam ${Math.max(0,fx.ate-fx.de).toLocaleString('pt-BR')} XP para o nível ${fx.n+1}</small></div><div class="guideNext"><small>PRÓXIMO PASSO SUGERIDO</small><h3>${esc(g.title)}</h3><p>${esc(g.short)}</p><button class="btn primary wide" id="guideGo">▶ ${esc(g.button)}</button>${['manual','historia','diaria'].includes(g.choice)?'<button class="btn wide" id="guideClear">Parar de seguir objetivo</button>':''}</div>${m?`<div class="guideAsset"><small>META DE PATRIMÔNIO</small><h3>${m.emoji} ${esc(m.nome)}</h3><p>${prog.moedas.toLocaleString('pt-BR')} / ${m.preco.toLocaleString('pt-BR')} 🪙</p><div class="bar"><i style="width:${Math.min(100,prog.moedas/m.preco*100)}%"></i></div><p class="hint">${m.falta?'Faltam '+m.falta.toLocaleString('pt-BR')+' moedas':'Saldo suficiente'} · ${m.nivelFalta?'Libera no nível '+m.nivel:'Nível liberado'}</p><button class="btn wide" id="guideGoal">🎯 Escolher outra meta</button></div>`:''}${starterStep()!=='livre'?'<button class="btn wide" id="guideStarter">🎮 Primeiros passos</button>':''}<h3>Seu caminho</h3><div class="guideMilestones">${milestones.map(([ic,n,ok])=>`<div><span>${ok?'✅':ic}</span><b>${n}</b><small>${ok?'Concluído':'A conquistar'}</small></div>`).join('')}</div><div class="gameMenu guideLinks"><button id="guideIncome"><span>🪙</span><b>Ganhar moedas</b></button><button id="guideJobs"><span>💼</span><b>Profissões</b></button><button id="guideDaily"><span>🎯</span><b>Missões</b></button><button id="guideStories"><span>📜</span><b>Histórias</b></button><button id="guideAssets"><span>🏡</span><b>Patrimônio</b></button><button id="guideExplore"><span>🗺️</span><b>Explorar livremente</b></button></div>`,'progressguide');
 $('#guideGo').onclick=()=>doGuide(progressContext());$('#guideStarter')?.addEventListener('click',openStarter);$('#guideClear')?.addEventListener('click',()=>{jogo.alvoFixo=null;jogo.alvo=null;jogo.rota=[];if(jogo.quests.d.rastreada)jogo.quests.rastrear(jogo.quests.d.rastreada);jogo.dia.foco=null;jogo.salvarDia();openProgressGuide();});$('#guideGoal')?.addEventListener('click',openGoalChooser);$('#guideIncome').onclick=openIncomeGuide;$('#guideJobs').onclick=openAgencia;$('#guideDaily').onclick=()=>openMissoes();$('#guideStories').onclick=openQuests;$('#guideAssets').onclick=openPatrimonio;$('#guideExplore').onclick=openAdventure;
}
function openGoalChooser(){
 const list=progressContext().list;
 openSheet(`<h2>🎯 Escolha sua próxima conquista</h2><p class="hint">Escolher uma meta não gasta moedas.</p>${list.map(x=>`<button class="activity" data-goal="${x.id}"><span>${x.emoji}</span><div><b>${esc(x.nome)}</b><small>Nível ${x.nivel} · ${x.preco.toLocaleString('pt-BR')} moedas · faltam ${x.falta.toLocaleString('pt-BR')}</small></div><strong>›</strong></button>`).join('')||'<p>Todos os bens disponíveis foram conquistados.</p>'}<button class="btn wide" id="goalAuto">Escolher automaticamente</button>`,'progressguide');body.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>{localStorage.setItem('gp_meta_bem',b.dataset.goal);markStarter('meta');multiplayer.scheduleSave();openProgressGuide();});$('#goalAuto').onclick=()=>{localStorage.removeItem('gp_meta_bem');multiplayer.scheduleSave();openProgressGuide();};
}
function openAdventure(){
  if(!jogo?.p)return;
  const target=destinationNow(),q=QID[jogo.quests.d.rastreada],step=q&&jogo.quests.passoAtual(q.id),daily=jogo.missoes().find(m=>m.id===jogo.dia.foco&&!m.ok),lg=jogo.eco.lg;
  const activities=[['🎣','Pescar na praia','Capture peixes e venda no mercado',jogo.beira(true)],['🌊','Jet ski','Pilote livremente no mar · nível 8',jogo.spotsJogo?.jet],['🏄','Surfar','Supere seu recorde na Guaibura',jogo.spotsJogo?.surf],['🏓','Frescobol','Pratique na areia',jogo.beira(false)],['🌱','Horta comunitária','Plante e colha ingredientes',{x:lg.horta.x+lg.horta.w/2,y:lg.horta.y+lg.horta.h+4}],['🏛️','Museu do Radium','Descubra e doe artefatos',lg.museu],['💼','Agência do Trabalhador','Escolha uma profissão',jogo.agencia],['🚌','Explorar bairros','Conheça novos lugares',null]];
  openSheet(`<h2>🧭 O que vamos fazer?</h2>${target?`<div class="rkself"><b>${esc(step?.txt||q?.titulo||daily?.txt||'Destino marcado')}</b><button class="btn primary wide" id="goActive">🧭 Traçar rota até o objetivo</button></div>`:''}<div class="acts"><button id="advQuests">📜 Histórias</button><button id="advDaily">🎯 Missões de hoje</button></div><h3>Explore no seu ritmo</h3>${activities.map(([ic,n,d,a],i)=>`<button class="activity" data-activity="${i}"><span>${ic}</span><div><b>${n}</b><small>${d}</small></div><strong>›</strong></button>`).join('')}`,'adventure');
  $('#goActive')?.addEventListener('click',()=>navigateTo(target,'missão ativa'));$('#advQuests').onclick=openQuests;$('#advDaily').onclick=()=>openMissoes();
  body.querySelectorAll('[data-activity]').forEach(b=>b.onclick=()=>{const a=activities[+b.dataset.activity];if(!a[3]){if(jogo.dentro||jogo.ilha)return toast('Saia para a cidade primeiro.');return openViajar();}navigateTo(a[3],a[1]);});
}
function openFestival() {
  const state = jogo.festival;
  openSheet(`<h2>🎪 Festival da Orla</h2><p>Escolha uma atividade e ganhe um carimbo ao concluir. ${state.done.length}/${FESTIVAL.length} carimbos no seu caderno.</p>${FESTIVAL.map(task => {
    const done = state.done.includes(task.id), active = state.active === task.id;
    return `<button class="activity" data-festival="${task.id}" ${done || state.active && !active?'disabled':''}><span>${task.icon}</span><div><b>${task.name}</b><small>${done?'Concluída':active?state.count+'/'+task.goal+' · '+task.hint:task.hint}</small></div><strong>${done?'✓':'›'}</strong></button>`;
  }).join('')}${state.active?'<button class="btn wide" id="festivalCancel">Trocar atividade</button>':''}<button class="btn wide" id="festivalMeeting">⛲ Convidar à praça</button>`, 'festival');
  body.querySelectorAll('[data-festival]').forEach(b=>b.onclick=()=>{
    const id = b.dataset.festival;
    if (!state.active) jogo.saveFestival({ ...state, active: id, count: 0, carrying: false });
    const point = jogo.festivalTarget();
    if (point) navigateTo(point, point.label);
  });
  $('#festivalCancel')?.addEventListener('click',()=>{
    jogo.saveFestival({ ...jogo.festival, active: null, count: 0, carrying: false });
    jogo.stopRoute();
    openFestival();
  });
  $('#festivalMeeting').onclick=openMeetingPlace;
}
function openCityEvents(){
  const e=city.eleicao, items=[
    ['🏓','Desafio da orla','Seu melhor frescobol: '+(jogo.frescoBest||0)+' pontos',jogo.beira(false)],
    ['🏄','Desafio de surf','Seu recorde: '+(jogo.recordes.surf||0)+' pontos',jogo.spotsJogo?.surf],
    ['🏁','Corrida da orla','Seu tempo: '+(jogo.recordes.corrida?(jogo.recordes.corrida/1000).toFixed(1)+' s':'ainda não registrado'),jogo.spotsJogo?.corrida],
    ['🦀','Exploração da Areia Preta','Seu recorde: '+(jogo.recordes.carang||0)+' pontos',jogo.spotsJogo?.carang],
    ['🌦️','Clima da cidade','Agora: '+weatherNow()+' (clima simulado)',null],
    ['🏛️','Vida pública',e?(e.aberta?'Eleição em andamento':'Resultado da eleição'):'Acompanhe as decisões da cidade',null]
  ];
  openSheet(`<h2>📅 Agenda da cidade</h2><button class="btn primary wide" id="eventFestival">🎪 Festival da Orla</button><p class="hint">Atividades abertas para jogar quando quiser. Seus resultados são reais; não há prazo nem perda de progresso.</p>${items.map(([ic,n,d,a],i)=>`<button class="activity" data-event="${i}"><span>${ic}</span><div><b>${n}</b><small>${esc(d)}</small></div><strong>›</strong></button>`).join('')}<button class="btn primary wide" id="eventNatal">🎄 Vila Natalina · 10/12</button><button class="btn wide" id="eventNews">📰 Notícias e episódios</button>`,'events');
  body.querySelectorAll('[data-event]').forEach(b=>b.onclick=()=>{const a=items[+b.dataset.event];if(a[3])navigateTo(a[3],a[1]);else if(a[0]==='🌦️')toast('🌦️ Clima virtual: '+weatherNow());else if(e)openEleicao();else openJornal();});
  $('#eventFestival').onclick=openFestival; $('#eventNews').onclick=openJornal;$('#eventNatal').onclick=openNatal;
}
function openShareAchievement(){
 const p=jogo.patrimonio(),items=[['⭐','Nível '+prog.nivel,'Minha evolução'],...Object.entries(PATRIMONIO).filter(([id,x])=>x.base===null?p.veiculos.includes(id):p.casa>x.base).map(([id,x])=>[x.emoji,x.nome,'Patrimônio conquistado'])];
 if(jogo.carreira.atual)items.push([TRABALHOS[jogo.carreira.atual].emoji,jogo.carreira.cargo(),'Minha carreira']);
 if(jogo.frescoBest>0)items.push(['🏓',jogo.frescoBest+' pontos','Meu recorde de frescobol']);
 openSheet(`<h2>📸 Compartilhar conquista</h2><p class="hint">Imagem vertical para Stories, sem nome de conta, @ pessoal, saldo ou localização da casa.</p>${items.map(([ic,n,d],i)=>`<button class="activity" data-ach="${i}"><span>${ic}</span><div><b>${esc(n)}</b><small>${esc(d)}</small></div><strong>›</strong></button>`).join('')}<button class="btn wide" id="shareBack">Voltar</button>`,'achievements');
 body.querySelectorAll('[data-ach]').forEach(b=>b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{const [ic,n,d]=items[+b.dataset.ach],blob=await gerarConquista(ic,n,d,prog.nivel);if(!blob)throw Error('imagem');const f=new File([blob],'guarapari-conquista.png',{type:'image/png'});if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});}else{const u=URL.createObjectURL(blob),el=document.createElement('a');el.href=u;el.download=f.name;el.click();setTimeout(()=>URL.revokeObjectURL(u),30000);toast('Imagem pronta!');}}catch(e){if(e.name!=='AbortError')toast('Não foi possível compartilhar. Tente novamente.');}finally{b.disabled=false;}});$('#shareBack').onclick=openAchievements;
}
async function openTreasureHall(){
 openSheet('<h2>💰 Hall do tesouro de 1677</h2><p class="hint">Registro de descobertas. A ordem histórica anterior ao registro não pode ser confirmada automaticamente.</p><div id="treasureHall"><p>Consultando a cidade…</p></div><button class="btn wide" id="treasureBack">🏆 Voltar ao ranking</button>','treasurehall');$('#treasureBack').onclick=()=>openRanking();const el=$('#treasureHall');
 try{if(jogo?.tesouro)await multiplayer.save(true);const data=await multiplayer.request('/api/conquistas/tesouro');if($('#treasureHall')!==el)return;const me=data.voce;el.innerHTML=`<div class="guideAsset"><h3>🧰 ${Number(data.total)||0} descobridores registrados</h3><p>${Number(data.legado)||0} conquistas anteriores ao registro.</p><p class="hint">A primeira pessoa a descobrir o tesouro ainda depende de confirmação histórica. Não usamos o último salvamento como prova.</p></div>${me?`<div class="guideNext"><h3>✅ Sua descoberta foi registrada</h3><p>${me.observado?'Registro no servidor: '+esc(new Date(me.observado).toLocaleString('pt-BR')):'Conquista anterior ao registro, sem horário original.'}</p><p>Você pode autorizar ou retirar a autorização para divulgar seu @ e sua conquista no perfil Guarapari Pixel. Isso não altera sua recompensa.</p><button class="btn wide" id="treasureConsent">${me.compartilhavel?'Retirar autorização':'Autorizar divulgação'}</button></div>`:jogo?.tesouro?'<p>Conquista no aparelho; aguarde o salvamento para confirmar.</p>':'<p>Você ainda não tem uma descoberta registrada.</p>'}`;$('#treasureConsent')?.addEventListener('click',async()=>{try{await multiplayer.request('/api/conquistas/tesouro/autorizar',{method:'POST',body:JSON.stringify({autorizar:!me.compartilhavel})});openTreasureHall();}catch{toast('Não foi possível atualizar a autorização.');}});}catch{if($('#treasureHall')===el)el.innerHTML='<p>O registro de conquistas ainda não está disponível no servidor. Seu progresso permanece salvo.</p>';}
}
function openAchievements(){
  const beaches=AREAS_INFO.filter(a=>a.praia), cards=[['⭐','Nível 20',prog.nivel,20],['🐚','Colecionador de conchas',jogo.conchasPegas.size,N_CONCHAS],['📜','Histórias da cidade',jogo.quests.d.feitas.length,QUESTS.length],['📒','Conhecer 25 moradores',jogo.album.size,25],['🏓','Mestre do frescobol',jogo.frescoBest||0,30],['💼','Profissional sênior',jogo.carreira.atual?jogo.carreira.nivel():0,5]];
  openSheet(`<h2>🏅 Conquistas e passaporte</h2><p class="hint">Seus marcos permanentes. Explore e jogue quando quiser.</p>${cards.map(([ic,n,v,max])=>`<div class="achievement"><b>${v>=max?'✅':ic} ${n}</b><small>${Math.min(v,max)}/${max}</small><div class="bar"><i style="width:${Math.min(100,v/max*100)}%"></i></div></div>`).join('')}<h3>🏖️ Passaporte de praias</h3><div class="fund">${beaches.map(a=>`<span class="tag ${jogo.praias.has(a.id)?'on':''}">${jogo.praias.has(a.id)?'✓':'○'} ${esc(a.nome)}</span>`).join('')}</div><button class="btn wide" id="achTreasure">💰 Hall do tesouro</button><button class="btn primary wide" id="achShare">📸 Compartilhar conquista</button><button class="btn wide" id="achMap">🗺️ Abrir mapa</button>`,'achievements');
  $('#achMap').onclick=openWorldMap;$('#achShare').onclick=openShareAchievement;$('#achTreasure').onclick=openTreasureHall;
}
function openNatal(){
 const s=natalStatus(),v=world.social?.vila,n=jogo.natalItens().length;
 openSheet(`<h2>🎄 Natal em Guarapari</h2><p class="big">${s==='obras'?'10 de dezembro':s==='aberta'?n+'/6 presentes':'Temporada encerrada'}<small>${s==='obras'?'Inauguração da Vila Natalina':s==='aberta'?'Coleção de Natal 2026':'Obrigado por participar!'}</small></p><p>${s==='obras'?'A partir de 10/12, explore a vila decorada e encontre seis presentes colecionáveis.':s==='aberta'?'Procure os presentes na vila, perto das barracas e da árvore. Toque no botão de interação para colecionar.':'O evento terminou em 06/01. Sua coleção continua registrada.'}</p>${s==='aberta'?`<p>🎁 Pela cidade: <b>${jogo.natalCidade().length}/10</b> presentes escondidos. Procure perto do Radium, da igreja, da Câmara, do posto, do pet shop, da árvore gigante da Praia do Morro e nas praias.</p>`:''}<p class="hint">A coleção da vila é cosmética. Os presentes da cidade rendem XP e moedas.</p><button class="btn primary wide" id="natalGo">🧭 Ir à Vila Natalina</button>`,'events');
 $('#natalGo').onclick=()=>navigateTo(v?.entrada,'Vila Natalina');
}
function openColecoes(){
 const p=jogo.patrimonio(),items=[['🐚','Conchas','Exploração',jogo.conchasPegas.size,N_CONCHAS],['📒','Álbum de moradores','Social',jogo.album.size,city.moradores.length],['🎁','Natal 2026','Sazonal',jogo.natalItens().length,6],['🧭','Passaporte','Exploração',Object.values(jogo.tourData().done).reduce((n,a)=>n+a.length,0),16],['🚗','Garagem','Patrimônio',p.veiculos.length,GARAGE_IDS.length],['🏠','Casa','Patrimônio',p.casa,3]];
 openSheet(`<h2>🏅 Coleções da cidade</h2><p class="hint">Acompanhe suas conquistas.</p>${items.map(([ic,name,rare,got,max])=>`<div class="activity"><span>${ic}</span><div style="flex:1;min-width:0"><b>${name}</b><small>${rare} · ${got}/${max}</small><div style="height:5px;background:#294257;border-radius:4px;margin-top:5px"><div style="width:${Math.min(100,Math.max(0,got/Math.max(1,max)*100))}%;height:100%;background:#FFD166;border-radius:4px"></div></div></div></div>`).join('')}<button class="btn primary wide" id="collectionsTours">🧭 Passaporte da cidade</button><button class="btn wide" id="collectionsNatal">🎄 Natal em Guarapari</button><button class="btn wide" id="collectionsAchievements">🏆 Conquistas</button>`,'collections');
 $('#collectionsTours').onclick=openTours;$('#collectionsNatal').onclick=openNatal;$('#collectionsAchievements').onclick=openAchievements;
}
function openTours(){
 const d=jogo.tourData(),points=jogo.pontosGuia(),q=jogo.tourNext();
 openSheet(`<h2>🧭 Passaporte de Guarapari</h2><p class="hint">Quatro circuitos permanentes. Visite os locais na ordem e registre os carimbos pessoalmente. Sem prazo, sem pagamento.</p>${Object.entries(TOURS).map(([id,t])=>{const count=d.done[id].length,active=d.active===id;return `<div class="gp37-tour"><b>${t.icon} ${esc(t.name)}</b><p>${esc(t.desc)}</p><div class="bar"><i style="width:${count/t.stops.length*100}%"></i></div><small>${count}/${t.stops.length} carimbos</small>${active?tourPoints(id,points).map(p=>`<p>${d.done[id].includes(p.id)?'✅':'○'} ${esc(p.nome)}</p>`).join(''):''}<button class="btn wide" data-tour="${id}" ${count===t.stops.length?'disabled':''}>${count===t.stops.length?'🏅 Concluído':active?'Em andamento':'Selecionar circuito'}</button></div>`;}).join('')}${q?`<button class="btn primary wide" id="tourGo">🧭 Ir a ${esc(q.nome)}</button><button class="btn wide" id="tourStamp">📍 Registrar visita</button>`:''}`,'adventure');
 body.querySelectorAll('[data-tour]').forEach(b=>b.onclick=()=>{jogo.selectTour(b.dataset.tour);openTours();});$('#tourGo')?.addEventListener('click',()=>navigateTo(q,q.nome));$('#tourStamp')?.addEventListener('click',()=>{if(jogo.stampTour()){toast('📍 Carimbo registrado!');openTours();}else toast('Chegue a pé ao local indicado e conclua a ocorrência ativa, se houver.');});
}
function openCityDiary(){
 if(!jogando())return;const d=jogo.journal(),n=d.today.length;
 const routes={
  explore:openTours,social:()=>openBusca(),home:openMyHome,leisure:openAdventure,photo:()=>{closeSheet();tirarFoto();}
 };
 openSheet(`<h2>🌟 Diário da cidade</h2><div class="gp43-journal"><span>SEU DIA EM GUARAPARI</span><b>${n}/5</b><div class="gp43-meter"><i style="width:${n*20}%"></i></div><small>${n===5?'Dia completo!':'Explore no seu ritmo, sem perder progresso.'}</small></div><div class="gp43-stats"><div><b>${d.streak}</b><small>Dias seguidos</small></div><div><b>${d.days}</b><small>Dias ativos</small></div><div><b>${d.complete}</b><small>Dias completos</small></div></div><h3>Últimos 7 dias</h3><div class="gp44-week">${d.week.map(x=>`<div><small>${x.day.slice(8)}/${x.day.slice(5,7)}</small><i class="${x.count===5?'full':''}" style="--day-fill:${x.count*20}%" title="${x.count}/5 atividades"></i><b>${x.count}/5</b></div>`).join('')}</div><h3>Experiências de hoje</h3>${DAILY_ACTIVITIES.map(a=>`<button class="activity" data-diary="${a.id}"><span>${d.today.includes(a.id)?'✅':a.icon}</span><div><b>${a.name}</b><small>${a.desc}</small></div><strong>›</strong></button>`).join('')}<p class="hint">Seu diário privado registra os últimos 30 dias. Não altera moedas, XP nem ranking.</p><button class="btn wide" id="diaryBack">← Menu</button>`,'diary');
 body.querySelectorAll('[data-diary]').forEach(b=>b.onclick=()=>routes[b.dataset.diary]?.());$('#diaryBack').onclick=openGameMenu;
}
function shareMeetingHome(m){
 const url=meetingLink(location.href,'casa',m?.u);if(!url||!m?.home)return toast('Esta casa ainda não está disponível.');
 return share('Vamos nos encontrar na casa de @'+m.u+' no Guarapari Pixel!',url);
}
function goMeetingHome(m){
 if(!jogando()||!m?.home)return toast('Entre no jogo para visitar a casa.');
 if(jogo.dentro?.dono?.u===m.u)return openHomeVisitors();
 if(jogo.dentro||jogo.ilha||jogo.corrida)return toast('Saia para a cidade antes de visitar.');
 const lot=jogo.portaPerto(8);if(jogo.p.modo==='pe'&&lot?.moradores?.some(q=>q.u===m.u)){closeSheet();jogo.entrarCasa(lot,m);return;}
 navigateTo({x:m.home.x*TS+8,y:m.home.y*TS+15},'casa de @'+m.u);
}
function openHomeInvitation(u){
 const m=byU.get(u);if(!m?.home)return toast('Esta residência não está disponível no mapa.');
 openSheet(`<h2>🏠 Encontro na casa de @${esc(m.u)}</h2><div class="gp43-journal"><span>CONVITE PARA ENCONTRO</span><b style="font-size:23px">${esc(m.n)}</b><small>${esc(BAIRRO[m.b]?.nome||'Guarapari')}</small></div><p>Chegue até a porta e entre na residência. O convite não faz login em outra conta nem transporta automaticamente o personagem.</p><button class="btn primary wide" id="inviteGo">🧭 Ir até a casa</button><button class="btn wide" id="inviteShare">🔗 Compartilhar convite</button>`,'meeting');
 $('#inviteGo').onclick=()=>goMeetingHome(m);$('#inviteShare').onclick=()=>shareMeetingHome(m);
}
function openHomeVisitors(){
 const D=jogo?.dentro;if(!D?.dono?.u||D.posto||D.qg)return openMyHome();
 openSheet(`<h2>🏠 Casa de @${esc(D.dono.u)}</h2><div class="gp43-journal"><span>ENCONTRO NA RESIDÊNCIA</span><b id="homeCount">—</b><small id="homeStatus"></small></div><div id="homeGuests"></div><button class="btn primary wide" id="homeInvite">🔗 Convidar amigos</button><button class="btn wide" id="homeWave">👋 Acenar para todos</button><button class="btn wide" id="homeDance">🎵 Dançar</button><button class="btn wide" id="homeChat">💬 Chat da cidade</button><button class="btn wide" id="homeResume">Voltar à casa</button>`,'meeting');
 const list=$('#homeGuests'),refresh=()=>{if(!list.isConnected||sheet.classList.contains('hidden')||jogo.dentro!==D)return false;const peers=multiplayer.homeOccupants(D);$('#homeCount').textContent=String(peers.length+1);$('#homeStatus').textContent=multiplayer.homeSupported()?'Jogadores nesta casa, incluindo você':'Modo local · multiplayer aguarda atualização do servidor';list.innerHTML=peers.map(p=>`<div class="activity"><span>🟢</span><div><b>${esc(p.nome)}</b><small>${p.rest?'Descansando':p.moving?'Andando':'Na casa'}</small></div></div>`).join('')||'<p class="hint">Ainda não há outros visitantes online.</p>';return true;};
 refresh();const timer=setInterval(()=>{if(!refresh())clearInterval(timer);},1000);
 $('#homeInvite').onclick=()=>shareMeetingHome(D.dono);$('#homeWave').onclick=()=>{closeSheet();executarGesto('wave');};$('#homeDance').onclick=()=>{closeSheet();executarGesto('dance');};$('#homeChat').onclick=()=>{closeSheet();$('#gChat').click();};$('#homeResume').onclick=closeSheet;
}
function openMeetingPlace(){
 const p=world.social?.praca;if(!p)return toast('Praça indisponível neste mapa.');
 const near=multiplayer.mapaOnline().players.filter(q=>Math.hypot(q.x-p.cx,q.y-p.cy)<55);
 openSheet(`<h2>⛲ Praça do Encontro</h2><div class="gp43-journal"><span>O PONTO DE ENCONTRO DA CIDADE</span><b>${near.length}</b><small>Outros jogadores visíveis perto da praça</small></div><p>Encontre amigos, use os bancos, dance, acene e tire fotos juntos.</p><button class="btn primary wide" id="meetingGo">🧭 Ir para a praça</button><button class="btn wide" id="meetingShare">🔗 Convidar para a praça</button><button class="btn wide" id="meetingOnline">👥 Ver cidade online</button>`,'meeting');
 $('#meetingGo').onclick=()=>navigateTo(p.entrada,'Praça do Encontro');$('#meetingShare').onclick=()=>share('Vamos nos encontrar na Praça do Encontro do Guarapari Pixel!',meetingLink(location.href,'praca'));$('#meetingOnline').onclick=openOnline;
 multiplayer.atualizarMapa().catch(()=>{});
}
function openNavigationHub(){
 if(!jogando())return;
 const target=jogo.alvoFixo,active=!!jogo.alvo,points=jogo.pontosGuia(),saved=savedPlaces(),list=saved.map(id=>points.find(p=>p.id===id)).filter(Boolean),near=points.filter(p=>p.tipo!=='onibus').sort((a,b)=>Math.hypot(a.x-jogo.p.x,a.y-jogo.p.y)-Math.hypot(b.x-jogo.p.x,b.y-jogo.p.y)).slice(0,4);
 const distance=active?routeDistance(jogo.p,[jogo.alvo,...jogo.rota]):target?Math.hypot(target.x-jogo.p.x,target.y-jogo.p.y):0;
 openSheet(`<h2>🧭 Central de GPS</h2><div class="gp43-journal"><span>${target?'DESTINO MARCADO':'EXPLORE GUARAPARI'}</span><b style="font-size:22px">${esc(target?.label||'Escolha seu destino')}</b><small>${target?(active?'Rota ativa':'Destino marcado · rota pausada')+' · '+Math.ceil(distance/TS)+' blocos':'Viaje a pé ou use o ônibus gratuito.'}</small></div>${target?'<button class="btn primary wide" id="gpsResume">▶ Retomar rota</button><button class="btn wide" id="gpsStop">✕ Cancelar destino</button>':''}<h3>⭐ Locais favoritos</h3>${list.length?list.map(p=>`<div class="activity"><span>${p.emoji}</span><div><b>${esc(p.nome)}</b><small>${esc(p.label)}</small></div><button class="tag" data-gps-open="${esc(p.id)}">Ir</button><button class="tag" data-gps-del="${esc(p.id)}" aria-label="Remover favorito">×</button></div>`).join(''):'<p class="hint">Abra um local e toque em Salvar local para criar um atalho.</p>'}<h3>📍 Perto de você</h3>${near.map(p=>`<button class="activity" data-gps-open="${esc(p.id)}"><span>${p.emoji}</span><div><b>${esc(p.nome)}</b><small>${Math.ceil(Math.hypot(p.x-jogo.p.x,p.y-jogo.p.y)/TS)} blocos</small></div><strong>›</strong></button>`).join('')}<button class="btn wide" id="gpsMap">🗺️ Abrir mapa</button><button class="btn wide" id="gpsPlaces">🔎 Todos os locais</button><button class="btn wide" id="gpsBus">🚌 Ônibus gratuito</button>`,'gpshub');
 $('#gpsResume')?.addEventListener('click',()=>{if(jogo.dentro||jogo.ilha||jogo.corrida)return toast('Volte para a cidade.');closeSheet();if(!jogo.rotaAte(target.x,target.y))toast('Aproxime-se pelo joystick.');});
 $('#gpsStop')?.addEventListener('click',()=>{jogo.stopRoute();jogoUI.limparChegada();openNavigationHub();});
 body.querySelectorAll('[data-gps-open]').forEach(b=>b.onclick=()=>openPoint(b.dataset.gpsOpen));
 body.querySelectorAll('[data-gps-del]').forEach(b=>b.onclick=()=>{savePlace(b.dataset.gpsDel);openNavigationHub();});
 $('#gpsMap').onclick=openWorldMap;$('#gpsPlaces').onclick=openPointList;$('#gpsBus').onclick=openViajar;
}
function searchableActivities() {
  const points = jogo.pontosGuia();
  const named = [
    { id: 'pescar', icon: '🎣', label: 'Pesca na praia', terms: 'peixe pescar pescaria vara', pos: jogo.beira(true), tipo: 'pescar' },
    { id: 'pier', icon: '🎣', label: 'Pesca no Píer de Perocão', terms: 'peixe pescar pescaria barco', pos: jogo.pier?.ponta, tipo: 'pescar' },
    { id: 'fresco', icon: '🏓', label: 'Frescobol', terms: 'rally raquete praia esporte', pos: jogo.beira(false), tipo: 'fresco' },
    ...points.filter(p => ['surf','jet','carang','corrida','barco','gotham','mirante','museu','aero-solo','aero-cabine','aero-voo','aero-mirante'].includes(p.id)).map(p => ({ id: p.id, icon: p.emoji, label: p.nome, terms: p.tipo==='aviacao'?p.label+' aeroporto avião piloto comissário aeromoça avião pouso':p.label, pos: p, tipo: p.tipo, pointId: p.id }))
  ];
  return named.filter(a => a.pos).map(a => ({ ...a, distance: Math.ceil(Math.hypot(a.pos.x-jogo.p.x,a.pos.y-jogo.p.y)/TS) }));
}
function goToActivity(activity) {
  if(activity.pointId&&jogo.acaoPonto(activity.pointId)){closeSheet();return interagir(activity.pointId);}
  const action = jogo.acoesPerto().find(a => a.tipo === activity.tipo && (activity.tipo !== 'aviacao' || a.pontoId === activity.pointId) && (activity.id !== 'pier' || a.pier));
  if (action) { closeSheet(); return interagir(null, chaveAcao(action)); }
  navigateTo(activity.pos, activity.label, activity.pointId);
}
function openGameMenu(){
 const groups=[
 ['Jogar agora',[['🌟','Diário da cidade',openCityDiary],['👆','Ações próximas',openAcoesPerto],['🎯','Missões diárias',()=>openMissoes()],['📜','Histórias e quests',openQuests],['⭐','Minha evolução',()=>openProgressGuide()],['🎮','Primeiros passos',openFirstPlay],['🎪','Festival da Orla',openFestival],['✈️','Aeroporto e aviação',()=>openAirport()],['🚒','Bombeiros e quartel',()=>openBrigada()]]],
 ['Explorar a cidade',[['📍','GPS e locais favoritos',openNavigationHub],['🧭','Passaporte da cidade',openTours],['🗺️','Mapa',openWorldMap],['📍','Locais da cidade',openPointList],['🧭','Explorar',openAdventure],['🚌','Ônibus',()=>{if(jogo.dentro||jogo.ilha)return toast('Saia para a cidade primeiro.');openViajar();}],['🏛️','Obras do prefeito',()=>telas.obras()],['🐶','Pet Shop Caramelo',()=>openPoint('petshop')],['🎄','Vila Natalina',openNatal],['📅','Eventos e desafios',openCityEvents],['📰','Jornal da cidade',openJornal]]],
 ['Trabalho e patrimônio',[['📋','Central de trabalho',openWorkDesk],['🚓','Central policial',()=>{closeSheet();jogo.policia.central();}],['💼','Minha profissão',openAgencia],['🏅','Metas da profissão',()=>openCareerGoals()],['🧭','Roteiros profissionais',openFieldRoutes],['🚗','Garagem e concessionária',openPatrimonio],['🛞','Configurar direção',openDrivingSettings],['🏠','Minha casa',openMyHome],['🪙','Economia e metas',openEconomyGuide]]],
 ['Comunidade',[['🏠','Encontros em casas',()=>jogo.dentro?.dono?.u&&!jogo.dentro.posto&&!jogo.dentro.qg&&!jogo.dentro.mozer?openHomeVisitors():openMyHome()],['🎉','Praça: trio, bexiga e festa',abrirPracaDaCidade],['⛲','Praça do Encontro',openMeetingPlace],['🔎','Buscar moradores',()=>openBusca()],['👥','Cidade online',openOnline],['⭐','Moradores favoritos',openFavoritos],['🏆','Ranking',()=>openRanking()],['📒','Álbum de moradores',openAlbum],['💛','Mural dos apoiadores',openMuralApoiadores],['📸','Foto da cidade',()=>{closeSheet();tirarFoto();}]]],
 ['Meu personagem',[['🎒','Mochila',openMochila],['🎨','Personalizar personagem',openVisual],['✨','Guarda-roupa especial',openGuardaRoupa],['💎','Coleções',openColecoes],['🏅','Conquistas',openAchievements],['🎡','Roleta da sorte',girarRoleta],['🎨','Gráficos e desempenho',openGraphics],['⚙️','Perfil e configurações',openEu],['✕','Sair do jogo',sairJogo]]]];
 const actions=groups.flatMap(g=>g[1]);
 openSheet(`<h2>GUARAPARI PIXEL</h2><div class="gp37-menuhero"><b>Seu mundo, sua história.</b><small>⭐ Nível ${prog.nivel} · 🪙 ${prog.moedas.toLocaleString('pt-BR')}</small></div><input id="gpMenuSearch" type="search" placeholder="Buscar atividade…" aria-label="Buscar atividade" class="gp37-search"><section id="gpActivityResults" aria-label="Atividades"></section><div id="gpMenuGroups">${groups.map(([n,list])=>`<section class="gp37-menu-group"><h3>${n}</h3><div class="gameMenu">${list.map(([ic,n,fn])=>`<button data-menu="${actions.findIndex(a=>a[1]===n)}" data-search="${esc(semAcento(n).toLowerCase())}"><span>${ic}</span><b>${n}</b></button>`).join('')}</div></section>`).join('')}</div>`,'gamemenu');
 body.querySelectorAll('[data-menu]').forEach(b=>b.onclick=()=>actions[+b.dataset.menu][2]());
 const activities=searchableActivities().sort((a,b)=>a.distance-b.distance);
 function filterMenu() {
   const q = $('#gpMenuSearch').value.trim();
   const relevant = q ? activities.filter(a => matchesActivity(a.label+' '+a.terms,q)) : activities.slice(0,3);
   const results = $('#gpActivityResults');
   results.innerHTML = relevant.length ? '<h3>'+ (q?'Atividades encontradas':'Para jogar por perto')+'</h3>'+relevant.map(a=>`<button class="activity" data-playable="${a.id}"><span>${a.icon}</span><div><b>${esc(a.label)}</b><small>${a.distance} blocos · jogar ou traçar rota</small></div><strong>›</strong></button>`).join('') : '';
   results.querySelectorAll('[data-playable]').forEach(b=>b.onclick=()=>goToActivity(relevant.find(a=>a.id===b.dataset.playable)));
   body.querySelectorAll('[data-menu]').forEach(b=>b.hidden=!matchesActivity(b.dataset.search,q));
   const groups=body.querySelectorAll('.gp37-menu-group');
   groups.forEach(g=>g.hidden=!g.querySelector('[data-menu]:not([hidden])'));
   if (q && !relevant.length && [...groups].every(g=>g.hidden)) results.innerHTML='<p role="status">Nenhuma atividade encontrada. Tente pesca, surf ou corrida.</p>';
 }
 $('#gpMenuSearch').oninput=filterMenu;
 filterMenu();
}
// Atividade opcional: a conclusão não chama pagar(), ganhar() ou altera quests.
function campoRead(){try{const d=JSON.parse(localStorage.getItem('gp_roteiros_campo')||'{}');return d&&typeof d==='object'&&!Array.isArray(d)?d:{};}catch{return {};}}
function campoSave(d){localStorage.setItem('gp_roteiros_campo',JSON.stringify(d));multiplayer.scheduleSave();}
function campoAtivo(){const v=campoRead().ativo;return validarRoteiro(v)&&v.job===jogo.carreira.atual?v:null;}
function campoCancelarRota(){if(jogo.alvoFixo?.campo){jogo.alvoFixo=null;jogo.alvo=null;jogo.rota=[];}}
function openFieldRoutes(){
 if(!jogando())return;const job=jogo.carreira.atual,tr=TRABALHOS[job];if(!tr){openAgencia();return;}
 const d=campoRead(),v=campoAtivo(),p=v?.stops[v.index],count=Number(d.feitos?.[job])||0,near=p&&registrarVisita(v,jogo.p,!jogo.dentro&&!jogo.ilha&&!jogo.corrida);
 openSheet(`<h2>🧭 Roteiros profissionais</h2><p class="hint">Conheça a cidade a pé ou usando transporte até o local. Visitas são opcionais, sem prazo, moedas ou XP. Não substituem os turnos remunerados.</p><div class="guideAsset"><h3>${tr.emoji} ${esc(ROTEIROS[job]?.[0]||tr.nome)}</h3><p>Roteiros concluídos: ${count}</p>${v?`<small>Parada ${v.index+1} de ${v.stops.length}</small><div class="bar"><i style="width:${v.index/v.stops.length*100}%"></i></div>${v.stops.map((s,i)=>`<p>${i<v.index?'✅':i===v.index?'📍':'○'} ${esc(s.nome)}</p>`).join('')}<button class="btn primary wide" id="fieldGo">${near?'✓ Registrar visita':'🧭 Ir à próxima parada'}</button><button class="btn wide" id="fieldCancel">Cancelar roteiro</button>`:'<button class="btn primary wide" id="fieldStart">▶ Iniciar roteiro</button>'}</div><button class="btn wide" id="fieldBack">💼 Minha profissão</button>`,'fieldroutes');
 $('#fieldBack').onclick=()=>openCareerGoals();
 $('#fieldStart')?.addEventListener('click',()=>{const next=construirRoteiro(job,jogo.pontosGuia(),(x,y)=>jogo.livre(x,y,'pe'));if(!next)return toast('Não há um roteiro disponível nesta área agora.');d.ativo=next;campoSave(d);openFieldRoutes();});
 $('#fieldCancel')?.addEventListener('click',()=>{const d=campoRead();delete d.ativo;campoSave(d);campoCancelarRota();openFieldRoutes();});
 $('#fieldGo')?.addEventListener('click',()=>{const data=campoRead(),v=campoAtivo();if(!v)return openFieldRoutes();if(jogo.dentro||jogo.ilha||jogo.corrida)return toast('Volte para a cidade antes de continuar.');const next=registrarVisita(v,jogo.p,true);
 if(next){campoCancelarRota();if(next.index===next.stops.length){const feitos=data.feitos&&typeof data.feitos==='object'?data.feitos:{};feitos[job]=(Number(feitos[job])||0)+1;data.feitos=feitos;delete data.ativo;campoSave(data);toast('✅ Roteiro concluído!');}else{data.ativo=next;campoSave(data);toast('✅ Visita registrada!');}return openFieldRoutes();}
 const p=v.stops[v.index];if(Math.hypot(jogo.p.x-p.x,jogo.p.y-p.y)<=10&&jogo.p.modo!=='pe')return toast('Desça do veículo para registrar a visita.');navigateTo(p,p.nome);if(jogo.alvoFixo)jogo.alvoFixo.campo=true;});
}
function openDelivery(start = false) {
  if (!jogando() || jogo.carreira.atual !== 'entregador') return;
  const c = jogo.carreira;
  let run = c.d.entrega;
  if (!deliveryStop(run) && start) {
    const points = jogo.pontosGuia();
    const lot = world.lots.find(l => l.b === 'praia-do-morro' && l.moradores?.length);
    if (lot) points.push({ id: 'residencia', x: lot.x * TS + 8, y: lot.y * TS + 18 });
    run = deliveryRun(points, point => {
      for (const r of [0, 4, 8, 12, 16]) {
        for (let i = 0; i < (r ? 8 : 1); i++) {
          const x = point.x + r * Math.cos(i * Math.PI / 4);
          const y = point.y + r * Math.sin(i * Math.PI / 4);
          if (jogo.livre(x, y, 'pe')) return { x, y };
        }
      }
      return null;
    }, Number(c.d.contratos?.entregador?.turnos)||0);
    if (!run) return toast('O roteiro está indisponível agora. Você pode fazer uma atividade prática no balcão.');
    c.d.entrega = run;
    c.salvar();
  }
  const stop = deliveryStop(run);
  if (!stop) return toast('Pegue as encomendas no Quadro de Pedidos.');
  const outdoors = !jogo.dentro && !jogo.ilha && !jogo.corrida;
  const near = outdoors && jogo.p.modo === 'pe' && Math.hypot(jogo.p.x - stop.x, jogo.p.y - stop.y) <= 13;
  openSheet(`<h2>📦 Entregas pela cidade</h2><p>Parada ${run.index + 1} de ${run.stops.length}</p><h3>${esc(stop.name)}</h3>
    <p>Etiqueta solicitada: <b>${esc(stop.parcel)}</b></p>
    ${near ? stop.choices.map(parcel => `<button class="btn wide" data-parcel="${esc(parcel)}">${esc(parcel)}</button>`).join('') : '<button class="btn primary wide" id="deliveryGps">Traçar rota</button>'}
    <p id="deliveryFeedback" role="status"></p><button class="btn wide" id="deliveryCancel">Devolver encomendas</button>`, 'delivery');
  $('#deliveryGps')?.addEventListener('click', () => navigateTo(stop, stop.name));
  $('#deliveryCancel').onclick = () => {
    delete c.d.entrega;
    c.salvar();
    jogo.stopRoute();
    closeSheet();
    toast('Encomendas devolvidas ao balcão.');
  };
  for (const button of body.querySelectorAll('[data-parcel]')) button.onclick = () => {
    if (c.d.entrega !== run) return;
    const next = deliveryAnswer(run, jogo.p, button.dataset.parcel, outdoors);
    if (!next) return;
    if (next.index === run.index) {
      c.d.entrega = run = next;
      c.salvar();
      button.disabled = true;
      $('#deliveryFeedback').textContent = 'Confira a etiqueta e tente outra encomenda.';
      jogo.som('erro');
      return;
    }
    if (next.index === next.stops.length) {
      delete c.d.entrega;
      c.salvar();
      finalizarTurno('entregador', 'entregas', { pontos: Math.max(18, 45 - next.errors * 6), max: 45, estrelas: next.errors === 0 ? 3 : next.errors <= 2 ? 2 : 1 });
      return;
    }
    c.d.entrega = next;
    c.salvar();
    jogo.stopRoute();
    jogo.som('concha');
    openDelivery();
  };
}

function openWorkDesk(){
 if(!jogando())return;const c=jogo.carreira,id=c.atual,tr=TRABALHOS[id];if(!tr)return openAgencia();
 const n=c.turnosHoje(),log=cleanShiftLog(c.d.log),today=new Date(Date.now()-3*3600000).toISOString().slice(0,10),todayLog=log.filter(v=>new Date(v.at-3*3600000).toISOString().slice(0,10)===today);
 openSheet(`<h2>💼 Central de trabalho</h2><div class="gp43-journal"><span>MINHA PROFISSÃO</span><b style="font-size:23px">${tr.emoji} ${esc(c.cargo())}</b><small>${esc(tr.lugar)} · ${n} turnos hoje</small></div><div class="gp43-stats"><div><b>${Math.max(0,4-n)}</b><small>Turnos integrais</small></div><div><b>${todayLog.reduce((s,x)=>s+x.coins,0)}</b><small>Moedas registradas hoje</small></div><div><b>${todayLog.filter(x=>x.stars===3).length}</b><small>Turnos perfeitos</small></div></div><h3>Atividades no local</h3><div class="activity"><span>🎮</span><div><b>Atividade prática</b><small>Minigame da profissão</small></div></div><div class="activity"><span>🗂️</span><div><b>${esc(PLANTOES[id]?.title||'Ordens de serviço')}</b><small>Três ordens com sequência de itens e dificuldade por nível.</small></div></div><div class="activity"><span>📋</span><div><b>Atendimentos</b><small>${c.nivel(id)<2?'Desbloqueia no nível 2':'Situações e decisões do trabalho'}</small></div></div><button class="btn primary wide" id="workGo">🧭 Ir ao trabalho</button>${id==='entregador'&&deliveryStop(c.d.entrega)?'<button class="btn wide" id="workDelivery">📦 Retomar entregas</button>':''}<button class="btn wide" id="workGoals">🏅 Contratos</button><h3>Últimos turnos</h3>${log.length?log.slice(0,12).map(v=>`<div class="activity"><span>${TRABALHOS[v.id].emoji}</span><div><b>${esc(TRABALHOS[v.id].nome)} · ${'⭐'.repeat(v.stars)}${'☆'.repeat(3-v.stars)}</b><small>${({classico:'Prática',casos:'Atendimento',ordens:'Ordens',entregas:'Entregas na cidade',comandas:'Comandas de Meaípe',aviacao:'Aviação',brigada:'Resgate da brigada'})[v.mode]} · ${new Date(v.at).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})} · +${v.coins} 🪙 · +${v.xp} XP</small></div></div>`).join(''):'<p class="hint">O histórico começa a contar a partir desta atualização.</p>'}`,'workdesk');
 $('#workDelivery')?.addEventListener('click', () => openDelivery());
 $('#workGo').onclick=()=>id==='bombeiro'?openBrigada():navigateTo(jogo.localTrabalho(),tr.lugar);$('#workGoals').onclick=()=>openCareerGoals();
}
function openCareerGoals(id=jogo.carreira.atual){
  if (id==='aviador') return openAirport();
  const c=jogo.carreira;if(!TRABALHOS[id])return openAgencia();const t=TRABALHOS[id],goals=c.contratos(id);
  const focus = c.especializacao(id), specs=SPECIALTIES[id];
  const specialization = c.nivel(id)<3 ? '<p class="hint">Especialização disponível no nível profissional 3.</p>' : `<h3>Especialização</h3><p class="hint">A especialização rende 4 XP profissional extra em turnos com pelo menos uma estrela.</p><button class="btn wide" data-specialty="pratica" aria-pressed="${focus==='pratica'}">${focus==='pratica'?'✓ ':''}${specs[0]} · prática</button><button class="btn wide" data-specialty="apoio" aria-pressed="${focus==='apoio'}">${focus==='apoio'?'✓ ':''}${specs[1]} · atendimentos e ordens</button>`;
  openSheet(`<h2>${t.emoji} Carreira: ${esc(t.nome)}</h2><p class="hint">Metas permanentes, sem prazo. Os contratos começam a contar nesta atualização.</p><div class="fund">${Object.entries(TRABALHOS).map(([k,v])=>`<button class="tag ${k===id?'on':''}" data-career="${k}">${v.emoji} ${esc(v.nome)}</button>`).join('')}</div><h3>${esc(CARGOS[c.nivel(id)-1])} · nível ${c.nivel(id)}</h3><div class="guideAsset"><b>📋 ${esc(CASOS[id]?.nome||'Atendimentos')}</b><p>${c.nivel(id)<2?'Desbloqueia no nível profissional 2.':'Disponível ao iniciar um turno no local de trabalho.'}</p><small>${c.d.atendimentos?.[id]?.total||0} atendimentos · ${c.d.atendimentos?.[id]?.perfeitos||0} perfeitos</small></div>${goals.map(g=>`<div class="achievement"><b>${esc(g.nome)}</b><small>${Math.min(g.value,g.target)}/${g.target}</small><div class="bar"><i style="width:${Math.min(100,g.value/g.target*100)}%"></i></div><button class="btn wide" data-contract="${g.id}" ${g.claimed||g.value<g.target?'disabled':''}>${g.claimed?'✅ Recebido':g.value>=g.target?'Receber '+g.coins+' 🪙':'Recompensa: '+g.coins+' 🪙'}</button></div>`).join('')}${specialization}<button class="btn primary wide" id="careerField">🧭 Roteiros profissionais</button><button class="btn wide" id="careerDesk">📋 Central de trabalho</button><button class="btn wide" id="careerBack">💼 Agência do Trabalhador</button>`,'careergoals');
  body.querySelectorAll('[data-career]').forEach(b=>b.onclick=()=>openCareerGoals(b.dataset.career));
  body.querySelectorAll('[data-contract]').forEach(b=>b.onclick=()=>{const n=c.claimContract(id,b.dataset.contract);if(n){prog.ganhar(0,n,'🏅 Contrato concluído');jogo.som('missao');openCareerGoals(id);}});
  $('#careerBack').onclick=openAgencia;body.querySelectorAll('[data-specialty]').forEach(b=>b.onclick=()=>{if(c.escolherEspecializacao(id,b.dataset.specialty))openCareerGoals(id);});
 $('#careerField').onclick=openFieldRoutes;$('#careerDesk').onclick=openWorkDesk;
}
function openEconomyGuide(){
 const assets=jogo.patrimonio(),owned=(id,x)=>x.base===null?assets.veiculos.includes(id):assets.casa>x.base;
 openSheet(`<h2>🪙 Economia da cidade</h2><p class="big">${prog.moedas.toLocaleString('pt-BR')}<small>Saldo disponível</small></p><p class="hint">Trabalhe, explore, produza e venda. A variedade de atividades é mais rentável do que repetir um único minijogo. Nenhum patrimônio ou saldo antigo foi removido.</p><h3>Seus próximos objetivos</h3>${Object.entries(PATRIMONIO).filter(([id,x])=>!owned(id,x)).map(([id,x])=>`<div class="achievement"><b>${x.emoji} ${x.nome}</b><small>${x.preco.toLocaleString('pt-BR')} 🪙</small><div class="bar"><i style="width:${Math.min(100,prog.moedas/x.preco*100)}%"></i></div><p class="hint small">Nível ${x.nivel} · faltam ${Math.max(0,x.preco-prog.moedas).toLocaleString('pt-BR')} moedas</p></div>`).join('')}<h3>Como ganhar</h3><p class="hint">Trabalho: 4 turnos integrais, 4 a 45%, depois 20%. Minijogos: 3 partidas com prêmio integral, 5 a 55%, depois 25%. Pesca dá XP; o peixe vale moedas ao vender. O mercado reduz o preço conforme o volume por categoria. Histórias e conquistas únicas têm recompensas próprias.</p><button class="btn primary wide" id="ecoAssets">🏠 Patrimônio e garagem</button><button class="btn wide" id="ecoWork">💼 Agência do Trabalhador</button>`,'economyguide');
 $('#ecoAssets').onclick=openPatrimonio;$('#ecoWork').onclick=openAgencia;
}
let painelCarro=null;
function atualizarPainelCarro(){
 const driving=jogando()&&jogo?.p?.modo==='carro'&&!jogo.dentro&&!jogo.ilha;
 const ctl=$('#gCorrer');if(ctl&&ctl.dataset.driving!==String(driving)){ctl.dataset.driving=String(driving);ctl.textContent=driving?'🛑':'🏃';ctl.title=driving?'Frear':'Correr';ctl.setAttribute('aria-label',ctl.title);ctl.classList.toggle('on',!driving&&!!jogo?.run);}
 const ativo=driving&&!sheetOpen();
 if(!ativo){if(painelCarro)painelCarro.hidden=true;return;}
 if(!painelCarro){painelCarro=document.createElement('div');painelCarro.id='gpCarPanel';painelCarro.setAttribute('aria-label','Painel do veículo');Object.assign(painelCarro.style,{position:'fixed',bottom:matchMedia('(pointer: coarse)').matches?'calc(150px + env(safe-area-inset-bottom, 0px))':'16px',left:'12px',zIndex:'49',background:'#101d30ef',border:'2px solid #63798c',borderRadius:'9px',padding:'8px 12px',color:'#e6f0f4',font:'600 12px Pixelify Sans, sans-serif',minWidth:'130px',pointerEvents:'none',boxShadow:'0 3px 12px #0005'});painelCarro.innerHTML='<div style="font-size:10px;letter-spacing:1px;color:#97B5C9">GARAGEM • PAINEL</div><div data-model></div><div style="font-size:29px;color:#FFD166"><span data-kmh>0</span> <small style="font-size:10px">km/h</small></div><div style="height:5px;background:#344457;border-radius:3px;overflow:hidden"><div data-meter style="height:100%;background:#64e9d3;width:0"></div></div>';document.body.append(painelCarro);}
 painelCarro.hidden=false;const spec=perfilCarro(jogo.p.veic?.proprio),v=jogo.velocidade();
 painelCarro.querySelector('[data-model]').textContent=DRIVE_MODES[driveMode(jogo.driveStyle)].name+' · '+spec.nome;painelCarro.querySelector('[data-kmh]').textContent=v;painelCarro.querySelector('[data-meter]').style.width=Math.min(100,v/(spec.max*.9)*100)+'%';
}
function openDrivingSettings(){
 const mode=driveMode(jogo.driveStyle);
 openSheet(`<h2>🚗 Direção</h2><p class="hint">Escolha o controle que combina com você. O modo assistido é o padrão.</p><div class="gp46-drive">${Object.entries(DRIVE_MODES).map(([id,p])=>`<button class="activity ${id===mode?'selected':''}" data-drive-mode="${id}" aria-pressed="${id===mode}"><span>${id==='easy'?'🛡️':'🏁'}</span><div><b>${p.name}</b><small>${id==='easy'?'Mais precisão, curvas suaves, freio rápido e menos travamentos':'Velocidade máxima do modelo, com mais liberdade'}</small></div><strong>${id===mode?'✓':'›'}</strong></button>`).join('')}</div><div class="gp43-journal"><span>COMO DIRIGIR</span><small>Arraste o joystick para onde quer ir. Pouco movimento = baixa velocidade. Solte para frear. Use 🛑 ou Espaço para parar imediatamente.</small></div><button class="btn primary wide" id="driveDone">Voltar ao jogo</button><button class="btn wide" id="driveGarage">🚘 Garagem</button>`,'driveSettings');
 body.querySelectorAll('[data-drive-mode]').forEach(b=>b.onclick=()=>{jogo.setDriveStyle(b.dataset.driveMode);openDrivingSettings();});
 $('#driveDone').onclick=closeSheet;$('#driveGarage').onclick=openPatrimonio;
}
function openPatrimonio(){
  const p=jogo.patrimonio(),catalog=Object.entries(PATRIMONIO).map(([id,x])=>[id,x.emoji,x.nome,x.preco,x.nivel]);
  const owned=id=>id.startsWith('casa')?p.casa>=Number(id.slice(4)):p.veiculos.includes(id);
  openSheet(`<h2>🏠 Patrimônio e garagem</h2><p class="big">🪙 ${prog.moedas.toLocaleString('pt-BR')}<small>Moedas do jogo</small></p><p class="hint">Compare os modelos, gire cada carro em 360° e personalize sua garagem. Os veículos novos têm desempenho e carrocerias próprias. As reformas aparecem na sua própria versão do jogo.</p>${catalog.map(([id,ic,n,price,nv])=>{const have=owned(id),locked=prog.nivel<nv||(id.startsWith('casa')&&(!jogo.morador?.home||p.casa<Number(id.slice(4))-1));return `<div class="activity"><span>${ic}</span><div><b>${n}</b>${CAR_IDS.includes(id)?`<canvas data-carpreview="${id}" width="192" height="128" style="display:block;width:160px;max-width:100%;image-rendering:pixelated;background:linear-gradient(150deg,#415668,#202d3b);border-radius:8px;margin:6px 0"></canvas><small>${perfilCarro(id).nome} · ${Math.round(perfilCarro(id).max*.9)} km/h máx.</small><div class="gp37-stat">Aceleração <i style="width:${Math.min(100,perfilCarro(id).k/6*100)}%"></i></div><div class="gp37-stat">Frenagem <i style="width:${Math.min(100,perfilCarro(id).freio/8*100)}%"></i></div><button class="tag" data-inspect="${id}">Ver em 360°</button>`:''}<small>${have?'Adquirido':locked?'Nível '+nv+' · requer etapa anterior quando aplicável':price.toLocaleString('pt-BR')+' 🪙'}</small></div>${have&&!id.startsWith('casa')?`<div><button class="tag" data-drive="${id}">Usar</button>${id==='bike'?'':`<button class="tag" data-paint="${id}">Pintura</button>`}</div>`:have?'✅':`<button class="tag" data-buy="${id}" ${locked?'disabled':''}>Comprar</button>`}</div>`;}).join('')}<button class="btn wide" id="propertyDriving">⚙️ Configurar direção</button><button class="btn wide" id="propertyShowroom">🚘 Ir à concessionária</button><button class="btn wide" id="propertyHome">🏠 Minha casa e decoração</button>`,'patrimonio');
  body.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{const it=catalog.find(x=>x[0]===b.dataset.buy);if(!it||!confirm('Comprar '+it[2]+' por '+it[3]+' moedas do jogo?'))return;const err=jogo.comprarPatrimonio(it[0]);if(err)return toast(err);jogo.som('missao');toast('✅ '+it[2]+' adquirido!');openPatrimonio();});
  body.querySelectorAll('[data-carpreview]').forEach(c=>{const g=c.getContext('2d');g.scale(9,9);desenharCarroHD(g,10.6,8,-.42,jogo.corVeiculo(c.dataset.carpreview),0,null,false,c.dataset.carpreview);});
  body.querySelectorAll('[data-drive]').forEach(b=>b.onclick=()=>{const err=jogo.usarVeiculo(b.dataset.drive);if(err)return toast(err);closeSheet();toast('🚗 Veículo pronto!');});
  body.querySelectorAll('[data-inspect]').forEach(b=>b.onclick=()=>openCarView(b.dataset.inspect));
  body.querySelectorAll('[data-paint]').forEach(b=>b.onclick=()=>openOficina(b.dataset.paint));
  $('#propertyDriving').onclick=openDrivingSettings;$('#propertyShowroom').onclick=()=>navigateTo(jogo.showroom?.entrada,'Concessionária');
  $('#propertyHome').onclick=openMyHome;
}
function openCarView(id){
 if(!CAR_IDS.includes(id))return;
 const s=perfilCarro(id);
 openSheet(`<h2>🚘 ${esc(s.nome)}</h2><canvas id="carView" width="320" height="300" class="gp37-carview"></canvas><label for="carAngle">Gire o carro</label><input id="carAngle" type="range" min="0" max="360" value="315" style="width:100%"><div class="gp37-vehicle-spec"><b>${Math.round(s.max*.9)} km/h</b><span>Velocidade máxima</span><b>${s.k.toFixed(1)}</b><span>Aceleração</span><b>${s.freio.toFixed(1)}</b><span>Frenagem</span></div><button class="btn wide" id="carViewBack">← Concessionária</button>`,'patrimonio');
 const c=$('#carView'),g=c.getContext('2d'),angle=$('#carAngle');const draw=()=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.scale(15,15);desenharCarroHD(g,10.6,10,Number(angle.value)*Math.PI/180,jogo.corVeiculo(id),0,null,false,id);};angle.oninput=draw;draw();$('#carViewBack').onclick=openPatrimonio;
}
function openOficina(id){
 if(!jogo.patrimonio().veiculos.includes(id))return toast('Você precisa possuir o carro.');
 openSheet(`<h2>🎨 Oficina de pintura</h2><p>${esc(perfilCarro(id).nome)} · Personalização gratuita</p><canvas id="paintPreview" width="224" height="144" style="width:100%;max-width:280px;display:block;margin:0 auto;background:#263849;border-radius:10px;image-rendering:pixelated"></canvas><p class="hint">Escolha uma cor para seu veículo.</p><div class="gameMenu">${Object.entries(PAINTS).map(([k,c])=>`<button data-color="${k}"><span style="display:block;width:24px;height:24px;background:${c};border:1px solid #ABC;border-radius:6px"></span><b>${({red:'Vermelho',blue:'Azul',black:'Preto',white:'Branco',green:'Verde',gold:'Dourado',purple:'Roxo'})[k]}</b></button>`).join('')}</div><button class="btn wide" id="paintBack">← Garagem</button>`,'patrimonio');
 const preview=()=>{const c=$('#paintPreview'),g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.scale(10,10);desenharCarroHD(g,11.2,8,-.55,jogo.corVeiculo(id),0,null,false,id);};preview();
 body.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{if(jogo.pintarVeiculo(id,b.dataset.color)){preview();toast('🎨 Pintura salva!');}});$('#paintBack').onclick=openPatrimonio;
}
function openMyHome(){
  const m=jogo.morador,home=m?.home;
  const themes=[['original','Original',1],['praia','Casa de praia',3],['moderna','Apartamento moderno',7],['tropical','Tropical',12],['elegante','Elegante',20]];
  const selected=jogo.homeTheme?.()||'original';
  openSheet(`<h2>🏠 Minha casa</h2>${home?`<p>Casa de @${esc(m.u)} · ${esc(BAIRRO[m.b]?.nome||'Guarapari')}</p><button class="btn primary wide" id="homeGo">🧭 Ir para minha casa</button><button class="btn wide" id="homeShare">🔗 Convidar para minha casa</button><h3>Decoração</h3><p class="hint">Temas de interior desbloqueados pelo nível. Sua decoração é salva na conta.</p>${themes.map(([id,n,nv])=>`<button class="activity" data-theme="${id}" ${prog.nivel<nv?'disabled':''}><span>🏡</span><div><b>${n}</b><small>${id===selected?'Em uso':prog.nivel<nv?'Nível '+nv:'Disponível'}</small></div><strong>›</strong></button>`).join('')}`:'<p class="hint">Entre com seu @ de morador para ter uma casa.</p>'}`,'myhome');
  if(home){const deco=document.createElement('button');deco.className='btn primary wide';deco.textContent='🛋️ Designer de interiores';deco.onclick=openHomeDesigner;body.appendChild(deco);}
  const propertyBtn=document.createElement('button');propertyBtn.className='btn wide';propertyBtn.textContent='🏡 Melhorias e garagem';propertyBtn.onclick=openPatrimonio;body.appendChild(propertyBtn);
  $('#homeGo')?.addEventListener('click',()=>goMeetingHome(m));$('#homeShare')?.addEventListener('click',()=>shareMeetingHome(m));
  body.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{const a=themes.find(t=>t[0]===b.dataset.theme);if(!a||prog.nivel<a[2]||!jogo.setHomeTheme)return; jogo.setHomeTheme(a[0]);toast('🏡 Decoração atualizada!');openMyHome();});
}
function openHomeDesigner(){
 const sel=jogo.homeDecor();openSheet(`<h2>🛋️ Designer de interiores</h2><p class="hint">Escolha um estilo de parede, piso, estofados e TV. Não muda seu endereço ou os móveis básicos.</p><div class="gp37-decor">${Object.entries(DECOR).map(([id,d])=>`<button data-decor="${id}" ${!jogo.fundador&&prog.nivel<d.level?'disabled':''}><div class="gp37-swatches"><i style="background:${d.wall||'#DFD5C1'}"></i><i style="background:${d.floor?.[0]||'#A28A72'}"></i><i style="background:${d.accent||'#718A7C'}"></i></div><b>${esc(d.name)}</b><small>${sel===id?'Equipado':prog.nivel<d.level&&!jogo.fundador?'Nível '+d.level:'Disponível'}</small></button>`).join('')}</div><button class="btn wide" id="designerBack">← Minha casa</button>`,'myhome');body.querySelectorAll('[data-decor]').forEach(b=>b.onclick=()=>{if(jogo.setHomeDecor(b.dataset.decor)){toast('🏠 Estilo salvo!');openHomeDesigner();}});$('#designerBack').onclick=openMyHome;
}
const nomeTipo = k => ITENS[k]?.n || { peixe: 'peixe (qualquer)', artefato: 'artefato (qualquer)', prato: 'prato pronto (qualquer)' }[k] || k;
const emojiTipo = k => ITENS[k]?.e || { peixe: '🐟', artefato: '🏺', prato: '🍲' }[k] || '📦';
function openMochila() {
  const it = jogo.eco.lista(), tot = it.filter(x=>x.t!=='semente').reduce((a,b)=>a+b.qtd*b.v,0);
  openSheet(`<h2>🎒 Mochila <small class="moedas">🪙 ${prog.moedas.toLocaleString('pt-BR')}</small></h2>
    ${it.length ? `<div class="inv">${it.map(x => `<div class="slot" title="${esc(x.n)}"><span>${x.e}</span><b>${x.qtd}</b><small>${esc(x.n)}</small></div>`).join('')}</div>
      <p class="hint">Valor bruto: ${tot.toLocaleString('pt-BR')} 🪙, antes dos descontos do Mercado do Peixe.</p>`
      : `<p class="empty">Mochila vazia. Pesque, sacuda coqueiros, cave os pontos brilhando e plante na horta!</p>`}
    <div class="acts"><button id="mbCol">🎒 Coleções</button><button id="mbEu">⭐ Perfil</button></div>`, 'mochila');
  $('#mbCol').onclick = openColecao; $('#mbEu').onclick = openEu;
}
function openLavoura() {
  const sem = Object.entries(ITENS).filter(([, x]) => x.t === 'semente');
  openSheet(`<h2>🏪 Casa da Lavoura <small class="moedas">🪙 ${prog.moedas.toLocaleString('pt-BR')}</small></h2>
    <p class="hint">Plante na Horta Comunitária ao lado. As plantas crescem no tempo real, até com o site fechado.</p>
    ${sem.map(([id, x]) => `<div class="loja"><span style="font-size:24px">${x.e}</span><span class="nm"><b>${esc(x.n)}</b><br><small>${PLANTAS[x.planta].min} min · vira ${esc(ITENS[x.planta].n)} (${ITENS[x.planta].v} 🪙, o dobro se regar)</small></span>
      <button class="tag" data-c="${id}" data-q="1">1 · ${x.c}🪙</button><button class="tag" data-c="${id}" data-q="5">5 · ${x.c * 5}🪙</button></div>`).join('')}
    <h3>🧰 Ferramentas</h3>
    ${Object.entries(UPGRADES).map(([id, u]) => `<div class="loja"><span style="font-size:24px">${u.e}</span><span class="nm"><b>${esc(u.n)}</b><br><small>${esc(u.d)}</small></span>
      ${jogo.eco.upg.has(id) ? '<span class="tag on">✓ Seu</span>' : `<button class="tag" data-u="${id}">${u.c}🪙</button>`}</div>`).join('')}`, 'lavoura');
  body.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const x = ITENS[b.dataset.c], q = +b.dataset.q, c = x.c * q;
    if (prog.moedas < c) return toast(`Faltam ${c - prog.moedas} 🪙.`); prog.moedas -= c; prog.salvar(); jogo.eco.add(b.dataset.c, q); jogo.som('oi'); toast(`🛍️ ${q}× ${x.n}`); openLavoura(); jogoUI.hud(); });
  body.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const u = UPGRADES[b.dataset.u];
    if (prog.moedas < u.c) return toast(`Faltam ${u.c - prog.moedas} 🪙.`); prog.moedas -= u.c; prog.salvar(); jogo.eco.upg.add(b.dataset.u); jogo.eco.salvar(); jogo.som('missao'); toast(`🧰 ${u.n} é seu!`); openLavoura(); jogoUI.hud(); });
}
function openMercado() {
  const it = jogo.eco.lista().filter(x => x.t !== 'semente');
  openSheet(`<h2>🐟 Mercado do Peixe <small class="moedas">🪙 ${prog.moedas.toLocaleString('pt-BR')}</small></h2>
    <p class="hint">O preço de cada categoria diminui conforme o volume vendido no dia: até 350 moedas brutas, 100%; nos próximos 450, 65%; depois, 30%. As cotações abaixo já incluem o desconto.</p>
    ${it.length ? it.map(x => `<div class="loja"><span style="font-size:24px">${x.e}</span><span class="nm"><b>${esc(x.n)}</b> × ${jogo.eco.inv[x.id]}<br><small>${jogo.eco.cotarVenda(x.id,1)} 🪙 pela próxima unidade</small></span>
      <button class="tag" data-v="${x.id}" data-q="1">Vender 1</button><button class="tag" data-v="${x.id}" data-q="all">Tudo · ${jogo.eco.cotarVenda(x.id,jogo.eco.inv[x.id])}🪙</button></div>`).join('')
      : '<p class="empty">Nada pra vender ainda. Vai pescar!</p>'}`, 'mercado');
  body.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const id = b.dataset.v, q = b.dataset.q === 'all' ? jogo.eco.inv[id] : 1, v = jogo.eco.vender(id,q);
    if (v===null) return; jogo.som('concha'); prog.ganhar(0, v, `💰 Vendeu ${q}× ${ITENS[id].n}`); jogo.evento('vender'); openMercado(); });
}
function openPedidos() {
  const ps = jogo.eco.pedidos(city.moradores);
  openSheet(`<h2>📋 Quadro de Pedidos</h2><p class="hint">Os moradores (gente de verdade!) pedem coisas todo dia. Entregar dá moedas, XP e amizade.</p>
    ${ps.map(p => `<div class="pedido ${p.feito ? 'ok' : ''}"><img src="${avatarImg(p.m, 2)}" width="33" height="48" alt=""><span class="nm"><b>@${esc(p.m.u)}</b><br>precisa de <b>${p.n}× ${emojiTipo(p.k)} ${esc(nomeTipo(p.k))}</b><br><small>Paga ${p.moedas} 🪙 · ${p.xp} XP · ❤️ amizade</small></span>
      ${p.feito ? '<span class="tag on">✓ Entregue</span>' : `<button class="tag ${jogo.eco.temPedido(p) ? 'on' : ''}" data-p="${p.id}">${jogo.eco.temPedido(p) ? 'Entregar' : 'Falta'}</button>`}</div>`).join('')}
    <p class="hint small">Pedidos novos todo dia. Dica: peixe na beira do mar, coco nos coqueiros, milho e mandioca na horta, artefato cavando, prato na Panela de Meaípe.</p>`, 'pedidos');
  body.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const p = ps.find(x => x.id === +b.dataset.p);
    if (!jogo.eco.temPedido(p)) return toast(`Você ainda não tem ${p.n}× ${nomeTipo(p.k)}.`);
    if (jogo.eco.entregar(p)) { jogo.som('missao'); prog.ganhar(p.xp, p.moedas, `📋 Pedido de @${p.m.u}`); jogo.evento('pedido'); openPedidos(); } });
}
function openMuseu() {
  const arts = Object.entries(ITENS).filter(([, x]) => x.t === 'artefato'), feitos = arts.filter(([id]) => jogo.eco.museu.has(id)).length;
  openSheet(`<h2>🏛️ Museu do Radium</h2><p class="big">${feitos}<small>/${arts.length} artefatos</small></p>
    <p class="hint">A história de Guarapari enterrada na areia. Cave os pontos brilhando (mudam todo dia) e doe aqui. Coleção completa = prêmio grande.</p>
    ${arts.map(([id, x]) => `<div class="loja ${jogo.eco.museu.has(id) ? '' : 'nao'}"><span style="font-size:24px">${jogo.eco.museu.has(id) || jogo.eco.tem(id) ? x.e : '❔'}</span><span class="nm"><b>${jogo.eco.museu.has(id) || jogo.eco.tem(id) ? esc(x.n) : '???'}</b></span>
      ${jogo.eco.museu.has(id) ? '<span class="tag on">✓ Exposto</span>' : jogo.eco.tem(id) ? `<button class="tag" data-d="${id}">Doar</button>` : ''}</div>`).join('')}`, 'museu');
  body.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { if (!jogo.eco.doar(b.dataset.d)) return; jogo.som('missao'); prog.ganhar(50, 100, `🏛️ ${ITENS[b.dataset.d].n} no museu`); jogo.evento('doar');
    if (jogo.eco.museu.size === arts.length) { prog.ganhar(500, 1200, '🏛️ COLEÇÃO COMPLETA'); jogoUI.banner('🏛️ Museu completo!', 'Você é o(a) historiador(a) oficial de Guarapari Pixel'); } openMuseu(); });
}
function openCozinha() {
  openSheet(`<h2>🍲 Panela de Meaípe</h2><p class="hint">Capital da moqueca. Prato pronto vale muito mais que os ingredientes, e os moradores amam ganhar.</p>
    ${Object.entries(RECEITAS).map(([id, r]) => `<div class="loja"><span style="font-size:24px">${ITENS[id].e}</span><span class="nm"><b>${esc(r.n)}</b> · vale ${ITENS[id].v}🪙<br><small>${Object.entries(r.precisa).map(([k, n]) => `${n}× ${emojiTipo(k)} ${esc(nomeTipo(k))}`).join(' + ')}</small></span>
      <button class="tag ${jogo.eco.temReceita(id) ? 'on' : ''}" data-r="${id}">Cozinhar</button></div>`).join('')}`, 'cozinha');
  body.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { if (!jogo.eco.cozinhar(b.dataset.r)) return toast('Faltam ingredientes.'); jogo.som('missao'); prog.ganhar(40, 0, `🍲 ${ITENS[b.dataset.r].n}`); jogo.evento('cozinhar'); openCozinha(); });
}
function openBicos() {
  const bs = jogo.bicos.lista;
  openSheet(`<h2>📜 Bicos</h2><p class="hint">Favores que os moradores te pediram. A seta amarela aponta pro primeiro da lista. Feitos até hoje: ${jogo.bicos.feitos}.</p>
    ${bs.length ? bs.map((b, i) => `<div class="pedido"><span style="font-size:24px">${i === 0 ? '👉' : '📜'}</span><span class="nm"><b>${esc(jogo.bicos.texto(b))}</b><br><small>Paga ${b.moedas} 🪙 · ${b.xp} XP · ❤️ @${esc(b.g)}</small></span>
      ${i ? `<button class="tag" data-top="${b.id}">Seguir</button>` : ''}<button class="tag" data-x="${b.id}">✕</button></div>`).join('')
      : '<p class="empty">Nenhum bico agora. Converse com os moradores: às vezes eles pedem uma ajuda (e pagam bem).</p>'}`, 'bicos');
  body.querySelectorAll('[data-top]').forEach(b => b.onclick = () => { const l = jogo.bicos.lista, i = l.findIndex(x => x.id === b.dataset.top); l.unshift(...l.splice(i, 1)); jogo.bicos.salvar(); openBicos(); });
  body.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { jogo.bicos.desistir(b.dataset.x); openBicos(); });
}
const hojeR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
function updRoleta() { const b = $('#gRoleta'); if (b) b.hidden = !jogando() || localStorage.getItem('gp_roleta') === hojeR(); }
let wheelBusy=false;
async function girarRoleta() {
  if(!jogando()||wheelBusy||$('#mg')||$('#tut'))return;
  if (localStorage.getItem('gp_roleta') === hojeR()) return toast('🎡 Você já girou hoje. Volta amanhã!');
  wheelBusy=true;const day=hojeR();try{
  closeSheet();jogo.stopRoute(false);jogo.keys.clear();document.dispatchEvent(new Event('gp:reset-controls'));
  await tutorial('roleta');if(!jogando()||localStorage.getItem('gp_roleta')===day)return;
  const p = await roleta(t => jogo.som(t)); if (!p||!jogando()) return;
  if(localStorage.getItem('gp_roleta')===day)return;try { localStorage.setItem('gp_roleta', day); } catch {}
  if (p.t === 'moedas') prog.ganhar(5, p.v, `🎡 Roleta: ${p.n}`);
  if (p.t === 'xp') prog.ganhar(p.v, 0, `🎡 Roleta: ${p.n}`);
  if (p.t === 'item') { jogo.eco.add(p.v, p.q); prog.ganhar(5, 0, `🎡 Roleta: ${p.n}`); }
  updRoleta();multiplayer.scheduleSave();
  }catch(e){console.warn('Roleta indisponível',e);toast('Não foi possível concluir o giro. Tente novamente.');}finally{wheelBusy=false;}
}
setInterval(updRoleta, 2000);
function updBicoChip() {
  const el = $('#gBico'); if (!el) return;if(!jogo?.on){el.hidden=true;return;}
  if (jogo.jetCircuit) {
    const run = jogo.jetCircuit;
    el.hidden = false;
    el.textContent = '🌊 Boia ' + (run.index + 1) + '/' + run.gates.length + ' · ' + Math.ceil(60 - run.elapsed) + ' s';
    return;
  }
  if(jogo.jetTrial) {
    el.hidden=false;
    el.textContent='🌊 Passeio de jet ski · '+Math.max(0,Math.ceil(jogo.jetTrial.remaining))+' s';
    return;
  }
  if (jogo.corrida) {
    const c=jogo.corrida,last=c.splits.at(-1),best=jogo.recordes.corridaSplits?.[c.i-1];
    const partial=!c.treino&&Number.isFinite(last)&&Number.isFinite(best)&&c.elapsed-last<4200 ? (last-best)/1000 : null;
    const text=partial!==null?' · parcial '+(partial>=0?'+':'')+partial.toFixed(1)+' s':'';
    el.hidden=false;
    el.textContent=c.elapsed<0?'🏁 Largada em '+Math.ceil(-c.elapsed/1000)+'…':`🚴 Arco ${c.i+1}/${c.limit} · ${(c.elapsed/1000).toFixed(1)} s${text}`;
    return;
  }
  const al = jogo.ilha || jogo.dentro ? null : jogo.alvoBico();
  if (!al) { el.hidden = !jogo.bicos.lista.length; if (!el.hidden) el.innerHTML = `📜 ${jogo.bicos.lista.length} bico(s)`; return; }
  el.hidden = false; const m = Math.round(Math.hypot(al.x - jogo.p.x, al.y - jogo.p.y) / TS * 4);
  el.innerHTML = `📜 ${esc(jogo.bicos.texto(al.b))} · <b>${m} m</b>`;
}
setInterval(updBicoChip, 500);
async function openPresente(m) {
  await tutorial('presente');
  const it = jogo.eco.lista().filter(x => x.t !== 'semente');
  if (jogo.eco.diario.presentes.includes(m.u)) return toast(`Você já presenteou @${m.u} hoje. Volta amanhã!`);
  openSheet(`<h2>🎁 Presente pra @${esc(m.u)}</h2><p class="hint">Cada um tem seu gosto (dica: tem a ver com a profissão). Presente certo vale muito mais amizade.</p>
    ${it.length ? `<div class="inv">${it.map(x => `<button class="slot" data-g="${x.id}"><span>${x.e}</span><b>${jogo.eco.inv[x.id]}</b><small>${esc(x.n)}</small></button>`).join('')}</div>` : '<p class="empty">Nada na mochila pra dar.</p>'}`, 'presente');
  body.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const r = jogo.eco.presentear(m, b.dataset.g); if (!r) return; closeSheet(); jogo.som(r.gosta ? 'missao' : 'oi');
    prog.ganhar(10, 0, ''); jogo.evento('presente'); toast(r.gosta ? `😍 @${m.u} AMOU o presente! ❤️❤️` : `😊 @${m.u} agradeceu o presente! ❤️`); if (r.subiu) setTimeout(() => toast(`❤️ Amizade com @${m.u}: ${jogo.eco.coracoes(m.u)} corações`), 1500); });
}
function openColecao() {
  const tot = Object.values(jogo.peixes).reduce((a, b) => a + b, 0);
  openSheet(`<h2>🎒 Minhas coisas</h2>
    <h3>🐟 Balde de peixes (${tot})</h3>
    <div class="fund">${PEIXES.map(p => `<span class="tag" style="${jogo.peixes[p.id] ? '' : 'opacity:.4'}">${jogo.peixes[p.id] ? '🐟' : '❔'} ${esc(p.nome)} ${jogo.peixes[p.id] ? '× ' + jogo.peixes[p.id] : ''}</span>`).join('')}</div>
    <h3>🏓 Recorde no frescobol</h3><p class="big">${jogo.frescoBest}<small> rebatidas</small></p>
    <h3>🐶 Pet</h3><p>${jogo.pet ? `${esc(jogo.pet.nome)}, seu vira-lata caramelo, vai com você pra todo lado.` : 'Ainda sem pet. Os caramelos esperam você no Pet Shop, perto da Câmara!'}</p>
    <h3>🐚 Conchas</h3><p class="big">${jogo.conchasPegas.size}<small>/${N_CONCHAS}</small></p>
    <h3>📖 Guia de Praias</h3><div class="fund">${[...LANDMARKS, ...AREAS_INFO].filter(l => l.praia).map(l => `<span class="tag" style="${jogo.praias.has(l.id) ? '' : 'opacity:.4'}">${jogo.praias.has(l.id) ? '✅' : '❔'} ${esc(l.nome.replace('Praia d', 'D').replace(/^D[aeo]s? /, ''))}</span>`).join('')}</div>
    <h3>🔬 Bichos da maré (ilhas)</h3><div class="fund">${BICHOS.map(b => `<span class="tag" style="${jogo.bichos[b.id] ? '' : 'opacity:.4'}">${jogo.bichos[b.id] ? b.e + ' ' + esc(b.n) + ' ×' + jogo.bichos[b.id] : '❔ ???'}</span>`).join('')}</div>
    <h3>💰 Tesouro de 1677</h3><p>${jogo.tesouro ? 'Achado! Você é lenda.' : 'Ainda escondido. Fale com o <b>Seu Zé Mergulhador</b> na água da Praia do Morro: ele conhece a lenda.'}</p>`, 'colecao');
}
// foto pros Stories: o que está na tela em volta do personagem + moldura da cidade
async function tirarFoto() {
  if (!jogo) return;
  const onde = jogo.ondeEstou();
  jogo.evento('foto'); jogo.evento('foto:' + onde.id);
  const flash = $('#flash'); flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); jogo.som('concha');
  try { await document.fonts.load('40px "Press Start 2P"'); } catch {}
  const Wc = 1080, Hc = 1920, c = document.createElement('canvas'); c.width = Wc; c.height = Hc;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  ['#0B2545', '#13315C', '#8E3B46', '#FF3C38', '#FF8C42', '#FFD166'].forEach((col, i) => { x.fillStyle = col; x.fillRect(0, i * 40, Wc, 40); });
  x.fillStyle = '#0B2545'; x.fillRect(0, 240, Wc, Hc - 240);
  x.textAlign = 'center'; x.font = '34px "Press Start 2P"'; x.fillStyle = '#0B2545'; x.fillText('PASSEANDO EM', Wc / 2 + 3, 113); x.fillStyle = '#FFFFFF'; x.fillText('PASSEANDO EM', Wc / 2, 110);
  x.font = '60px "Press Start 2P"'; x.fillStyle = '#0B2545'; x.fillText('GUARAPARI PIXEL', Wc / 2 + 5, 205); x.fillStyle = '#FFD166'; x.fillText('GUARAPARI PIXEL', Wc / 2, 200);
  // recorte da tela centrado no personagem
  const s=cam.z*DPR,D=jogo.dentro,tf=D?.tf;
  const point=tf?{x:tf.ox+D.p.x*tf.s,y:tf.oy+D.p.y*tf.s}:jogo.ilha?{x:cv.width/2,y:cv.height/2}:{x:(jogo.p.x-cam.x)*s,y:(jogo.p.y-cam.y)*s};
  const crop=photoCrop(cv.width,cv.height,point);if(!crop)return;
  const {x:sx,y:sy,w:cw,h:ch}=crop;
  const fx = 70, fy = 290, fw = 940, fh = 1175;
  x.fillStyle = '#FFFFFF'; x.fillRect(fx - 14, fy - 14, fw + 28, fh + 28);
  x.drawImage(cv, sx, sy, cw, ch, fx, fy, fw, fh);
  x.fillStyle = '#FFFFFF'; x.font = '600 52px "Pixelify Sans", sans-serif'; x.fillText('📍 ' + onde.nome, Wc / 2, 1580);
  x.fillStyle = '#FFD166'; x.font = '600 44px "Pixelify Sans", sans-serif'; x.fillText(jogo.p.nome, Wc / 2, 1650);
  x.fillStyle = '#B8E0D2'; x.font = '30px "Pixelify Sans", sans-serif'; x.fillText(`🎯 ${jogo.missoes().filter(m => m.ok).length}/3 missões · 📒 ${jogo.album.size} amigos · 🐚 ${jogo.conchasPegas.size} conchas`, Wc / 2, 1712);
  x.fillStyle = '#FFD166'; x.font = '34px "Press Start 2P"'; x.fillText('@' + SITE.instagram, Wc / 2, 1812);
  x.fillStyle = '#8ECAE6'; x.font = '18px "Press Start 2P"'; x.fillText('COMENTA NOME + PROFISSÃO E GANHA CASA', Wc / 2, 1866);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], `guarapari-pixel-${Date.now()}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [file] }); } catch {} }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); toast('📸 Foto salva! Posta nos Stories e marca @' + SITE.instagram); }
}
// joystick (celular)
function ligarJoystick() {
  const j=$('#joy'),knob=j.querySelector('i');let id=null,c0=null,R=30;
  const reset=()=>{const old=id;id=null;c0=null;if(old!==null){try{if(j.hasPointerCapture(old))j.releasePointerCapture(old);}catch{}}knob.style.transform='';if(jogo)jogo.joy={x:0,y:0};};
  const set=e=>{
    if(!c0||!jogo?.on)return;
    const v=joystickVector(e.clientX-c0.x,e.clientY-c0.y,R,jogo.p?.modo==='carro'?.08:.12);
    knob.style.transform='translate('+v.px+'px,'+v.py+'px)';
    jogo.joy={x:v.x,y:v.y};
  };
  j.addEventListener('pointerdown',e=>{if(id!==null||!jogo?.on||sheetOpen())return;id=e.pointerId;const r=j.getBoundingClientRect(),k=knob.getBoundingClientRect();R=Math.max(12,(r.width-k.width)/2-4);c0=localStorage.getItem('gp_joy_free')==='1'?{x:e.clientX,y:e.clientY}:{x:r.left+r.width/2,y:r.top+r.height/2};try{j.setPointerCapture(id);}catch{}set(e);e.preventDefault();});
  j.addEventListener('pointermove',e=>{if(e.pointerId===id&&!sheetOpen())set(e);});
  const end=e=>{if(e.pointerId===id)reset();};
  for(const name of ['pointerup','pointercancel','lostpointercapture'])j.addEventListener(name,end);
  addEventListener('blur',reset);document.addEventListener('gp:reset-controls',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden){reset();jogo?.keys.clear();}});
}
function ligarInterfaceMobile(){
 const b=$('#gMobileFocus');if(!b)return;let focus=false;try{focus=localStorage.getItem('gp_mobile_focus')==='1';}catch{}
 const apply=()=>{document.body.classList.toggle('gp-focus',focus);b.setAttribute('aria-pressed',String(focus));b.textContent=focus?'⊞':'◉';b.title=focus?'Mostrar missão e evento':'Ocultar missão e evento';};
 b.onclick=()=>{focus=!focus;try{localStorage.setItem('gp_mobile_focus',focus?'1':'0');}catch{}apply();};apply();
 const vp=window.visualViewport;const fit=()=>{const h=vp?.height||innerHeight;document.documentElement.style.setProperty('--gp-visible-h',Math.round(h)+'px');};
 if(vp){vp.addEventListener('resize',fit);vp.addEventListener('scroll',fit);}addEventListener('resize',fit);fit();
}
// ---------- tempo real: busca a cidade de novo a cada 30 s e mostra quem chegou ----------
const assinatura = citySignature;
let atualizando = false;
async function atualizar() {
  if (atualizando || document.hidden) return; atualizando = true;
  try {
    const n = await loadCity({ refresh: true });
    if (!n || assinatura(n) === assinatura(city)) return;
    const antes = new Set(city.moradores.map(m => m.u));
    city = n; avCache.clear();montar(); hud(); ticker(); updEleChip();
    if (sheet.classList.contains('eleicao') && !sheet.classList.contains('hidden')) openEleicao();
    const chegaram = city.moradores.filter(m => !antes.has(m.u));
    const t = performance.now() / 1000;
    chegaram.forEach((m, i) => gente.novos.set(m.u, t + i * 1.5));
    chegaram.slice(0, 6).forEach((m, i) => setTimeout(() => {
      const p = profOf(m);
      toast(`🏠 @${m.u} acabou de se mudar! ${p.emoji} ${p.nome} · ${BAIRRO[m.b]?.nome || ''}`);
      tickerShow(m);
    }, i * 3500));
    if (chegaram.length > 6) setTimeout(() => toast(`🏘️ +${chegaram.length - 6} moradores novos chegaram`), 6 * 3500);
  } catch(e) { console.warn('Atualização da cidade indisponível',e); } finally { atualizando = false; }
}

async function boot() {
  document.body.classList.toggle('joy-right', localStorage.getItem('gp_joy_lefty') === '1');
  ligarInterfaceMobile();resize(); addEventListener('resize', () => { resize(); });
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>resize()).observe(cv);
  document.fonts?.load('10px "Press Start 2P"').catch(() => {});
  city = await loadCity();
  montar();
  document.addEventListener('gp:identity-ready', () => {
    if (!jogando() || !multiplayer.fundadorAtivo() || !arrobaFundador(jogo.morador?.u) || jogo.fundador) return;
    jogo.fundador = prog.fundador = jogo.carreira.fundador = true;
    jogo.setLook(jogo.p.look);
    jogoUI.hud();
  });
  // câmera inicial: a orla da Praia do Morro ao Centro
  const zTarget = snapZ(W < 760 ? 2.6 : 3);
  if (VIDEO) { GP.camera(52, 132, zTarget); }
  else {
    hud(); tick(); setInterval(tick, 1000); ticker();
    updAgoraChip(); setInterval(updAgoraChip, 2000);
    setInterval(atualizar, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) atualizar(); });
    $('#agoraChip').onclick = openAgora;
    $('#eleChip').onclick = openEleicao; updEleChip(); setInterval(updEleChip, 5000);
    $('#bJogar').onclick = openQuem;
    $('#pracaChip').onclick = abrirPracaDaCidade; atualizarPracaChip(); setInterval(atualizarPracaChip, 60000);
    ligarChat();
    $('#gSair').onclick = sairJogo; if ($('#gRank')) $('#gRank').onclick = () => openRanking(); if ($('#gMini')) $('#gMini').onclick = openWorldMap; if ($('#gEvento')) $('#gEvento').onclick = irEvento; $('#gTarget').onclick = goToCurrentTarget; if ($('#gMenu')) $('#gMenu').onclick = openGameMenu; $('#gQuest').onclick = openQuests; $('#gMiss').onclick = () => openMissoes(); $('#gAlbum').onclick = openAlbum; $('#gEu').onclick = openEu;
    $('#gBico').onclick = openBicos; $('#gRoleta').onclick = girarRoleta;
    $('#gFoto').onclick = tirarFoto; $('#gVisual').onclick = openVisual; $('#gMochila').onclick = openMochila; $('#gViajar').onclick = openViajar;$('#gBusQuick').onclick=openViajar; $('#gFalar').onclick = ()=>interagir(); $('#gMore').onclick = openAcoesPerto;
    $('#gCorrer').onclick = () => { if(jogo.brakeCar()){document.dispatchEvent(new Event('gp:reset-controls'));return;} jogo.run = !jogo.run; $('#gCorrer').classList.toggle('on', jogo.run); toast(jogo.fundador?(jogo.run?'⚡ Corrida ninja ativada':'🚶 Caminhada rápida'):(jogo.run?'🏃 Corrida ativada':'🚶 Caminhada ativada')); };
    $('#dlgNext').onclick = proximaFala; $('#dlg').onclick = e => { if (e.target.id !== 'dlgNext') proximaFala(); };
    ligarJoystick();
    if (params.has('pizzaria')) ready.then(() => continuarMozer(window.mozerChegada || { destino: 'salao' }));
    else if (window.pracaChegada?.destino) setTimeout(() => chegarEm(window.pracaChegada.destino), 300);
    else if (params.has('jogar')||meetingTarget(params)) setTimeout(() => { // depois de entrar com o @ o jogo já começa sozinho
      const meu = multiplayer.meuArroba(), m = meu && byU.get(meu.u);
      if (m && (sessionStorage.getItem('gp_auto')||meetingTarget(params))) { sessionStorage.removeItem('gp_auto'); iniciarJogo({ u: m.u }); } else openQuem(); }, 600);
    $('#seguindo button').onclick = () => { stopFollow(); gente.focus = null; };
    document.querySelectorAll('#dock button').forEach(b => b.onclick = () => ({ busca: openBusca, bairros: openBairros, jornal: openJornal, entrar: openEntrar })[b.dataset.p]());
    $('#zIn').onclick = () => zoomAt(W / 2, H / 2, stepZ(1));
    $('#zOut').onclick = () => zoomAt(W / 2, H / 2, stepZ(-1));
    addEventListener('hashchange', route);
    if (!route()) {
      // abertura: vista aérea da cidade inteira descendo até a orla
      cam.z = zOf(lvlMin()); cam.x = 0; cam.y = 118 * TS - H / cam.z / 2; clampCam();
      fly = { t0: performance.now() + 300, ms: 2200, from: { ...cam }, to: { z: zTarget, x: 52 * TS - W / zTarget / 2, y: 132 * TS - H / zTarget / 2 } };
      let seen = false; try { seen = !!localStorage.getItem('gp_hint'); } catch {}
      if (!seen) setTimeout(() => { if (!sheetOpen()) $('#hint').hidden = false; }, 3000);
    } else { cam.z = zTarget; }
  }
  $('#loading').remove();
  readyResolve();
  const ep = params.get('ep');
  if (VIDEO && ep && /^(ep|stories)\d+$/.test(ep)) { const mod = await import(`../video/${ep}.js`); mod.start(window.GP); return; }
  if (!MANUAL) requestAnimationFrame(loop);
  else render(0);
}
boot();
