/* Plus One: everybody at the party, drawn by hand in code.
   One shared frame, in rough millimetres: the head's centre is 0,0, chin about +118, shoulders about +190, feet about +1440.
   Each person is baked into layers (back, body, head, front); eyes, brows, nose and mouth are drawn live on top so they can look, blink and talk. */
(function(){
'use strict';
const TAU=Math.PI*2;
/* ---------- shapes ---------- */
// a smooth line through points; a third value of 1 makes that point a sharp corner
function spline(p,pts,closed=true){
  const n=pts.length,g=i=>closed?pts[(i+n)%n]:pts[Math.max(0,Math.min(n-1,i))];
  p.moveTo(pts[0][0],pts[0][1]);
  for(let i=0;i<(closed?n:n-1);i++){
    const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),k=.17;
    const b1=b[2]?[b[0]+(c[0]-b[0])*.3,b[1]+(c[1]-b[1])*.3]:[b[0]+(c[0]-a[0])*k,b[1]+(c[1]-a[1])*k];
    const c1=c[2]?[c[0]-(c[0]-b[0])*.3,c[1]-(c[1]-b[1])*.3]:[c[0]-(d[0]-b[0])*k,c[1]-(d[1]-b[1])*k];
    p.bezierCurveTo(b1[0],b1[1],c1[0],c1[1],c[0],c[1]);
  }
  if(closed)p.closePath();
  return p;
}
const S=(...pts)=>spline(new Path2D(),pts,true);
const L=(...pts)=>spline(new Path2D(),pts,false);
// right half, top to bottom, mirrored into a whole
function M(...r){const l=r.slice().reverse().filter(q=>q[0]!==0).map(q=>[-q[0],q[1],q[2]]);return S(...r,...l)}
const E=(x,y,rx,ry=rx,rot=0)=>{const p=new Path2D();p.ellipse(x,y,rx,ry,rot,0,TAU);return p};
const join=(...ps)=>{const p=new Path2D();ps.forEach(q=>p.addPath(q));return p};
function limb(pts,w0,w1){ // tapered tube along a bent line
  const P=[];const n=16;const c=t=>{const [a,b,d]=pts,u=1-t;return[u*u*a[0]+2*u*t*(2*b[0]-(a[0]+d[0])/2)+t*t*d[0],u*u*a[1]+2*u*t*(2*b[1]-(a[1]+d[1])/2)+t*t*d[1]]};
  const L1=[],R1=[];
  for(let i=0;i<=n;i++){const t=i/n,q=c(t),e=c(Math.min(1,t+.02)),s=c(Math.max(0,t-.02));let dx=e[0]-s[0],dy=e[1]-s[1];const m=Math.hypot(dx,dy)||1;dx/=m;dy/=m;
    const w=w0+(w1-w0)*t;L1.push([q[0]-dy*w,q[1]+dx*w]);R1.push([q[0]+dy*w,q[1]-dx*w])}
  P.push(...L1,...R1.reverse());return S(...P);
}
/* ---------- colour ---------- */
const hex=h=>{h=h.replace('#','');return[0,2,4].map(i=>parseInt(h.substr(i,2),16))};
const mix=(a,b,t)=>{const A=hex(a),B=hex(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const alpha=(h,a)=>`rgba(${hex(h).join(',')},${a})`;
const dark=(c,t=.3)=>mix(c,'#3a1238',t),lite=(c,t=.3)=>mix(c,'#fff0d8',t);
/* ---------- grain: speckled shading, like dry gouache ---------- */
let NOISE=null;
function noise(){if(NOISE)return NOISE;const c=document.createElement('canvas');c.width=c.height=192;const x=c.getContext('2d'),d=x.createImageData(192,192);
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<d.data.length;i+=4){const v=r();d.data[i+3]=v<.5?0:Math.min(255,(v-.5)*560)}x.putImageData(d,0,0);return NOISE=c}
let TMP=null;
function grain(c,path,col,g,a=1){ // g: [x0,y0,x1,y1] clear at the first point, full at the second
  const cv=c.canvas;if(!TMP)TMP=document.createElement('canvas');
  if(TMP.width<cv.width||TMP.height<cv.height){TMP.width=Math.max(TMP.width,cv.width);TMP.height=Math.max(TMP.height,cv.height)}
  const t=TMP.getContext('2d');t.setTransform(1,0,0,1,0,0);t.globalCompositeOperation='source-over';t.clearRect(0,0,TMP.width,TMP.height);
  t.setTransform(c.getTransform());const q=t.createLinearGradient(...g);q.addColorStop(0,alpha(col,0));q.addColorStop(1,alpha(col,a));t.fillStyle=q;t.fill(path);
  t.setTransform(1,0,0,1,0,0);t.globalCompositeOperation='destination-in';t.fillStyle=t.createPattern(noise(),'repeat');t.fillRect(0,0,cv.width,cv.height);
  c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(TMP,0,0,cv.width,cv.height,0,0,cv.width,cv.height);c.restore();
}
// flat colour with a hard-edged shadow along its right side
function cel(c,path,col,o={}){
  const {sh=dark(col,.32),dx=22,dy=6,g=.55,pat}=o;
  c.fillStyle=col;c.fill(path);
  c.save();c.clip(path);if(pat)pat(c);
  if(dx||dy){const inv=new Path2D();inv.rect(-3000,-3000,6000,6000);inv.addPath(path,new DOMMatrix([1,0,0,1,-dx,-dy]));
    c.globalAlpha=pat?.75:1;c.globalCompositeOperation=pat?'multiply':'source-over';c.fillStyle=pat?mix(sh,'#c79ab0',.45):sh;c.fill(inv,'evenodd')}
  c.restore();
  if(g){c.save();c.clip(path);const b=o.box||[-60,0,190,120];grain(c,path,o.gc||sh,b,g);c.restore()}
}
const line=(c,p,col,w,a=1)=>{c.save();c.globalAlpha=a;c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.stroke(p);c.restore()};
const fill=(c,p,col,a=1)=>{c.save();c.globalAlpha=a;c.fillStyle=col;c.fill(p);c.restore()};
/* ---------- patterns ---------- */
const stripes=(col,step,w,ang=0)=>c=>{c.save();c.rotate(ang);c.strokeStyle=col;c.lineWidth=w;for(let x=-1600;x<1600;x+=step){c.beginPath();c.moveTo(x,-1800);c.lineTo(x,1800);c.stroke()}c.restore()};
const checks=(a,b,step)=>c=>{c.save();c.globalAlpha=.55;stripes(a,step,step*.34,.06)(c);stripes(b,step,step*.34,.06+Math.PI/2)(c);c.restore()};
const dots=(cols,step,r,fn)=>c=>{let k=0;for(let y=100;y<1000;y+=step)for(let x=-460+(k++%2)*step/2;x<460;x+=step){c.fillStyle=cols[Math.abs((x*7+y*3|0))%cols.length];const jx=Math.sin(x*3+y)*step*.18,jy=Math.cos(y*5+x)*step*.18;fn?fn(c,x+jx,y+jy,r):(c.beginPath(),c.arc(x+jx,y+jy,r,0,TAU),c.fill())}};
const flower=(c,x,y,r)=>{for(let i=0;i<5;i++){c.beginPath();c.ellipse(x+Math.cos(i*TAU/5+x)*r*.7,y+Math.sin(i*TAU/5+x)*r*.7,r*.55,r*.4,i*TAU/5+x,0,TAU);c.fill()}const f=c.fillStyle;c.fillStyle='#ffd257';c.beginPath();c.arc(x,y,r*.35,0,TAU);c.fill();c.fillStyle=f};

/* ---------- body parts ---------- */
function neck(c,p){const k=p.skin,w=p.neckW||46;const n=S([-w,60],[w,60],[w+4,150],[w+46,186],[0,262],[-w-46,186],[-w-4,150]);
  cel(c,n,k.base,{sh:k.shade,dx:16,g:0});c.save();c.clip(n);fill(c,S([-110,50],[110,50],[p.jaw+14,112],[24,158],[-30,150],[-80,110]),k.deep,.62);c.restore()}
const ARMS={
  down:s=>[[s*139,268],[s*196,456],[s*178,664]],
  hip:s=>[[s*139,268],[s*272,420],[s*150,560]],
  glass:s=>[[s*139,268],[s*214,470],[s*92,340]],
  hold:s=>[[s*139,268],[s*216,466],[s*66,446]],
  up:s=>[[s*139,268],[s*232,440],[s*146,300]],
};
function hand(c,k,x,y,rot,s=1){c.save();c.translate(x,y);c.rotate(rot);c.scale(s,1);
  cel(c,S([-26,-22],[24,-24],[34,14],[26,56],[4,72],[-22,60],[-32,14]),k.base,{sh:k.shade,dx:12,g:0});
  line(c,L([2,24],[4,64]),k.deep,3,.5);line(c,L([-13,22],[-13,56]),k.deep,3,.5);line(c,L([16,22],[19,52]),k.deep,3,.5);
  cel(c,S([-30,-8],[-20,-14],[-34,30],[-50,38],[-48,18]),k.base,{sh:k.shade,dx:6,g:0});c.restore()}
function glassOf(c,x,y,col){ // a drink in the hand
  fill(c,S([x-30,y-96,1],[x+30,y-96,1],[x+23,y+6],[x-23,y+6]),'#fff',.34);fill(c,S([x-28,y-62,1],[x+28,y-62,1],[x+23,y+4],[x-23,y+4]),col,.85);
  fill(c,E(x,y-62,28,6),lite(col,.45));line(c,L([x-19,y-86],[x-15,y-10]),'#fff',5,.75)}
function arm(c,p,s,pose,col,o={}){
  const a=ARMS[pose](s),sw=p.sw||186,sc=sw/186;a[0][0]*=sc;a[1][0]*=sc;
  const k=p.skin,[A,B,C]=a,ang=Math.atan2(C[1]-B[1],C[0]-B[0])-Math.PI/2;
  const bare=o.bare;
  if(bare){cel(c,limb(a,46*(p.limb||1),25),k.base,{sh:k.shade,dx:14,g:.2})}
  if(o.empty);else if(!o.metal)hand(c,k,C[0]+Math.sin(-ang)*18,C[1]+Math.cos(ang)*18,ang,s);
  else metalHand(c,C[0],C[1],ang,s);
  if(!bare){const up=o.short?[A,[(A[0]+B[0])/2,(A[1]+B[1])/2+10],[A[0]+(B[0]-A[0])*.8,A[1]+(B[1]-A[1])*.8]]:a;
    if(o.short)cel(c,limb([[A[0]*.96+B[0]*.04,A[1]+60],B,C],34,24),k.base,{sh:k.shade,dx:12,g:.2});
    if(o.short&&!o.metal)hand(c,k,C[0]+Math.sin(-ang)*18,C[1]+Math.cos(ang)*18,ang,s);
    cel(c,limb(up,(o.w||58)*(p.limb||1),o.short?58:(o.cuffW||37)),col,{dx:16,pat:o.pat,box:[-100,200,260,640],g:.4});
    line(c,L([B[0]-s*30,B[1]-34],[B[0]+s*2,B[1]-6],[B[0]+s*30,B[1]-14]),dark(col,.5),4,.45);
    if(o.cuff&&!o.short){c.save();c.translate(C[0],C[1]);c.rotate(ang);cel(c,S([-34,-16,1],[34,-16,1],[33,12,1],[-33,12,1]),o.cuff,{dx:12,g:0});c.restore()}}
  return C;
}
function metalHand(c,x,y,rot,s){c.save();c.translate(x,y);c.rotate(rot);c.scale(s,1);
  for(const [fx,l,b] of[[-18,58,-6],[-5,70,-1],[8,68,3],[20,56,8]]){line(c,L([fx*.7,8],[fx,30],[fx+b,8+l]),'#c9c6d6',9);line(c,L([fx*.7-2,8],[fx-2,30],[fx+b-2,6+l]),'#fff',3,.8);}
  line(c,L([-14,2],[-34,22],[-36,42]),'#c9c6d6',9);fill(c,E(0,2,22,16),'#a9a5bd');fill(c,E(-3,-1,15,9),'#f4f2fb');c.restore()}
function torso(p,o={}){const w=p.sw||186,n=(p.neckW||46)+8,b=p.belly||0;
  return M([0,206],[n+4,168],[n+52,180],[w*.92,204],[w+6,262],[w-14,380],[w-26+b,520],[w-22+b,(o.hem||660)],[0,(o.hem||660)+10])}
function legs(c,p,col,shoe='#2a1a30',o={}){
  const w=o.w||62;for(const s of[-1,1])cel(c,S([s*8,620],[s*(118+(p.belly||0)*.7),620],[s*(104),1000],[s*(66+w*.4),1392],[s*(66-w*.62),1392],[s*14,900]),s>0?dark(col,.16):col,{dx:14,box:[0,600,0,1500],g:.5});
  for(const s of[-1,1])cel(c,S([s*30,1382],[s*100,1382],[s*128,1424],[s*122,1442,1],[s*26,1442,1]),shoe,{dx:8,dy:8,g:0})}
function skirt(c,p,col,o={}){const h=o.len||1120;
  for(const s of[-1,1]){cel(c,limb([[s*46,h-60],[s*50,(h+1380)/2],[s*48,1390]],30,18),o.skin||p.skin.base,{sh:p.skin.shade,dx:10,g:0});cel(c,S([s*22,1384],[s*66,1376],[s*92,1428],[s*84,1442,1],[s*20,1442,1]),o.shoe||'#2a1a30',{dx:6,g:0})}
  cel(c,M([0,560],[130,570],[(o.flare||190),h],[0,h+16]),col,{pat:o.pat,dx:26,box:[0,560,0,1300],g:.5});
  for(const x of[-70,10,84])line(c,L([x*.6,680],[x,h-30]),dark(col,.5),4,.35)}
// a jacket with lapels, open over whatever is under it
function jacket(c,p,col,o={}){
  const t=torso(p,{hem:o.hem||700});
  c.save();c.clip(t);if(o.under){fill(c,t,o.under);if(o.underPat)o.underPat(c);grain(c,t,'#3a1238',[-20,200,90,520],.45)}
  c.restore();
  const w=o.open||62,hem=o.hem||700,b=o.button||470;
  for(const s of[-1,1]){const half=new Path2D();const hp=S([s*40,150],[s*620,150],[s*620,1100],[s*(o.apart||14),1100],[s*(o.apart||6),b,1],[s*w,206,1]);
    c.save();c.clip(t);c.clip(hp);cel(c,t,col,{pat:o.pat,dx:20,box:[-80,240,230,720],g:.5});c.restore()}
  if(o.lapel!==false)for(const s of[-1,1]){const lp=S([s*48,150,1],[s*84,172,1],[s*(116),268,1],[s*88,286,1],[s*108,306,1],[s*6,b,1],[s*30,300]);
    c.save();c.clip(t);fill(c,lp,dark(col,.55),.35);c.translate(-4,-6);cel(c,lp,o.lapel||lite(col,.1),{dx:8,g:0});c.restore()}
  c.save();c.clip(t);line(c,L([w*.1,b],[w*.12,hem]),dark(col,.6),5,.6);
  if(o.buttons)for(const y of o.buttons){fill(c,E(-14+(o.bx||0),y,11),dark(col,.6));fill(c,E(-17+(o.bx||0),y-3,5),lite(col,.4))}
  line(c,L([-120,560],[-70,552]),dark(col,.6),5,.6);line(c,L([70,552],[124,560]),dark(col,.6),5,.6);c.restore();
}
function collar(c,col,spread=1){for(const s of[-1,1])cel(c,S([s*20,140,1],[s*58,128,1],[s*(74*spread),178,1],[s*34,236,1],[0,196,1]),col,{dx:8,g:0})}

/* ---------- the live face ---------- */
function eye(c,p,x,y,s,st,far){ // s: which side (-1 left, 1 right)
  const e=p.eye,k=p.skin,w=(e.w||27)*far,h=(e.h||14),tilt=(e.tilt||0)*s,lid=e.lid||.2;
  const sm=Math.max(0,st.smile),open=Math.max(.02,1-st.blink)*(1-sm*.22)*(1+st.brow*.12);
  c.save();c.translate(x,y);c.rotate(tilt);
  const up=-h*open*1.05,lo=h*.62*(1-sm*.45);
  if(p.bags){line(c,L([-w*.8,h+7],[0,h+13],[w*.8,h+6]),k.deep,4,.42*p.bags);fill(c,S([-w,h*.6],[0,h+4],[w,h*.6],[w*.7,h+11],[0,h+15],[-w*.7,h+11]),k.shade,.5*p.bags)}
  fill(c,S([-w-7,2],[-w*.4,-h-9],[w*.4,-h-9],[w+7,2],[w*.5,h*.4],[-w*.5,h*.4]),e.shadow||k.shade,e.shadow?.85:.62);
  const alm=S([-w,3],[-w*.35,up],[w*.35,up*.96],[w,0],[w*.4,lo],[-w*.4,lo]);
  if(st.blink<.86){
    fill(c,alm,e.white||'#fbeee2');c.save();c.clip(alm);
    const gx=st.gx*w*.34,gy=st.gy*h*.4,r=e.r||13.5;
    fill(c,E(gx,gy-1,r),dark(e.iris,.5));fill(c,E(gx,gy-1,r-2.6),e.iris);fill(c,E(gx,gy+3,r-5),lite(e.iris,.35),.7);fill(c,E(gx,gy-1,r*.5),'#1c0d1f');
    fill(c,S([-w-4,up-10],[w+4,up-10],[w+4,up*.35+lid*h],[0,up*.62+lid*h],[-w-4,up*.35+lid*h]),k.deep,.34);
    fill(c,E(gx-r*.42,gy-r*.5,3.6),'#fff');fill(c,E(gx+r*.4,gy+r*.35,1.8),'#fff',.8);c.restore();
  }
  // upper lid, heavy; lower lid, light
  line(c,L([-w-1,4],[-w*.35,up-.5],[w*.35,up*.96-.5],[w+1,1]),e.line||'#2b1226',e.lash?6.5:4.6);
  if(e.lash){for(const q of[0,1,2])line(c,L([s*w*(.62+q*.16),up*(.7-q*.26)],[s*(w*(.62+q*.16)+9),up*(.7-q*.26)-8+q*2]),e.line||'#2b1226',3.4)}
  line(c,L([-w*.8,lo*.62+1],[0,lo+1],[w*.8,lo*.6]),k.deep,2.6,.6);
  if(open>.5)line(c,L([-w*.9,up*.6-6],[0,up-7-lid*4],[w*.9,up*.55-6]),k.deep,3,.55);
  if(p.crow){line(c,L([s*(w+8),-2],[s*(w+22),-8]),k.deep,3,.5*p.crow+sm*.3);line(c,L([s*(w+8),6],[s*(w+24),9]),k.deep,3,.5*p.crow+sm*.3)}
  c.restore();
}
function drawFace(c,p,st){
  const k=p.skin,yaw=Math.max(-1,Math.min(1,st.yaw)),pit=st.pitch||0,R=v=>yaw*v*1.45;const F=p.fs||1;c.save();c.translate(0,p.fy||0);c.scale(F,F);
  const ey=(p.eyeY||-6)+pit*7,sx=p.eyeX||41,sm=st.smile;
  const farL=1-Math.max(0,-yaw)*.3,farR=1-Math.max(0,yaw)*.3;
  // cheeks
  const cy=36+pit*8-Math.max(0,sm)*5;
  c.save();for(const s of[-1,1]){const g=c.createRadialGradient(s*52+R(14),cy,2,s*52+R(14),cy,32);g.addColorStop(0,alpha(k.blush,(p.blush||.45)+Math.max(0,sm)*.18));g.addColorStop(1,alpha(k.blush,0));c.fillStyle=g;c.fillRect(s*52-40+R(14),cy-34,80,68)}c.restore();
  if(p.freckles){for(let i=0;i<34;i++){const a=i*2.4,q=Math.sqrt(i/34);fill(c,E(R(16)+Math.cos(a)*q*70,24+pit*8+Math.sin(a)*q*19,2.3+(i%3)*.6),p.freckles,.75)}}
  eye(c,p,-sx+R(15),ey,-1,st,farL);eye(c,p,sx+R(15),ey,1,st,farR);
  // brows
  const b=p.brow,by=ey-(b.y||34)-st.brow*11;
  for(const s of[-1,1]){const f=s<0?farL:farR,x=s*(sx+1)+R(17),w=(b.w||31)*f,t=b.t||8,an=.09-(b.ang||0)*.8+st.worry*.26-st.cross*.3;
    c.save();c.translate(x,by+(s>0?-(st.quirk||0)*9:0));c.rotate(s*an);
    fill(c,S([-s*w,t*.2],[-s*w*.4,-t*.72],[s*w*.35,-t*.8-(b.arch||0)],[s*w*1.06,t*.55-(b.arch||0)*.3],[s*w*.3,t*.35-(b.arch||0)*.7],[-s*w*.4,t*.72],[-s*w,t*1.1]),b.col);
    if(b.wild)for(let i=0;i<5;i++)line(c,L([s*(-w*.7+i*w*.38),-2],[s*(-w*.6+i*w*.42),-t-5]),b.col,3.4);c.restore()}
  // nose: a lit side and a shadow side
  const n=p.nose,ny=(n.y||34)+pit*10-sm*1.5,tx=R(25)+(n.x||0),br=n.w||21,bt=ey+4,bx=R(13);
  fill(c,S([bx+7,bt-22],[bx+(n.br||9),bt+8],[tx+br*.5,ny-15],[tx+br,ny-3],[tx+br*.9,ny+8],[tx+3,ny+11],[tx+4,ny-6],[tx+2+(n.hook||0)*.3,ny-24],[bx+2+(n.hook||0),bt+10]),k.shade,.95);
  fill(c,S([tx-br*.95,ny+4],[tx,ny+11],[tx+br*.95,ny+5],[tx+br*.5,ny+13],[tx,ny+17],[tx-br*.5,ny+12]),k.deep,.55);
  line(c,L([tx-br,ny-6],[tx-br-2,ny+3],[tx-br*.62,ny+7]),k.deep,3.4,.75);
  line(c,L([tx+br,ny-6],[tx+br+2,ny+2],[tx+br*.62,ny+7]),k.deep,3.4,.6);
  fill(c,E(tx-3,ny-6,(n.tip||7),(n.tip||7)*.75),k.light,.75);line(c,L([bx-1+(n.hook||0)*.8,bt+8],[tx-4,ny-22]),k.light,5,.45);
  // lines the face has earned
  if(p.lines){const q=p.lines;line(c,L([tx-br-7,ny],[-39+R(18)-sm*6,ny+24],[-41+R(16)-sm*7,ny+42]),k.deep,3.4,.5*q+sm*.2);line(c,L([tx+br+7,ny],[39+R(18)+sm*6,ny+24],[41+R(16)+sm*7,ny+42]),k.deep,3.4,.5*q+sm*.2);
    if(q>.7)for(const i of[0,1,2])line(c,L([-46+i*4+R(12),-62-i*13-st.brow*3],[R(14),-66-i*13-st.brow*5],[46-i*4+R(12),-61-i*13-st.brow*3]),k.deep,3,.36*q)}
  else if(sm>.2){line(c,L([tx-br-9,ny+4],[-38+R(18)-sm*6,ny+26]),k.deep,3,.35*sm);line(c,L([tx+br+9,ny+4],[38+R(18)+sm*6,ny+26]),k.deep,3,.35*sm)}
  // mouth
  const m=p.mouth,mx=R(18),my=(m.y||70)+pit*9,mw=(m.w||31)*(1+Math.max(0,sm)*.22-st.talk*.14-st.oh*.3),up=m.up||6,lo=m.lo||9,op=Math.max(st.talk,st.oh*.9)*(m.open||17);
  const cx=sm*9,lip=m.col||k.lip;
  if(op>1.2){
    fill(c,S([mx-mw,my-cx],[mx-mw*.45,my-up-op*.2],[mx,my-up*.7-op*.2],[mx+mw*.45,my-up-op*.2],[mx+mw,my-cx],[mx+mw*.5,my+op+lo*.7],[mx,my+op+lo],[mx-mw*.5,my+op+lo*.7]),lip);
    const inn=S([mx-mw*.8,my-cx*.8],[mx,my-op*.14-1],[mx+mw*.8,my-cx*.8],[mx+mw*.42,my+op*.86],[mx,my+op*.98],[mx-mw*.42,my+op*.86]);
    fill(c,inn,'#4a1024');c.save();c.clip(inn);fill(c,S([mx-mw,my-14],[mx+mw,my-14],[mx+mw*.8,my+Math.min(6,op*.34)-cx*.3],[mx,my+Math.min(8,op*.42)],[mx-mw*.8,my+Math.min(6,op*.34)-cx*.3]),m.teeth||'#fff6ea');fill(c,E(mx,my+op*1.02,mw*.44,op*.34),'#c8484f');c.restore();
  }else{
    fill(c,S([mx-mw,my-cx],[mx-mw*.36,my-up],[mx,my-up*.6],[mx+mw*.36,my-up],[mx+mw,my-cx],[mx+mw*.3,my+2+sm*2],[mx-mw*.3,my+2+sm*2]),dark(lip,.18));
    fill(c,S([mx-mw*.84,my-cx*.7],[mx,my+1+sm*3],[mx+mw*.84,my-cx*.7],[mx+mw*.42,my+lo*.8+sm*2],[mx,my+lo+sm*3],[mx-mw*.42,my+lo*.8+sm*2]),lip);
    if(sm>.55){const g=S([mx-mw*.8,my-cx*.75],[mx,my-1],[mx+mw*.8,my-cx*.75],[mx+mw*.36,my+6],[mx,my+8],[mx-mw*.36,my+6]);fill(c,g,m.teeth||'#fff6ea')}
    else line(c,L([mx-mw,my-cx],[mx-mw*.3,my+1+sm*3],[mx+mw*.3,my+1+sm*3],[mx+mw,my-cx]),dark(k.deep,.35),3.6,.85);
    line(c,L([mx-mw-3,my-cx-4],[mx-mw+1,my-cx+2]),k.deep,3.2,.6);line(c,L([mx+mw+3,my-cx-4],[mx+mw-1,my-cx+2]),k.deep,3.2,.6);
    fill(c,E(mx-6,my+lo*.45+sm*3,mw*.22,2.2),lite(lip,.6),.6);
  }
  fill(c,S([mx-18,my+lo+op+9],[mx,my+lo+op+6],[mx+18,my+lo+op+9],[mx+10,my+lo+op+14],[mx-10,my+lo+op+14]),k.shade,.8);
  if(p.liveFront)p.liveFront(c,st,{R,ey,sx,mx,my,op,sm,ny,tx,mw});
  c.restore();
}
/* ---------- the head's fixed part ---------- */
function headBase(c,p){
  const k=p.skin,j=p.jaw,ch=p.cheek,cw=p.chinW,cy=p.chinY||116,ex=p.ear||1;
  for(const s of[-1,1]){const x=s*(ch-3);cel(c,S([x-s*8,-26],[x+s*14*ex,-34*ex],[x+s*24*ex,-10],[x+s*17*ex,20],[x+s*3,34*ex]),s>0?k.shade:k.base,{sh:k.shade,dx:s<0?10:5,g:0});
    line(c,L([x+s*4,-14],[x+s*14*ex,-20],[x+s*13*ex,2],[x+s*5,12]),k.deep,3.6,.6);if(p.earring)p.earring(c,x+s*9*ex,30*ex,s)}
  const o=(p.yaw||0)*13,f=S([0,-122],[ch*.68,-106],[ch*.98,-56],[ch-o*.3,2],[j+o*.2,66],[cw+o,cy-9],[o,cy],[-cw+o,cy-9],[-j+o*.2,66],[-ch-o*.3,2],[-ch*.98,-56],[-ch*.68,-106]);
  fill(c,f,k.base);c.save();c.clip(f);
  fill(c,S([-ch-10,-130],[-ch*.2,-130],[-ch*.42,-30],[-ch*.56,40],[-j*.7,cy+10],[-ch-10,cy]),k.light,.55);
  fill(c,S([ch*.55,-140],[ch+30,-140],[ch+30,140],[cw*.4,140],[cw*.9,cy-22],[j*.62,58],[ch*.68,22],[ch*.62,-20],[ch*.8,-58]),k.shade);
  grain(c,f,k.shade,[4,0,ch*.8,34],.8);if(p.stubble)grain(c,f,k.deep,[0,48,34,cy+30],p.stubble);grain(c,f,k.light,[-10,-30,-ch,-50],.6);
  if(p.shadowTop)fill(c,S([-ch-9,-140],[ch+9,-140],[ch+9,-40],[ch*.7,p.shadowTop],[0,p.shadowTop-12],[-ch*.7,p.shadowTop],[-ch-9,-40]),k.shade,.75);
  c.restore();
}
/* ---------- skins ---------- */
const SK={
  pale:{base:'#f2bfa1',light:'#ffdcc0',shade:'#d58a7c',deep:'#a4505c',blush:'#ef6f62',lip:'#c9625f'},
  rosy:{base:'#eeb091',light:'#ffd4b4',shade:'#cd7768',deep:'#99424c',blush:'#ea5a50',lip:'#b8564f'},
  tan:{base:'#d99260',light:'#f7bd88',shade:'#ad5f49',deep:'#7c3440',blush:'#dd5c40',lip:'#a94f45'},
  olive:{base:'#dca277',light:'#f8caa0',shade:'#b26c5a',deep:'#803b48',blush:'#e0614e',lip:'#b0463f'},
  brown:{base:'#b8754c',light:'#dfa170',shade:'#8a4840',deep:'#5b2638',blush:'#c84c3c',lip:'#8e3a3f'},
  deep:{base:'#7f4a3a',light:'#b0735a',shade:'#59293a',deep:'#371530',blush:'#a8403a',lip:'#7c2f3c'},
  umber:{base:'#955a3e',light:'#c48760',shade:'#6a3339',deep:'#421a32',blush:'#b84a38',lip:'#8c3740'},
  ivory:{base:'#f0c6a2',light:'#ffe4c2',shade:'#d3917d',deep:'#a05860',blush:'#ee7a66',lip:'#c76a62'},
};
const C={}; // the cast

C.noor={mood:.25,hs:[1,1],skin:SK.brown,cheek:86,jaw:72,chinW:33,sw:182,yaw:-.3,
  eye:{iris:'#5a2f1e',w:28,h:15,lash:1,shadow:'#8c4a63',tilt:-.05},brow:{col:'#2a1420',w:33,t:10,arch:5},nose:{w:23,y:36,hook:8,tip:7},mouth:{col:'#a3243f',w:33,up:7,lo:11},crow:.5,
  earring:(c,x,y,s)=>line(c,E(x+s*2,y+32,20,29),'#f7c247',7),
  back(c){cel(c,S([-60,-168],[20,-192],[104,-160],[158,-84],[168,16],[150,104],[104,150],[40,120],[-46,120],[-112,146],[-158,96],[-166,4],[-150,-90]),'#33172f',{sh:'#1f0d22',dx:30});
    for(let i=0;i<26;i++){const a=i*TAU/26,r=1+.05*Math.sin(i*5);cel(c,E(Math.cos(a)*150*r,-12+Math.sin(a)*150*r,34,32),i%3?'#33172f':'#432040',{sh:'#1f0d22',dx:12,g:0})}},
  front(c){cel(c,S([-96,-20],[-104,-80],[-62,-132],[6,-146],[74,-128],[106,-78],[96,-14],[84,-62],[44,-100],[4,-92],[-30,-84],[-74,-52]),'#33172f',{sh:'#1f0d22',dx:14});
    for(const q of[[-86,-66,28],[-66,-104,30],[-28,-124,30],[22,-130,31],[66,-108,30],[92,-66,28],[-100,-22,24],[102,-20,24],[-106,24,22],[108,28,22]])cel(c,E(q[0],q[1],q[2]),'#33172f',{sh:'#1f0d22',dx:10,g:0});
    for(const q of[[-46,-120,24],[-30,-92,15],[-72,-88,20],[-92,-46,17],[-104,-4,16],[-60,-146,20]]){cel(c,E(q[0],q[1],q[2]),'#f3e4d4',{sh:'#c79aa0',dx:7,g:0});line(c,L([q[0]-q[2]*.5,q[1]+3],[q[0],q[1]-q[2]*.45],[q[0]+q[2]*.5,q[1]+3]),'#c79aa0',3,.7)}},
  body(c,o){skirt(c,this,'#0f7a64',{len:1150,flare:200});cel(c,torso(this),'#12866c',{box:[-60,200,180,640]});neck(c,this);
    fill(c,S([-44,196,1],[0,300,1],[44,196,1],[0,222]),this.skin.base);line(c,L([-46,190],[0,300],[46,190]),'#0b5a50',7);
    vest(c,this);arm(c,this,-1,'down','#12866c',{cuff:'#0f7a64'});const h=arm(c,this,1,o.arm||'down','#12866c');if(o.arm==='glass')glassOf(c,h[0]-6,h[1]-8,'#ff9b54')}};
function vest(c,p){const t=torso(p,{hem:640});for(const s of[-1,1]){const h=S([s*66,150],[s*420,150],[s*420,900],[s*30,900],[s*26,420]);c.save();c.clip(t);c.clip(h);
  cel(c,t,'#ff6a1f',{dx:20,sh:'#c93a2a',box:[-80,240,230,720]});fill(c,S([s*96,120,1],[s*132,120,1],[s*132,900,1],[s*96,900,1]),'#f6efe0');fill(c,S([-300,470,1],[300,470,1],[300,508,1],[-300,508,1]),'#f6efe0');fill(c,S([-300,484,1],[300,484,1],[300,493,1],[-300,493,1]),'#e8f04a');c.restore()}}

C.teddy={mood:.2,fs:1.02,hs:[1.02,1.02],skin:SK.rosy,cheek:80,jaw:82,chinW:46,chinY:120,ear:2,sw:178,belly:18,yaw:.28,lines:1,crow:1,bags:.9,blush:.62,neckW:50,
  eye:{iris:'#4f83a8',w:23,h:11.5,lid:.5,tilt:.1},brow:{col:'#f4efe6',w:32,t:12,ang:.12,wild:1},nose:{w:34,y:42,tip:14},mouth:{w:28,y:82,lo:8},
  liveFront(c,st,g){const y=g.my-20-g.sm*2,x=g.mx;cel(c,S([x,y-7],[x+22,y-13],[x+52,y+3],[x+68,y+24-g.sm*8],[x+40,y+22],[x+12,y+16+g.op*.1],[x,y+13],[x-12,y+16+g.op*.1],[x-40,y+22],[x-68,y+24-g.sm*8],[x-52,y+3],[x-22,y-13]),'#fbf6ec',{sh:'#d3b6b6',dx:7,dy:5,g:0});
    for(let i=-4;i<=4;i++)if(i)line(c,L([x+i*4,y-2],[x+i*11,y+14]),'#cfb0b0',2.6,.6)},
  back(){},front(c){for(const s of[-1,1])cel(c,S([s*76,-62],[s*96,-66],[s*108,-34],[s*104,4],[s*90,-6],[s*84,-34]),'#f4efe6',{sh:'#cbb0b6',dx:8});
    line(c,L([-46,-112],[-10,-122],[40,-114]),'#fff',7,.35)},
  body(c,o){legs(c,this,'#6d4433','#3a2020');jacket(c,this,'#9a5b3c',{under:'#f3e3c8',pat:checks('#7a3f30','#c98a4c',46),lapel:'#a86845',buttons:[500,580],hem:710});neck(c,this);collar(c,'#fbf0dc');
    cel(c,S([-16,190,1],[16,190,1],[12,216,1],[24,430,1],[0,462,1],[-24,430,1],[-12,216,1]),'#2f6d63',{dx:8,g:0});
    const x=-104,y=318;line(c,L([x,y+8],[x+8,y+54]),'#3f7a4a',6);for(let i=0;i<9;i++)cel(c,E(x+Math.cos(i*.7)*15,y+Math.sin(i*.7)*15,13),i%2?'#e9294f':'#ff5570',{dx:5,g:0});fill(c,E(x,y,9),'#b81840');
    arm(c,this,-1,'down','#9a5b3c',{pat:checks('#7a3f30','#c98a4c',46),cuff:'#fbf0dc'});if(o.item)o.item(c);const h=arm(c,this,1,o.arm||'down','#9a5b3c',{pat:checks('#7a3f30','#c98a4c',46),cuff:'#fbf0dc'});if(o.arm==='glass')glassOf(c,h[0]-6,h[1]-8,'#c9742c')}};

C.ines={mood:.1,fs:1.04,hs:[.96,1.03],skin:SK.olive,cheek:80,jaw:62,chinW:25,chinY:118,sw:164,yaw:-.38,neckW:38,limb:.86,
  eye:{iris:'#3f7355',w:29,h:15,lash:1,shadow:'#3f8f7c',tilt:-.09},brow:{col:'#33161f',w:32,t:8,arch:6},nose:{w:20,y:37,hook:10},mouth:{col:'#d2333c',w:29,up:8,lo:12},
  liveFront(c,st,g){fill(c,E(g.mx+30,g.my-20,3.6),'#5b2430')},earring:(c,x,y,s)=>{fill(c,E(x,y+8,6),'#f7c247');fill(c,S([x,y+14],[x+11,y+40],[x,y+58],[x-11,y+40]),'#f05a3c')},
  back(c){cel(c,S([0,-150],[74,-134],[112,-70],[118,40],[134,170],[128,330],[60,300],[0,240],[-60,300],[-130,340],[-136,170],[-118,40],[-112,-70],[-74,-134]),'#4a1c24',{sh:'#2a0f1c',dx:30})},
  front(c){for(const s of[-1,1]){cel(c,S([0,-134],[s*60,-128],[s*98,-76],[s*102,0],[s*116,110],[s*104,240],[s*82,180],[s*84,70],[s*80,-6],[s*58,-66]),'#5a222a',{sh:'#2f111e',dx:s>0?16:12});
      line(c,L([s*20,-122],[s*78,-60],[s*92,60],[s*100,190]),'#8a3b36',4,.6);line(c,L([s*30,-124],[s*90,-50],[s*98,80]),'#2f111e',4,.5)}},
  body(c,o){skirt(c,this,'#c4283a',{len:1190,flare:150,shoe:'#f7b733'});cel(c,torso(this),'#d8313f',{dx:20});neck(c,this);
    cel(c,S([-52,170],[-30,230],[0,254],[30,230],[52,170],[70,186],[40,270],[0,292],[-40,270],[-70,186]),this.skin.base,{sh:this.skin.shade,g:0,dx:10});
    arm(c,this,-1,'down','#fff',{bare:1});const h=arm(c,this,1,o.arm||'down','#fff',{bare:1});if(o.arm==='glass')glassOf(c,h[0]-6,h[1]-8,'#e23a4e');
    const pat=dots(['#d8313f','#1f8a7a','#fff3d6'],70,17,flower);
    for(const s of[-1,1]){const sh=S([s*62,172],[s*150,196],[s*204,280],[s*222,440],[s*196,640],[s*150,600],[s*140,430],[s*104,290]);cel(c,sh,'#f3a92e',{pat,dx:16});for(let i=0;i<7;i++)line(c,L([s*(152+i*8),606+i*5],[s*(150+i*9),650+i*5]),'#f3a92e',5)}}};

C.kit={mood:.05,fs:1.05,hs:[.97,.95],skin:SK.pale,cheek:80,jaw:66,chinW:29,chinY:112,sw:162,yaw:.22,ear:1.25,neckW:36,limb:.85,blush:.7,freckles:'#b8604e',
  eye:{iris:'#6f7d3c',w:27,h:16,lid:.05,r:14},brow:{col:'#8a5a3a',w:27,t:7,ang:-.06},nose:{w:18,y:33,tip:9},mouth:{w:30,up:5,lo:8},
  back(){},front(c){const h=S([-86,-26],[-98,-74],[-78,-128],[-20,-154],[44,-150],[90,-114],[96,-60],[86,-24],[78,-64],[46,-96],[0,-88],[-44,-98],[-76,-66]);cel(c,h,'#f7dc8c',{sh:'#c99a56',dx:16,dy:10});
    c.save();c.clip(h);fill(c,S([-92,-26],[-88,-70],[-44,-104],[0,-94],[46,-102],[84,-68],[88,-26],[100,-40],[92,-84],[40,-116],[0,-108],[-46,-118],[-96,-84]),'#7a4a34',.55);c.restore();
    for(let i=0;i<13;i++){const x=-80+i*13.5,q=Math.sin(i*.262);line(c,L([x*.9,-116-q*18],[x*1.02+6,-134-q*22],[x+12+(i*7%5)*2,-146-q*26-(i*5%7)*2.4]),i%3===1?'#e8c06c':'#f7dc8c',17);}},
  earring:(c,x,y,s)=>{if(s<0)line(c,E(x,y-2,6,8),'#4ac0b0',5)},
  body(c,o){const suit=o.suit;legs(c,this,suit?'#4d4a63':'#2b2036','#1b1220');if(suit){this.sw=182;jacket(c,this,'#5d5a78',{under:'#fdf6ea',buttons:[490,570],hem:760,lapel:'#6c6988'});this.sw=162}else{cel(c,torso(this,{hem:680}),'#fdf6ea',{sh:'#d9b9c0',dx:24,box:[-60,220,170,700]});line(c,L([0,200],[2,660]),'#d9b9c0',5);for(const y of[300,390,480,570])fill(c,E(10,y,6),'#c9a4b0')}
    neck(c,this);collar(c,'#fffaf0');if(suit)cel(c,S([-15,190,1],[15,190,1],[11,214,1],[22,400,1],[0,430,1],[-20,400,1],[-11,214,1]),'#d8313f',{dx:7,g:0});
    else{c.save();c.translate(4,204);c.rotate(.18);cel(c,S([0,0],[-44,-24],[-50,22]),'#241633',{dx:6,g:0});cel(c,S([0,0],[44,-24],[50,22]),'#241633',{dx:6,g:0});fill(c,E(0,0,11),'#3a2650');c.restore()}
    const col=suit?'#5d5a78':'#fdf6ea',sh={cuff:suit?'#fdf6ea':'#fff',w:suit?64:60,cuffW:suit?44:40};
    if(o.item){arm(c,this,-1,'hold',col,sh);o.item(c);arm(c,this,1,'hold',col,sh)}else if(suit){arm(c,this,-1,'down',col,sh);const h=arm(c,this,1,'glass',col,sh);glassOf(c,h[0]-6,h[1]-8,'#ff9b54')}else{arm(c,this,-1,'down',col,sh);const h=arm(c,this,1,'up',col,sh);
      const x=h[0]+20,y=h[1]-18;fill(c,E(x,y,150,20),'#8d88a8');fill(c,E(x,y-8,150,19),'#e7e4f2');for(let i=0;i<5;i++){const q=x-96+i*46;fill(c,E(q,y-14,17,7),'#d9a05a');cel(c,E(q,y-26,13,12),['#ff7a54','#f7c247','#ff7a54','#7fbf6a','#f7c247'][i],{dx:4,g:0})}}}};

C.bram={mood:.6,stubble:.8,hs:[1,1.04],skin:SK.tan,cheek:86,jaw:78,chinW:40,chinY:122,sw:194,yaw:-.25,lines:.65,crow:.9,blush:.4,neckW:52,
  eye:{iris:'#4a93b8',w:26,h:11,lid:.2,tilt:.02},brow:{col:'#6e5c5c',w:32,t:9,ang:.02},nose:{w:22,y:37,tip:8,hook:4},mouth:{w:44,up:4,lo:7,teeth:'#ffffff',open:17,y:74},
  back(){},front(c){cel(c,S([-88,-10],[-100,-60],[-92,-118],[-40,-164],[36,-172],[96,-138],[106,-76],[92,-12],[84,-58],[70,-88],[24,-96],[-30,-86],[-70,-62]),'#cfcbd4',{sh:'#8d7f98',dx:18,dy:8});
    for(let i=0;i<7;i++)line(c,L([-70+i*8,-70-i*4],[-52+i*18,-128-i*4],[-4+i*16,-160+i*4]),i%2?'#fff':'#9a8ea6',4,.6)},
  body(c,o){legs(c,this,'#e8dcc4','#b8743c');jacket(c,this,'#f4e6cc',{under:'#8fc3e0',open:74,button:520,lapel:'#fbf0dc',hem:720,buttons:[560]});neck(c,this);
    fill(c,S([-46,180,1],[46,180,1],[4,372,1]),this.skin.base);fill(c,S([4,180],[46,180,1],[4,372,1]),this.skin.shade,.8);for(let i=0;i<8;i++)line(c,L([-10+i*3,272+i*8],[-4+i*3,282+i*8]),'#7a5a58',3,.4);collar(c,'#a9d4ea',1.35);
    arm(c,this,-1,'down','#f4e6cc',{cuff:'#8fc3e0'});if(o.item)o.item(c);const h=arm(c,this,1,o.arm||'down','#f4e6cc',{cuff:'#8fc3e0'});if(o.arm==='glass')glassOf(c,h[0]-6,h[1]-8,'#f7d56a');fill(c,E(h[0]+20,h[1]+20,1),'#000')}};

C.aurelie={mood:0,hs:[.95,1.03],skin:SK.deep,cheek:80,jaw:62,chinW:27,chinY:122,sw:168,yaw:.34,lines:.55,crow:.6,neckW:36,limb:.86,
  eye:{iris:'#4a2418',w:28,h:13,lid:.45,lash:1,shadow:'#2f5fc4',tilt:-.07},brow:{col:'#cfc6cc',w:32,t:6,arch:8},nose:{w:25,y:36,tip:8},mouth:{col:'#b52a55',w:33,up:9,lo:13},
  earring:(c,x,y,s)=>{cel(c,E(x+s*2,y+16,11),'#f7c247',{sh:'#c9872a',dx:4,g:0});cel(c,S([x-s*6,y+30,1],[x+s*26,y+40],[x+s*30,y+92],[x-s*4,y+108,1],[x+s*8,y+68]),'#f7c247',{sh:'#c9872a',dx:8,g:0})},
  back(){},front(c){const h=S([-80,-22],[-92,-72],[-70,-124],[-16,-146],[40,-142],[82,-110],[94,-60],[82,-18],[78,-56],[50,-90],[0,-98],[-50,-88],[-74,-54]);cel(c,h,'#d9d4de',{sh:'#8f849e',dx:16,dy:8});
    c.save();c.clip(h);for(let i=0;i<150;i++){const a=i*2.399,r=Math.sqrt(i/150)*110;line(c,E(Math.cos(a)*r,-88+Math.sin(a)*r*.7,5),i%2?'#fff':'#8f849e',2.4,.55)}c.restore()},
  body(c,o){skirt(c,this,'#2348c8',{len:1300,flare:170,shoe:'#f7c247'});cel(c,torso(this),'#2a53dc',{sh:'#1b2f94',dx:22,box:[-60,200,180,640]});neck(c,this);
    cel(c,S([-44,118],[0,134],[44,118],[62,176],[100,196],[0,224],[-100,196],[-62,176]),'#2f5ae6',{sh:'#1b2f94',dx:12,g:.3});for(let i=0;i<5;i++)line(c,L([-90+i*8,220+i*56],[0,250+i*58],[96-i*8,214+i*56]),'#1b2f94',5,.5);
    arm(c,this,-1,'down','#2a53dc');if(o.item)o.item(c);const h=arm(c,this,1,o.arm||'down','#2a53dc');if(o.arm==='glass')glassOf(c,h[0]-6,h[1]-8,'#dfe9f2')}};

C.samira={mood:.1,hs:[.96,.98],skin:SK.umber,cheek:80,jaw:64,chinW:28,chinY:113,sw:166,yaw:-.2,bags:1,blush:.5,noEar:1,limb:.9,
  eye:{iris:'#53301c',w:28,h:13,lid:.75,lash:1},brow:{col:'#2a1420',w:31,t:8,ang:-.08,arch:3},nose:{w:20,y:34,tip:7},mouth:{w:30,up:7,lo:11,col:'#a14a4c'},
  back(c){cel(c,S([0,-156],[78,-138],[116,-70],[114,30],[128,130],[158,214],[0,280],[-158,214],[-128,130],[-114,30],[-116,-70],[-78,-138]),'#d9508a',{sh:'#92285f',dx:26,pat:dots(['#ffd6c2','#f7b733'],46,8)})},
  front(c){const h=new Path2D();const o=S([0,-154],[76,-138],[114,-72],[108,26],[98,90],[56,140],[40,170],[0,182],[-40,170],[-58,140],[-98,90],[-108,26],[-114,-72],[-76,-138]),n=S([0,-100],[-56,-84],[-78,-30],[-76,34],[-54,88],[-20,116],[20,116],[54,88],[76,34],[78,-30],[56,-84]);
    h.addPath(o);h.addPath(n);c.save();c.clip(h,'evenodd');cel(c,o,'#e45d95',{sh:'#a0306a',dx:20,pat:dots0(['#ffd6c2','#f7b733','#7a1f52'],44,8)});c.restore();line(c,n,'#8f2a5c',5,.7);
    cel(c,S([-60,132],[-8,168],[70,120],[104,152],[60,232],[-20,262],[-92,214],[-84,160]),'#e45d95',{sh:'#a0306a',dx:16,pat:dots0(['#ffd6c2','#f7b733','#7a1f52'],44,8)});line(c,L([-70,170],[0,204],[86,146]),'#8f2a5c',5,.55);line(c,L([-76,204],[-6,234],[74,190]),'#8f2a5c',5,.4)},
  body(c,o){legs(c,this,'#4a7fae','#f4efe6',{w:80});cel(c,torso(this,{hem:760}),'#f6d9b0',{sh:'#c98f86',dx:24,box:[-60,220,170,760]});neck(c,this);
    fill(c,S([-116,330],[-84,322],[-72,360],[-92,398],[-122,378]),'#fffaf0',.8);
    const dg=S([-86,400,1],[86,400,1],[126,560],[140,790],[-140,790],[-126,560]);cel(c,dg,'#5b8fc0',{sh:'#345c92',dx:18});line(c,L([-86,400],[-100,196]),'#5b8fc0',26);line(c,L([86,400],[100,196]),'#4a7bb0',26);fill(c,E(-86,414,9),'#f7c247');fill(c,E(86,414,9),'#f7c247');line(c,S([-52,440,1],[52,440,1],[48,540],[-48,540]),'#345c92',4);
    if(o.item){arm(c,this,-1,'hold','#f6d9b0');o.item(c);arm(c,this,1,'hold','#f6d9b0')}else{arm(c,this,-1,'down','#f6d9b0');const h=arm(c,this,1,o.arm||'down','#f6d9b0');if(o.arm==='glass')glassOf(c,h[0]-6,h[1]-8,'#ff9b54')}}};
function dots0(cols,step,r){return c=>{let k=0;for(let y=-200;y<300;y+=step)for(let x=-240+(k++%2)*step/2;x<240;x+=step){c.fillStyle=cols[Math.abs((x*7+y*3|0))%cols.length];c.beginPath();c.arc(x,y,r*(.8+.3*Math.sin(x+y*2)),0,TAU);c.fill()}}}

C.gus={mood:.1,fs:.98,hs:[1.1,1.08],skin:SK.rosy,cheek:92,jaw:86,chinW:48,chinY:120,sw:224,belly:16,yaw:.3,lines:.5,crow:.8,blush:.75,neckW:62,limb:1.16,
  eye:{iris:'#3f8a8a',w:24,h:12,lid:.25},brow:{col:'#a8431f',w:33,t:12,ang:.04,wild:1},nose:{w:27,y:36,tip:11},mouth:{w:27,y:72,lo:9},
  liveFront(c,st,g){const y=g.my-19,x=g.mx;cel(c,S([x,y-3],[x+26,y-10],[x+54,y+14],[x+34,y+18],[x,y+13],[x-34,y+18],[x-54,y+14],[x-26,y-10]),'#d4622a',{sh:'#94331f',dx:6,dy:4,g:0})},
  back(){},headAfter(c){const b=S([-94,-24],[-84,14],[-58,46],[-34,50],[-24,88],[0,94],[30,88],[40,50],[62,44],[86,12],[96,-24],[106,60],[92,142],[50,196],[0,212],[-50,198],[-94,142],[-106,60]);cel(c,b,'#cf5a26',{sh:'#8d2f1f',dx:26,dy:10,g:.7});
    c.save();c.clip(b);for(let i=0;i<34;i++){const x=-96+i*6;line(c,L([x,50+Math.abs(x)*-.2],[x*.94+Math.sin(i)*8,120],[x*.72+Math.sin(i*2)*10,196]),i%3?'#f08a42':'#8d2f1f',3.6,.5)}c.restore()},
  front(c){cel(c,S([-98,-46],[-104,-96],[-66,-160],[0,-178],[66,-160],[106,-96],[100,-46],[0,-66]),'#ff7a2a',{sh:'#c23f22',dx:20});for(let i=-4;i<=4;i++)line(c,L([i*20,-168+Math.abs(i)*7],[i*24,-70]),'#c23f22',4,.4);
    cel(c,S([-106,-40],[-108,-78],[0,-98],[110,-78],[108,-40],[0,-60]),'#ff8f3f',{sh:'#c23f22',dx:16});for(let i=-6;i<=6;i++)line(c,L([i*16,-90+Math.abs(i)*2],[i*17,-56+Math.abs(i)*2]),'#c23f22',4,.4)},
  body(c,o){legs(c,this,'#5c5148','#3b2a26',{w:80});if(o.oil){cel(c,torso(this,{hem:800}),'#ffc928',{sh:'#d08414',dx:30,box:[-60,220,220,800]});line(c,L([0,206],[2,800]),'#d08414',7);for(const y of[290,400,510,620])line(c,L([-20,y],[22,y]),'#6b3a18',9)}
      else{cel(c,torso(this,{hem:700}),'#28497e',{sh:'#1b2a5a',dx:30,box:[-60,220,220,700]});for(let i=0;i<13;i++)line(c,L([-190+i*3,250+i*36],[0,264+i*36],[196-i*3,246+i*36]),'#4f77ad',4,.35);for(const x of[-90,0,90])line(c,L([x,230],[x*1.05,690]),'#1b2a5a',10,.35)}
    neck(c,this);cel(c,S([-76,150],[0,190],[76,150],[86,196],[0,236],[-86,196]),o.oil?'#e8a81c':'#345a94',{dx:12,g:0});const col=o.oil?'#ffc928':'#28497e';
    if(o.item){arm(c,this,-1,'hold',col,{w:66});o.item(c);arm(c,this,1,'hold',col,{w:66})}else{arm(c,this,-1,'down',col,{w:66});const h=arm(c,this,1,o.arm||'down',col,{w:66});if(o.arm==='glass')glassOf(c,h[0]-6,h[1]-8,'#c9742c')}}};

C.odile={mood:.05,fs:1.03,hs:[1.03,.98],skin:SK.ivory,cheek:78,jaw:66,chinW:32,chinY:110,sw:146,yaw:-.34,lines:1,crow:1,bags:.6,h:.88,blush:.6,neckW:34,limb:.8,
  eye:{iris:'#5d84a6',w:23,h:12,lid:.35,r:12},brow:{col:'#cdbcc8',w:26,t:5,arch:7,y:42},nose:{w:19,y:40,tip:8,hook:7},mouth:{col:'#e0344f',w:24,up:6,lo:8,y:72},
  liveFront(c,st,g){const y=g.ey+3;for(const s of[-1,1]){const x=s*44+g.R(18);fill(c,E(x,y,39),'#fff',.13);line(c,E(x,y,40),'#0f7f5c',11);line(c,E(x-1,y-2,40),'#3fbf8c',4,.9);line(c,L([x-20,y-18],[x-8,y-27]),'#fff',6,.8)}line(c,L([-8+g.R(20),y-4],[g.R(22),y-9],[8+g.R(20),y-4]),'#0f7f5c',10)},
  back(c){cel(c,S([0,-150],[80,-134],[122,-70],[124,10],[112,70],[60,88],[-60,88],[-112,70],[-124,10],[-122,-70],[-80,-134]),'#d3bfe0',{sh:'#9275b4',dx:24})},
  front(c){for(const q of[[-96,-12,27],[98,-10,27],[-92,-58,29],[94,-56,29],[-68,-98,31],[72,-96,31],[-30,-122,33],[20,-126,34],[-100,30,24],[102,32,24],[-44,-88,22],[0,-94,24],[44,-88,22]]){cel(c,E(q[0],q[1],q[2]),'#e6d6f0',{sh:'#a78ac4',dx:9,g:0});line(c,L([q[0]-q[2]*.5,q[1]+4],[q[0]-2,q[1]-q[2]*.5],[q[0]+q[2]*.45,q[1]+2]),'#a78ac4',3.4,.6)}},
  body(c,o){skirt(c,this,'#3f8f5c',{len:1180,flare:160,shoe:'#7a2f3a'});const pat=dots(['#e0344f','#f08a42','#f4b8c4'],58,16,flower);cel(c,torso(this,{hem:700}),'#fdf0d8',{pat,sh:'#c79ab0',dx:20});neck(c,this);collar(c,'#fffaf0',1.2);for(let i=0;i<11;i++){const a=Math.PI*(.12+i*.076);fill(c,E(Math.cos(a)*66,176+Math.sin(a)*60,9),'#fff');fill(c,E(Math.cos(a)*66-2,174+Math.sin(a)*60,4),'#fff3d6')}
    for(const s of[-1,1]){const sh=S([s*70,176],[s*150,206],[s*172,320],[s*160,640],[s*92,690],[s*72,480],[s*66,300]);cel(c,sh,'#4da36c',{sh:'#2b6b52',dx:16})}
    if(o.item){arm(c,this,-1,'hold','#4da36c',{w:50});o.item(c);arm(c,this,1,'hold','#4da36c',{w:50})}else{arm(c,this,-1,'hold','#4da36c',{w:50});arm(c,this,1,'hold','#4da36c',{w:50});cel(c,S([-84,470],[84,470],[96,590],[-96,590]),'#7a2f3a',{sh:'#4e1b30',dx:14});line(c,L([-50,470],[0,410],[50,470]),'#7a2f3a',10);fill(c,E(0,480,11),'#f7c247')}}};

C.fenwick={mood:-.15,fs:1,hs:[.94,1.06],stubble:.5,skin:SK.pale,cheek:72,jaw:56,chinW:26,chinY:130,sw:158,yaw:.3,lines:.5,bags:.6,blush:.65,neckW:34,limb:.74,
  eye:{iris:'#6b7f8f',w:24,h:14,lid:.12},brow:{col:'#7a5038',w:28,t:7,ang:-.12},nose:{w:20,y:48,tip:9,hook:9},mouth:{w:26,y:84,up:4,lo:6},
  back(){},front(c){for(const s of[-1,1])cel(c,S([s*66,-46],[s*84,-60],[s*86,-20],[s*80,14],[s*72,-10]),'#8a5a3c',{sh:'#5c3430',dx:6});cel(c,S([-78,-70],[-66,-122],[-20,-146],[36,-144],[72,-116],[80,-70],[52,-108],[18,-100],[0,-122],[-22,-102],[-54,-108]),'#8a5a3c',{sh:'#5c3430',dx:12});
    cel(c,S([-80,-84],[0,-98],[82,-84],[80,-58],[0,-72],[-78,-58]),'#ff4f7a',{sh:'#b3244f',dx:12});line(c,L([-78,-72],[0,-86],[80,-72]),'#fff',6)},
  body(c,o){for(const s of[-1,1]){cel(c,limb([[s*56,840],[s*58,1100],[s*52,1390]],38,22),this.skin.base,{sh:this.skin.shade,dx:12,g:.2});line(c,L([s*34,1250],[s*76,1250]),'#fff',18);cel(c,S([s*24,1376],[s*74,1376],[s*112,1422],[s*108,1442,1],[s*20,1442,1]),'#e8f04a',{dx:8,g:0})}
    cel(c,M([0,620],[128,630],[134,860],[14,870],[0,760]),'#241a4a',{dx:14});cel(c,torso(this,{hem:650}),'#d9f23c',{sh:'#8fb02a',dx:20,box:[-60,220,170,650]});neck(c,this);line(c,L([-50,186],[0,226],[50,186]),'#241a4a',10);
    cel(c,S([-74,330,1],[74,330,1],[74,460,1],[-74,460,1]),'#fffaf0',{dx:6,g:0});c.save();c.fillStyle='#241a4a';c.font='700 76px "Rethink Sans",sans-serif';c.textAlign='center';c.fillText('4119',0,422);c.restore();for(const q of[[-64,340],[64,340],[-64,450],[64,450]])fill(c,E(q[0],q[1],4),'#8d88a8');
    arm(c,this,-1,'down','#d9f23c',{short:1});arm(c,this,1,o.arm||'down','#d9f23c',{short:1})}};

C.celeste={mood:0,hs:[1.02,1],skin:SK.umber,cheek:84,jaw:70,chinW:32,chinY:115,sw:184,yaw:-.28,bags:.85,neckW:42,crow:.3,
  eye:{iris:'#3e2015',w:28,h:13,lid:.6,lash:1},brow:{col:'#1f0f1c',w:32,t:9,ang:.03,arch:3},nose:{w:25,y:35,tip:9},mouth:{w:33,up:8,lo:12,col:'#9c4048'},
  back(c){for(const q of[[-30,-186,38],[22,-198,42],[50,-168,34],[-8,-166,40]])cel(c,E(...q),'#2b1530',{sh:'#170a1c',dx:12,g:0});for(let i=0;i<9;i++)line(c,L([-56+i*14,-204+Math.abs(i-4)*7],[-40+i*11,-168],[-30+i*8,-140]),'#5b3358',5,.6)},
  front(c){cel(c,S([-86,-26],[-98,-76],[-66,-132],[0,-150],[68,-132],[102,-76],[90,-24],[80,-66],[44,-104],[0,-112],[-44,-104],[-78,-66]),'#2b1530',{sh:'#170a1c',dx:14});for(let i=0;i<11;i++){const a=-Math.PI*(.06+i*.088);line(c,L([Math.cos(a)*78,-52+Math.sin(a)*52],[Math.cos(a)*62,-76+Math.sin(a)*60],[Math.cos(a)*22,-126+Math.sin(a)*24]),'#5b3358',5,.7)}
    line(c,L([-74,-104],[-60,-122],[-16,-120],[-10,-104]),'#ff8a5c',6);line(c,E(-43,-108,28,19),'#ff8a5c',7);line(c,E(37,-108,28,19),'#ff8a5c',7);line(c,L([-15,-110],[9,-110]),'#ff8a5c',6);fill(c,E(-43,-108,25,16),'#fff',.3);fill(c,E(37,-108,25,16),'#fff',.3)},
  body(c,o){legs(c,this,'#4fb39a','#fdf6ea');cel(c,torso(this,{hem:720}),'#62c7ab',{sh:'#2f8a80',dx:24,box:[-60,220,180,720]});neck(c,this);fill(c,S([-52,184,1],[52,184,1],[0,316,1]),this.skin.base);fill(c,S([4,184,1],[52,184,1],[0,316,1]),this.skin.shade,.8);line(c,L([-56,180],[0,318],[56,180]),'#2f8a80',9);
    line(c,S([-128,352,1],[-44,352,1],[-46,440],[-124,440]),'#2f8a80',5);line(c,L([-104,330],[-104,392]),'#fff',8);line(c,L([-86,330],[-86,388]),'#ff5570',8);
    line(c,L([-58,176],[-66,300],[-24,392]),'#33303f',9);line(c,L([58,176],[62,300],[-12,388]),'#33303f',9);cel(c,E(-16,410,20),'#cfcbd8',{dx:6,g:0});
    arm(c,this,-1,'down','#62c7ab',{short:1});if(o.item)o.item(c);arm(c,this,1,o.arm||'down','#62c7ab',{short:1})}};

C.jun={mood:0,fs:.95,fy:8,hs:[1.02,.98],skin:SK.ivory,cheek:82,jaw:64,chinW:28,chinY:111,sw:168,yaw:.18,bags:.95,blush:.4,neckW:36,shadowTop:-34,
  eye:{iris:'#2c1a20',w:25,h:11.5,lid:.4,tilt:-.07},brow:{col:'#1d1226',w:28,t:7,ang:-.14},nose:{w:17,y:33,tip:7},mouth:{w:24,up:5,lo:8},
  back(c){cel(c,S([0,-164],[88,-146],[126,-70],[122,30],[104,96],[-104,96],[-124,30],[-128,-70],[-88,-146]),'#1f1430',{sh:'#110918',dx:26})},
  front(c){cel(c,S([-104,70],[-122,-10],[-116,-90],[-62,-156],[14,-168],[86,-140],[120,-76],[118,10],[102,72],[92,10],[84,-26],[66,-4],[58,-40],[34,-12],[14,-44],[-10,-14],[-30,-46],[-54,-6],[-66,-38],[-86,-2],[-92,30]),'#2a1b40',{sh:'#140b20',dx:18});
    for(let i=0;i<9;i++)line(c,L([-20+i*6,-150],[-78+i*20,-96],[-88+i*22,-34]),'#6a4f92',4.4,.55)},
  body(c,o){legs(c,this,'#6f6a8a','#f0ece4',{w:86});cel(c,S([-150,150],[-90,96],[0,140],[90,96],[150,150],[120,232],[0,262],[-120,232]),'#a58fd8',{sh:'#6d58a8',dx:16});const w=this.sw;this.sw=206;cel(c,torso(this,{hem:770}),'#b9a4e6',{sh:'#7c65b8',dx:28,box:[-60,220,200,770]});this.sw=w;neck(c,this);
    cel(c,S([-84,150],[-46,196],[0,214],[46,196],[84,150],[118,210],[0,276],[-118,210]),'#b9a4e6',{sh:'#7c65b8',dx:12});line(c,L([-30,226],[-34,380]),'#fff',7);line(c,L([30,226],[36,350]),'#fff',7);line(c,L([-96,560],[-56,620],[56,620],[96,560]),'#7c65b8',7,.8);
    const z={w:72,cuffW:50};if(o.item){arm(c,this,-1,'hold','#b9a4e6',z);o.item(c);arm(c,this,1,'hold','#b9a4e6',z)}else{arm(c,this,-1,'down','#b9a4e6',z);arm(c,this,1,o.arm||'down','#b9a4e6',z)}}};

C.magnus={mood:-.1,fs:.9,fy:2,hs:[1.12,1.06],stubble:.35,skin:SK.rosy,cheek:96,jaw:98,chinW:56,chinY:124,sw:218,belly:58,yaw:-.22,lines:.95,crow:.7,bags:1,blush:.7,neckW:66,limb:1.1,
  eye:{iris:'#7fa3b8',w:23,h:11,lid:.55,tilt:.12},brow:{col:'#cfae7c',w:31,t:8,ang:-.1},nose:{w:27,y:36,tip:12},mouth:{w:29,y:74,up:4,lo:7},
  liveFront(c,st,g){line(c,L([-46+g.R(8),g.my+36],[g.R(12),g.my+48],[46+g.R(8),g.my+36]),this.skin.deep,4,.45)},
  back(){},front(c){for(const s of[-1,1])cel(c,S([s*84,-74],[s*102,-76],[s*112,-40],[s*106,6],[s*96,-8],[s*90,-40]),'#e2c890',{sh:'#ac8a60',dx:8});for(let i=0;i<7;i++)line(c,L([-84+i*3,-76-i*7],[-20+i*6,-124-i*2],[70+i*3,-98+i*3]),i%2?'#f2dca8':'#c9a86e',5,.85)},
  body(c,o){legs(c,this,'#8a7a68','#5b3a2c',{w:76});cel(c,torso(this,{hem:690}),'#fbf0dc',{sh:'#cfae9e',dx:20});neck(c,this);collar(c,'#fffaf0');cel(c,S([-15,190,1],[15,190,1],[11,214,1],[24,520,1],[-22,520,1],[-11,214,1]),'#8a3350',{dx:7,g:0});
    const t=torso(this,{hem:700});for(const s of[-1,1]){const h=S([s*72,150],[s*480,150],[s*480,900],[s*10,900],[s*10,520,1]);c.save();c.clip(t);c.clip(h);cel(c,t,'#4f8a5b',{sh:'#2f5f52',dx:28,box:[-60,220,220,700]});for(let i=0;i<16;i++)line(c,L([s*(20+i*18),200],[s*(24+i*18),700]),'#2f5f52',4,.3);c.restore();line(c,L([s*70,176],[s*12,520],[s*12,700]),'#3b7050',15)}
    for(const y of[560,630])fill(c,E(-12,y,11),'#a8743c');arm(c,this,-1,'down','#4f8a5b',{cuff:'#3b7050'});if(o.item)o.item(c);arm(c,this,1,o.arm||'down','#4f8a5b',{cuff:'#3b7050'})}};

C.avo={mood:.5,hs:[1.05,1],skin:SK.olive,cheek:80,jaw:72,chinW:38,chinY:104,sw:150,h:.74,yaw:.3,lines:1,crow:1,bags:.8,blush:.7,neckW:38,limb:.9,
  eye:{iris:'#3a2018',w:22,h:10,lid:.35,tilt:.1},brow:{col:'#b8a8b0',w:26,t:7},nose:{w:25,y:36,tip:10,hook:5},mouth:{w:27,y:70,up:3,lo:6},
  back(c){cel(c,S([0,-140],[74,-124],[108,-60],[104,60],[60,150],[-60,150],[-104,60],[-108,-60],[-74,-124]),'#2f7f8c',{dx:22})},
  front(c){const o=S([0,-142],[72,-126],[106,-62],[102,40],[70,112],[20,140],[-20,140],[-70,112],[-102,40],[-106,-62],[-72,-126]),n=S([0,-92],[-54,-72],[-74,-10],[-68,60],[-30,106],[30,106],[68,60],[74,-10],[54,-72]),h=join(o,n);
    for(const s of[-1,1])cel(c,S([0,-100],[s*50,-86],[s*76,-34],[s*60,-46],[s*24,-72]),'#eee6ea',{sh:'#b8a8b8',dx:6});c.save();c.clip(h,'evenodd');cel(c,o,'#3a97a4',{sh:'#1f5f74',dx:18,pat:dots0(['#fff3d6','#f05a3c'],40,8)});c.restore();cel(c,S([0,122],[-34,150],[-40,196],[0,150],[40,196],[34,150]),'#3a97a4',{sh:'#1f5f74',dx:8,g:0})},
  body(c){skirt(c,this,'#2b2036',{len:1240,flare:180});cel(c,torso(this,{hem:690}),'#3a2a48',{dx:20});neck(c,this);for(const s of[-1,1])cel(c,S([s*40,160],[s*150,200],[s*190,420],[s*120,620],[s*20,520],[s*30,300]),'#7a2f4a',{sh:'#4e1b38',dx:16});arm(c,this,-1,'hold','#3a2a48');arm(c,this,1,'hold','#3a2a48')}};

/* ---------- agents: a hired stand in somebody's own jacket, with a mirror where the face goes ---------- */
const COATS={
  you:{col:'#ffcf1f',sh:'#e08a12',lapel:false,under:'#fff3d6',zip:1,cuff:'#ffb70f'},
  fenwick:{col:'#2b3a78',pat:stripes('#8ea0dc',30,3),under:'#f6f2fa',tie:'#d8313f',buttons:[500,580],lapel:'#33458c',cuff:'#fff'},
  celeste:{col:'#9c1f4c',under:'#2b1530',lapel:'#c22c60',buttons:[520]},
  jun:{col:'#26a08f',under:'#fdf6ea',lapel:false,bomber:'#fdf6ea'},
  magnus:{col:'#c98f4e',under:'#f6e6d0',tie:'#8a3350',lapel:'#dba665',buttons:[480,570,660],hem:900,bx:-30},
  teddy:{col:'#9a5b3c',pat:checks('#7a3f30','#c98a4c',46),under:'#f3e3c8',tie:'#2f6d63',lapel:'#a86845',buttons:[500,580],cuff:'#fbf0dc'},
  ines:{col:'#d8313f',under:'#f3a92e',lapel:'#ee4c55',buttons:[540]},
  kit:{col:'#5d5a78',under:'#fdf6ea',tie:'#d8313f',lapel:'#6c6988',buttons:[490,570],hem:760},
  bram:{col:'#f4e6cc',under:'#8fc3e0',lapel:'#fbf0dc',buttons:[560]},
  aurelie:{col:'#2a53dc',under:'#d9d4de',lapel:'#4a72f2',buttons:[530]},
  samira:{col:'#e45d95',under:'#f6d9b0',lapel:'#f07fae',buttons:[540]},
  gus:{col:'#ffc928',under:'#28497e',lapel:false,zip:1},
  odile:{col:'#4da36c',under:'#fdf0d8',lapel:'#63bd82',buttons:[520,600]},
};
function stand(c,id,o={}){ // o.part: 'pole' (no coat) or 'coat' (no pole)
  const q=COATS[id],p={sw:id==='gus'||id==='magnus'?210:id==='odile'?152:182,neckW:30,skin:SK.pale};
  // pole and wheeled foot
  if(o.part!=='coat'){cel(c,S([-13,600,1],[13,600,1],[13,1390,1],[-13,1390,1]),'#d9d6e6',{sh:'#8d88a8',dx:9,g:0});cel(c,S([-112,1410],[0,1384],[112,1410],[118,1434],[-118,1434]),'#e9e6f4',{sh:'#8d88a8',dx:20,dy:10,g:0});for(const x of[-84,0,84])fill(c,E(x,1436,13),'#3a2a48');
  if(o.part==='pole'){cel(c,S([-150,206],[0,190],[150,206],[156,222],[0,212],[-156,222]),'#e9e6f4',{sh:'#8d88a8',dx:8,g:0});cel(c,S([-12,96,1],[12,96,1],[13,620,1],[-13,620,1]),'#d9d6e6',{sh:'#8d88a8',dx:9,g:0});return}}
  jacket(c,p,q.col,{...q,hem:q.hem||740});
  if(o.part!=='coat')cel(c,S([-17,96,1],[17,96,1],[19,215,1],[-19,215,1]),'#d9d6e6',{sh:'#8d88a8',dx:12,g:0});if(o.part!=='coat')for(const y of[122,140,158])line(c,L([-17,y],[17,y]),'#8d88a8',4,.7);
  if(q.tie)cel(c,S([-15,196,1],[15,196,1],[11,220,1],[24,430,1],[0,460,1],[-24,430,1],[-11,220,1]),q.tie,{dx:8,g:0});
  if(q.zip){for(const s of[-1,1])cel(c,S([s*26,150],[s*74,136],[s*96,190],[s*56,236],[s*30,220]),q.col,{sh:q.sh,dx:10,g:0});line(c,L([6,240],[4,720]),'#fff3d6',7);line(c,L([-120,520],[-66,548]),dark(q.col,.4),8,.7);line(c,L([124,520],[70,548]),dark(q.col,.4),8,.7)}
  if(q.bomber){line(c,L([-60,176],[0,236],[60,176]),q.bomber,22);const t=torso(p,{hem:740});c.save();c.clip(t);fill(c,S([-300,690,1],[300,690,1],[300,770,1],[-300,770,1]),q.bomber);c.restore();c.save();c.fillStyle=q.bomber;c.font='700 86px "Rethink Sans",sans-serif';c.fillText('J',74,372);c.restore()}
  const a={pat:q.pat,cuff:q.cuff||(q.bomber||null),metal:1,empty:o.part==='coat'};arm(c,p,-1,o.armL||'down',q.col,a);const h=arm(c,p,1,o.arm||'down',q.col,a);if(o.arm==='glass')glassOf(c,h[0]-6,h[1]-8,'#ffb25c');
}
// the mirror: shows the sky behind you, the city, and whoever is looking
function mirror(c,st,look){
  const {sky=['#7a4a9a','#ff7a5c','#ffd08a'],sun='#fff1b8',city='#5a2a5c',floor='#a0506a',who='jacket',lamp=1}=look;
  c.save();c.rotate((st.yaw||0)*.05);c.translate((st.yaw||0)*8,(st.pitch||0)*6);
  fill(c,E(7,6,95,128),'#4a3a5c');fill(c,E(0,0,95,128),'#efeaf6');
  const g=E(0,0,86,119);c.save();c.clip(g);
  const q=c.createLinearGradient(0,-120,0,60);q.addColorStop(0,sky[0]);q.addColorStop(.6,sky[1]);q.addColorStop(1,sky[2]);c.fillStyle=q;c.fillRect(-100,-130,200,260);
  const s=-(st.yaw||0)*34;
  if(lamp){for(let i=0;i<7;i++){const x=-90+i*30+s*.4,y=-74+Math.pow((i-3)/3,2)*34;fill(c,E(x,y,9),'#fff3c8',.35);fill(c,E(x,y,4),'#fffbe6')}line(c,L([-96,-36],[0,-78],[96,-36]),'#3a1a40',2,.5)}
  fill(c,E(-34+s,16,20),sun);
  c.fillStyle=city;for(let i=0;i<16;i++){const x=-96+i*13+s*.5,h=14+((i*37)%29);c.fillRect(x,40-h+Math.pow((i-7.5)/8,2)*12,11,h+40)}
  fill(c,S([-110,46],[0,34],[110,46],[110,140],[-110,140]),floor);for(let i=-3;i<=3;i++)line(c,L([i*12+s*.2,42],[i*44+s*.2,130]),'#fff',2,.16);
  // the one in front of the glass
  c.save();c.translate(6-s*.9,58);c.scale(.36,.36);
  if(who==='jacket'){cel(c,S([-120,190],[-96,60],[0,28],[96,60],[120,190]),'#ffcf1f',{sh:'#e08a12',dx:22,g:0});fill(c,E(0,-56,44,60),'#efeaf6');fill(c,E(0,-56,38,54),'#ff9a70');fill(c,E(-10,-40,12),sun);line(c,L([0,40],[2,190]),'#fff3d6',8)}
  else if(who==='person'){cel(c,S([-120,190],[-96,60],[0,28],[96,60],[120,190]),'#ffcf1f',{sh:'#e08a12',dx:22,g:0});fill(c,S([-22,-4],[22,-4],[26,50],[-26,50]),'#6a3a4a');fill(c,E(0,-54,42,54),'#7a4454');fill(c,S([-46,-50],[-40,-104],[0,-124],[42,-102],[48,-44],[34,-80],[-30,-82]),'#2b1530');line(c,L([0,40],[2,190]),'#fff3d6',8)}
  c.restore();
  fill(c,S([-84,-20],[-60,-94],[-14,-118],[-40,-80],[-62,-10],[-60,50],[-80,30]),'#fff',.42);fill(c,S([40,96],[72,50],[82,10],[80,60],[54,104]),'#fff',.25);
  // a light runs round the rim while it speaks
  c.restore();
  if(st.talk>.02||st.on){const a=(st.t||0)*2.2;c.save();c.lineWidth=8;c.lineCap='round';c.strokeStyle='#ffcf1f';c.globalAlpha=.5+.5*st.talk;for(const k of[0,Math.PI]){c.beginPath();c.ellipse(0,0,91,124,0,a+k,a+k+.7+st.talk*1.2);c.stroke()}c.restore()}
  c.restore();
}
/* ---------- what they carry up your stairs ---------- */
const ITEMS={
  teddy(c){cel(c,E(-10,420,130,40),'#e9e6f4',{dx:18,g:0});cel(c,S([-126,412],[-90,360],[-10,340],[72,360],[106,412],[-10,436]),'#e0a04c',{sh:'#a8622c',dx:20});for(let i=-3;i<4;i++)line(c,L([i*26-10,372],[i*26-4,396]),'#a8622c',6);},
  kit(c){c.save();c.translate(10,440);c.rotate(-.5);cel(c,S([-40,-250,1],[40,-250,1],[40,190,1],[-40,190,1]),'#ff8a5c',{sh:'#c24a3c',dx:18});cel(c,E(0,-250,40,14),'#fff3d6',{dx:8,g:0});line(c,L([-36,-120],[36,-120]),'#fff',10);c.restore()},
  bram(c){cel(c,S([-190,430,1],[-20,414,1],[-6,640,1],[-176,656,1]),'#fffaf0',{dx:10,g:0});for(let i=0;i<6;i++)fill(c,S([-176+i,646+i*7,1],[-6+i,630+i*7,1],[-6+i,635+i*7,1],[-176+i,651+i*7,1]),i%2?'#d9b9c0':'#fffaf0');c.save();c.translate(-104,530);c.rotate(-.09);line(c,L([-56,40],[-20,10],[10,20],[52,-50]),'#ff5a3c',10);c.restore()},
  aurelie(c){c.save();c.translate(-196,300);cel(c,S([0,-180],[40,-150],[46,20],[110,90],[126,200],[96,310],[140,440],[132,640],[60,740],[-60,740],[-132,640],[-140,440],[-96,310],[-126,200],[-110,90],[-46,20],[-40,-150]),'#7a2f2a',{sh:'#4e1b30',dx:36,box:[0,0,130,700]});line(c,L([-90,320],[0,300],[92,320]),'#4e1b30',9);cel(c,S([-26,360,1],[26,360,1],[26,392,1],[-26,392,1]),'#f7c247',{dx:6,g:0});line(c,L([-94,130],[-104,220]),'#c9705a',9,.7);c.restore()},
  samira(c){cel(c,S([-120,380],[-60,300],[50,296],[120,360],[110,470],[20,520],[-90,496]),'#fff3d6',{sh:'#d9a9a0',dx:20});baby(c,-66,330)},
  gus(c){for(const s of[0,1]){c.save();c.translate(-30+s*70,400+s*30);c.rotate(s?.15:-.12);cel(c,S([-80,-90],[-34,-96],[0,-40],[34,-96],[80,-90],[88,90],[-88,90]),'#ff5a2a',{sh:'#b8301f',dx:16});line(c,L([-80,20],[80,20]),'#f6efe0',18);line(c,L([0,-36],[0,88]),'#b8301f',7);c.restore()}},
  odile(c){cel(c,S([-120,330,1],[100,318,1],[112,500,1],[-108,512,1]),'#f3a92e',{sh:'#c46a2a',dx:14,g:.3});fill(c,S([-104,322,1],[84,312,1],[84,322,1],[-104,332,1]),'#fffaf0');line(c,L([-70,380],[50,372]),'#7a2f3a',8);line(c,L([-70,410],[20,404]),'#7a2f3a',6)},
  celeste(c){c.save();c.translate(-196,650);cel(c,S([-70,0],[70,0],[86,150],[-86,150]),'#ff8a5c',{sh:'#c24a3c',dx:16});line(c,L([-46,0],[-30,-70],[30,-70],[46,0]),'#c24a3c',10);cel(c,S([-50,-8],[40,-14],[56,40],[-44,44]),'#fff3d6',{dx:8,g:0});c.restore()},
  jun(c){cel(c,S([-96,400],[96,400],[92,520],[-92,520]),'#e9e6f4',{dx:12,g:0});cel(c,S([-100,390],[100,390],[104,416],[-104,416]),'#ff8a5c',{dx:10,g:0})},
  magnus(c){cel(c,S([-250,560,1],[-120,548,1],[-108,720,1],[-238,732,1]),'#fffaf0',{dx:8,g:0});for(let i=0;i<1;i++)line(c,L([-222,600],[-150,594]),'#3a2a48',8)},
};
function baby(c,x,y){c.save();c.translate(x,y);cel(c,E(0,0,54,50),SK.umber.base,{sh:SK.umber.shade,dx:14,g:0});cel(c,S([-54,-6],[-44,-52],[0,-66],[46,-52],[56,-6],[0,-30]),'#7fd0c0',{dx:10,g:0});line(c,L([-28,4],[-18,10],[-8,4]),'#421a32',4);line(c,L([14,4],[24,10],[34,4]),'#421a32',4);fill(c,E(4,20,7,4),'#8c3740');fill(c,E(-26,18,9,6),'#b84a38',.4);fill(c,E(34,18,9,6),'#b84a38',.4);c.restore()}

/* ---------- baking ---------- */
const BOX={x:-340,y:-250,w:680,h:1710}; // full figure
function layer(k,fn,b=BOX){const cv=document.createElement('canvas');cv.width=Math.ceil(b.w*k);cv.height=Math.ceil(b.h*k);const c=cv.getContext('2d');c.setTransform(k,0,0,k,-b.x*k,-b.y*k);fn(c);cv.box=b;return cv}
const HEADBOX={x:-230,y:-250,w:460,h:620};
function bake(id,o={},k=1,crop){ // person layers; crop: only down to this y
  const p=C[id],b=crop?{...BOX,h:crop-BOX.y}:BOX;
  return{id,p,k,body:layer(k,c=>p.body(c,o),b),back:layer(k,c=>p.back(c),HEADBOX),head:layer(k,c=>{headBase(c,p);if(p.headAfter)p.headAfter(c)},HEADBOX),front:layer(k,c=>p.front(c),HEADBOX)};
}
function bakeStand(id,o={},k=1,crop){const b=crop?{...BOX,h:crop-BOX.y}:BOX;return{id,agent:1,k,body:layer(k,c=>stand(c,id,o),b)}}
const put=(c,cv)=>c.drawImage(cv,cv.box.x,cv.box.y,cv.box.w,cv.box.h);
const REST={yaw:0,pitch:0,blink:0,gx:0,gy:0,smile:.1,talk:0,oh:0,brow:0,worry:0,cross:0,quirk:0,t:0};
// draw a baked person in the current transform (units are millimetres, head centre at 0,0)
function draw(c,b,st,look){
  st={...REST,...st};
  if(b.agent){put(c,b.body);c.save();c.translate((st.sway||0)*6,(st.bob||0)*3);mirror(c,st,look||{});c.restore();return}
  const p=b.p,s={...st,smile:Math.max(-1,Math.min(1.1,st.smile+(p.mood||0))),yaw:Math.max(-1,Math.min(1,(p.yaw||0)+st.yaw))};
  const hx=(st.sway||0)*8+s.yaw*4,hy=(st.bob||0)*4+(st.pitch||0)*4,rot=(st.tilt||0)*.09;
  c.save();c.translate(hx*.8-s.yaw*5,hy+90);c.rotate(rot);c.scale(...p.hs);c.translate(0,-90);put(c,b.back);c.restore();
  put(c,b.body);
  c.save();c.translate(0,90);c.rotate(rot);c.translate(hx,hy);c.scale(...p.hs);c.translate(0,-90);put(c,b.head);drawFace(c,p,s);c.translate(s.yaw*5,0);put(c,b.front);c.restore();
}
function flat(b,st,look,k){ // one flattened picture, for crowds
  const box={x:-340,y:-250,w:680,h:b.body.box.h};return layer(k||b.k,c=>draw(c,b,st,look),box)}
window.People={C,COATS,ITEMS,SK,bake,bakeStand,draw,flat,mirror,stand,layer,put,BOX,S,L,E,M,cel,fill,line,grain,noise,mix,alpha,dark,lite,spline,limb,metalHand,arm,hex};
})();
