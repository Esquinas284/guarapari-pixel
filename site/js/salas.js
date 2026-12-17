// Shared room protocol; private interiors never broadcast coordinates.
export const HOME_W=96,HOME_H=72;
export function homeRoom(u){u=String(u||'').replace(/^@/,'').toLowerCase();return /^[a-z0-9._]{1,30}$/.test(u)?'home:'+u:null;}
export function isHomeRoom(room){return typeof room==='string'&&room.startsWith('home:')&&homeRoom(room.slice(5))===room;}
export function validHomePosition(p){return Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&p.x>=0&&p.x<=HOME_W&&p.y>=0&&p.y<=HOME_H;}
export function roomMove(b,id){
 if(!Number.isFinite(b?.x)||!Number.isFinite(b?.y))return null;
 const room=String(b.room||'city');
 if(room==='city')return b.x>=0&&b.x<=768&&b.y>=0&&b.y<=1920?{room,x:b.x,y:b.y,roomV:0}:null;
 if(room==='place:praca')return b.roomV===1&&b.x>=0&&b.x<=176&&b.y>=0&&b.y<=180?{room,x:b.x,y:b.y,roomV:1}:null;
 if((isHomeRoom(room)||room==='place:mozer')&&b.roomV===1&&validHomePosition(b))return {room,x:b.x,y:b.y,roomV:1};
 if(room.startsWith('home:')||room.startsWith('island:')||room.startsWith('private:'))return {room:'private:'+id,x:0,y:0,roomV:0};
 return null;
}
export function roomVisible(a,b){return !!a&&!!b&&a.id!==b.id&&a.room===b.room&&!a.room.startsWith('private:')&&Math.abs(a.x-b.x)<600&&Math.abs(a.y-b.y)<600;}
export function homePeers(list,room,self){return (isHomeRoom(room)||room==='place:mozer')?Array.from(list).filter(p=>p.id!==self&&p.room===room&&p.roomV===1&&validHomePosition(p)):[];}
export function movementPacket(game,homeEnabled,gesture){
 const p=game?.p;if(!p)return null;
 const D=game.dentro,room=D?.mozer?'place:mozer':D&&!D.qg&&!D.posto?homeRoom(D.dono?.u):null;
 if(room&&homeEnabled&&validHomePosition(D.p))return {x:D.p.x,y:D.p.y,ang:0,moving:!!D.p.moving,modo:'pe',veic:null,gesto:gesture(D.p),gestoSeq:Number.isSafeInteger(D.p.gestoSeq)?D.p.gestoSeq:0,rest:!D.p.moving&&RESTS.includes(D.rest)?D.rest:null,homeStyle:D.minha?cleanHomeStyle(game.homeStyle?.()):null,room,roomV:1};
 return {x:p.x,y:p.y,ang:p.ang,moving:!!p.moving,modo:['jet','carro','moto'].includes(p.modo)?p.modo:'pe',veic:p.modo==='carro'?{modelo:p.veic?.proprio||'emprestado',cor:p.veic?.cor}:null,gesto:!game.ilha&&!D&&p.modo==='pe'?gesture(p):null,gestoSeq:Number.isSafeInteger(p.gestoSeq)?p.gestoSeq:0,room:game.ilha?'island:'+String(game.ilha.il?.def?.id||'private'):D?room||'home:private':'city',roomV:0};
}

const THEMES=['original','praia','moderna','tropical','elegante'],DECORS=['original','coastal','urban','tropical','royal','neon'],RESTS=['sofa','cama','mesa'];
export function cleanHomeStyle(s){
 if(!s||typeof s!=='object'||Array.isArray(s))return null;
 return {theme:THEMES.includes(s.theme)?s.theme:'original',decor:DECORS.includes(s.decor)?s.decor:'original',tier:Number.isInteger(s.tier)?Math.max(0,Math.min(3,s.tier)):0};
}
export function homeSocial(b,room,owner){
 if(!isHomeRoom(room)||b.roomV!==1)return {rest:null,homeStyle:null};
 return {rest:!b.moving&&RESTS.includes(b.rest)?b.rest:null,homeStyle:homeRoom(owner)===room?cleanHomeStyle(b.homeStyle):null};
}
export function meetingTarget(params){
 const value=params.get('encontro');
 if(value==='praca')return {kind:'praca'};
 if(value==='casa'){const room=homeRoom(params.get('casa'));if(room)return {kind:'casa',u:room.slice(5)};}
 return null;
}
export function meetingLink(base,kind,u){
 const url=new URL(base);url.hash='';url.search='';url.searchParams.set('jogar','');
 if(kind==='praca')url.searchParams.set('encontro','praca');
 else if(kind==='casa'&&homeRoom(u)){url.searchParams.set('encontro','casa');url.searchParams.set('casa',homeRoom(u).slice(5));}
 else return null;
 return url.toString();
}
