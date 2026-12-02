// Banco simples em JSON (suficiente para milhares de moradores). Escrita atômica.
import fs from 'node:fs';
import path from 'node:path';

export class DB {
  constructor(file) {
    this.file = file;
    this.d = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8'))
      : { moradores: [], processados: {}, convidados: {}, respostas: [], seguidores: 0, criadoEm: new Date().toISOString() };
  }
  save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(this.d, null, 1)); fs.renameSync(tmp, this.file);
  }
  wasProcessed(id) { return !!this.d.processados[id]; }
  markProcessed(id, info) { this.d.processados[id] = info || 1; }
  byUser(u) { return this.d.moradores.find(m => m.u === u); }
  /** cria ou atualiza o morador; retorna { m, novo, atualizado } */
  upsert(u, data, dia) {
    let m = this.byUser(u);
    if (!m) { m = { u, o: this.d.moradores.length, d: dia, ...data, criadoEm: new Date().toISOString() }; this.d.moradores.push(m); return { m, novo: true }; }
    const last = new Date(m.atualizadoEm || m.criadoEm).getTime();
    if (Date.now() - last < 7 * 864e5) return { m, novo: false, atualizado: false }; // 1 mudança por semana
    Object.assign(m, data, { atualizadoEm: new Date().toISOString() }); return { m, novo: false, atualizado: true };
  }
  remove(u) { this.d.moradores = this.d.moradores.filter(m => m.u !== u); this.d.moradores.forEach((m, i) => (m.o = i)); }
}

/** Exporta para o site (data/cidade.json), preservando episódios/votação já escritos lá */
export function exportSite(db, file, dia) {
  let base = {};
  try { base = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  const out = { ...base, demo: false, dia, populacao: db.d.seguidores, atualizado_em: new Date().toISOString(),
    moradores: db.d.moradores.map(({ u, n, p, pt, b, bt, d, o, s, ep, v }) => ({ u, n, p, pt, b, bt, d, o, s, ep, v })) };
  delete out.demo_moradores;
  // eleição: só os totais (quem votou em quem fica só no servidor)
  const el = db.d.eleicao;
  if (el) {
    const cont = {}; for (const n of Object.values(el.votos || {})) cont[n] = (cont[n] || 0) + 1;
    out.eleicao = { cargo: el.cargo, aberta: el.aberta && Date.now() < Date.parse(el.fecha), abre: el.abre, fecha: el.fecha,
      total: Object.keys(el.votos || {}).length, candidatos: el.candidatos.map(c => ({ ...c, votos: cont[c.num] || 0 })) };
  }
  // só grava (e muda atualizado_em) quando algo mudou de verdade: evita commit à toa a cada ciclo
  const semData = o => JSON.stringify({ ...o, atualizado_em: null });
  if (semData(out) === semData({ ...base, demo: false, demo_moradores: undefined })) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(out)); fs.renameSync(tmp, file);
  return true;
}
