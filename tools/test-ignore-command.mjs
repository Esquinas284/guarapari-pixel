import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {execFileSync,spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const command=JSON.parse(readFileSync(new URL('../site/vercel.json',import.meta.url))).ignoreCommand;
const dir=mkdtempSync(path.join(tmpdir(),'gp-ignore-'));
const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
try{
  git('init');git('config','user.name','Isolated test');git('config','user.email','test@example.invalid');
  mkdirSync(path.join(dir,'site/data'),{recursive:true});writeFileSync(path.join(dir,'site/data/cidade.json'),'{}');writeFileSync(path.join(dir,'site/version.txt'),'1');git('add','.');git('commit','-m','fixture');const prev=git('rev-parse','HEAD');
  const check=(sha,expected)=>assert.equal(spawnSync(process.platform==='win32'?'C:/Program Files/Git/bin/bash.exe':'bash',['-c',command],{cwd:path.join(dir,'site'),env:{...process.env,VERCEL_GIT_PREVIOUS_SHA:sha}}).status,expected);
  check('',1);check('1234567890123456789012345678901234567890',1);check(prev,0);
  writeFileSync(path.join(dir,'site/data/cidade.json'),'{"population":1}');git('add','.');git('commit','-m','resident fixture');check(prev,0);
  writeFileSync(path.join(dir,'site/version.txt'),'2');git('add','.');git('commit','-m','code fixture');check(prev,1);
  console.log('PASS ignoreCommand: initial, missing history, unchanged, city-only, code-change');
}finally{rmSync(dir,{recursive:true,force:true});}
