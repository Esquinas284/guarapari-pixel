// Renderização decorativa, sem alterar coordenadas, colisão ou economia.
export function copa(P,x,y,large=true,variant=0){
 const a=[['#183D36','#28644B','#3C8656','#75AF68'],['#20483C','#39785A','#5F9E64','#9CBD76'],['#253F32','#496D3B','#79974A','#B7C66C']][variant%3];
 const k=large?1:.83,D=(dx,dy,w,h,col)=>P(x+dx*k,y+dy*k,w*k,h*k,col);
 D(-5,0,12,2,'rgba(13,34,38,.19)');D(-1,-5,3,6,'#604534');D(-1,-4,1,5,'#A67A51');
 const blob=(dx,dy,w,h,col)=>{D(dx+.5,dy,w-1,h,col);D(dx,dy+.5,w,h-1,col);};
 blob(-6,-11,12,10,a[0]);blob(-6,-12,8,8,a[1]);blob(-1,-11,7,8,a[1]);blob(-4,-13,8,6,a[2]);blob(-5,-10,5,5,a[2]);blob(-3,-13,4,3,a[3]);D(-4,-10,2,.5,a[3]);D(1,-8,2,.5,a[2]);D(3,-4,2,.5,a[0]);D(-1,-2,3,.5,a[0]);
}
export function palmeira(P,x,y,t,seed=0){
 const sway=Math.sin(t*1.25+seed)*1.25,tx=x+1+sway,ty=y-13;
 P(x-3,y+1,12,2,'rgba(21,52,55,.22)');P(x,y-10,2,11,'#795339');P(x+.5,y-10,.5,11,'#C18C56');P(x+1,y-13,1.5,5,'#916744');for(let i=0;i<4;i++)P(x,y-2-i*2,2,.5,'#624731');
 for(const [dx,dy,len] of [[-8,1,6],[8,1,6],[-6,-3,6],[6,-3,6],[-4,5,5],[4,5,5]]){for(let k=0;k<len;k++){const q=k/(len-1),xx=tx+dx*q,yy=ty+dy*q+q*q*2;P(xx-1,yy,2,2,'#215C48');P(xx-.5,yy-.5,1.5,1,'#58A568');}}
 P(tx-2,ty-2,4,3,'#4B9B5C');P(tx-1,ty,2,2,'#B78A4C');
}
export function carroAmbiente(P,x,y,cor,up=false){
 P(x-2,y-1,8,11,'rgba(12,25,36,.20)');P(x-1,y,6,9,'#203145');P(x,y-.5,4,10,cor);P(x-.5,y+1,5,7,cor);P(x+.5,y+2,3,5,'#BCCED4');P(x+.5,y+2,3,1.5,'#365D76');P(x+.5,y+6,3,1,'#395C73');P(x,y+1,4,.5,'rgba(255,255,255,.45)');P(x+4,y+1,1,6,'rgba(0,0,0,.24)');
 for(const dx of [0,3]){P(x+dx,y+(up?0:8),1,1,'#FFE9A4');P(x+dx,y+(up?8:0),1,1,'#DF5958');}
}
export function barcoVivo(P,x,y,t,cor='#3B94B7'){
 const bob=Math.sin(t*2+x*.1)*.75;y+=bob;
 P(x-9,y+4,21,3,'rgba(11,53,78,.22)');P(x-10,y,22,5,'#183D55');P(x-8,y+4,18,1,'#102D46');P(x-10,y-1,22,2,'#F8F2DC');P(x-8,y+1,18,2,cor);
 P(x-4,y-6,11,6,'#D6E5DF');P(x-3,y-5,9,3,'#376C87');P(x-3,y-5,1,2,'#BEE9EB');P(x-5,y-7,13,1,'#F8F5E8');P(x+7,y-1,2,2,'#F2AA57');P(x-7,y+2,2,1,'#F2AA57');
}
export function quiosque(P,x,y,cor){
 P(x-1,y+7,13,3,'rgba(45,40,38,.20)');P(x,y+1,11,7,'#EAD9BE');P(x+8,y+1,3,7,'#BDA688');P(x+1,y+3,8,3,'#25485B');P(x+2,y+3,2,1,'#A9D8D5');P(x+1,y+6,8,1,'#916B47');P(x-1,y-2,13,3,cor);P(x,y-3,11,1,cor);for(let i=0;i<12;i+=3)P(x-1+i,y-2,1,3,'#FFF0D5');P(x-1,y+1,13,.5,'#5B4B49');P(x+1,y+7,2,1,'#624A36');P(x+8,y+7,2,1,'#624A36');
}
export function ondas(P,x,y,t,seed){
 const a=Math.sin(t*1.6+seed*.57),b=Math.sin(t*.8+seed*.24);
 P(x+a*1.5,y,1.5,2,'rgba(235,255,249,.82)');P(x+2+a,y+2,2,1,'rgba(208,250,244,.65)');P(x+4+b*2,y+4,2.5,.5,'rgba(180,245,239,.45)');
 if(Math.sin(t+seed)>.25)P(x+9+b*2,y+1,3,.5,'rgba(204,247,243,.36)');
}
