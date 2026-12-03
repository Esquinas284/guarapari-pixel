// Ledger of first server observations, not proof of historical discovery time.
export function achouTesouro(state){try{return JSON.parse(typeof state==='string'?state:JSON.stringify(state)).gp_tesouro==='true';}catch{return false;}}
export function initConquistas(db){
 db.exec(`CREATE TABLE IF NOT EXISTS conquistas (
 seq INTEGER PRIMARY KEY AUTOINCREMENT, evento TEXT NOT NULL, account TEXT NOT NULL, observado INTEGER NOT NULL,
 origem TEXT NOT NULL CHECK(origem IN ('legado','sincronizacao','registro')), compartilhavel INTEGER NOT NULL DEFAULT 0,
 UNIQUE(evento,account));
 CREATE INDEX IF NOT EXISTS conquistas_evento_seq ON conquistas(evento,seq);`);
 const insert=db.prepare("INSERT OR IGNORE INTO conquistas(evento,account,observado,origem) VALUES('tesouro-1677',?,?,?)");
 db.exec('BEGIN IMMEDIATE');try{for(const a of db.prepare('SELECT id,state,saved FROM accounts').all())if(achouTesouro(a.state))insert.run(a.id,Date.now(),'legado');db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
}
export function observarTesouro(db,id,state,at,origem='sincronizacao'){
 if(!achouTesouro(state))return false;
 return !!db.prepare("INSERT OR IGNORE INTO conquistas(evento,account,observado,origem) VALUES('tesouro-1677',?,?,?)").run(id,at,origem).changes;
}
export function resumoTesouro(db,id){
 const rows=db.prepare("SELECT origem, COUNT(*) n FROM conquistas WHERE evento='tesouro-1677' GROUP BY origem").all();
 const total=rows.reduce((n,r)=>n+r.n,0),legado=rows.find(r=>r.origem==='legado')?.n||0;
 const me=id?db.prepare("SELECT seq,observado,origem,compartilhavel FROM conquistas WHERE evento='tesouro-1677' AND account=?").get(id):null;
 return {total,legado,ordemHistoricaVerificada:false,voce:me?{observado:me.origem==='legado'?null:me.observado,origem:me.origem,compartilhavel:!!me.compartilhavel}:null};
}
export function candidatos(db){
 const ledgerExists=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='conquistas'").get();
 const found=db.prepare("SELECT a.id,a.state,a.saved,h.u FROM accounts a LEFT JOIN handles h ON h.account=a.id").all();
 const records=ledgerExists?new Map(db.prepare("SELECT account,observado,origem,compartilhavel FROM conquistas WHERE evento='tesouro-1677'").all().map(r=>[r.account,r])):new Map();
 return found.filter(a=>achouTesouro(a.state)||records.has(a.id)).map(a=>{const r=records.get(a.id);return {arroba:a.u?'@'+a.u:null,ultimoSalvamento:a.saved?new Date(a.saved).toISOString():null,primeiroRegistro:r&&r.origem!=='legado'?new Date(r.observado).toISOString():null,origem:r?.origem||'save-antigo',autorizouDivulgacao:!!r?.compartilhavel};}).sort((a,b)=>(a.arroba||'').localeCompare(b.arroba||''));
}
