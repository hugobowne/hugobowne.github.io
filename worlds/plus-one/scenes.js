/* Plus One: the places. The top of the tower (evening, and a week later behind glass), the tower from outside at night,
   the pink building where you live, your own doorstep, and the window at the end. Everything is drawn on one 2D canvas. */
(function(){
'use strict';
const P=People,{S,L,E,mix,alpha,cel,fill,line}=P,TAU=Math.PI*2;
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t);
const rnd=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
/* ---------- the colour of the evening: 0 is a quarter to eight, 1 is after ten ---------- */
const KEYS=[
 {t:0,  top:'#5f78c9',mid:'#ff9f86',low:'#ffdc9c',sun:'#fff6cf',floor:'#c98494',far:'#8a5a8c',tint:'#fff4ea',haze:'#ffb08a',net:'#ff8a3c',rim:'#ffe39a',city:'#a8688e',near:'#6b3f74',steel:'#7a3a5c',win:.1},
 {t:.38,top:'#5a4fae',mid:'#ff7d78',low:'#ffc27a',sun:'#fff0b0',floor:'#b0667f',far:'#7a4684',tint:'#ffe6da',haze:'#ff947c',net:'#ff7a30',rim:'#ffcf72',city:'#8f4a82',near:'#542f68',steel:'#64305a',win:.35},
 {t:.7, top:'#3b2f86',mid:'#d9527f',low:'#ff9a66',sun:'#ffd98a',floor:'#7d4878',far:'#5a3578',tint:'#e6c4d6',haze:'#d0628a',net:'#f0622f',rim:'#ff9f6a',city:'#643478',near:'#3b2356',steel:'#4b2650',win:.75},
 {t:1,  top:'#1d1a52',mid:'#5a3a8e',low:'#c05a86',sun:'#ffb080',floor:'#4c3468',far:'#3c2a68',tint:'#c4aede',haze:'#7a4a92',net:'#c94a3a',rim:'#d98ad0',city:'#3f2a66',near:'#281a48',steel:'#33204a',win:1}];
function mood(t){t=clamp(t);let i=0;while(i<KEYS.length-2&&t>KEYS[i+1].t)i++;const a=KEYS[i],b=KEYS[i+1],u=clamp((t-a.t)/(b.t-a.t)),o={};for(const k in a)o[k]=typeof a[k]==='string'?mix(a[k],b[k],u):lerp(a[k],b[k],u);return o}
/* ---------- the city, painted once per colour of evening ---------- */
function paintCity(m,w,h,seed,near){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');const col=near?m.near:m.city;
  let x=0,i=seed;while(x<w){const bw=lerp(near?34:22,near?84:60,rnd(i)),bh=h*lerp(near?.12:.3,near?.72:.96,Math.pow(rnd(i+9),near?1.8:1.3));
    const g=c.createLinearGradient(0,h-bh,0,h);g.addColorStop(0,col);g.addColorStop(1,mix(col,m.low,near?.12:.4));c.fillStyle=g;const k=rnd(i+3);
    if(k<.2){c.beginPath();c.moveTo(x,h);c.lineTo(x,h-bh*.9);c.lineTo(x+bw*.5,h-bh);c.lineTo(x+bw,h-bh*.9);c.lineTo(x+bw,h);c.fill()}
    else if(k<.34){c.beginPath();c.moveTo(x,h);c.lineTo(x,h-bh+bw*.5);c.arc(x+bw/2,h-bh+bw*.5,bw/2,Math.PI,0);c.lineTo(x+bw,h);c.fill()}
    else{c.fillRect(x,h-bh,bw,bh);if(k>.7)c.fillRect(x+bw*.3,h-bh-9,bw*.3,10);if(k>.86)c.fillRect(x+bw*.45,h-bh-30,3,30)}
    c.fillStyle=alpha(m.sun,.32);c.fillRect(x,h-bh+(k<.34?bw*.5:0),3,bh); // the edge the sun catches
    const sx=near?9:7,sy=near?12:9;for(let yy=h-bh+16;yy<h-6;yy+=sy)for(let xx=x+7;xx<x+bw-6;xx+=sx){const q=rnd(xx*3.1+yy*7.7+i);if(q<m.win*.42){c.fillStyle=q<.06?'#fff6cf':q<.2?'#ffce7a':alpha('#ffb070',.7);c.fillRect(xx,yy,near?4:3,near?5:3.6)}}
    x+=bw*lerp(.86,1.12,rnd(i+5));i++}
  return cv}
const sky=(c,w,hy,m)=>{const g=c.createLinearGradient(0,0,0,hy);g.addColorStop(0,m.top);g.addColorStop(.62,m.mid);g.addColorStop(1,m.low);c.fillStyle=g;c.fillRect(0,0,w,hy+2)};
function clouds(c,w,hy,m,ox,t){for(let i=0;i<9;i++){const y=hy*(.16+.72*rnd(i+40)),l=w*(.35+.7*rnd(i+50)),x=((rnd(i+60)*w*2.4+ox*(.05+y/hy*.08)+t*(1.4+i%3))%(w*2.4)+w*2.4)%(w*2.4)-w*.7,th=(3+9*rnd(i+70))*(.6+hy/700);
    const g=c.createLinearGradient(0,y-th,0,y+th);g.addColorStop(0,alpha(m.sun,.6));g.addColorStop(1,alpha(m.mid,.1));c.fillStyle=g;c.beginPath();c.moveTo(x-l/2,y+th*.4);c.bezierCurveTo(x-l*.2,y-th*1.4,x+l*.05,y-th*.6,x+l*.14,y-th*1.1);c.bezierCurveTo(x+l*.3,y-th*.5,x+l*.4,y,x+l/2,y+th*.3);c.bezierCurveTo(x+l*.2,y+th*.9,x-l*.2,y+th*.8,x-l/2,y+th*.4);c.fill()}}

/* ================= the 41st floor ================= */
const Room={
  cam:{x:0,z:0,f:1},m:mood(0),t:0,tone:-1,glass:false,city:null,sprites:{},people:[],queue:[],
  // people: {id,kind:'person'|'coat',x,z,o,look:'jacket'|'person'}
  cast(list){this.people=list;this.sprites={};this.queue=list.map(p=>p);this.blobs={}},
  setTone(t,force){if(force||Math.abs(t-this.tone)>.09){this.tone=t;this.m=mood(t);if(this.glass){this.m.tint='#fbe6da';this.m.rim='#ffb27a';this.m.haze='#8a4f8c'}this.city=null;this.queue=this.people.slice()}},
  look(who){const m=this.m;return{sky:[m.top,m.mid,m.low],sun:m.sun,city:m.near,floor:m.floor,who}},
  make(p){const k=.36,coat=p.kind==='coat',st={smile:p.smile||.15,yaw:p.yaw||0}; // people are drawn once; only the light on them changes
    if(!p.flat||coat){p.bk=p.bk||(coat?P.bakeStand(p.id,p.o||{},k):P.bake(p.id,p.o||{},k));p.flat=P.flat(p.bk,st,this.look(p.mirror||'none'),k);if(!coat)p.bk=null}
    return grade(p.flat,this.m,clamp((p.z-3)/11)*.5+(p.dim||0),5)},
  work(n=1){while(n-->0&&this.queue.length){const p=this.queue.shift();this.sprites[p.id+p.kind]=this.make(p)}},
  h(p){return p.kind==='coat'?1:(P.C[p.id].h||1)},
  view(v){const f=v.f*this.cam.f;return{f,pj:(x,y,z)=>{const d=Math.max(.05,z-this.cam.z);return[v.cx+(x-this.cam.x)*f/d,v.hy-(y-1.56)*f/d,f/d]}}},
  spot(p,v){const {pj}=this.view(v),h=this.h(p),q=pj(p.x,0,p.z),s=q[2]/1000*h;return{x:q[0],y:q[1]-1440*s,s}}, // where the head's centre is, and the scale per millimetre
  draw(c,v,o={}){ // v: {w,h,cx,hy,f}
    const m=this.m,{pj}=this.view(v),t=this.t,w=v.w,hy=v.hy,ox=-this.cam.x*v.f*.02;
    sky(c,w,hy,m);
    if(this.tone>.6){for(let i=0;i<60;i++){c.fillStyle=`rgba(255,255,255,${(this.tone-.6)*2*(.3+.7*rnd(i+8))*(.7+.3*Math.sin(t*1.3+i))})`;c.fillRect(rnd(i)*w,rnd(i+100)*hy*.6,1.6,1.6)}}
    // sun
    const sunX=v.cx+ox*3.2+w*.16,sunY=hy-lerp(.30,-.06,clamp(this.tone*1.35))*Math.min(hy,520),sr=Math.max(30,Math.min(w,900)*.082);this.sun=[sunX,sunY];
    if(sunY<hy+sr){const g=c.createRadialGradient(sunX,sunY,0,sunX,sunY,sr*7);g.addColorStop(0,alpha(m.sun,.85));g.addColorStop(.16,alpha(m.sun,.5));g.addColorStop(1,alpha(m.low,0));c.fillStyle=g;c.fillRect(0,0,w,hy);fill(c,E(sunX,sunY,sr),m.sun)}
    clouds(c,w,hy,m,ox*6,t);
    // the crane
    c.save();c.translate(v.cx-w*.2+ox*9,hy);const cs=Math.min(1.5,hy/430);c.scale(cs,cs);c.strokeStyle=m.near;c.lineWidth=3;c.beginPath();c.moveTo(-6,0);c.lineTo(-6,-330);c.moveTo(6,0);c.lineTo(6,-330);for(let y=0;y>-324;y-=14){c.moveTo(-6,y);c.lineTo(6,y-14)}c.stroke();
    c.lineWidth=2.6;c.beginPath();c.moveTo(-110,-322);c.lineTo(290,-322);c.moveTo(-104,-332);c.lineTo(0,-372);c.lineTo(286,-326);c.moveTo(0,-322);c.lineTo(0,-372);for(let x=10;x<280;x+=16){c.moveTo(x,-322);c.lineTo(x+8,-332);c.lineTo(x+16,-322)}c.moveTo(20,-332);c.lineTo(282,-330);c.moveTo(196,-322);c.lineTo(196,-232+Math.sin(t*.4)*2);c.stroke();c.fillStyle=m.near;c.fillRect(-112,-322,34,26);c.fillRect(-12,-346,26,24);c.fillStyle='#ffd77a';c.fillRect(-7,-341,9,10);c.fillRect(190,-232+Math.sin(t*.4)*2,12,9);c.restore();
    // city
    if(!this.city)this.city=[paintCity(m,1500,170,3,0),paintCity(m,1700,150,41,1)];
    const cs2=clamp(hy/360,.7,1.7),A=this.city[0],B=this.city[1],mid=(cv,k,hh)=>{const ww=cv.width*cs2;let x=v.cx-ww/2+ox*k;while(x>0)x-=ww;for(;x<w;x+=ww)c.drawImage(cv,x,hy-hh*cs2+3,ww,cv.height*cs2)};mid(A,5,166);mid(B,11,118);
    // floor
    const edge=12.4,eY=pj(0,0,edge)[1];
    let g=c.createLinearGradient(0,hy,0,v.h);g.addColorStop(0,mix(m.low,m.near,.42));g.addColorStop(1,m.near);c.fillStyle=g;c.fillRect(0,hy,w,eY-hy+2);
    g=c.createLinearGradient(0,eY,0,v.h);g.addColorStop(0,mix(m.floor,m.low,.55));g.addColorStop(.35,m.floor);g.addColorStop(1,mix(m.floor,m.near,.55));c.fillStyle=g;c.fillRect(0,eY,w,v.h-eY+2);
    c.save();c.beginPath();c.rect(0,eY,w,v.h-eY);c.clip();
    // light on the concrete under the sun
    if(sunY<hy+sr){g=c.createRadialGradient(sunX,eY,4,sunX,eY,v.h*.62);g.addColorStop(0,alpha(m.sun,.75));g.addColorStop(.3,alpha(m.low,.35));g.addColorStop(1,alpha(m.low,0));c.save();c.translate(sunX,0);c.scale(.5,1);c.translate(-sunX,0);c.fillStyle=g;c.fillRect(sunX-w*3,eY,w*6,v.h);c.restore()}
    // poured in squares
    c.lineWidth=1.6;c.strokeStyle=alpha(m.near,.32);for(let x=-15;x<=15;x+=1.5){const a=pj(x,0,edge),b=pj(x,0,this.cam.z+.7);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}for(let z=0;z<edge;z+=1.5)if(z>this.cam.z+.7){const y=pj(0,0,z)[1];c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
    // long shadows, coming towards you
    const sh=(x,z,r,len,a)=>{const dx=(x-this.cam.x)*.14-(sunX-v.cx)/v.f*len*.55,z1=Math.max(this.cam.z+.62,z-len);const A1=pj(x-r,0,z),B1=pj(x+r,0,z),q=(z-z1)/len,C1=pj(x+dx*q+r*1.5,0,z1),D1=pj(x+dx*q-r*1.5,0,z1);const gg=c.createLinearGradient(0,A1[1],0,C1[1]);gg.addColorStop(0,alpha(m.near,a));gg.addColorStop(1,alpha(m.near,0));c.fillStyle=gg;c.beginPath();c.moveTo(...A1);c.lineTo(B1[0],B1[1]);c.lineTo(C1[0],C1[1]);c.lineTo(D1[0],D1[1]);c.fill()};
    const sa=.55*clamp(1.15-this.tone);
    for(const cx of COLS)sh(cx,edge-.5,.17,9,sa);
    for(const p of this.people)if(p!==o.skip)sh(p.x,p.z,p.kind==='coat'?.2:.24,5,sa*.95);
    c.restore();
    // netting, steel, lamps
    this.nets(c,v,m,pj,edge,t);
    // people, far to near
    const L1=this.people.slice().sort((a,b)=>b.z-a.z);let lamps=false;
    for(const q of [...PROPS.map(p=>({...p,prop:1})),...L1].sort((a,b)=>b.z-a.z)){
      if(!lamps&&q.z<8){this.lamps(c,v,m,pj,8);lamps=true}
      if(q.z-this.cam.z<.75||q===o.skip)continue;
      if(q.prop){this.prop(c,q,pj,m);continue}
      const cv=this.sprites[q.id+q.kind];const s=this.spot(q,v);if(s.x<-300*s.s||s.x>w+300*s.s)continue;
      const fade=clamp((q.z-this.cam.z-.75)/.8);
      // a soft reflection, the floor is still damp
      const sway=Math.sin(t*.9+q.x*3)*.006,bx=P.BOX;
      if(cv){c.save();c.globalAlpha=fade;c.translate(s.x,s.y+1440*s.s);fill(c,E(0,0,130*s.s,16*s.s),alpha(m.near,.45));c.rotate(sway);const bob=q.kind==='coat'?0:Math.sin(t*1.7+q.z*5)*2*s.s;c.drawImage(cv,bx.x*s.s,(-1440+bx.y)*s.s+bob,bx.w*s.s,bx.h*s.s-bob);c.restore()}
    }
    if(!lamps)this.lamps(c,v,m,pj,8);
    this.lamps(c,v,m,pj,4.2);
    if(sunY<hy+sr){g=c.createRadialGradient(sunX,sunY,0,sunX,sunY,Math.max(w,v.h)*.8);g.addColorStop(0,alpha(m.sun,.22));g.addColorStop(1,alpha(m.low,0));c.fillStyle=g;c.fillRect(0,0,w,v.h)}
  },
  nets(c,v,m,pj,edge,t){
    const H=4.5;
    if(this.glass){ // a week later
      for(let i=0;i<COLS.length-1;i++){const a=pj(COLS[i],0,edge),b=pj(COLS[i+1],0,edge),a2=pj(COLS[i],H,edge);if(b[0]<0||a[0]>v.w)continue;c.fillStyle=alpha('#a9d8ff',.13);c.fillRect(a[0],a2[1],b[0]-a[0],a[1]-a2[1]);
        c.save();c.beginPath();c.rect(a[0],a2[1],b[0]-a[0],a[1]-a2[1]);c.clip();c.fillStyle=alpha('#ffffff',.13);const w=b[0]-a[0];for(const k of[.08,.3]){c.beginPath();c.moveTo(a[0]+w*(k+.32),a2[1]);c.lineTo(a[0]+w*(k+.44),a2[1]);c.lineTo(a[0]+w*(k+.12),a[1]);c.lineTo(a[0]+w*k,a[1]);c.fill()}
        // the lamps again, in the glass
        for(let j=0;j<6;j++)fill(c,E(a[0]+w*(.1+j*.16),lerp(a2[1],a[1],.3+.09*Math.sin(j)),3.2*a[2]/60),alpha('#ffe6a0',.6));c.restore();
        c.strokeStyle=m.steel;c.lineWidth=Math.max(1.5,a[2]*.05);c.beginPath();c.moveTo((a[0]+b[0])/2,a2[1]);c.lineTo((a[0]+b[0])/2,a[1]);c.stroke()}
    }else for(let i=0;i<COLS.length-1;i++){
      const x0=COLS[i]+.2,x1=COLS[i+1]-.2,open=NET[i];const a=pj(x0,H,edge),b=pj(x1,H,edge);if(b[0]<-60||a[0]>v.w+60)continue;
      const bot=x=>pj(x,open+.35*Math.sin(t*.8+x*1.3+i)+.18*Math.sin(t*1.9+x*3),edge-.5+.5*Math.sin(t*.8+x));
      const p=new Path2D();p.moveTo(a[0],a[1]);p.lineTo(b[0],b[1]);const n=10,pts=[];for(let j=0;j<=n;j++){const q=bot(lerp(x1,x0,j/n));pts.push(q);p.lineTo(q[0],q[1])}p.closePath();
      let g=c.createLinearGradient(0,a[1],0,pts[5][1]);g.addColorStop(0,alpha(mix(m.net,m.near,.2),.86));g.addColorStop(.6,alpha(m.net,.74));g.addColorStop(1,alpha(mix(m.net,m.sun,.45),.8));c.fillStyle=g;c.fill(p);
      c.save();c.clip(p);for(let j=0;j<9;j++){const x=lerp(x0,x1,(j+.5)/9),q=pj(x,H,edge),r=bot(x+.2*Math.sin(t*.7+j));c.strokeStyle=alpha(j%2?m.sun:mix(m.net,'#7a1f3a',.6),j%2?.22:.28);c.lineWidth=a[2]*(.1+.1*rnd(i*9+j));c.beginPath();c.moveTo(q[0],q[1]);c.quadraticCurveTo(q[0]+a[2]*.12*Math.sin(t+j),(q[1]+r[1])/2,r[0],r[1]);c.stroke()}
      c.strokeStyle=alpha('#fff',.13);c.lineWidth=1;for(let j=1;j<12;j++){const y=lerp(a[1],pts[0][1],j/12);c.beginPath();c.moveTo(a[0],y);c.lineTo(b[0],y);c.stroke()}c.restore();line(c,(()=>{const q=new Path2D();pts.forEach((r,j)=>j?q.lineTo(r[0],r[1]):q.moveTo(r[0],r[1]));return q})(),alpha(m.sun,1),Math.max(1.4,a[2]*.03),.7)}
    // rail
    c.strokeStyle=m.steel;for(const y of[.55,1.05]){const a=pj(-16,y,edge),b=pj(16,y,edge);c.lineWidth=Math.max(1.4,a[2]*.045);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
    // steel: columns and the beams they carry
    const col=(x,z)=>{const a=pj(x,0,z),b=pj(x,H+.2,z),w=a[2]*.3;if(a[0]<-w||a[0]>v.w+w||z-this.cam.z<.6)return;c.fillStyle=m.steel;c.fillRect(a[0]-w/2,b[1],w,a[1]-b[1]);c.fillStyle=mix(m.steel,'#1d0f2a',.35);c.fillRect(a[0]-w*.12,b[1],w*.24,a[1]-b[1]);c.fillStyle=alpha(m.rim,.75);c.fillRect(a[0]+w/2-w*.1,b[1],w*.1,a[1]-b[1]);c.fillStyle=mix(m.steel,'#ff7a30',.3);c.fillRect(a[0]-w*.7,a[1]-w*.16,w*1.4,w*.2)};
    const beam=(z)=>{const a=pj(-16,H+.45,z),b=pj(-16,H,z);c.fillStyle=mix(m.steel,'#1d0f2a',.12);c.fillRect(0,a[1],v.w,b[1]-a[1]);c.fillStyle=alpha(m.rim,.5);c.fillRect(0,b[1]-Math.max(1,a[2]*.03),v.w,Math.max(1,a[2]*.03))};
    beam(edge);for(const x of COLS){const n=Math.max(this.cam.z+.8,5.6),a=pj(x-.14,H+.2,edge),b=pj(x+.14,H+.2,edge),d=pj(x+.14,H+.2,n),e=pj(x-.14,H+.2,n);c.fillStyle=mix(m.steel,'#1d0f2a',.3);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.lineTo(e[0],e[1]);c.fill()}
    for(const x of COLS)col(x,edge);if(this.cam.z<4.6)beam(5.6);
  },
  lamps(c,v,m,pj,z){if(z-this.cam.z<.7)return;const on=clamp(.35+this.tone*1.2);for(let i=0;i<COLS.length-1;i++){const x0=COLS[i],x1=COLS[i+1];const P1=j=>{const u=j/8;return pj(lerp(x0,x1,u)+.03*Math.sin(this.t+j),4.3-1.05*4*u*(1-u)+.03*Math.sin(this.t*1.2+j*2),z+(j%2?.1:0))};const a=P1(0),b=P1(8);if(b[0]<-50||a[0]>v.w+50)continue;
    const p=new Path2D();for(let j=0;j<=8;j++){const q=P1(j);j?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1])}line(c,p,m.near,Math.max(1.2,a[2]*.014),.9);
    for(let j=1;j<8;j++){const q=P1(j),r=q[2]*.05;const g=c.createRadialGradient(q[0],q[1]+r,0,q[0],q[1]+r,r*7);g.addColorStop(0,`rgba(255,214,120,${.55*on})`);g.addColorStop(1,'rgba(255,190,90,0)');c.fillStyle=g;c.fillRect(q[0]-r*7,q[1]-r*6,r*14,r*14);c.fillStyle='#ff7a30';c.fillRect(q[0]-r*.5,q[1]-r*.7,r,r*1.1);fill(c,E(q[0],q[1]+r*1.1,r),mix('#ffe9ae','#fffdf0',on))}}},
  prop(c,q,pj,m){const a=pj(q.x,0,q.z),s=a[2]/1000;if(a[0]<-900*s||a[0]>this.vw+900*s)return;c.save();c.translate(a[0],a[1]);c.scale(s,s);const T=(k)=>mix(k,m.near,.12+this.tone*.42);
    if(q.k==='drum'){fill(c,E(0,0,420,60),alpha(m.near,.4));cel(c,S([-330,-650,1],[330,-650,1],[330,-20,1],[-330,-20,1]),T('#b86a3c'),{dx:80,g:0});for(let x=-300;x<330;x+=66)line(c,L([x,-640],[x,-30]),T('#7a3f30'),7,.6);fill(c,E(0,-20,420,66),T('#c98a4c'));fill(c,E(0,-660,430,74),T('#7a3f30'));fill(c,E(0,-684,430,74),T('#e0a868'));fill(c,E(0,-684,70,12),T('#7a3f30'));
      for(const[x,y,k]of[[-210,-690,'#ff9b54'],[-120,-660,'#e23a4e'],[140,-668,'#f7d56a'],[230,-694,'#ff9b54'],[40,-650,'#dfe9f2']]){fill(c,S([x-34,y-120,1],[x+34,y-120,1],[x+26,y,1],[x-26,y,1]),'#fff',.4);fill(c,S([x-32,y-80,1],[x+32,y-80,1],[x+26,y,1],[x-26,y,1]),T(k),.9)}}
    if(q.k==='barrow'){fill(c,E(0,0,430,44),alpha(m.near,.4));for(const[x,k,h]of[[-190,'#2f6d63',330],[-90,'#7a2f3a',360],[20,'#2f6d63',340],[120,'#e0a04c',350],[210,'#2f6d63',310]]){cel(c,S([x-38,-420,1],[x+38,-420,1],[x+38,-420-h*.55],[x+15,-420-h*.7],[x+15,-420-h,1],[x-15,-420-h,1],[x-15,-420-h*.7],[x-38,-420-h*.55]),T(k),{dx:14,g:0});fill(c,S([x-17,-430-h,1],[x+17,-430-h,1],[x+17,-380-h,1],[x-17,-380-h,1]),T('#f7c247'))}
      for(let i=0;i<14;i++)fill(c,S([-280+i*42,-450-(i%3)*20],[-240+i*42,-470],[-230+i*42,-420],[-284+i*42,-410]),i%2?'#fff':'#d8ecfa',.9);cel(c,S([-380,-440,1],[380,-440,1],[230,-160,1],[-250,-160,1]),T('#ff7a30'),{dx:70,dy:20,g:0});line(c,L([-230,-170],[-300,-10]),T('#3a2a48'),26);line(c,L([330,-430],[560,-470]),T('#3a2a48'),26);cel(c,E(120,-90,92),T('#3a2a48'),{dx:20,g:0});fill(c,E(120,-90,34),T('#c9c6d6'))}
    if(q.k==='cone'){cel(c,S([-150,0,1],[150,0,1],[140,-34,1],[60,-40,1],[26,-460],[-26,-460],[-60,-40,1],[-140,-34,1]),T('#ff6a1f'),{dx:36,g:0});cel(c,S([-46,-160,1],[46,-160,1],[36,-270,1],[-36,-270,1]),T('#fff3d6'),{dx:20,g:0})}
    c.restore()},
};
const COLS=[-12,-8,-4,0,4,8,12],NET=[2.3,3.1,2.2,3.35,2.5,2];
const PROPS=[{k:'drum',x:-.8,z:7.2},{k:'barrow',x:2.5,z:8},{k:'cone',x:-5.9,z:9.4},{k:'cone',x:4.6,z:10.6},{k:'drum',x:5.9,z:7.9},{k:'cone',x:-2.9,z:10.8}];
/* evening light on a cut-out: tint, haze with distance, and a bright edge */
function grade(cv,m,haze,edge=5,rim=true){
  const o=document.createElement('canvas');o.width=cv.width;o.height=cv.height;const c=o.getContext('2d');return gradeInto(c,cv,m,haze,edge,rim),o}
let RIM=null;
function gradeInto(c,cv,m,haze,edge,rim,w=cv.width,h=cv.height){
  if(!RIM)RIM=document.createElement('canvas');if(RIM.width<w||RIM.height<h){RIM.width=Math.max(w,RIM.width);RIM.height=Math.max(h,RIM.height)}
  c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='copy';c.drawImage(cv,0,0,w,h,0,0,w,h);
  c.globalCompositeOperation='source-atop';
  if(m.tint!=='#ffffff'){c.globalCompositeOperation='multiply';c.fillStyle=m.tint;c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-in';c.drawImage(cv,0,0,w,h,0,0,w,h);c.globalCompositeOperation='source-atop'}
  const g=c.createLinearGradient(0,h*.25,0,h);g.addColorStop(0,alpha(m.near,0));g.addColorStop(1,alpha(m.near,.3));c.fillStyle=g;c.fillRect(0,0,w,h);
  if(haze>0){c.fillStyle=alpha(m.haze,Math.min(.8,haze));c.fillRect(0,0,w,h)}
  if(rim){const r=RIM.getContext('2d');r.setTransform(1,0,0,1,0,0);r.globalCompositeOperation='copy';r.drawImage(cv,0,0,w,h,0,0,w,h);r.globalCompositeOperation='destination-out';r.drawImage(cv,0,0,w,h,-edge,edge*.55,w,h);r.globalCompositeOperation='source-in';r.fillStyle=m.rim;r.fillRect(0,0,RIM.width,RIM.height);c.globalAlpha=.9;c.drawImage(RIM,0,0,w,h,0,0,w,h)}
  c.restore()}

/* ================= the tower from outside, while you sleep ================= */
const Night={
  figs:[],moon:0,
  draw(c,v,t,dawn){ // dawn 0..1
    const w=v.w,h=v.h,a=mood(1),b={top:'#8fb2e8',mid:'#ffc2b0',low:'#ffe6b8',near:'#8a6a9c',city:'#b79ac0',sun:'#fff6d8',win:.2};const m={};for(const k of['top','mid','low','near','city','sun'])m[k]=mix(k==='top'?'#120f3a':k==='mid'?'#2c2263':k==='low'?'#6b3f86':a[k],b[k],dawn);m.win=lerp(1,.1,dawn);
    sky(c,w,h,m);for(let i=0;i<130;i++){const an=t*.06+i;const r=rnd(i+3)*Math.max(w,h)*.95,x=w*.5+Math.cos(rnd(i)*6.28+an*.12)*r,y=h*.05+Math.abs(Math.sin(rnd(i+20)*3.14+t*.012))*h*.7*rnd(i+7);c.fillStyle=`rgba(255,255,255,${(1-dawn*1.4)*(.3+.7*rnd(i+8))})`;c.fillRect(x,y,1.8,1.8)}
    {const mx=w*(.2+.5*(this.moon=(this.moon||0)+.0007)),my=h*.2-Math.sin(mx/w*3.14)*h*.06,mr=Math.max(20,w*.045);const g=c.createRadialGradient(mx,my,mr*.6,mx,my,mr*5);g.addColorStop(0,`rgba(255,240,205,${.35*(1-dawn)})`);g.addColorStop(1,'rgba(255,230,190,0)');c.fillStyle=g;c.fillRect(0,0,w,h);fill(c,E(mx,my,mr),'#fff3d6',1-dawn*.7);fill(c,E(mx-mr*.3,my-mr*.2,mr*.22),'#e9d3c0',.7);fill(c,E(mx+mr*.25,my+mr*.3,mr*.3),'#e9d3c0',.6)}
    if(!this.city||Math.abs(this.cd-dawn)>.12){this.cd=dawn;this.city=[paintCity(m,1500,170,3,0),paintCity(m,1700,150,41,1)]}
    for(const[i,hh]of[[0,1.7],[1,1.25]]){const cv=this.city[i],s=clamp(w/700,1,2)*hh;for(let x=-60*i;x<w;x+=cv.width*s)c.drawImage(cv,x,h-cv.height*s+(i?30:0),cv.width*s,cv.height*s)}
    // the tower: two finished floors below, one open floor
    const fw=Math.min(w*.94,860),x0=(w-fw)/2,fl=h*.56,H=Math.min(fw*.42,h*.3),warm=mix('#ffb45a','#ffd9b0',dawn);this.geo={x0,fw,fl,H};
    c.fillStyle=mix('#241640','#8f6a94',dawn);c.fillRect(x0,fl,fw,h);
    for(let f=0;f<9;f++)for(let i=0;i<10;i++){const y=fl+26+f*(H*.5),ww=fw/10;c.fillStyle=rnd(f*17+i)<.16*(1-dawn)?'#ffce7a':mix('#352258','#b591b4',dawn*.9+rnd(i+f*3)*.1);c.fillRect(x0+i*ww+5,y,ww-10,H*.5-13)}
    const g=c.createLinearGradient(0,fl-H,0,fl);g.addColorStop(0,alpha(warm,.18*(1-dawn*.7)));g.addColorStop(1,alpha(warm,.6*(1-dawn*.7)));c.fillStyle=g;c.fillRect(x0,fl-H,fw,H);
    c.fillStyle=mix('#3a2458','#a07a9c',dawn);c.fillRect(x0-8,fl,fw+16,13);c.fillRect(x0-4,fl-H-7,fw+8,8);for(let i=0;i<=5;i++)c.fillRect(x0+i*fw/5-3,fl-H,6,H);
    for(let i=0;i<5;i++)for(let j=1;j<7;j++){const u=j/7,x=x0+(i+u)*fw/5,y=fl-H+4+H*.2*4*u*(1-u);fill(c,E(x,y,2.6),'#fff0b8',1-dawn*.8);if(dawn<.5)fill(c,E(x,y,8),'#ffcf6a',.18)}
    const s=H*.72/1690;
    for(const q of this.figs){if(q.a<=0)continue;c.save();c.globalAlpha=q.a;c.translate(x0+q.x*fw,fl-1440*s);c.scale(s,s);const B=P.BOX;c.drawImage(q.cv,B.x,B.y,B.w,B.h);c.restore();
      if(q.slip>0){const y=fl-1700*s-10-ease(Math.min(1,q.slip))*20;slip(c,x0+q.x*fw,y,q.day,.8,Math.sin(t+q.x*9)*.06)}}
    if(this.you&&this.you.a>0){c.save();c.globalAlpha=this.you.a;c.translate(x0+this.you.x*fw,fl-1440*s);c.scale(s,s);const B=P.BOX;c.drawImage(this.you.cv,B.x,B.y,B.w,B.h);c.restore()}
  }};
/* a day of your week, torn off the pad */
function slip(c,x,y,day,s=1,rot=0,half,owed){ // owed: promised, but not in their hand
c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);c.shadowColor='rgba(40,10,40,.35)';c.shadowBlur=8;c.shadowOffsetY=3;const w=half?25:50;c.fillStyle=owed?'#2a1033':'#fffaf0';c.beginPath();c.moveTo(-w/2,-17);for(let i=0;i<=8;i++)c.lineTo(-w/2+w*i/8,-17+(i%2?3:0));c.lineTo(w/2,18);c.lineTo(-w/2,18);c.fill();c.shadowColor='transparent';c.fillStyle='#e8402f';c.fillRect(-w/2,-13,w,6);c.fillStyle=owed?'#fff3dc':'#2b1026';c.font='700 17px "Rethink Sans",system-ui,sans-serif';c.textAlign='center';c.fillText(day.slice(0,3),0,12);c.restore()}

/* ================= your building, in the morning ================= */
const FH=3.05,FLOORS=5,XL=-1.72,XR=1.72;
const Home={
  y:0,people:[],bg:null,hour:.2,
  scale(v){return Math.min(v.w/5.5,v.h/6.2)},
  // where the n-th place on the stairs is, in metres from your doormat (down is positive)
  place(n){ // walk down from the landing
    let d=.75+n*1.02;const LAND=1.35,run=XR-XL-.1,fl=Math.hypot(run,FH);let y=0,dir=1; // door is on the left at the top
    let x=XL+.1;d-=0;
    for(let f=0;f<FLOORS;f++){if(d<LAND){return{x:x+dir*d*.0+dir*Math.min(d,LAND)*.62,y,dir}}d-=LAND;x=x+dir*LAND*.62;if(d<fl*.8){const u=d/(fl*.8);const x1=(dir>0?XR:XL);return{x:lerp(x,x1,u),y:y+FH*u,dir,stair:1}}d-=fl*.8;y+=FH;x=dir>0?XR:XL;dir=-dir}
    return{x:x+dir*d*.7,y,dir}},
  paint(v){ // the building, once
    const s=this.scale(v),dpr=v.dpr,W=9,top=4.2,bot=FLOORS*FH+3.2,k=Math.min(s*dpr*1.5,190);const cv=document.createElement('canvas');cv.width=W*k;cv.height=(top+bot)*k;const c=cv.getContext('2d');c.setTransform(k/100,0,0,k/100,W/2*k,top*k);const q=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x*100,y*100,w*100,h*100)};this.bgbox=[-W/2,-top,W,top+bot];
    const wall='#f7a48c',sun='#ffc4a4',shade='#c46a86',cool='#8f4f86';
    q(-3.4,-3.1,6.8,3.1+FLOORS*FH,wall);const g=c.createLinearGradient(-340,-300,340,1500);g.addColorStop(0,alpha(sun,.9));g.addColorStop(1,alpha('#ef7f7a',.5));c.fillStyle=g;c.fillRect(-340,-310,680,310+FLOORS*FH*100);
    q(-3.55,-3.3,7.1,.26,'#ffe0c2');q(-3.55,-3.06,7.1,.08,shade);
    // water tank and aerial on the roof
    cel(c,S([120,-420,1],[250,-420,1],[250,-330,1],[120,-330,1]),'#4fb39a',{dx:24,g:0});line(c,L([-180,-330],[-180,-415]),'#6b3f74',5);line(c,L([-215,-400],[-145,-400]),'#6b3f74',4);line(c,L([-205,-380],[-155,-380]),'#6b3f74',4);
    const P2=(col,...p)=>{c.fillStyle=col;c.beginPath();p.forEach((a,i)=>i?c.lineTo(a[0]*100,a[1]*100):c.moveTo(a[0]*100,a[1]*100));c.fill()};
    for(let f=0;f<=FLOORS;f++){const y=f*FH,dir=f%2?-1:1;
      // each landing: a door, a window, somebody's things
      const dx=dir>0?XL-.55:XR-.35;const doorCol=['#ffcf1f','#2f8a9c','#e8402f','#4da36c','#2a53dc','#e45d95'][f];
      if(f<FLOORS){const X=f===0?-2.75:(dir>0?-2.85:1.95);q(X-.08,y-2.28,1.06,2.28,'#ffe6cf');q(X,y-2.2,.9,2.2,doorCol);q(X+.62,y-2.2,.28,2.2,mix(doorCol,'#6b1f5c',.28));q(X+.12,y-2.05,.44,.62,f?'#8fd0dc':'#fff3d6');fill(c,E((X+.13)*100,(y-1.05)*100,4),'#fff3d6');
        const wx=dir>0?.75:-1.95;q(wx-.08,y-2.2,1.36,1.32,'#ffe6cf');q(wx,y-2.12,1.2,1.16,'#5a88b8');P2(alpha('#fff',.35),[wx,y-1.4],[wx+.7,y-2.12],[wx+1,y-2.12],[wx,y-1.1]);q(wx+.57,y-2.12,.06,1.16,'#ffe6cf');q(wx-.42,y-2.16,.34,1.24,doorCol);q(wx+1.28,y-2.16,.34,1.24,mix(doorCol,'#6b1f5c',.2));for(let i=0;i<7;i++){q(wx-.4,y-2.1+i*.165,.3,.03,alpha('#3a1238',.35));q(wx+1.3,y-2.1+i*.165,.3,.03,alpha('#3a1238',.35))}
        if(f%2){for(let i=0;i<5;i++)cel(c,E((wx+.1+i*.25)*100,(y-.93-(i%2)*.07)*100,15,13),i%2?'#4da36c':'#2f8a5c',{dx:4,g:0});for(let i=0;i<4;i++)fill(c,E((wx+.2+i*.26)*100,(y-1.04)*100,5),['#e8402f','#ffcf1f','#fff','#e45d95'][i]);q(wx-.02,y-.84,1.24,.16,'#c9553c')}
        if(f===2){line(c,L([(wx+.6)*100,(y-.9)*100],[(wx+.6)*100,(y-1.02)*100]),'#2b1530',1);cel(c,S([(wx+.4)*100,(y-.9)*100],[(wx+.42)*100,(y-1.2)*100],[(wx+.5)*100,(y-1.34)*100],[(wx+.66)*100,(y-1.3)*100],[(wx+.78)*100,(y-1.02)*100],[(wx+.8)*100,(y-.9)*100]),'#2b1530',{dx:5,g:0})}}}
    // stairs: the shadow first, then the flights
    for(let f=0;f<FLOORS;f++){const y=f*FH,dir=f%2?-1:1,xa=(dir>0?XL+.94:XR-.94),xb=dir>0?XR:XL,n=14;
      P2(alpha(cool,.5),[xa+.12,y+.16],[xb+.12,y+FH+.16],[xb+.12,y+FH+.85],[xa+.12,y+.85]);
      const p=[];for(let i=0;i<n;i++){p.push([lerp(xa,xb,i/n),y+FH*i/n]);p.push([lerp(xa,xb,(i+1)/n),y+FH*i/n])}P2('#ffe6cf',...p,[xb,y+FH],[xb,y+FH+.2],[xa-dir*.1,y+.2]);
      for(let i=0;i<n;i++)q(Math.min(lerp(xa,xb,i/n),lerp(xa,xb,(i+1)/n)),y+FH*i/n,(XR-XL-.94)/n,.045,'#fffaf0');P2('#d98a8c',[xb,y+FH+.06],[xb,y+FH+.22],[xa-dir*.1,y+.22],[xa-dir*.1,y+.12]);
      const l0=dir>0?-3.3:XR-.94,l1=dir>0?XL+.94:3.3;q(l0+.2,y+.16,l1-l0,.26,alpha(cool,.5));q(l0,y,l1-l0,.16,'#ffe6cf');q(l0,y,l1-l0,.045,'#fffaf0');q(l0,y+.12,l1-l0,.08,'#d98a8c')}
    // the street
    const yb=FLOORS*FH;q(-W/2,yb,W,3.4,'#8a6aa6');q(-W/2,yb,W,.5,'#ffd9b8');q(-W/2,yb+.46,W,.1,'#c98aa0');for(let i=0;i<9;i++)q(-4.4+i*1.1,yb+1.9,.6,.08,'#ffe6cf');
    // Gus's boat waits on its trailer, if he is coming
    if(this.people.some(p=>p.id==='gus')){const by=yb+.98;c.save();c.translate(190,by*100-14);line(c,L([-170,22],[150,22]),'#3a2a48',10);for(const x of[-50,60])cel(c,E(x,36,24),'#2b1530',{dx:6,g:0});cel(c,S([-190,-70,1],[150,-58,1],[128,8],[60,22],[-110,20],[-160,-14]),'#2f8a9c',{sh:'#1f5a7a',dx:24,g:.3});line(c,L([-190,-70],[150,-58]),'#fff3d6',12);line(c,L([-20,-62],[-20,-250]),'#c98a4c',9);cel(c,S([-14,-246,1],[96,-96],[-14,-90,1]),'#fff3d6',{dx:18,g:0});c.restore()}
    this.bg=cv;this.bgk=k;this.bgkey=v.w+'x'+v.h+this.people.length},
  sprite(p){const kind=p.kind==='coat';const b=kind?P.bakeStand(p.id,p.o||{},.24):P.bake(p.id,p.o||{},.24);return P.flat(b,{smile:p.smile||.05,yaw:p.yaw||0,brow:.3},MORN.look,.24)},
  zoom:0,fx:-1.75,fy:.84, // zoom 1 is close on your own front door, or on whatever fx and fy point at
  geom(v){const z=this.zoom,s=this.scale(v)*(1+z*1.15);return{s,X:x=>v.cx+(x-this.fx*z)*s,Y:y=>v.top+v.h*lerp(.40,this.fy,z)+(y-this.y)*s}},
  max(){const n=this.people.length;return n?Math.max(0,this.place(n-1).y-1):0},
  draw(c,v,t,o={}){
    if(!this.bg||this.bgkey!==v.w+'x'+v.h+this.people.length)this.paint(v);
    const {s,X,Y}=this.geom(v),d=o.day==null?0:o.day,n=o.night||0; // night 0..1
    let g=c.createLinearGradient(0,0,0,v.H);g.addColorStop(0,'#5fb4e6');g.addColorStop(.7,'#bfe6ee');g.addColorStop(1,'#ffe9cf');c.fillStyle=g;c.fillRect(0,0,v.W,v.H);
    // neighbours and hill, for wide screens
    const yb=Y(FLOORS*FH);for(let i=0;i<14;i++){const x=v.cx+(i-7)*s*2.3+s*.8*rnd(i),h=s*(6+9*rnd(i+4)),col=mix(['#f7d9a8','#8fd0c4','#f4b8a8','#c9b0e0','#fff0d8'][i%5],'#bfe6ee',.35);c.fillStyle=col;c.fillRect(x,yb-h,s*2.1,h);c.fillStyle=alpha('#5a88b8',.4);for(let a=0;a<3;a++)for(let b=0;b<h/s/1.4;b++)c.fillRect(x+s*(.3+a*.6),yb-h+s*(.5+b*1.4),s*.3,s*.6)}
    c.fillStyle='#8a6aa6';c.fillRect(0,yb,v.W,v.H);c.fillStyle='#ffd9b8';c.fillRect(0,yb,v.W,s*.5);
    const B=this.bgbox;c.drawImage(this.bg,X(B[0]),Y(B[1]),B[2]*s,B[3]*s);
    if(o.coat){const p=o.coat;const k=s/1000;c.save();c.translate(X(-1.55+(p.dx||0)),Y(0)-1440*k);c.scale(k,k);const q=P.BOX;c.drawImage(p.cv,q.x,q.y,q.w,q.h);c.restore()}
    this.people.forEach((p,i)=>{if(p.gone>=1)return;if(!p.cv)p.cv=this.sprite(p);const q=this.place(p.slot+(p.gone||0)*8),h=(P.C[p.id].h||1),k=s/1000*h,bob=p.gone>0?Math.abs(Math.sin(t*9+i))*s*.03:Math.sin(t*1.6+i*2)*s*.006;p.at=[X(q.x),Y(q.y)-1440*k,k];if(p.at[1]>v.H+200||p.at[1]<-400)return;
      c.save();c.globalAlpha=1-clamp((p.gone||0)*1.6-.6);fill(c,E(p.at[0]+s*.16,Y(q.y),s*.3,s*.05),alpha('#8f4f86',.45));c.translate(p.at[0],p.at[1]-bob);c.scale(k,k);const b=P.BOX;
      if(p.id==='ines'&&this.avo){c.save();c.translate(300,1440-1440*.8);c.scale(.8,.8);c.drawImage(this.avo,b.x,b.y,b.w,b.h);c.restore()}
      c.drawImage(p.cv,b.x,b.y,b.w,b.h);c.restore();
      if(!o.quiet){const sx=p.at[0],sy=Y(q.y)-s*.62;if(p.got!=null)slip(c,sx,sy,DAYS[p.got],s/92,Math.sin(i)*.1);else if(p.want)slip(c,sx,sy,p.want,s/104,Math.sin(i)*.1,false,true)}});
    if(n>0){c.save();c.globalCompositeOperation='multiply';c.fillStyle=mix('#ffffff','#5a4aa0',n);c.fillRect(0,0,v.W,v.H);c.restore()}
    // your window glows when somebody is in
    if(o.guests){const wx=X(.75),wy=Y(-2.12),ww=1.2*s,wh=1.16*s;c.save();c.beginPath();c.rect(wx,wy,ww,wh);c.clip();c.fillStyle=o.guests.length?mix('#ffdf9a','#ffbf66',n):mix('#5a88b8','#2c2a68',n);c.fillRect(wx,wy,ww,wh);const L2=o.guests,k=s*1.15/1000;L2.forEach((id,i)=>{const cv=this.inside[id];if(!cv)return;const x=wx+ww*([[],[.27],[.25,.75],[.15,.76,.36]][L2.length]||[])[i];c.save();c.translate(x,wy+wh*.47+Math.sin(t*3+i*2)*2);c.scale(k,k);const q=P.BOX;c.drawImage(cv,q.x,q.y,q.w,q.h);c.restore()});c.restore();c.fillStyle='#ffe6cf';c.fillRect(wx+ww*.475,wy,ww*.05,wh)}
    if(n>0&&o.guests&&o.guests.length){const x=X(1.35),y=Y(-1.5);g=c.createRadialGradient(x,y,s*.5,x,y,s*2.6);g.addColorStop(0,`rgba(255,200,110,${.34*n})`);g.addColorStop(1,'rgba(255,180,90,0)');c.fillStyle=g;c.fillRect(0,0,v.W,v.H)}
  },
};
const MORN={tint:'#ffffff',near:'#8f4f86',haze:'#ffffff',rim:'#fff6d8',look:{sky:['#5fb4e6','#bfe6ee','#ffe9cf'],sun:'#fffbe6',city:'#f7a48c',floor:'#ffe0c2',who:'person',lamp:0}};
// behind somebody's head on your stairs: warm wall, a slice of shadow
function wall(c,v,t){const g=c.createLinearGradient(0,0,v.w,v.h);g.addColorStop(0,'#ffcfae');g.addColorStop(1,'#f28d80');c.fillStyle=g;c.fillRect(0,0,v.W,v.H);c.fillStyle='rgba(143,79,134,.42)';const a=Math.max(v.w,v.h);c.beginPath();c.moveTo(v.cx+a*.12,0);c.lineTo(v.W,0);c.lineTo(v.W,v.H);c.lineTo(v.cx+a*.62,v.H);const n=9;for(let i=n;i>=0;i--){const x=v.cx+a*(.12+.5*i/n),y=v.H*i/n;c.lineTo(x+a*.055,y);c.lineTo(x,y)}c.fill()}
window.Scenes={Room,Night,Home,MORN,mood,sky,clouds,paintCity,grade,gradeInto,slip,wall,lerp,clamp,ease,rnd,COLS};
})();
