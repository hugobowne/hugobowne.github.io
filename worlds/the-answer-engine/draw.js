/* The look of the machine. Everything is drawn in machine units (metres) onto one canvas. */
(function(root){
const K={ink:'#1c1a2b',tomato:'#f4523b',butter:'#ffcf4a',pink:'#ffa9c0',sky:'#8fd3fb',orange:'#ff9147',lilac:'#c3b5f7',cream:'#fff3dc',teal:'#18a79c',steel:'#dbe4ee',brass:'#f2b32c',wood:'#c9824a',hot:'#ff6f97',white:'#fffaf0'};
const SIGN='"Bowlby One",Impact,sans-serif', TXT='Figtree,system-ui,sans-serif';
const {FY,RAMPS,SLABS,WALLS,TOWER,WHEEL,EXPERTS,EXP,PEGS,BINS,PAN,GATES,STEP}=Machine, R=Machine.R, TAU=Math.PI*2;
let c; const S={};
const shade=(h,k)=>{const n=parseInt(h.slice(1),16),f=v=>Math.max(0,Math.min(255,Math.round(k<0?v*(1+k):v+(255-v)*k)));return'rgb('+f(n>>16)+','+f(n>>8&255)+','+f(n&255)+')'};
const path=p=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]))};
const fs=(f,s,w)=>{if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w||.055;c.stroke()}};
const poly=(p,f,s,w)=>{path(p);c.closePath();fs(f,s,w)};
const line=(p,s,w)=>{path(p);fs(null,s,w)};
const circ=(x,y,r,f,s,w)=>{c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);fs(f,s,w)};
const ell=(x,y,a,b,f,s,w,r)=>{c.beginPath();c.ellipse(x,y,a,b,r||0,0,TAU);fs(f,s,w)};
const box=(x,y,w,h,r,f,s,lw)=>{c.beginPath();c.roundRect(x,y,w,h,r||0);fs(f,s,lw)};
const text=(t,x,y,size,f,o)=>{o=o||{};c.save();c.translate(x,y);if(o.rot)c.rotate(o.rot);c.scale(size/100,size/100);c.font=(o.w||'800')+' 100px '+(o.sign?SIGN:TXT);c.textAlign=o.a||'center';c.textBaseline='middle';if(o.out){c.lineJoin='round';c.strokeStyle=o.out;c.lineWidth=o.ow||22;c.strokeText(t,0,0)}c.fillStyle=f||K.ink;c.fillText(t,0,0);const m=c.measureText(t).width*size/100;c.restore();return m};
const at=(x,y,a,f)=>{c.save();c.translate(x,y);if(a)c.rotate(a);f();c.restore()};
const grad=(x,y,x2,y2,a,b)=>{const g=c.createLinearGradient(x,y,x2,y2);g.addColorStop(0,a);g.addColorStop(1,b);return g};
const gear=(x,y,r,n,a,f,hub)=>at(x,y,a,()=>{const d=r*.16,q=TAU/n;c.beginPath();for(let i=0;i<n;i++){const b=i*q;c.lineTo(Math.cos(b)*(r-d),Math.sin(b)*(r-d));c.lineTo(Math.cos(b+q*.14)*r,Math.sin(b+q*.14)*r);c.lineTo(Math.cos(b+q*.42)*r,Math.sin(b+q*.42)*r);c.lineTo(Math.cos(b+q*.56)*(r-d),Math.sin(b+q*.56)*(r-d))}c.closePath();fs(f,K.ink);
  circ(0,0,r*.62,shade(f,-.14));for(let i=0;i<5;i++)circ(Math.cos(i*TAU/5)*r*.4,Math.sin(i*TAU/5)*r*.4,r*.13,hub||shade(f,-.45));circ(0,0,r*.17,K.white,K.ink)});
const sign=(t,x,y,size,bg,fg)=>{c.save();c.font='100px '+SIGN;const w=c.measureText(t).width*size/100+size*1.0;c.restore();const h=size*1.75;
  box(x-w/2+.07,y-h/2+.08,w,h,.14,'rgba(28,26,43,.25)');box(x-w/2,y-h/2,w,h,.14,bg||K.white,K.ink,.06);box(x-w/2+.08,y-h/2+.08,w-.16,h-.16,.08,null,fg||K.ink,.025);text(t,x,y+size*.04,size,fg||K.ink,{sign:1,w:'400'})};
const bolt=(x,y)=>{circ(x,y,.06,K.steel,K.ink,.025)};
const eye=(x,y,r,tx,ty,o)=>{circ(x,y,r,'#fff',K.ink,.05);const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy)||1,k=Math.min(r*.42,d*.3);circ(x+dx/d*k,y+dy/d*k,r*(o||.45),K.ink);circ(x+dx/d*k-r*.13,y+dy/d*k-r*.15,r*.13,'#fff')};

// ---------- static scenery, one bitmap per storey
const ROOMS=[ // x1,y1,x2,y2,colour
 [.2,-3.7,15.8,2.85,K.tomato],[.2,3.15,15.8,10.35,K.butter],[.2,10.65,15.8,15.35,K.pink],
 [.2,15.65,1.95,21.35,'#e8785a'],[1.95,15.65,5.35,21.35,K.sky],[5.35,15.65,10.6,21.35,K.cream],[10.6,15.65,14.1,21.35,K.teal],
 [.2,21.65,6.5,29.35,K.orange],[6.5,21.65,14.1,29.35,K.lilac],
 [.2,29.65,14.1,34.35,K.sky],[.2,34.65,15.8,39.35,K.hot],[.2,39.65,15.8,49.85,K.butter],[.2,50.15,15.8,57.05,K.cream]];
const TILES=[[-3.9,3.16],[3,10.66],[10.5,15.66],[15.5,21.66],[21.5,29.66],[29.5,34.66],[34.5,39.66],[39.5,50.16],[50,57.5]];
const pattern=(r,i)=>{const[x,y,X,Y,k]=r,w=X-x,h=Y-y;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=k;c.fillRect(x,y,w,h);
  const d=shade(k,-.07),l=shade(k,.16);c.fillStyle=d;
  if(i%4===0)for(let a=x;a<X;a+=1.2)c.fillRect(a,y,.6,h);
  else if(i%4===1)for(let b=0,yy=y+.3;yy<Y;yy+=.7,b++)for(let a=x+(b%2?.35:0);a<X;a+=.7){c.beginPath();c.arc(a,yy,.09,0,TAU);c.fill()}
  else if(i%4===2){c.strokeStyle=d;c.lineWidth=.06;for(let a=x-h;a<X;a+=.8){c.beginPath();c.moveTo(a,Y);c.lineTo(a+h,y);c.stroke()}}
  else for(let b=0,yy=y;yy<Y;yy+=.5,b++)for(let a=x+(b%2?-.5:0);a<X;a+=1){c.strokeStyle=d;c.lineWidth=.05;c.strokeRect(a,yy,1,.5)}
  c.fillStyle=grad(0,y,0,y+1.1,'rgba(28,26,43,.28)','rgba(28,26,43,0)');c.fillRect(x,y,w,1.1);
  c.fillStyle=grad(x,0,x+.8,0,'rgba(28,26,43,.2)','rgba(28,26,43,0)');c.fillRect(x,y,.8,h);
  c.fillStyle=shade(k,-.24);c.fillRect(x,Y-.32,w,.32);c.fillStyle=l;c.fillRect(x,Y-.36,w,.05);c.restore()};
