// Time-based poses. All displacement is render-only, never changes collisions or coordinates.
export const DURATIONS=Object.freeze({wave:3200,dance:6500,clap:3200,cheer:3800,heart:3000,sit:0,starburst:4000,victoryspin:4500,laugh:3200,bow:2300,thumb:2800});
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const mix=(a,b,k)=>a+(b-a)*k;
export function gestureFrame(id,elapsed){
 const dur=DURATIONS[id];if(dur===undefined)return null;
 const age=Math.max(0,Number(elapsed)||0),t=age/1000,k=id==='sit'?1:ease(age/220)*ease((dur-age)/350),s=Math.sin(t*9),c=Math.cos(t*9),beat=Math.sin(t*10);
 let x=0,y=0,rot=0,sx=1,sy=1,left=[-3.0,-3.0,-3.1,-2.2],right=[3.0,-3.0,3.1,-2.2],step=0,arms=true;
 switch(id){
 case 'wave':right=[3.9,-4.7,4.2+s*.85,-6.9];rot=-.06;break;
 case 'dance':x=Math.sin(t*5)*1.15;y=-Math.abs(beat)*.95;rot=Math.sin(t*5)*.15;left=[-3.7,-3.7,-4.0,-5.2-s];right=[3.7,-3.7,4.0,-5.2+s];step=beat>0?1:-1;break;
 case 'clap':{const w=(1-Math.cos(t*13))*.5;left=[-2.3,-3.5,-.35-w*1.4,-4];right=[2.3,-3.5,.35+w*1.4,-4];y=-.2*w;break;}
 case 'cheer':y=-Math.abs(Math.sin(t*6))*2.0;left=[-3.6,-5.5,-4,-7.2];right=[3.6,-5.5,4,-7.2];rot=s*.07;break;
 case 'heart':left=[-2.4,-4.0,-.55,-5.2];right=[2.4,-4.0,.55,-5.2];sy=1+.025*s;break;
 case 'laugh':x=s*.24;y=-Math.abs(s)*.5;rot=s*.08;left=[-2.3,-3.3,-1.0,-3.2];right=[2.3,-3.3,1.0,-3.2];break;
 case 'bow':{const bend=Math.sin(Math.PI*clamp(age/dur));rot=.28*bend;sy=1-.22*bend;y=.9*bend;left=[-3.2,-3.0,-2.3,-2.0];right=[3.2,-3.0,2.3,-2.0];break;}
 case 'thumb':right=[3.3,-4.0,4.0,-5.5];rot=-.04;break;
 case 'sit':sy=.82;y=.65;arms=false;break;
 case 'starburst':y=-Math.abs(s)*1.15;left=[-3.7,-4.4,-4.9,-5.0];right=[3.7,-4.4,4.9,-5.0];break;
 case 'victoryspin':sx=Math.max(.42,Math.abs(Math.cos(t*5)));y=-Math.abs(s)*1.3;rot=Math.sin(t*5)*.18;left=[-3.7,-4.4,-4.9,-5.0];right=[3.7,-4.4,4.9,-5.0];break;
 }
 const idleL=[-2.4,-3.2,-2.4,-2.1],idleR=[2.4,-3.2,2.4,-2.1];
 return {x:x*k,y:y*k,rot:rot*k,sx:mix(1,sx,k),sy:mix(1,sy,k),left:left.map((v,i)=>mix(idleL[i],v,k)),right:right.map((v,i)=>mix(idleR[i],v,k)),step:k>.5?step:0,arms,k,age,t};
}
export function gestureClock(p,old,now=Date.now()){
 const id=p?.gesto;if(!Object.hasOwn(DURATIONS,id))return {gesto:null,gestoInicio:0,gestoAte:0};
 const token=Number.isSafeInteger(p.gestoSeq)&&p.gestoSeq>0?p.gestoSeq:null;
 const same=old?.gesto===id&&old?.room===p.room&&(token===null||old.gestoSeq===token);
 if(same&&Number.isFinite(old.gestoInicio))return {gesto:id,gestoInicio:old.gestoInicio,gestoAte:old.gestoAte};
 return {gesto:id,gestoInicio:now,gestoAte:now+DURATIONS[id]};
}
export function drawPoseArms(ctx,look,pose){
 if(!pose?.arms)return;
 const skin=/^#[0-9a-f]{6}$/i.test(look?.skin||'')?look.skin:'#D3A17D',shirt=/^#[0-9a-f]{6}$/i.test(look?.shirt||'')?look.shirt:'#4C799B';
 const uniforms={policial:'#243D63',medico:'#F4F4F4',bombeiro:'#AD473B',obra:'#F0A345',batman:'#20232B',aranha:'#B82E37',robo:'#AAB6BC',astronauta:'#E4E9E9'};
 const sleeve=uniforms[look?.fantasia]||shirt;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(const [side,arm] of [[-1,pose.left],[1,pose.right]]){
  const [ex,ey,hx,hy]=arm;const shoulder=side*2.05;
  const line=(color,width,x,y,u,v)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();};
  line('#27323B',1.35,shoulder,-4.15,ex,ey);line(sleeve,.9,shoulder,-4.15,ex,ey);
  line('#27323B',1.2,ex,ey,hx,hy);line(skin,.76,ex,ey,hx,hy);
  ctx.fillStyle=skin;ctx.fillRect(hx-.55,hy-.5,1.1,1.0);
 }
 ctx.restore();
}
export function gestureEffects(ctx,id,x,y,frame,scale=1){
 if(!frame||frame.k<.02||id==='sit')return;const t=frame.t,k=frame.k;
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.globalAlpha*=k;
 const dot=(x,y,c,r=.55)=>{ctx.fillStyle=c;ctx.fillRect(x-r,y-r,r*2,r*2);};
 if(id==='heart'){for(let i=0;i<3;i++){const q=(t*.85+i/3)%1;const xx=(i-1)*2+Math.sin(t+i)*1.2,yy=-9-q*6;ctx.fillStyle=i===1?'#FF799F':'#FFB2CB';ctx.fillRect(xx-1,yy,1,1);ctx.fillRect(xx+1,yy,1,1);ctx.fillRect(xx-1,yy+1,3,1);ctx.fillRect(xx,yy+2,1,1);}}
 if(id==='dance'||id==='laugh'||id==='thumb'){ctx.font='bold 5px sans-serif';ctx.textAlign='center';ctx.fillStyle=id==='dance'?'#72E7E1':'#FFE49D';ctx.strokeStyle='#233549';ctx.lineWidth=.7;const txt=id==='dance'?'♪':id==='laugh'?'Ha!':'✓';ctx.strokeText(txt,5+Math.sin(t*3),-10-(t%1)*3);ctx.fillText(txt,5+Math.sin(t*3),-10-(t%1)*3);}
 if(id==='cheer'||id==='starburst'||id==='victoryspin'||id==='clap'||id==='wave'){const count=id==='wave'?3:id==='clap'?4:10;for(let i=0;i<count;i++){const q=(t*1.4+i/count)%1,ang=i*2.399+t*.6;const cx=id==='wave'?4:id==='clap'?0:0,cy=id==='wave'?-7:id==='clap'?-4:-6;ctx.globalAlpha=k*(1-q);dot(cx+Math.cos(ang)*(1+q*5),cy+Math.sin(ang)*(1+q*4),['#FFE49D','#75E8D8','#F9A8CA'][i%3],id==='clap'?.35:.55);}}
 ctx.restore();
}
