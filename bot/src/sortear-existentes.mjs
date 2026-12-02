// Uma vez só: quem já mora na cidade e nunca disse o bairro ganha bairro no sorteio.
// Uso (com o robô parado): node src/sortear-existentes.mjs <log com os comentários> [--aplicar]
// Só mexe em quem está na Praia do Morro (o padrão antigo para "sem bairro") e em nenhum comentário citou bairro ou cidade.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseComment, sortearBairro } from './parse.mjs';
import { BAIRRO } from '../../site/js/config.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const [logFile, flag] = process.argv.slice(2);
const dbFile = path.resolve(here, '../data/db.json');
const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'));

const disse = new Map(); // @ -> true se algum comentário citou bairro/cidade
for (const l of fs.readFileSync(logFile, 'utf8').split('\n')) {
  const m = l.match(/comentário @([\w.]+): "(.*)" -> \w+/); if (!m) continue;
  const p = parseComment(m[2], m[1]);
  const citou = p.kind === 'crime' || (p.kind === 'cidadao' && !p.sorteado);
  disse.set(m[1], (disse.get(m[1]) || false) || citou);
}
const mudados = [];
for (const m of db.moradores) {
  if (m.s !== 'ativo' || m.b !== 'praia-do-morro' || !disse.has(m.u) || disse.get(m.u)) continue;
  const nb = sortearBairro(m.u);
  mudados.push(`${m.u}: Praia do Morro -> ${BAIRRO[nb].nome}`);
  m.b = nb; delete m.bt;
}
console.log(mudados.join('\n'));
const cont = {}; db.moradores.filter(m => m.s === 'ativo').forEach(m => (cont[m.b] = (cont[m.b] || 0) + 1));
console.log(`\n${mudados.length} sorteados. Bairros agora:`, cont);
if (flag === '--aplicar') { fs.writeFileSync(dbFile + '.tmp', JSON.stringify(db)); fs.renameSync(dbFile + '.tmp', dbFile); console.log('gravado'); }