const ramp=(r,col)=>{const[x1,y1,x2,y2]=r,L=Math.hypot(x2-x1,y2-y1);let nx=-(y2-y1)/L,ny=(x2-x1)/L;if(ny<0){nx=-nx;ny=-ny}const t=.2;
  poly([[x1+.08,y1+.2],[x2+.08,y2+.2],[x2+nx*t+.08,y2+ny*t+.22],[x1+nx*t+.08,y1+ny*t+.22]],'rgba(28,26,43,.2)');
  poly([[x1,y1],[x2,y2],[x2+nx*t,y2+ny*t],[x1+nx*t,y1+ny*t]],col,K.ink);line([[x1+(x2-x1)*.02,y1+(y2-y1)*.02+.05],[x2-(x2-x1)*.02,y2-(y2-y1)*.02+.05]],shade(col,.5),.045);
  const n=Math.max(1,Math.round(L/1.6));for(let i=0;i<=n;i++){const k=(i+.12)/(n+.24);bolt(x1+(x2-x1)*k+nx*.115,y1+(y2-y1)*k+ny*.115)}};
const frame=(x,y,w,h,f)=>{box(x+.06,y+.08,w,h,.03,'rgba(28,26,43,.22)');box(x,y,w,h,.03,K.wood,K.ink);box(x+.1,y+.1,w-.2,h-.2,.02,K.white,K.ink,.03);c.save();c.beginPath();c.rect(x+.1,y+.1,w-.2,h-.2);c.clip();f();c.restore()};
const plaque=(t,x,y,s,bg)=>{c.save();c.font='800 100px '+TXT;const w=c.measureText(t).width*s/100+s*.9;c.restore();box(x-w/2,y-s*.72,w,s*1.44,.07,bg||K.white,K.ink,.04);text(t,x,y+.01,s)};

const DECOR=[
 ()=>{ // tokens
  sign('Tokens',12.9,1.75,.52);
  frame(7.4,1.15,2.5,1.45,()=>{text('straw | berry',8.65,1.7,.27);text('is how a chatbot sees it',8.65,2.12,.17,K.ink,{w:'600'})});
  line([[4.85,2.85],[4.85,1.5]],K.ink,.16);line([[7,2.85],[7,.85]],K.ink,.16);line([[10.6,2.85],[10.6,-.2]],K.ink,.16);line([[14.9,2.85],[14.9,-1.5]],K.ink,.16);
  [[4.85,2.85,1.5],[7,2.85,.85],[10.6,2.85,-.2],[14.9,2.85,-1.5]].forEach(q=>line([[q[0],q[1]],[q[0],q[2]]],K.steel,.08));
 },
 ()=>{ // embeddings: the vector space is painted on the wall
  c.globalAlpha=.9;line([[9.3,8.05],[9.3,3.9]],K.ink,.05);line([[9.3,8.05],[15,8.05]],K.ink,.05);line([[9.3,8.05],[11.2,6.4]],K.ink,.05);
  poly([[9.18,3.95],[9.42,3.95],[9.3,3.7]],K.ink);poly([[15,7.93],[15,8.17],[15.25,8.05]],K.ink);
  [[10.4,5.1,'jam'],[11.35,4.65,'cream'],[11.7,5.6,'fruit'],[13.4,6.1,'tennis'],[14.2,4.6,'tax'],[13.1,7.35,'horse']].forEach(q=>{circ(q[0],q[1],.1,K.tomato,K.ink,.035);text(q[2],q[0]+.2,q[1],.27,K.ink,{a:'left',w:'700'})});c.globalAlpha=1;
  sign('Embeddings',12.6,3.75,.4);
  at(5.7,6.4,0,()=>{line([[0,0],[-1.7,3.95]],K.ink,.26);line([[0,0],[1.7,3.95]],K.ink,.26);line([[0,0],[-1.7,3.95]],K.steel,.17);line([[0,0],[1.7,3.95]],K.steel,.17)});
  for(let i=0;i<6;i++)line([[8.12+i*1.1,8.8+i*.21],[8.12+i*1.1,10.3]],K.ink,.07);
 },
 ()=>{ // attention
  sign('Attention',4.6,11.35,.5);
  frame(1.0,11.5,1.5,1.3,()=>{text('ALL YOU',1.75,11.95,.2,K.tomato);text('NEED',1.75,12.3,.27,K.tomato)});
 },
 ()=>{ // shaft, window, weights, cooling
  // literal window
  box(2.15,16.05,3.0,5.0,.05,null,K.ink,.2);box(2.15,16.05,3.0,5.0,.05,null,K.white,.12);
  c.save();c.beginPath();c.rect(2.25,16.15,2.8,4.8);c.clip();c.fillStyle=grad(0,16,0,21,'#5fb5f0','#d9f2ff');c.fillRect(2.2,16.1,3,5);ell(3.0,17.4,.6,.2,'#fff');ell(3.4,17.25,.4,.24,'#fff');ell(4.5,18.4,.5,.16,'#fff');c.restore();
  line([[3.65,16.1],[3.65,21]],K.ink,.12);line([[3.65,16.1],[3.65,21]],K.white,.07);line([[2.2,18.6],[5.1,18.6]],K.ink,.12);line([[2.2,18.6],[5.1,18.6]],K.white,.07);
  poly([[2.1,16],[2.95,16],[2.5,17.6],[2.1,18.3]],K.tomato,K.ink,.04);poly([[5.2,16],[4.35,16],[4.8,17.6],[5.2,18.3]],K.tomato,K.ink,.04);
  sign('Context window',3.65,16.3,.22);
  sign('Weights',9.72,20.6,.27);
  // spring anchor
  box(6.9,15.65,.8,.18,.04,K.ink);
  // cooling
  sign('Cooling',12.35,16.15,.33);
  box(10.95,18.6,2.8,2.5,.1,'#0c6f77',K.ink);
 },
 ()=>{ // layers and experts
  sign('Layers',4.9,22.15,.34);
  [['Layer 1',5.45,23.0],['Layer 2',1.0,24.55],['Layer 47',5.35,26.15],['Layer 96',1.05,27.75]].forEach(q=>plaque(q[0],q[1],q[2],.24));
  sign('Experts',10.6,28.45,.42);
  // rail the pendulums hang from
  line([[8.7,22.3],[12.5,22.3]],K.ink,.2);line([[8.7,22.3],[12.5,22.3]],K.brass,.12);line([[9,21.6],[9,22.3]],K.ink,.1);line([[12.2,21.6],[12.2,22.3]],K.ink,.1);
  c.beginPath();const cv=S.curve;cv.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.strokeStyle=K.ink;c.lineWidth=.26;c.stroke();c.strokeStyle=K.steel;c.lineWidth=.15;c.stroke();
  line([[12.9,26.7],[12.9,29.3]],K.ink,.1);
  box(7.55,27.0,.8,.14,.03,K.wood,K.ink);line([[7.95,27.14],[7.95,28.6]],K.ink,.1);
  poly([[7.6,29.35],[8.4,28.4],[8.4,29.35]],K.wood,K.ink);
 },
 ()=>{sign('Chain of thought',10.4,30.35,.36)},
 ()=>{
  // railings
  const y=x=>36.3+(x-.4)*1.8/13.7;for(let x=.9;x<14;x+=.8)line([[x,y(x)],[x,y(x)-.75]],shade(K.hot,-.45),.07);line([[.5,y(.5)-.75],[14,y(14)-.75]],shade(K.hot,-.45),.09);
  sign('Guardrails',7.0,38.55,.42);poly([[1,39.3],[1.5,36.9],[1.75,36.9],[2.0,39.3]],shade(K.hot,-.3));poly([[12.8,39.3],[13.2,38.5],[13.45,38.5],[13.8,39.3]],shade(K.hot,-.3));},
 ()=>{ // sampling
  box(4.1,42.55,7.8,5.4,.05,'#2d6cdf',K.ink);
  c.fillStyle=grad(0,42.5,0,44,'rgba(28,26,43,.35)','rgba(28,26,43,0)');c.fillRect(4.1,42.55,7.8,1.4);
  sign('Sampling',2.2,40.45,.38);
  [[3.94,42.9,48.05],[11.9,42.9,48.05]].forEach(q=>box(q[0],q[1],.16,q[2]-q[1],.03,K.wood,K.ink));
  PEGS.forEach(p=>{circ(p[0]+.03,p[1]+.05,.075,'rgba(28,26,43,.35)');circ(p[0],p[1],.07,K.brass,K.ink,.02)});
  for(let i=1;i<BINS.n;i++)box(BINS.x0+i*BINS.w-.04,46.5,.08,1.4,.02,K.white,K.ink,.03);
  text('Every one of these',2.05,48.9,.25,K.ink,{w:'700'});text('leads to one hole',2.05,49.25,.25,K.ink,{w:'700'});
 },
 ()=>{ // output
  sign('Output',3.35,51.05,.42);
  box(.95,51.95,4.8,4.3,.1,K.ink);box(1.05,52.05,4.6,4.1,.08,K.brass,K.ink);
  // pan guide and pulleys
  // chair and table for the customer
  box(13.1,55.0,1.5,.16,.04,K.wood,K.ink);line([[13.3,55.15],[13.3,57]],K.ink,.12);line([[14.4,55.15],[14.4,57]],K.ink,.12);line([[14.55,55.1],[14.75,53.2]],K.ink,.14);
  box(10.4,54.55,1.9,.16,.04,K.white,K.ink);line([[11.35,54.7],[11.35,57]],K.ink,.14);line([[10.8,57],[11.9,57]],K.ink,.14);
 }];
