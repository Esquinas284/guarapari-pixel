export const searchKey=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function findResidents(items,query,describe=()=>'',mode='all',favorites=[],visible=[]){
 const q=searchKey(query).replace(/^@/,'');const fav=new Set(favorites.map(x=>searchKey(x).replace(/^@/,''))),on=new Set(visible.map(x=>searchKey(x).replace(/^@/,'')));
 const words=q.split(/\s+/).filter(Boolean);
 return items.map((m,i)=>{const u=searchKey(m.u),n=searchKey(m.n),extra=searchKey(describe(m)),combined=[u,n,extra].join(' ');
 const rank=!q?0:u===q?0:n===q?1:u.startsWith(q)?2:n.startsWith(q)?3:u.includes(q)?4:n.includes(q)?5:6;
 return {m,i,u,rank,match:words.every(w=>combined.includes(w))};}).filter(x=>x.match&&(mode!=='favorites'||fav.has(x.u))&&(mode!=='online'||on.has(x.u))&&(mode!=='houses'||!!x.m.home)).sort((a,b)=>a.rank-b.rank||b.i-a.i).map(x=>x.m);
}
export function photoCrop(width,height,point,ratio=.8){
 if(![width,height,ratio].every(v=>Number.isFinite(v)&&v>0))return null;
 const h=Math.min(height,width/ratio),w=h*ratio,px=Number.isFinite(point?.x)?point.x:width/2,py=Number.isFinite(point?.y)?point.y:height/2;
 return {x:Math.max(0,Math.min(width-w,px-w/2)),y:Math.max(0,Math.min(height-h,py-h/2)),w,h};
}
export function isPublicPeer(p){return !!p&&(!p.room||p.room==='city')&&Number.isFinite(p.x)&&Number.isFinite(p.y);}
