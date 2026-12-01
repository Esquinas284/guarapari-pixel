// Correção manual de cadastros: node bot/src/corrigir.mjs bot/entrada/correcoes.json
// Arquivo: { "usuario": { "pt": "Profissão como escrita", "p": "id-canônico", "b": "bairro-id", "bt": "texto do bairro/cidade", "n": "Nome" }, ... }
// Também aceita "seguidores": 123 para atualizar a população.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportSite } from './db.mjs';

const botDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dbFile = path.join(botDir, 'data/db.json');
const db = { d: JSON.parse(fs.readFileSync(dbFile, 'utf8')) };
const fix = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
let n = 0;
for (const [u, v] of Object.entries(fix)) {
  if (u === 'seguidores') { db.d.seguidores = v; continue; }
  const m = db.d.moradores.find(x => x.u === u);
  if (!m) { console.log('não encontrado:', u); continue; }
  Object.assign(m, v); n++;
}
fs.writeFileSync(dbFile, JSON.stringify(db.d, null, 1));
exportSite(db, path.join(botDir, 'out/cidade.json'), 1);
console.log(`${n} cadastro(s) corrigido(s); seguidores = ${db.d.seguidores}`);