function storey(i,scale){ // draw one storey to its own bitmap
 const[y0,y1]=TILES[i],cv=document.createElement('canvas');const x0=-.4,x1=16.4;cv.width=Math.ceil((x1-x0)*scale);cv.height=Math.ceil((y1-y0)*scale);
 const keep=c;c=cv.getContext('2d');c.scale(scale,scale);c.translate(-x0,-y0);c.lineJoin='round';c.lineCap='round';
 c.fillStyle='#4a3f66';c.fillRect(.2,Math.max(y0,-3.8),15.6,y1-Math.max(y0,-3.8));
 ROOMS.forEach((r,j)=>{if(r[3]>y0&&r[1]<y1)pattern(r,j)});
 // lift shaft
 if(y1>16&&y0<34.5){for(let y=15.7;y<34.4;y+=.9){c.fillStyle=Math.round(y/.9)%2?'#2a2646':'#3a3560';c.fillRect(14.1,y,1.7,.9)}line([[14.27,15.7],[14.27,34.3]],K.brass,.07);line([[15.43,15.7],[15.43,34.3]],K.brass,.07)}
 DECOR[i]();
 RAMPS.forEach(r=>{const y=(r[1]+r[3])/2;if(y>y0-1&&y<y1+1)ramp(r,{chute:K.wood,att:K.steel,shaft:K.brass,layer:K.white,slide:K.steel,rail:K.steel}[r[4]])});
 // chutes under the trapdoors
 if(i===2){[[6.02,13.9],[8.45,13.6],[3.07,14.1],[5.05,13.9]].forEach(q=>box(q[0],q[1],.09,15.5-q[1],.02,K.steel,K.ink,.04))}
 const wall=(x,a,b,w)=>{box(x-w/2,a,w,b-a,.02,K.white,K.ink)};
 WALLS.forEach(w=>{if(w[2]>y0&&w[1]<y1)wall(w[0],w[1],w[2],w[1]<3?.16:.2)});
 SLABS.forEach(s=>{if(s[2]>y0-.3&&s[2]<y1+.3){box(s[0],s[2]-.15,s[1]-s[0],.3,.02,K.white,K.ink);c.fillStyle='rgba(28,26,43,.13)';c.fillRect(s[0]+.03,s[2]+.04,s[1]-s[0]-.06,.09)}});
 [[-.1],[15.8]].forEach(q=>{c.fillStyle=K.white;c.fillRect(q[0],y0,.3,y1-y0);line([[q[0],y0],[q[0],y1]],K.ink);line([[q[0]+.3,Math.max(y0,-3.8)],[q[0]+.3,y1]],K.ink)});
 c=keep;return{cv,x0,y0,w:x1-x0,h:y1-y0}}
let tiles=[],tileScale=0;
const reset=()=>{tiles=[]};

