// Public grants, edited by operator only. No payment information here.
export const APOIADORES=Object.freeze({
 lucianasandrinin:{tier:'apoiador',skins:['catwoman'],titles:['Rainha das Sete Sombras'],mural:false},
 // 'arroba': {tier:'premium',skins:['solar'],titles:['Guardião Solar'],aura:'solar',accessory:'estrela',mural:true}
});
export const TIERS=Object.freeze({apoiador:{name:'Apoiador',skins:1,aura:false,trail:false},premium:{name:'Premium',skins:1,aura:true,trail:false},lendario:{name:'Lendário',skins:2,aura:true,trail:true}});
export const SKINS=Object.freeze({
 catwoman:{name:'Mulher-Gato — Rainha das Sombras',hair:'#11131B',skin:'#E6B69A',coat:'#292B38',dark:'#11121A',accent:'#B5A0E9',motif:'catwoman'},
 solar:{name:'Guardião Solar',hair:'#FFD65C',skin:'#F2C398',coat:'#F6AD35',dark:'#443236',accent:'#FFF1A1',motif:'crown'},
 sombra:{name:'Ninja da Sombra',hair:'#29334A',skin:'#D5AD90',coat:'#6653A3',dark:'#232438',accent:'#B7A5FF',motif:'mask'},
 cristal:{name:'Cavaleiro de Cristal',hair:'#D8F2F5',skin:'#E3BA98',coat:'#379EBA',dark:'#183E58',accent:'#9CF7FF',motif:'armor'},
 cosmic:{name:'Viajante Cósmico',hair:'#BB9EFF',skin:'#DCBDA7',coat:'#8C64BD',dark:'#252740',accent:'#F7BBF8',motif:'visor'},
 rock:{name:'Lenda do Palco',hair:'#242631',skin:'#F4CEAF',coat:'#29303C',dark:'#161B25',accent:'#E9C0D9',motif:'rock'}
});
export const AURAS=Object.freeze({solar:'#FFCC4D',sombra:'#A995FF',cristal:'#74E6F5',cosmic:'#F6A9EA'});
const owns=(o,k)=>Object.hasOwn(o,k);
const key=u=>typeof u==='string'?u.replace(/^@/,'').trim().toLowerCase():'';
export function benefits(u){const k=key(u);if(!owns(APOIADORES,k))return null;const a=APOIADORES[k];if(!a||!owns(TIERS,a.tier))return null;const t=TIERS[a.tier];return {tier:a.tier,skins:[...new Set((a.skins||[]).filter(s=>owns(SKINS,s)))].slice(0,t.skins),titles:[...new Set((a.titles||[]).filter(s=>typeof s==='string'&&s.length<=40&&s.trim()))].slice(0,t.skins),aura:t.aura&&owns(AURAS,a.aura)?a.aura:null,accessory:t.aura&&a.accessory==='estrela'?'estrela':null,trail:t.trail,gesture:t.trail,mural:a.mural===true};}
// The initial gift is equipped once; the wardrobe remains freely switchable.
export function restoreCatGift(u,look={}){
 const l={...(look||{})};
 if(key(u)==='lucianasandrinin'&&l.catGiftV!==1){l.supportSkin='catwoman';l.supportTitle='Rainha das Sete Sombras';l.catGiftV=1;}
 return cleanSupport(u,l);
}
export function mural(){return Object.keys(APOIADORES).filter(u=>benefits(u)?.mural).map(u=>({u,tier:benefits(u).tier})).sort((a,b)=>a.u.localeCompare(b.u));}
export function canGesture(u,id){return !['starburst','victoryspin'].includes(id)||!!benefits(u)?.gesture;}
export function cleanSupport(u,look={}){const l={...(look||{})},a=benefits(u);
 if(!a?.skins.includes(l.supportSkin))delete l.supportSkin;
 if(!a?.titles.includes(l.supportTitle))delete l.supportTitle;
 if(!a?.aura||l.supportAura!==a.aura)delete l.supportAura;
 if(!a?.accessory||l.supportAccessory!==a.accessory)delete l.supportAccessory;
 if(!a?.trail||l.supportTrail!=='on')delete l.supportTrail;return l;
}
