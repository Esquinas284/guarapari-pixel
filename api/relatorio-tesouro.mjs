import { DatabaseSync } from 'node:sqlite';
import { candidatos } from './conquistas.mjs';
const file=process.argv[2]||((process.env.DATA_DIR||'./data')+'/city.sqlite');
const db=new DatabaseSync(file,{readOnly:true});
try{const rows=candidatos(db);console.log(JSON.stringify({aviso:'A lista está em ordem alfabética. Último salvamento não comprova ordem de descoberta. Registro posterior não resolve a ordem histórica.',total:rows.length,candidatos:rows},null,2));}finally{db.close();}