// ---------- outside
function outside(v,time){
 c.fillStyle=grad(0,-14,0,58,'#1b3fc4','#7db4ff');c.fillRect(v.x0,v.y0,v.x1-v.x0,v.y1-v.y0);
 const cl=(x,y,s,sp)=>{const X=((x+time*sp)%150+150)%150-66;ell(X,y,2.2*s,.7*s,'#fff');ell(X-.9*s,y-.5*s,1*s,.8*s,'#fff');ell(X+.6*s,y-.7*s,1.3*s,1*s,'#fff')};
 c.globalAlpha=.9;[[0,-7,1,.12],[30,1,1.3,.09],[62,9,1.1,.13],[45,20,1.5,.07],[80,27,1.2,.1],[105,-3,1.2,.1],[125,14,1.3,.08],[20,16,1.2,.1],[12,33,1.4,.08]].forEach(q=>cl(...q));c.globalAlpha=1;
 if(v.y1>30){
  // cooling towers and their steam
  [[-14,1.25],[-8.2,1],[24.5,1.15],[31,1.4]].forEach((q,i)=>at(q[0],57.4,0,()=>{c.scale(q[1],q[1]);for(let k=0;k<5;k++){const u=((time*.09+k/5+i*.13)%1);c.globalAlpha=(1-u)*.85;circ(Math.sin(u*5+i+k)*.7+u*1.6,-13-u*9,1.1+u*2.1,'#fff')}c.globalAlpha=1;
   c.beginPath();c.moveTo(-3,0);c.bezierCurveTo(-1.6,-5,-1.5,-9,-2,-13);c.lineTo(2,-13);c.bezierCurveTo(1.5,-9,1.6,-5,3,0);c.closePath();fs('#eef3ff',K.ink,.06);c.save();c.clip();c.fillStyle='rgba(32,60,160,.22)';c.fillRect(.7,-14,4,15);c.fillStyle=K.tomato;c.fillRect(-4,-12.3,8,.8);c.fillRect(-4,-10.9,8,.4);c.restore();ell(0,-13,2,.32,'#b9c8ea',K.ink,.06)}));
  // hills
  c.beginPath();c.moveTo(-140,57.4);for(let x=-140;x<=160;x+=2)c.lineTo(x,53.2+Math.sin(x*.21)*1.3+Math.sin(x*.09+1)*1.2);c.lineTo(160,57.4);c.closePath();fs('#1e8f62');
 }
 // pylons feeding the building
 [[-5.2,1],[21.2,-1]].forEach(([x,d])=>{if(v.y1<33)return;const y=57.4;line([[x-1,y],[x,39],[x+1,y]],K.ink,.13);for(let k=0;k<7;k++){const a=y-k*2.4,b=y-(k+1)*2.4,w=1-k*.13,u=1-(k+1)*.13;line([[x-w,a],[x+u,b]],K.ink,.06);line([[x+w,a],[x-u,b]],K.ink,.06)}
  [41,43.4].forEach(q=>{line([[x-1.8,q],[x+1.8,q]],K.ink,.11);[-1.7,1.7].forEach(e=>{c.beginPath();c.moveTo(x+e,q);const tx=d>0?-.1:16.1;c.quadraticCurveTo((x+e+tx)/2,q+3,tx,q-.5);c.strokeStyle=K.ink;c.lineWidth=.05;c.stroke();c.beginPath();c.moveTo(x+e,q);c.quadraticCurveTo(x+e-d*8,q+4,x+e-d*18,q);c.stroke()})})});
 // ground
 c.fillStyle='#2a2646';c.fillRect(v.x0,57.35,v.x1-v.x0,Math.max(0,v.y1-57.3));c.fillStyle='#ffd75a';for(let x=Math.floor(v.x0/3)*3;x<v.x1;x+=3)c.fillRect(x,59.1,1.6,.16);
 c.fillStyle='#e9e2d2';c.fillRect(v.x0,57.35,v.x1-v.x0,.6);line([[v.x0,57.95],[v.x1,57.95]],K.ink,.06);
}
function roof(time,live){
 // rooftop: big letters on a scaffold, tank, chimney
 for(let x=2.2;x<14;x+=1.95){line([[x,-3.8],[x,-5.9]],K.ink,.1)}line([[1.6,-4.6],[14.4,-4.6]],K.ink,.08);
 for(let k=0;k<4;k++){const u=(time*(live?.3:.13)+k/4)%1;c.globalAlpha=1-u;circ(14.55+Math.sin(u*4+k)*.3+u*.8,-6.1-u*3.4,.3+u*.8,'#fff')}c.globalAlpha=1;
 box(14.1,-5.9,.95,2.15,.04,K.tomato,K.ink);c.fillStyle=K.white;c.fillRect(14.13,-5.35,.89,.35);box(14,-6.05,1.15,.28,.05,K.ink);
 text('The Answer',7.6,-7.75,1.5,K.butter,{sign:1,w:'400',out:K.ink,ow:16});text('Engine',7.6,-6.15,1.5,K.butter,{sign:1,w:'400',out:K.ink,ow:16});
 box(-.35,-4.05,16.7,.36,.05,K.white,K.ink);
}

// ---------- letters and other bodies
const letter=(ch,x,y,a,r,hit)=>{at(x,y,0,()=>{circ(.05,.08,r,'rgba(28,26,43,.25)');const q=ch==='?';circ(0,0,r,q?K.ink:hit?K.tomato:K.white,K.ink,.055);c.beginPath();c.arc(0,0,r*.76,3.5,4.7);c.strokeStyle=q||hit?'rgba(255,255,255,.55)':'rgba(28,26,43,.12)';c.lineWidth=.06;c.stroke();c.rotate(a);text(ch.toUpperCase(),0,.015,r*1.22,q||hit?'#fff':K.ink,{sign:1,w:'400'})})};
const FACES=[['Tax','#f3c9a5','#5a5a66',0],['Bees','#ffd54a','#1c1a2b',1],['Opera','#e9a98a','#7a2a4a',2],['Boats','#c98b62','#1f5fbf',3],['Fruit','#f7c8b8','#e5303c',4]];
const face=(i,x,y,a,look,happy)=>{const f=FACES[i],r=EXP.r;at(x,y,a,()=>{circ(.05,.08,r,'rgba(28,26,43,.25)');circ(0,0,r,f[1],K.ink);
  if(i===0){box(-.3,-.42,.6,.16,.03,f[2],K.ink,.04);box(-.2,-.66,.4,.27,.03,f[2],K.ink,.04)}
  if(i===1){c.save();c.beginPath();c.arc(0,0,r-.03,0,TAU);c.clip();c.fillStyle=K.ink;c.fillRect(-.4,.14,.8,.08);c.fillRect(-.4,-.3,.8,.08);c.restore();line([[-.12,-.33],[-.2,-.56]],K.ink,.04);line([[.12,-.33],[.2,-.56]],K.ink,.04);circ(-.2,-.58,.05,K.ink);circ(.2,-.58,.05,K.ink)}
  if(i===2){c.beginPath();c.arc(0,-.05,r,Math.PI,TAU);c.closePath();fs(f[2],K.ink,.04);poly([[-.36,-.12],[-.55,-.5],[-.22,-.32]],K.white,K.ink,.035);poly([[.36,-.12],[.55,-.5],[.22,-.32]],K.white,K.ink,.035)}
  if(i===3){box(-.32,-.36,.64,.14,.03,K.ink);c.beginPath();c.ellipse(0,-.36,.27,.17,0,Math.PI,TAU);fs('#fff',K.ink,.04)}
  if(i===4){poly([[-.24,-.3],[-.12,-.5],[0,-.34],[.12,-.5],[.24,-.3],[0,-.24]],'#2fa04e',K.ink,.035)}
  const l=Math.max(-.05,Math.min(.05,look));[-.12,.12].forEach(e=>{circ(e,-.05,.085,'#fff',K.ink,.025);circ(e+l,-.05,.04,K.ink)});
  c.beginPath();if(happy)c.arc(0,.1,.12,.2,Math.PI-.2);else c.ellipse(0,.18,.06,.05,0,0,TAU);fs(happy?null:K.ink,K.ink,.035)})};
const flash=[];

