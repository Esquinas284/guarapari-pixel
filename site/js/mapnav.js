export function limitar(v,min,max){return Math.max(min,Math.min(max,v));}
export function cameraMapa(w,h,worldW,worldH,zoom=1,cx=worldW/2,cy=worldH/2){const escala=Math.min(w/worldW,h/worldH)*limitar(zoom,1,8);const hw=w/(2*escala),hh=h/(2*escala);return {w,h,worldW,worldH,zoom:limitar(zoom,1,8),escala,cx:hw>=worldW/2?worldW/2:limitar(cx,hw,worldW-hw),cy:hh>=worldH/2?worldH/2:limitar(cy,hh,worldH-hh)};}
export const tela=(c,p)=>({x:(p.x-c.cx)*c.escala+c.w/2,y:(p.y-c.cy)*c.escala+c.h/2});
export const mundo=(c,p)=>({x:(p.x-c.w/2)/c.escala+c.cx,y:(p.y-c.h/2)/c.escala+c.cy});
export function zoomMapa(c,z,p={x:c.w/2,y:c.h/2}){const at=mundo(c,p),n=cameraMapa(c.w,c.h,c.worldW,c.worldH,z,c.cx,c.cy);return cameraMapa(c.w,c.h,c.worldW,c.worldH,z,at.x-(p.x-c.w/2)/n.escala,at.y-(p.y-c.h/2)/n.escala);}
export function moverMapa(c,dx,dy){return cameraMapa(c.w,c.h,c.worldW,c.worldH,c.zoom,c.cx-dx/c.escala,c.cy-dy/c.escala);}
