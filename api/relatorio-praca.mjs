// Números da praça, sem nomes: DATA_DIR=/srv/guaraparipixel-online/data node relatorio-praca.mjs
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync((process.env.DATA_DIR || './data') + '/city.sqlite', { readOnly: true }), q = (s, ...v) => db.prepare(s).all(...v);
console.table(q(`SELECT v.dia, COUNT(*) pessoas, COALESCE(p.pico,0) juntas_ao_mesmo_tempo, ROUND(AVG(v.segundos)/60,1) minutos_medios, SUM(v.acertos) bexigas_certas, SUM(v.tombos>0) tombaram
  FROM praca_visitas v LEFT JOIN praca_pico p ON p.dia=v.dia GROUP BY v.dia ORDER BY v.dia DESC LIMIT 21`));
console.table(q(`SELECT f.festa, COUNT(*) vieram, SUM(f.ganhou IS NOT NULL) ganharam_chapeu,
  SUM(EXISTS(SELECT 1 FROM praca_visitas v WHERE v.account=f.account AND v.dia>f.festa AND v.dia<=date(f.festa,'+7 days'))) voltaram_em_7_dias FROM festa_presenca f GROUP BY f.festa ORDER BY f.festa DESC`));
// onde as pessoas param: quantas contas chegaram a cada passo, por dia
const PASSOS = ['abriu', 'jogar', 'praca', 'andou', 'trio', 'brincou', 'min1', 'min5', 'roupas', 'casa', 'pizza', 'convite', 'cidade'];
if (q("SELECT 1 FROM sqlite_master WHERE name='praca_passos'").length) console.table(q(`SELECT dia, ${PASSOS.map(p => `SUM(passo='${p}') ${p}`).join(', ')} FROM praca_passos GROUP BY dia ORDER BY dia DESC LIMIT 21`));