function render(ctx,v,M,U){ // v: view box and scale, U: ui state (time, thoughts, labels)
 c=ctx;const time=U.time,rm=U.still;c.lineJoin='round';c.lineCap='round';
 const vis=(a,b)=>v.y1>a-.5&&v.y0<b+.5;const P=b=>b.getPosition();
 S.curve=M.curve;
 outside(v,rm?0:time);if(vis(-12,-3.5))roof(rm?0:time,M.live&&!M.done);
 const want=Math.min(U.maxTile,Math.max(48,v.s>U.maxTile*.55?U.maxTile:96));
 if(want!==tileScale){tileScale=want;tiles=[]}
 TILES.forEach((t,i)=>{if(!vis(t[0],t[1]))return;const q=tiles[i]||(tiles[i]=storey(i,tileScale));c.drawImage(q.cv,q.x0,q.y0,q.w,q.h)});
 const run=M.live&&!M.done,sp=rm?0:run?U.simTime:time*.12;
 // the cord from the scale to the number drum runs the height of the house
 const read=Math.max(-.4,M.read());
 // ---- tokens
 if(vis(-4,3)){
  gear(1.35,-2.1,.75,12,sp*1.6,K.brass);gear(2.55,-2.75,.48,8,-sp*2.4+.2,K.steel);
  M.balls.forEach(b=>{const p=P(b);if(p.y<3.3)letter(b.ch,p.x,p.y,b.getAngle()-(b.a0||0),R,b.match&&M.live)});
  const g=P(M.gate);box(g.x-.08,g.y-.46,.16,.9,.03,K.steel,K.ink);line([[g.x,g.y-.46],[g.x,-3.6]],K.ink,.06);
  // glass over the queue
  c.globalAlpha=.32;path(M.lid.concat([[15.4,-1.9],[4.75,1.2],[3.8,1.95]]));c.closePath();fs('#fff');c.globalAlpha=1;line(M.lid,K.ink,.06);
  const q=P(M.cleaver);at(q.x,q.y,0,()=>{line([[.0,-.9],[0,-4]],K.ink,.07);poly([[-.06,.6],[.08,.42],[.52,.42],[.52,-.62],[-.06,-.62]],K.steel,K.ink);line([[-.02,.5],[-.02,-.5]],'#fff',.05);circ(.38,-.44,.07,K.tomato,K.ink,.03);box(-.1,-1.25,.3,.65,.08,K.wood,K.ink)});
 }
 // ---- wheel
 if(vis(3,10.5)){
  const w=M.wheel;at(WHEEL.x,WHEEL.y,w.getAngle(),()=>{for(let i=0;i<WHEEL.n;i++){at(0,0,i*TAU/WHEEL.n,()=>{box(.3,-.07,WHEEL.r-.3,.14,.02,K.tomato,K.ink);box(WHEEL.r-.11,-.03,.13,.4,.03,K.tomato,K.ink)});}
   c.beginPath();c.arc(0,0,1.45,0,TAU);c.strokeStyle=K.ink;c.lineWidth=.17;c.stroke();c.strokeStyle=K.white;c.lineWidth=.09;c.stroke();for(let i=0;i<12;i++)circ(Math.cos(i*TAU/12)*1.45,Math.sin(i*TAU/12)*1.45,.075,i%2?K.butter:K.sky,K.ink,.025);
   circ(0,0,.5,K.brass,K.ink);circ(0,0,.18,K.white,K.ink)});
  gear(1.45,8.6,.95,14,sp*1.1,K.sky);gear(1.35,6.95,.62,9,-sp*1.7+.15,K.tomato);
  const cols=['#e5303c','#ff8f45','#ffe08a','#3bb273','#2d6cdf','#8a5cf0'];M.bars.forEach((b,i)=>{const p=P(b),f=U.bars[i]||0;at(p.x,p.y+(f>0?Math.sin(f*40)*.03*f:0),b.getAngle(),()=>{box(-b.hw,-.09,b.hw*2,.2,.06,f>0?shade(cols[i],.45*f):cols[i],K.ink);bolt(-b.hw+.12,.01);bolt(b.hw-.12,.01)})});
 }
 // ---- attention heads
 if(vis(10.5,15.5)){
  let t=null,best=99;M.balls.forEach(b=>{const p=P(b);if(b.state==='go'&&p.y>10.7&&p.y<15&&p.x>6.6){const d=Math.abs(p.x-9.4);if(d<best){best=d;t=b}}});
  const fly=[13.6+Math.sin(time*1.7)*.9,11.0+Math.sin(time*2.9)*.22];
  [8.95,10.4,11.85,13.3].forEach((x,i)=>{const hc=[K.sky,K.butter,K.lilac,K.orange][i],see=t&&i<3,p=t?P(t):null,wow=U.wow>0&&i<3;const y=10.72+(i%2)*.1+(rm?0:Math.sin(time*1.3+i*2)*.03);
   box(x-.6+.08,y+.1,1.2,4.35,.35,'rgba(28,26,43,.2)');box(x-.6,y,1.2,4.55-(i%2)*.1,.35,hc,K.ink);box(x-.6,y,.22,4.4,.2,shade(hc,.4));
   box(x-.72,y+.55,.14,.5,.05,K.steel,K.ink,.04);box(x+.58,y+.55,.14,.5,.05,K.steel,K.ink,.04);
   const tx=see?p.x:i===3?fly[0]:x+Math.sin(time*.7+i)*2,ty=see?p.y:i===3?fly[1]:12.5;[-.27,.27].forEach(e=>eye(x+e,y+.5,wow?.27:.235,tx,ty,wow?.36:.48));
   line([[x-.45,y+.18+(wow?-.04:0)],[x-.12,y+.22+(wow?-.1:0)]],K.ink,.06);line([[x+.45,y+.18+(wow?-.04:0)],[x+.12,y+.22+(wow?-.1:0)]],K.ink,.06);
   const my=14.35;if(wow)ell(x,my,.2,.26,K.ink);else line([[x-.22,my],[x+.22,my]],K.ink,.07)});
  if(!rm||1){const f=fly;ell(f[0]-.07,f[1]-.07,.1,.05,'rgba(255,255,255,.9)',K.ink,.02,.6+Math.sin(time*60)*.4);ell(f[0]+.07,f[1]-.07,.1,.05,'rgba(255,255,255,.9)',K.ink,.02,-.6-Math.sin(time*60)*.4);ell(f[0],f[1],.09,.06,K.ink)}
  // ramp drawn again so the heads stand behind it
  RAMPS.filter(r=>r[4]==='att').forEach(r=>ramp(r,K.steel));
  M.flaps.forEach(f=>{const p=P(f.b);at(p.x,p.y,f.b.getAngle(),()=>{box(-f.len,0,f.len,.2,.03,f.name==='match'?K.tomato:'#2d6cdf',K.ink);circ(0,.08,.09,K.brass,K.ink,.03)})});
  text(M.letter.toUpperCase(),7.35,14.75,.62,K.tomato,{sign:1,w:'400',out:K.ink,ow:14});text('the rest',4.1,14.85,.3,K.ink);
 }
 // ---- weights, window, cooling
 if(vis(15.5,21.5)){
  const b=P(M.bucket);
  // spring
  c.beginPath();const a=15.8,e=b.y-1.25,n=14;c.moveTo(7.3,a);for(let i=0;i<=n;i++)c.lineTo(7.3+(i===0||i===n?0:i%2?.22:-.22),a+(e-a)*i/n);c.strokeStyle=K.ink;c.lineWidth=.13;c.stroke();c.strokeStyle=K.steel;c.lineWidth=.07;c.stroke();
  line([[7.3,e],[5.82,b.y-.9]],K.ink,.05);line([[7.3,e],[8.78,b.y-.9]],K.ink,.05);circ(7.3,e,.1,K.brass,K.ink,.04);
  // dial
  const dx=9.75,dy=17.35,ang=n=>Math.PI*.75+n/14*Math.PI*1.5;circ(dx+.06,dy+.08,.78,'rgba(28,26,43,.2)');circ(dx,dy,.78,K.brass,K.ink);circ(dx,dy,.66,'#fff',K.ink,.03);
  for(let i=0;i<=14;i++){const q=ang(i);line([[dx+Math.cos(q)*.63,dy+Math.sin(q)*.63],[dx+Math.cos(q)*(i%2?.57:.52),dy+Math.sin(q)*(i%2?.57:.52)]],K.ink,.025);if(i%2===0)text(i,dx+Math.cos(q)*.4,dy+Math.sin(q)*.4,.16)}
  const q=ang(read);line([[dx-Math.cos(q)*.12,dy-Math.sin(q)*.12],[dx+Math.cos(q)*.5,dy+Math.sin(q)*.5]],K.tomato,.06);circ(dx,dy,.07,K.ink);
  line([[8.8,b.y-.85],[9.05,b.y-.85],[9.05,17.35]],K.ink,.035);
  // cooling
  c.save();c.beginPath();c.rect(11.0,18.65,2.7,2.4);c.clip();c.beginPath();c.moveTo(11,21.1);for(let x=11;x<=13.75;x+=.1)c.lineTo(x,19.25+Math.sin(x*4+sp*3)*.07);c.lineTo(13.75,21.1);c.closePath();fs('#5fd4f0');for(let k=0;k<5;k++){const u=(sp*.35+k/5)%1;circ(11.4+k*.5,21-u*1.7,.07,'rgba(255,255,255,.7)')}c.restore();
  const du=11.9+Math.sin(sp*.7)*.4,dv=19.08+Math.sin(du*4+sp*3)*.07;at(du,dv,Math.sin(sp*2)*.1,()=>{ell(0,0,.38,.24,K.butter,K.ink,.045);circ(.28,-.28,.2,K.butter,K.ink,.045);poly([[.45,-.3],[.68,-.24],[.45,-.18]],K.tomato,K.ink,.03);circ(.33,-.33,.035,K.ink)});
  at(12.35,17.45,0,()=>{circ(0,0,.72,shade(K.teal,-.35),K.ink);at(0,0,sp*(run?6:2),()=>{for(let i=0;i<5;i++)at(0,0,i*TAU/5,()=>{ell(.33,0,.3,.13,K.white,K.ink,.035,.4)})});circ(0,0,.12,K.tomato,K.ink,.04);for(let i=0;i<4;i++)circ(0,0,.18+i*.17,null,'rgba(28,26,43,.5)',.025)});
  // bell at the top of the shaft
  const s=U.bell>0?Math.sin(U.bell*50)*.12*U.bell:0;at(TOWER.x,16.0,s,()=>{c.beginPath();c.moveTo(-.55,.75);c.bezierCurveTo(-.35,.6,-.42,-.1,0,-.12);c.bezierCurveTo(.42,-.1,.35,.6,.55,.75);c.closePath();fs(K.brass,K.ink);circ(0,.8,.12,K.ink);line([[-.2,.15],[-.24,.5]],'#fff',.06)});
 }
 // letters below the roof
 M.balls.forEach(b=>{const p=P(b);if(p.y>=3.3&&p.y<v.y1+1&&p.y>v.y0-1&&!(b.state==='sorted'&&b.verdict==='match'))letter(b.ch,p.x,p.y,b.getAngle()-(b.a0||0),R,b.match)});
 if(vis(15.5,21.5)){M.balls.forEach(b=>{const p=P(b);if(b.state==='sorted'&&b.verdict==='match')letter(b.ch,p.x,p.y,b.getAngle()-(b.a0||0),R,b.match)});
  const b=P(M.bucket);at(b.x,b.y,0,()=>{poly([[-1.56,-.95],[-1.44,-.95],[-1.44,.89],[1.44,.89],[1.44,-.95],[1.56,-.95],[1.56,1.02],[-1.56,1.02]],K.brass,K.ink);c.globalAlpha=.16;c.fillStyle='#fff';c.fillRect(-1.44,-.9,2.88,1.78);c.globalAlpha=1})}
 // ---- experts
 if(vis(21.5,29.5)){
  M.bobs.forEach((b,i)=>{const p=P(b);line([[EXPERTS[i],EXP.top],[p.x,p.y-.3]],K.ink,.04);plaque(FACES[4-(4-i)][0],EXPERTS[i],22.78-(i%2)*.0+(i%2?.36:0),.19)});
  M.bobs.forEach((b,i)=>{const p=P(b),vx=b.getLinearVelocity().x;face(i,p.x,p.y,(p.x-EXPERTS[i])*-.2,vx*.05,i===4&&(M.answer.state!=='wait'))});
  const s=P(M.shelf);box(s.x-.48,s.y-.07,.96,.14,.03,K.tomato,K.ink);
  const r=P(M.router);at(r.x,r.y,r.getAngle?0:M.router.getAngle(),()=>{circ(.05,.08,.36,'rgba(28,26,43,.25)');circ(0,0,.36,'#2d6cdf',K.ink);circ(0,0,.2,'#fff',K.ink,.03);text('8',0,.01,.26,K.ink,{sign:1,w:'400'});c.beginPath();c.arc(0,0,.28,3.5,4.6);c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=.05;c.stroke()});
  gear(8.0,24.1,.62,10,sp*1.3,K.butter);gear(7.35,23.05,.46,8,-sp*1.7+.2,K.hot);
 }
 // the pipe, glass, with the answer inside
 if(vis(28,36)){
  const A=M.pipeA,B=M.pipeB;c.globalAlpha=.42;path(A.concat(B.slice().reverse()));c.closePath();fs('#eafcff');c.globalAlpha=1;
  const p=P(M.answer);if(M.answer.state==='pipe')drawAnswer(p.x,p.y,M.answer.getAngle());
  [A,B].forEach(q=>{line(q,K.ink,.15);line(q,'#bfe9f5',.07)});[[7.1,29.6,0],[4.2,32.1,.5],[1.5,34.2,0]].forEach(q=>at(q[0],q[1],q[2]?-.505+Math.PI/2:0,()=>box(-.56,-.12,1.12,.24,.05,K.brass,K.ink)));
 }
 // ---- dominoes and thoughts
 if(vis(29.5,34.5)){
  const w=M.button;at(13.72,33.75,0,()=>{box(-.3,-.38,.6,.98,.05,K.steel,K.ink);box(-.24,M.fired?-.5:-.62,.48,.28,.1,K.tomato,K.ink);});
  M.doms.forEach((d,i)=>{const p=P(d);at(p.x,p.y,d.getAngle(),()=>{const h=d.h,t=d.t;box(-t/2,-h/2,t,h,.03,i%2?K.white:K.butter,K.ink,.045);const n=1+i%5;for(let k=0;k<n;k++)circ(0,(k-(n-1)/2)*h*.15,Math.min(.04,t*.2),K.ink)})});
  // thoughts drift up as each domino goes
  U.thoughts.forEach(q=>{const u=q.age;if(u>1.1)return;const y=Math.max(30.9,34.1-q.h-.45)-Math.min(1,u*2)*.25;c.globalAlpha=Math.min(1,u*8)*Math.min(1,(1.1-u)*4);const s=.24+q.h*.13;c.save();c.font='800 100px '+TXT;const w=c.measureText(q.w).width*s/100+s*1.1;c.restore();box(q.x-w/2,y-s*.8,w,s*1.6,s*.8,'#fff',K.ink,.045);circ(q.x-.05,y+s*1.05,.07,'#fff',K.ink,.03);text(q.w,q.x,y+.01,s);c.globalAlpha=1});
 }
 if(vis(15.5,34.5)){ // spring and telephone
  const s=P(M.spring),p=P(M.puck);c.beginPath();const a=34.3,e=s.y;for(let i=0;i<=6;i++)c.lineTo(TOWER.x+(i%2?.35:-.35),a+(e-a)*i/6);c.strokeStyle=K.ink;c.lineWidth=.1;c.stroke();box(s.x-.5,s.y-.15,1,.2,.05,K.steel,K.ink);
  at(p.x,p.y,0,()=>{poly([[-.42,.34],[-.34,-.02],[-.15,-.14],[.15,-.14],[.34,-.02],[.42,.34]],K.tomato,K.ink);circ(0,.12,.15,K.white,K.ink,.035);for(let i=0;i<6;i++)circ(Math.cos(i)*.09,.12+Math.sin(i)*.09,.018,K.ink);c.beginPath();c.moveTo(-.5,-.1);c.quadraticCurveTo(-.48,-.36,0,-.36);c.quadraticCurveTo(.48,-.36,.5,-.1);c.lineTo(.26,-.1);c.quadraticCurveTo(.24,-.2,0,-.2);c.quadraticCurveTo(-.24,-.2,-.26,-.1);c.closePath();fs(K.tomato,K.ink)});
  if(vis(29.5,34.5))text('Tool call',14.86,31.9,.36,K.butter,{sign:1,w:'400',rot:-Math.PI/2});
 }
 // ---- guardrails
 if(vis(34.5,39.5)){
  M.gates.forEach((g,i)=>{const p=P(g),x=p.x,y=36.3+(x-.4)*1.8/13.7;box(x-.16,34.65,.32,.5,.04,K.steel,K.ink);line([[x,35.1],[x,p.y-.7]],K.ink,.07);
   c.save();c.beginPath();c.rect(x-1,34.66,2,5);c.clip();c.save();box(x-.1,p.y-.74,.2,1.46,.05,K.white,K.ink);c.clip();c.fillStyle=K.tomato;for(let k=0;k<4;k++)c.fillRect(x-.1,p.y-.7+k*.4,.2,.2);c.restore();c.restore();
   const on=g.open,w=g.wait&&!g.open;box(x+.28,35.2,.42,.86,.08,K.ink);circ(x+.49,35.42,.14,on?'#5a2a2a':w&&Math.sin(time*14)>0?'#ff9b8a':'#ff3b2b');circ(x+.49,35.82,.14,on?'#4dff9a':'#1f4a35');
   if(w){c.globalAlpha=.4+.25*Math.sin(time*18);poly([[x-1.0,34.9],[x-1.25,y-.02],[x-.15,y+.1]],'#fff7a8');c.globalAlpha=1}});
  // camera
  const p=P(M.answer);at(1.0,35.05,0,()=>{line([[0,-.4],[0,0]],K.ink,.09);const a=Math.atan2(p.y-35.05,p.x-1.0);at(0,0,M.answer.state==='rail'?a:.5,()=>{box(-.3,-.17,.65,.34,.06,K.steel,K.ink);box(.33,-.12,.14,.24,.03,K.ink);circ(-.18,-.05,.05,'#ff3b2b')})});
 }
 // ---- sampling
 if(vis(39.5,50)){
  gear(2.1,43.4,1.35,16,sp*.6,K.tomato);gear(2.7,45.75,.95,12,-sp*.85+.1,K.sky);gear(1.35,46.6,.6,9,sp*1.35,K.white);
  gear(13.9,45.6,1.45,18,-sp*.55,K.sky);gear(13.2,47.95,.9,11,sp*.9+.1,K.tomato);
  for(let i=0;i<BINS.n;i++){const l=U.labels[i]||'';text(l,BINS.x0+(i+.5)*BINS.w,46.72,l.length>5?.21:.27,'#fff',{w:'800'})}
  // hopper
  poly([[5,40],[5,39.7],[11,39.7],[11,40],[8.65,42],[7.35,42]],shade(K.butter,-.45));
  M.marbles.forEach((m,i)=>{const p=P(m);if(p.y<50.2)marble(p,i)});
  M.hopper.forEach(h=>{const s=h[0]<8?-1:1;poly([[h[0],h[1]],[h[2],h[3]],[h[2]+s*.18,h[3]+.05],[h[0]+s*.18,h[1]-.02]],K.steel,K.ink)});
  const q=P(M.plug);box(q.x-.78,q.y-.07,1.56,.16,.03,K.tomato,K.ink);
  M.funnel.forEach(h=>poly([[h[0],h[1]],[h[2],h[3]],[h[2],h[3]+.2],[h[0],h[1]+.2]],K.steel,K.ink));
  M.bins.forEach(f=>{const p=P(f.b);at(p.x,p.y,f.b.getAngle(),()=>box(f.s>0?0:-f.L,-.01,f.L,.1,.02,K.brass,K.ink,.035))});
  // lever the answer lands on, with its cord to the hopper
  line([[14.4,42.45],[13.2,41.2],[9.8,42.1]],K.ink,.05);box(14.3,42.28,1.15,.2,.05,K.tomato,K.ink);
 }
 { const p=P(M.answer);if(M.answer.state!=='pipe'&&p.y>v.y0-1&&p.y<v.y1+1)drawAnswer(p.x,p.y,M.answer.getAngle()) }
 // ---- output
 if(vis(50,58)){
  const o=Math.max(0,Math.min(1,M.open())),wx=1.35,wy=52.35,ww=4.0,wh=3.5;
  c.save();c.beginPath();c.rect(wx,wy,ww,wh);c.clip();c.fillStyle='#fff';c.fillRect(wx,wy,ww,wh);const mid=wy+wh/2+.12;
  for(let n=0;n<=14;n++){const y=mid+(n-read)*3.4;if(y>wy-3&&y<wy+wh+3)text(n,wx+ww/2,y,n>9?2.6:3.2,K.tomato,{sign:1,w:'400'})}
  c.fillStyle=grad(0,wy,0,wy+.4,'rgba(28,26,43,.3)','rgba(28,26,43,0)');c.fillRect(wx,wy,ww,.4);c.fillStyle=grad(0,wy+wh-.7,0,wy+wh,'rgba(28,26,43,0)','rgba(28,26,43,.2)');c.fillRect(wx,wy+wh-.7,ww,.7);
  // roller shutter
  const h=wh*(1-o);for(let k=0;k*.35<h+.35;k++){const y=wy+h-(k+1)*.35;box(wx,y,ww,.35,0,k%2?'#9fb0c6':'#b7c6d9',K.ink,.03)}if(o<.97)box(wx+ww/2-.4,wy+h-.24,.8,.14,.06,K.tomato,K.ink,.04);c.restore();
  box(wx,wy,ww,wh,.03,null,K.ink,.09);for(let i=0;i<13;i++){const on=M.done&&(Math.floor(time*6)+i)%2;circ(1.2+i*.36,52.2,.07,on?'#fff':K.tomato,K.ink,.02);circ(1.2+i*.36,56.0,.07,on?'#fff':K.tomato,K.ink,.02)}
  // rope over pulleys
  const p=P(M.pan);line([[3.35,51.95],[3.35,50.6],[6.2,50.6],[6.6,p.y-PAN.h]],K.ink,.05);line([[9.4,p.y-PAN.h],[9.4,50.3]],K.ink,.05);gear(6.35,50.75,.3,9,p.y*3,K.brass);gear(3.35,50.45,.24,8,p.y*3,K.brass);
  M.marbles.forEach((m,i)=>{const q=P(m);if(q.y>=50.2)marble(q,i)});
  at(p.x,p.y,0,()=>{poly([[-1.46,-1.8],[-1.34,-1.8],[-1.34,-.06],[1.34,-.06],[1.34,-1.8],[1.46,-1.8],[1.46,.1],[-1.46,.1]],K.steel,K.ink);c.globalAlpha=.18;c.fillStyle='#fff';c.fillRect(-1.34,-1.75,2.68,1.7);c.globalAlpha=1;});
  customer(time,rm,M,U);
 }
 // the nudge
 if(U.nudge&&U.nudge.age<1.2){const q=U.nudge;at(q.x+.3,q.y-1.6-Math.sin(q.age*5)*.3,.2,()=>{box(-.18,-.2,.36,1.3,.17,'#f3c9a5',K.ink);box(-.3,-1.3,1.0,1.2,.2,'#f3c9a5',K.ink)})}
 // confetti
 U.conf.forEach(q=>at(q.x,q.y,q.a,()=>{c.fillStyle=q.c;c.fillRect(-.1,-.06,.2,.12)}));
}
const MC=['#f4523b','#fffaf0','#ff9147','#8fd3fb','#ffa9c0','#c3b5f7'];
const marble=(p,i)=>{circ(p.x,p.y,.13,MC[i%6],K.ink,.03);circ(p.x-.04,p.y-.045,.035,'#fff')};
const drawAnswer=(x,y,a)=>{at(x,y,0,()=>{circ(.05,.08,R,'rgba(28,26,43,.25)');circ(0,0,R,K.butter,K.ink);c.beginPath();c.arc(0,0,R*.74,3.5,4.7);c.strokeStyle='#fff';c.lineWidth=.05;c.stroke();c.rotate(a);text('!',0,.01,.38,K.ink,{sign:1,w:'400'})})};
// the person who asked. The beard grows with the wait.
function customer(time,rm,M,U){
 const w=Math.min(1,M.live?M.tick/120/80:0),bob=rm?0:Math.sin(time*2)*.02,done=M.done;
 at(13.75,53.6+bob,0,()=>{
  line([[.1,1.35],[-.95,1.45],[-1.0,3.35]],K.ink,.42);line([[.1,1.35],[-.95,1.45],[-1.0,3.35]],'#2d4aa8',.32);box(-1.45,3.2,.65,.25,.1,K.ink);
  box(-.42,-.1,.95,1.6,.3,K.hot,K.ink);
  const tap=done?0:Math.max(0,Math.sin(time*7))*.1;line([[-.15,.35],[-.85,.85],[-1.75,.82-tap]],K.ink,.32);line([[-.15,.35],[-.85,.85],[-1.75,.82-tap]],K.hot,.22);circ(-1.8,.8-tap,.13,'#f3c9a5',K.ink,.04);
  // head
  circ(0,-.62,.56,'#f3c9a5',K.ink);c.beginPath();c.arc(0,-.68,.57,Math.PI*1.02,TAU*.99);c.closePath();fs(w>.75?'#d9d9e0':'#6b3a22',K.ink);
  const look=done?-1:Math.sin(time*.6)*.6-.4;[-.3,.06].forEach(e=>{circ(e,-.6,.12,'#fff',K.ink,.03);circ(e+look*.05,-.6+(done?.03:0),.055,K.ink)});
  if(w>.04){const L=.12+w*1.75;c.beginPath();c.moveTo(-.52,-.45);c.quadraticCurveTo(-.55,-.1,-.25-.05*w,-.3+L);c.quadraticCurveTo(-.05,L-.1,.12+.05*w,-.3+L);c.quadraticCurveTo(.45,-.1,.48,-.45);c.quadraticCurveTo(0,-.2,-.52,-.45);c.closePath();fs(w>.75?'#ececf2':'#7c4529',K.ink)}
  if(done){c.beginPath();c.ellipse(-.12,-.3,.1,.07,0,0,TAU);fs(K.ink)}else line([[-.24,-.3],[0,-.3]],K.ink,.05)});
 // the strawberry in question
 at(11.1,54.2,0,()=>{ell(0,.3,.55,.09,'#fff',K.ink,.04);c.beginPath();c.moveTo(0,.32);c.bezierCurveTo(-.5,.05,-.45,-.35,0,-.3);c.bezierCurveTo(.45,-.35,.5,.05,0,.32);fs('#e5303c',K.ink);[[-.15,-.08],[.12,-.1],[0,.08],[-.2,.02],[.2,.04]].forEach(q=>ell(q[0],q[1],.025,.04,'#ffe08a'));poly([[-.26,-.3],[-.1,-.45],[0,-.32],[.1,-.45],[.26,-.3],[0,-.2]],'#2fa04e',K.ink,.035)});
 if(done&&U.doneAge>1.2){const s=.42;box(9.95,51.0,3.2,1.0,.3,'#fff',K.ink);poly([[12.7,51.95],[13.2,52.45],[12.95,51.85]],'#fff');line([[12.68,52.0],[13.2,52.45],[13.0,51.9]],K.ink,.05);text(U.right?'I could see that.':'Are you sure?',11.55,51.5,.34)}
}
root.Draw={render,reset,K};
})(window);
