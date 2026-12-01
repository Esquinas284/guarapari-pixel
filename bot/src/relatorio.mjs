// Relatório da cidade para o próximo episódio (lê o banco do robô).
// Uso: node bot/src/relatorio.mjs   -> imprime e salva bot/out/relatorio.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROF, BAIRRO } from '../../site/js/config.js';

const botDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dbFile = path.join(botDir, process.env.DB_FILE || 'data/db.json');
if (!fs.existsSync(dbFile)) { console.log('ainda não há moradores cadastrados'); process.exit(0); }
const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
const ms = db.moradores || [];
const ativos = ms.filter(m => m.s === 'ativo'), presos = ms.filter(m => m.s === 'ilha_rasa');
const cont = (arr, f) => Object.entries(arr.reduce((a, m) => { const k = f(m); a[k] = (a[k] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]);
const profs = cont(ativos, m => m.p);
const faltam = ['pedreiro', 'medico', 'pescador', 'cozinheiro', 'eletricista', 'professor', 'policial', 'salva-vidas'].filter(id => !ativos.some(m => m.p === id));
const L = [];
L.push(`# Relatório Guarapari Pixel (${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })})`);
L.push(`\n**Seguidores (população):** ${db.seguidores || '—'} · **Moradores com nome:** ${ativos.length} · **Na Ilha Rasa:** ${presos.length}`);
L.push(`\n## Placa dos Fundadores (${Math.min(20, ativos.length)}/20)`);
ativos.slice(0, 20).forEach((m, i) => L.push(`${i + 1}. ${m.n} (@${m.u}): ${m.pt || PROF[m.p]?.nome}${m.b !== 'outros' ? ', ' + BAIRRO[m.b]?.nome : m.bt ? ', de ' + m.bt : ''}`));
L.push(`\n## Profissões`);
profs.forEach(([id, n]) => L.push(`- ${PROF[id]?.emoji || ''} ${PROF[id]?.nome || id}: ${n}`));
if (faltam.length) L.push(`\n**A cidade ainda NÃO tem:** ${faltam.map(id => PROF[id].nome).join(', ')} ← gancho de episódio`);
const adv = ativos.filter(m => m.p === 'advogado').length, ped = ativos.filter(m => m.p === 'pedreiro').length;
if (adv > ped) L.push(`**Dado engraçado:** ${adv} advogado(s) e ${ped} pedreiro(s)`);
L.push(`\n## Bairros`);
cont(ativos, m => m.b).forEach(([b, n]) => L.push(`- ${b === 'outros' ? 'Sem bairro / de fora' : BAIRRO[b]?.nome}: ${n}${b !== 'outros' && n >= 20 ? ' ✅ pode ser fundado' : ''}`));
const fora = ativos.filter(m => m.bt && m.b === 'outros');
if (fora.length) L.push(`\n**Turistas (de fora):** ${fora.map(m => `${m.n} (${m.bt})`).join(', ')}`);
const custom = ativos.filter(m => m.p === 'faz-tudo' && m.pt);
if (custom.length) L.push(`\n## Profissões inusitadas (material de humor)\n${custom.map(m => `- ${m.n}: "${m.pt}"`).join('\n')}`);
if (presos.length) L.push(`\n## Ilha Rasa (pediram profissão de crime)\n${presos.map(m => `- ${m.n} (@${m.u})`).join('\n')}`);
const txt = L.join('\n');
console.log('\n' + txt);
fs.mkdirSync(path.join(botDir, 'out'), { recursive: true });
fs.writeFileSync(path.join(botDir, 'out/relatorio.md'), txt);
