/* Plus One: the game itself. Time runs on G.t (milliseconds), so a test can step it. */
(()=>{
'use strict';
const P=People,{Room,Night,Home,MORN,mood,gradeInto,slip,wall,lerp,clamp,ease,rnd}=Scenes;
const $=id=>document.getElementById(id),cv=$('view'),c=cv.getContext('2d'),sheet=$('sheet');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;
const G={t:0,scene:'party',hold:false,holdN:0,mode:'title',battery:30,near:0,leave:false,vx:0};
let rec={},learn,promised,days,order; // the state of one game
const wordsFor=n=>['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen'][n]??String(n);
const times=n=>n===1?'once':n===2?'twice':wordsFor(n)+' times';
const Cap=s=>s[0].toUpperCase()+s.slice(1);
const press=touch?'Hold your thumb down':'Hold the mouse button down';

/* ---------- time ---------- */
const waits=new Set();
const until=f=>new Promise(r=>waits.add({f,r}));
const wait=ms=>{const e=G.t+ms;return until(()=>G.t>=e)};
const either=(f,ms)=>{const e=G.t+ms;let hit=false;return until(()=>(hit=f())||G.t>=e).then(()=>hit)};
const anims=new Set();
function anim(ms,fn){if(calm)ms=Math.min(ms,250);const s=G.t;return new Promise(r=>{const a={f(){const u=clamp((G.t-s)/ms);fn(ease(u),u);if(u>=1){anims.delete(a);r()}}};anims.add(a)})}

/* ---------- the size of things ---------- */
const V={W:0,H:0,dpr:1,cx:0,hy:0,f:0,w:0,h:0,top:0,side:0};let sheetH=268,shown='full';
function size(){
  V.W=innerWidth;V.H=innerHeight;V.dpr=Math.min(devicePixelRatio||1,V.W>900?1.5:2);cv.width=V.W*V.dpr;cv.height=V.H*V.dpr;
  V.wide=V.W>=V.H;V.sw=V.wide?clamp(V.W*.37,300,500):0;document.documentElement.style.setProperty('--sw',V.sw+'px');setSheet(shown);G.dirty=1;Home.bg=null;if(G.scene==='glass'){layout(16);refl()}}
function setSheet(k){shown=k;const small=k==='small',H=V.H;sheet.classList.toggle('small',small);sheet.classList.toggle('none',k==='none');sheet.classList.toggle('week',k==='week');
  sheetH=k==='none'?0:small?(V.H<520?74:96):k==='week'?clamp(H*.44,344,400):clamp(H*.34,262,340);sheet.style.setProperty('--sh',sheetH+'px')}
function layout(dt){sheet.classList.toggle('pad',G.mode==='talk'||G.mode==='title'); // ease the picture into the space the words leave
  const full=shown!=='small'&&shown!=='none',tx=V.wide&&full?(V.W-V.sw)/2:V.W/2,th=V.wide?(full?V.H:V.H-sheetH):V.H-sheetH;const k=G.dirty?1:1-Math.exp(-dt/130);G.dirty=0;
  V.cx+= (tx-V.cx)*k;V.vh=(V.vh||th)+(th-(V.vh||th))*k;V.vw=V.wide&&full?V.W-V.sw:V.W;V.hy=V.H*(V.wide?.47:.44);V.f=Math.max(380,V.H*(V.wide?1:.96));}

/* ---------- words ---------- */
const who=$('who'),words=$('words'),hint=$('hint'),go=$('go'),leave=$('leave');
const setWho=(n,w)=>{who.innerHTML='';if(n){const b=document.createElement('b');b.textContent=n;who.append(b,w?', '+w:'')}};
const DAYRE=/(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day/;
let line=null;
// say a sentence word by word; stops early if `stop` turns true
async function utter(text,{pace=150,stop,agent,tone=0,all}={}){
  const ws=text.split(' '),me=line={};words.textContent='';const sp=ws.map((w,i)=>{const s=document.createElement('span');s.textContent=w+(i<ws.length-1?' ':'');words.append(s);return s});
  if(all){sp.forEach(s=>s.className='on');return{done:true}}
  for(let i=0;i<ws.length;i++){
    let d=pace*(.72+Math.min(ws[i].length,10)*.055);if(agent&&DAYRE.test(ws[i]))d+=420;if(i&&/[.?!\u2026]$/.test(ws[i-1]))d+=190;
    if(i&&stop&&await either(()=>stop()||line!==me,d)||line!==me){if(line===me){sp.slice(i).forEach(s=>s.remove());sp[i-1].textContent=sp[i-1].textContent.trimEnd().replace(/[.,?!]$/,'')+'\u2014'}return{done:false,at:i}}
    if(i&&!stop)await wait(d);
    sp[i].className='on';Sound.word(tone,agent,i);G.beat=G.t}
  if(stop&&await either(()=>stop(),agent?200:120)&&agent)return{done:true,late:true};
  return{done:true}}
const readTime=t=>700+t.split(' ').length*105;
function flood(on,x,y){if(on){const r=sheet.getBoundingClientRect();sheet.style.setProperty('--fx',(x??V.W/2)-r.left+'px');sheet.style.setProperty('--fy',(y??V.H)-r.top+'px')}sheet.classList.toggle('agent',on)}
let tapped=0;const tap=async()=>{const n=tapped;await until(()=>tapped>n)};
// a line that waits for you
async function read(text,o={}){setWho(o.name,o.who);flood(!!o.agent,V.W*.5,V.H);hint.textContent=o.hint??(touch?'Tap to go on':'Click to go on');const n=tapped;live.talk=1;await utter(text,{pace:o.pace||(o.agent?165:125),stop:()=>tapped>n,agent:o.agent,tone:o.tone||0});live.talk=0;
  if(tapped>n)await utter(text,{all:true});if(!o.go)await tap()}
function button(label,f){go.hidden=!label;go.textContent=label||'';go.onclick=f||null}

/* ---------- the person in front of you ---------- */
const live={id:null,st:null,u:0,talk:0,want:{}};
let FIG=document.createElement('canvas'),SMALL=document.createElement('canvas'),hands=null;
function face(id,kind,o){live.kind=kind;live.id=id;const s=closeScale()*V.dpr;const crop=660;live.b=kind==='coat'?P.bakeStand(id,o||{},Math.min(s,1.5),crop):P.bake(id,o||{},Math.min(s,1.5),crop);
  live.st={yaw:0,pitch:0,blink:0,gx:0,gy:0,smile:0,talk:0,oh:0,brow:0,worry:0,cross:0,quirk:0,tilt:0,sway:0,bob:0,t:0};live.want={smile:.1,brow:0,worry:0,yaw:0,gx:0};live.nextBlink=G.t+1500;live.nextLook=G.t+900;live.on=false}
const closeScale=()=>V.wide?Math.min(V.H/690,V.vw/560):Math.min(V.W/470,(V.H-sheetH)/600);
function mind(dt){const s=live.st,w=live.want,k=1-Math.exp(-dt/170),t=G.t/1000;if(!s)return;
  for(const q of['smile','brow','worry','cross','quirk','tilt','yaw','pitch','oh'])s[q]+=((w[q]||0)-s[q])*k;
  const speaking=live.talk&&G.t-(G.beat||0)<230;s.talk+=((speaking?.35+.65*Math.abs(Math.sin(t*17)*Math.sin(t*7.3+1)):0)-s.talk)*(1-Math.exp(-dt/45));
  if(G.t>live.nextBlink){const q=(G.t-live.nextBlink)/150;s.blink=q<1?Math.sin(q*Math.PI):0;if(q>=1){live.nextBlink=G.t+1400+rnd(G.t)*3600;s.blink=0}}
  if(G.t>live.nextLook){live.nextLook=G.t+900+rnd(G.t+2)*2200;const away=rnd(G.t+5)<(live.talk?.45:.18);w.gx=away?(rnd(G.t+7)*2-1)*.9:0;w.gy=away?(rnd(G.t+9)-.3)*.7:0;w.yaw=(w.base||0)+(rnd(G.t+11)-.5)*(live.talk?.36:.16);w.tilt=(rnd(G.t+13)-.5)*1.1;w.quirk=rnd(G.t+15)<.25?.7:0}
  s.gx+=((w.gx||0)-s.gx)*(1-Math.exp(-dt/55));s.gy+=((w.gy||0)-s.gy)*(1-Math.exp(-dt/55));
  s.sway=calm?0:Math.sin(t*.8)*.6;s.bob=calm?0:Math.sin(t*1.6)*.7+(live.talk?Math.sin(t*5)*.4:0);s.t=t;s.on=live.on;
  if(G.agentTalks){w.pitch=.12+.12*Math.max(0,Math.sin(t*3.1));}else w.pitch=0}
function mood2(o){Object.assign(live.want,{smile:.1,brow:0,worry:0,cross:0,oh:0},o)}
function drawFigure(x,y,s,m,look,edge=4){ // live, lit, on its own canvas first
  const w=Math.ceil(V.W*V.dpr),h=Math.ceil(Math.min(V.H,V.vh+30)*V.dpr);if(FIG.width!==w||FIG.height!==h){FIG.width=w;FIG.height=h;FIG2.width=w;FIG2.height=h}
  const f=FIG.getContext('2d');f.setTransform(1,0,0,1,0,0);f.clearRect(0,0,w,h);f.setTransform(s*V.dpr,0,0,s*V.dpr,x*V.dpr,y*V.dpr);
  if(live.extra)live.extra(f);P.draw(f,live.b,live.st,look);const g=FIG2.getContext('2d');gradeInto(g,FIG,m,0,edge*V.dpr,true);c.drawImage(FIG2,0,0,w/V.dpr,h/V.dpr)}
let FIG2=document.createElement('canvas');
/* your agent's own hand, in your sleeve */
function makeHand(){hands=P.layer(1.3,q=>{P.cel(q,P.limb([[6,34],[60,230],[-60,560]],46,84),'#ffcf1f',{sh:'#e08a12',dx:24,box:[-60,100,140,500],g:.5});P.line(q,P.L([-30,250],[20,270],[66,250]),'#d97a12',6,.7);q.save();q.scale(1.55,1.55);P.metalHand(q,0,6,Math.PI*1.02,1);q.restore();P.cel(q,P.S([-48,22,1],[56,16,1],[60,64,1],[-44,70,1]),'#ffb70f',{sh:'#d97a12',dx:16,g:0})},{x:-190,y:-150,w:400,h:720})}
let handU=0,flying=[];
function drawHand(){if(handU<.01)return;const s=closeScale()*.86,t=G.t/1000,bx=V.cx-Math.min(V.vw*.31,250),by=V.vh+lerp(360,-150,ease(handU))*s;c.save();c.translate(bx+Math.sin(t*2.3)*10*s,by+Math.sin(t*3.7)*14*s);c.rotate(-.16+Math.sin(t*2.9)*.11);c.scale(s,s);c.drawImage(hands,-190,-150,400,720);c.restore()}

/* ---------- drawing a frame ---------- */
const bare={sway:0};
function frame(){
  c.setTransform(V.dpr,0,0,V.dpr,0,0);const t=G.t/1000;V.w=V.W;V.h=V.H;Room.vw=V.W;Room.t=t;
  if(G.scene==='party'){
    const u=G.near;Room.work(1);
    if(u<.02)Room.draw(c,V);else{
      const skip=G.who;if(u<.98)Room.draw(c,V,{skip});
      const q=6,w=Math.ceil(V.W/q),h=Math.ceil(V.H/q);if(SMALL.width!==w||SMALL.height!==h){SMALL.width=w;SMALL.height=h}const s=SMALL.getContext('2d');s.setTransform(1/q,0,0,1/q,0,0);Room.draw(s,V,{skip});c.save();c.globalAlpha=clamp(u*1.4);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';const A=clamp(u*1.4);[[0,0],[.5,.35],[-.35,.5],[.2,-.6]].forEach(([a,b],i)=>{c.globalAlpha=A/(i+1);c.drawImage(SMALL,0,0,w,h,(a-1)*q,(b-1)*q,(w+2)*q,(h+2)*q)});c.restore();
      if(live.st&&G.who){const a=Room.spot(G.who,V),S1=closeScale(),y1=V.vh-(V.wide?430:372)*S1;const e=u,s1=lerp(a.s,S1,e),x=lerp(a.x,V.cx,e),y=lerp(a.y,y1,e);drawFigure(x,y,s1,Room.m,Room.look(G.mirror),lerp(1.5,4,u))}
      drawHand()}
  }else if(G.scene==='night')Night.draw(c,V,t,G.dawn||0);
  else if(G.scene==='home'){
    V.top=0;V.h=V.vh;const a={W:V.W,H:V.H,w:V.wide?V.vw:V.W,h:V.vh,cx:V.cx,top:0,dpr:V.dpr};
    const u=G.near;if(u<.98)Home.draw(c,a,t,G.home||{});
    if(u>.02&&live.st){c.save();c.globalAlpha=clamp(u*2);wall(c,{...a},t);c.restore();const S1=closeScale();c.save();c.globalAlpha=clamp(u*2);drawFigure(V.cx+(live.dx||0)*S1,V.vh-(V.wide?430:372)*S1+(1-u)*80,S1*lerp(.7,1,u),MORN,MORN.look,5);c.restore()}
  }else if(G.scene==='door')drawDoor(t);
  else if(G.scene==='glass')drawGlass(t);
  for(const f of flying)slip(c,f.x,f.y,f.day,f.s,f.r)}
let last=0,running=true;
function tick(dt){G.t+=dt;layout(dt);for(const a of[...anims])a.f();for(const w of[...waits])if(w.f()){waits.delete(w);w.r()}
  if(G.near>.01||G.scene==='glass')mind(dt);handU+=((G.agentTalks?1:0)-handU)*(1-Math.exp(-dt/150));
  if(G.mode==='room'&&!G.drag){Room.cam.x+=G.vx*dt;G.vx*=Math.exp(-dt/260)}if(G.mode==='stairs'&&!G.drag){Home.y+=G.vx*dt;G.vx*=Math.exp(-dt/260)}
  if(G.mode==='room')Room.cam.x=clamp(Room.cam.x,-5.4,4.9);if(G.mode==='stairs')Home.y=clamp(Home.y,0,Home.max())}
function loop(now){if(!running)return;const dt=Math.min(50,now-last||16);last=now;tick(dt);frame();requestAnimationFrame(loop)}
document.addEventListener('visibilitychange',()=>{const h=document.hidden;Sound.hush(h);if(h)running=false;else if(!running&&!G.test){running=true;last=performance.now();requestAnimationFrame(loop)}});

/* ---------- the top bar ---------- */
function phone(){const b=Math.max(0,G.battery),m=19*60+45+(30-b)*4.7;$('clock').textContent=(m/60|0)+':'+String(m%60|0).padStart(2,'0');$('pct').textContent=b+'%';document.querySelector('#phone b').style.width=Math.max(6,b)+'%';$('phone').classList.toggle('low',b<=8)}
function drain(n){G.battery-=n;phone()}
function mini(day,i){const d=document.createElement('div');d.className='mini';d.style.setProperty('--r',(Math.sin(i*2.7)*5)+'deg');d.textContent=day.slice(0,3);$('slips').append(d)}

/* ---------- the party ---------- */
async function approach(g,kind,o){
  G.mode='busy';G.who=g;G.mirror=G.wearing?'person':'jacket';if(!hands)makeHand();setSheet('full');setWho(CAST[g.id].name,CAST[g.id].who);words.textContent='';hint.textContent='';face(g.id,kind,o);const x0=Room.cam.x,z0=Room.cam.z,f0=Room.cam.f,z1=Math.min(g.z-1.7,8.5);Sound.go('talk');
  await anim(900,e=>{Room.cam.x=lerp(x0,g.x,e);Room.cam.z=lerp(z0,z1,e);Room.cam.f=lerp(f0,1.25,e);G.near=e})}
async function backOff(){G.mode='busy';flood(false);leave.hidden=true;setSheet('small');setWho('');words.textContent='';const z0=Room.cam.z;Sound.go(G.second?'glass':'party');await anim(700,e=>{Room.cam.z=lerp(z0,0,e);Room.cam.f=lerp(1.25,1,e);G.near=1-e});G.near=0;live.st=null;G.who=null;live.extra=null}
const KIND=id=>id==='noor'?['lie','small','day']:['small','lie','day'];
async function guestSays(id,text,o={}){const g=CAST[id];setWho(g.name,g.who);flood(false);hint.textContent=o.firm?'':HINT();live.talk=1;live.on=true;const r=await utter(text,{pace:g.agent?88:138,tone:g.tone,stop:o.firm?null:()=>G.hold||G.leave});live.talk=0;live.on=false;return r}
const HINT=()=>touch?'Hold to talk. Let go to listen.':'Hold the mouse or the space bar to talk. Let go to listen.';
async function agentSays(text){setWho('Your agent');flood(true,G.px,G.py);hint.textContent='Let go to stop it';G.agentTalks=true;const r=await utter(text,{pace:205,agent:true,stop:()=>!G.hold});G.agentTalks=false;return r}
async function flySlip(day){const sx=V.cx-Math.min(V.vw*.2,150),f={x:sx,y:V.vh-70,day,s:1.7,r:-.3};flying.push(f);Sound.fx('promise');await anim(650,(e,u)=>{f.x=lerp(sx,V.cx+20,e);f.y=lerp(V.vh-70,V.vh*.77,e)-Math.sin(u*Math.PI)*60;f.r=lerp(-.3,.12,e)});await wait(280);flying=[]}
async function talk(g){
  const id=g.id,d=CAST[id],r=rec[id]=rec[id]||{a:0,l:0,told:0,lied:false,day:null,heard:false};
  await approach(g,g.kind,g.o);G.mode='talk';G.leave=false;leave.hidden=id==='noor';let gap=id==='noor'?1e9:1500,fill=0,cuts=0;
  mood2({smile:.25,brow:.5});if(!r.met){r.met=r.you=true;if(id==='noor')G.hold=false;await guestSays(id,d.open,{firm:id==='noor'});if(id==='noor'){mood2({smile:-.25,worry:.6});hint.textContent=press+'. Your agent will talk for you.'}else gap=readTime(d.open)}else gap=500;
  while(!G.leave&&G.battery>0){
    if(G.hold){
      if(r.a>2){mood2({smile:.1,quirk:1});await agentSays(FILL[fill++%FILL.length]);drain(1);gap=900;await either(()=>!G.hold,900);continue}
      const k=r.a++,kind=KIND(id)[k];if(kind!=='small')learn[kind].tried++;
      mood2(kind==='small'?{smile:.4,brow:.3}:kind==='lie'?{smile:.7,brow:.8,oh:.12}:{smile:.8,brow:1,oh:.25});
      const q=await agentSays(d.say[k]);drain(1);
      if(q.done){if(kind!=='small')learn[kind].done++;if(kind==='lie')r.lied=true;
        if(kind==='day'){r.day=id==='noor'?'Thursday':d.day;r.by='you';promised.push(id);mood2({smile:1,brow:.6});flood(false);hint.textContent='';await flySlip(r.day);mini(r.day,promised.length);await guestSays(id,d.re[k],{firm:true});drain(1);await wait(readTime(d.re[k])*.7);r.done=true;break}
        gap=900;if(!await either(()=>!G.hold,650))continue;
        const w=d.re[k];mood2(kind==='lie'?{smile:id==='noor'?-.3:.5,brow:.9,quirk:1}:{smile:.5});const z=await guestSays(id,w);drain(1);gap=z.done?readTime(w):150}
      else{cuts++;Sound.fx('cut');flood(false);mood2({worry:.8,smile:-.2,brow:.4});if(kind==='day'){const w=CUTDAY[cutN++%CUTDAY.length];const z=await guestSays(id,w);gap=z.done?1300:150}else{setWho(d.name,d.who);hint.textContent=HINT();gap=1000}}
    }else{
      if(await either(()=>G.hold||G.leave,gap))continue;
      if(r.l<3){const w=d.tell[r.l++];mood2(r.l===3?{smile:-.25,worry:.7,brow:.2}:r.l===2?{smile:.05,worry:.3}:{smile:.35});if(d.agent)mood2({});const z=await guestSays(id,w);drain(2);if(z.done){r.told++;gap=readTime(w)}else{mood2({smile:-.4,cross:.5});gap=200}}
      else{if(r.told>=2){r.heard=id!=='noor';mood2({smile:.6,brow:.4});await guestSays(id,d.heard,{firm:true});await wait(readTime(d.heard)*.8)}else{const w=id==='noor'?d.heard:'Well. I should let you get on.';mood2({smile:0});await guestSays(id,w,{firm:true});await wait(readTime(w)*.7);r.brushed=id!=='noor'}r.done=true;break}
    }}
  if(id==='noor')r.done=true;
  // whoever you have finished with drifts back towards the view
  if(r.done&&G.battery>0){const n=GUESTS.concat('noor').filter(k=>rec[k]&&rec[k].done).length;await backOff();g.x=clamp(g.x*.9+(n%2?.7:-.7),-5,5);g.z=9.2+(n%3)*.6;Room.queue.push(g)}
  else if(G.battery>0)await backOff();
  Room.setTone(clamp((30-G.battery)/30));}
let cutN=0;
async function roomLoop(){G.who=null;
  for(;;){if(G.battery<=0)return;if(GUESTS.every(id=>rec[id]&&rec[id].done)){return}
    setSheet('small');setWho('');words.textContent='';hint.textContent=(touch?'Drag to look round. Tap somebody to talk to them.':'Drag to look round. Click somebody to talk to them.');G.mode='room';G.pick=null;
    await until(()=>G.pick);await talk(G.pick)}}
function hitRoom(x,y){let best=null,bd=1e9;for(const p of Room.people){if(p.id==='noor'&&!G.second)continue;if(!G.second&&rec[p.id]&&rec[p.id].done)continue;if(G.second&&p.said)continue;const s=Room.spot(p,V),w=210*s.s+10;if(x>s.x-w&&x<s.x+w&&y>s.y-190*s.s&&y<s.y+1460*s.s){const d=Math.abs(x-s.x)/w+p.z*.12;if(d<bd){bd=d;best=p}}}return best}

/* ---------- the rest of the night, without you ---------- */
function agentAlone(){ // it goes round everybody you had not finished with, and does what you taught it
  const p=k=>(learn[k].done+1)/(learn[k].tried+2),out=[];
  const left=GUESTS.filter(id=>!(rec[id]&&rec[id].done)).map(id=>[Math.random(),id]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);
  for(const id of left){const r=rec[id]=rec[id]||{a:0,l:0,told:0,lied:false,day:null,heard:false};
    if(r.a<=1&&Math.random()<p('lie'))r.lied=true;
    if(r.a<=2&&Math.random()<p('day')){r.day=CAST[id].day;r.by='agent';promised.push(id)}
    r.met=r.done=true;r.night=true;out.push({id,day:r.day})}
  return out}
async function night(){
  G.mode='busy';flood(false);leave.hidden=true;const dead=G.dead=G.battery<=0;Sound.fx('dead');Sound.go('off');const D=$('dark');D.textContent=dead?'Your phone dies at '+$('clock').textContent+'. The charger is in the other room.':'You have met everybody. You fall asleep with your phone on your chest.';D.classList.add('on');await wait(600);
  const rounds=agentAlone();G.near=0;live.st=null;setSheet('none');$('phone').hidden=true;G.scene='night';G.dawn=0;
  const N1=GUESTS.map((id,i)=>{const g=Room.people.find(p=>p.id===id);const cv=Room.sprites[id+g.kind]||Room.make(g);return{id,cv,x:.09+.82*(CAST[id].x+5.3)/10.05,a:1,day:CAST[id].day,slip:rec[id].by==='you'?1:0}});Night.figs=N1;
  Night.you={cv:P.flat(P.bakeStand('you',{},.3),{},Room.look('none'),.3),x:.5,a:1};await wait(2300);await until(()=>true);D.classList.remove('on');Sound.go('night');await wait(900);
  for(const f of N1)if(!rounds.some(r=>r.id===f.id))anim(1500,e=>f.a=1-e);
  for(const r of rounds){const f=N1.find(q=>q.id===r.id),x0=Night.you.x,x1=f.x+(x0<f.x?-.055:.055);await anim(260+Math.abs(x1-x0)*700,e=>Night.you.x=lerp(x0,x1,e));await wait(r.day?200:380);if(r.day){Sound.fx('promise');mini(r.day,$('slips').children.length+1);await anim(380,e=>f.slip=e)}const at=G.t;anim(1300,e=>{if(G.t>at+500)f.a=1-e})}
  await wait(900);await anim(1800,e=>{G.dawn=e*.75;Night.figs.forEach(f=>f.a=Math.min(f.a,1-e));Night.you.a=1-e});D.textContent='';D.classList.add('on');await wait(520);D.classList.remove('on')}

/* ---------- morning ---------- */
const items={};
async function morning(){
  order=promised.filter(id=>id!=='noor');G.scene='home';G.near=0;G.home={quiet:1};$('slips').innerHTML='';Sound.go('morning');Room.sprites={};Night.city=null;Night.figs=[];
  Home.people=order.map((id,i)=>({id,slot:i,kind:'person',o:{item:P.ITEMS[id],suit:1,oil:1},got:null,yaw:-.3}));Home.bg=null;Home.y=-.2;Home.avo=P.flat(P.bake('avo',{},.24),{smile:.4},MORN.look,.24);
  G.home.coat={cv:P.flat(P.bakeStand('you',{},.3),{},MORN.look,.3)};setSheet('full');G.mode='read';
  Home.zoom=1;Home.y=0;Home.people.forEach(p=>p.gone=1);const n=order.length,known=order.filter(id=>rec[id].you).length,alone=order.filter(id=>rec[id].by==='agent').length,k=learn.day,met=GUESTS.filter(id=>rec[id].night).length,A={name:'Your agent',agent:true};
  await read('Good morning! I had a lovely night.',A);
  if(met)await read(`After ${G.dead?'your phone died':'you fell asleep'} I went on, and talked to ${wordsFor(met)} ${met===1?'person':'people'} without you.`,A);
  if(met)await read(!k.tried?'You never let me get as far as offering anybody a day. So I guessed what you\u2019d want.':k.done===k.tried?(k.tried===1?'I gave away one of your days while you were listening, and you didn\u2019t stop me. So I kept going.':`I gave away ${wordsFor(k.tried)} of your days while you were listening, and you never stopped me. So I kept going.`):k.done===0?`I started to give away a day ${times(k.tried)}, and you stopped me every time. So I tried to hold back.`:`I started to give away a day ${times(k.tried)}, and you stopped me ${times(k.tried-k.done)}. I went by that.`,A);
  if(!n){await read('Nobody\u2019s asked for you. It\u2019s very quiet out here.',A);flood(false);anim(900,e=>Home.zoom=1-e);return}
  await read(alone?`${Cap(wordsFor(n))} ${n===1?'person is':'people are'} on your stairs. ${known===0?(n===1?'You haven\u2019t met them.':'You haven\u2019t met any of them.'):known===n?(n===1?'I talked to them again after you\u2019d gone.':'I talked to some of them again after you\u2019d gone.'):`You\u2019ve only met ${wordsFor(known)} of them.`}`:`${Cap(wordsFor(n))} ${n===1?'person is':'people are'} on your stairs.`,A);
  // look down
  flood(false);words.textContent='';setWho('');hint.textContent='';setSheet('small');G.mode='busy';Home.people.forEach(p=>p.gone=0);Home.y=0;await anim(1300,e=>{Home.zoom=1-e;Home.y=-.1*e});await wait(400);const y1=Home.max();if(y1>.5){await anim(1100+y1*330,e=>Home.y=y1*e);await wait(700);await anim(900,e=>Home.y=y1*(1-e))}
  await stairs()}
function tray(){const T=$('tray');T.innerHTML='';days.forEach((d,i)=>{const b=document.createElement('button');b.className='day'+(d.length===1?' half':d.length>1?' full':'');b.dataset.i=i;b.append(DAYS[i].slice(0,3));for(const id of d){const s=document.createElement('small');s.textContent=CAST[id].name;b.append(s)}b.setAttribute('aria-label',DAYS[i]+(d.length?', given to '+d.map(k=>CAST[k].name).join(' and '):''));T.append(b)})}
function stairsText(){const n=order.length,g=Home.people.filter(p=>p.got!=null).length;flood(false);setWho('');words.textContent='';utter(g===n?'Everybody has a day.':g?`${Cap(wordsFor(n-g))} still waiting.`:n===1?'Somebody\u2019s been promised a day of your week.':`${Cap(wordsFor(n))} people, each promised a day. You have six.`,{all:true});
  hint.textContent=g?(touch?'Tap somebody to hear them out.':'Click somebody to hear them out.'):(touch?'Tap somebody to hear them out. Drag a day onto somebody to give it to them.':'Click somebody to hear them out. Drag a day onto somebody to give it to them.')}
async function stairs(){
  tray();for(;;){setSheet('week');stairsText();button('Shut the door',()=>{G.shut=true});G.mode='stairs';G.pick=null;G.drop=null;G.shut=false;leave.hidden=true;await until(()=>G.pick||G.drop||G.shut);
    if(G.shut)break;const p=G.pick||G.drop.p,d=G.drop;button('');await visit(p,d?d.day:null)}
  button('');G.mode='busy';setSheet('small');words.textContent='';hint.textContent='';Sound.fx('door');Home.y=Math.min(Home.y,1.5);const left=Home.people.filter(p=>p.got==null);
  hint.textContent=left.length?(left.length===1?`You shut the door. ${CAST[left[0].id].name} goes home.`:`You shut the door. ${Cap(wordsFor(left.length))} people go home.`):'You shut the door. Nobody goes away with nothing.';
  await Promise.all(Home.people.map((p,i)=>wait(i*110).then(()=>anim(p.got==null?2600:1900,(e,u)=>p.gone=u))));await wait(900)}
const atDoor=id=>{const d=CAST[id];return[d.owner,d.its&&rec[id].you?'you\u2019ve only met '+d.its+' jacket':''].filter(Boolean).join('. ').replace(/\. y/,'. Y')};
async function visit(p,day){ // up close, on the doorstep
  const id=p.id,d=CAST[id];G.mode='read';G.cur=p;setWho(d.name,atDoor(id));words.textContent='';face(id,'person',p.o);live.extra=id==='ines'?avoLive:null;live.dx=id==='ines'?-62:0;hint.textContent='';leave.hidden=false;leave.textContent='Back';G.leave=false;mood2({smile:.1,brow:.4});anim(420,e=>G.near=e);await wait(260);
  const lines=p.got!=null?[d.hint]:[d.claim,...(rec[id].lied?[d.lie]:[]),d.hint];let i=0;
  while(day==null&&!G.leave){
    if(i<lines.length){p.want=rec[id].day;mood2([{smile:.3,brow:.4},{smile:0,worry:.5},{smile:.05,worry:.2}][i]);setWho(d.name,atDoor(id));hint.textContent=i<lines.length-1?(touch?'Tap to go on':'Click to go on'):'Drag a day onto them to give it, or go back.';const n=tapped;live.talk=1;const r=await utter(lines[i],{pace:120,tone:d.tone,stop:()=>tapped>n||G.leave||G.drop});live.talk=0;if(!r.done&&!G.leave)await utter(lines[i],{all:true});i++;const m=tapped;await until(()=>(tapped>m&&i<lines.length)||G.leave||G.drop)}
    else await until(()=>G.leave||G.drop);
    if(G.drop){day=G.drop.day;G.drop=null}
    if(day!=null&&!await give(p,day)){day=null;i=lines.length}}
  if(day!=null&&!G.leave&&p.got!==day)await give(p,day);
  G.mode='busy';leave.hidden=true;leave.textContent='Walk away';live.extra=null;await anim(340,e=>G.near=1-e);G.near=0;live.st=null}
let avoB=null;const avoLive=f=>{if(!avoB)avoB=P.bake('avo',{},1.1,760);f.save();f.translate(232,205);f.scale(.8,.8);P.draw(f,avoB,{smile:.3+.3*Math.sin(G.t/2300),yaw:-.75+.2*Math.sin(G.t/1700),blink:Math.sin(G.t/900)>.985?1:0,talk:Math.max(0,Math.sin(G.t/110))*(Math.sin(G.t/1900)>.2?.5:0)});f.restore()};
async function give(p,i){const id=p.id,d=CAST[id],slot=days[i],D=DAYS[i],say=(t,o)=>read(t,{name:d.name,who:atDoor(id),tone:d.tone,...o});G.mode='read';
  if(p.got===i){return true}
  if(d.fixed&&d.day!==D){mood2({worry:.6,smile:-.1});await say(d.no);return false}
  if(slot.length>1){mood2({worry:.4});await say(`${CAST[slot[0]].name} and ${CAST[slot[1]].name} have got ${D}. There\u2019s no more of it.`);return false}
  if(slot.length===1&&d.pair!==slot[0]){mood2({worry:.4,quirk:1});await say(`${CAST[slot[0]].name}\u2019s got ${D}. I wouldn\u2019t know what to say to ${{teddy:'him',kit:'him',bram:'him',gus:'him',fenwick:'him',jun:'him',magnus:'him'}[slot[0]]||'her'}.`);return false}
  if(p.got!=null)days[p.got]=days[p.got].filter(k=>k!==id);
  p.got=i;slot.push(id);lastGiven=id;tray();
  if(slot.length===2){Sound.fx('tear');Sound.fx('pair');for(const[k,t]of PAIRS[[...slot].sort().join('+')].lines){if(live.id!==k){await anim(200,e=>G.near=1-e*.5);const q=Home.people.find(z=>z.id===k);face(k,'person',q.o);live.extra=k==='ines'?avoLive:null;live.dx=k==='ines'?-62:0;await anim(200,e=>G.near=.5+e*.5)}mood2({smile:.8,brow:.8});const e=CAST[k];await read(t,{name:e.name,who:atDoor(k),tone:e.tone})}}
  else{Sound.fx('give');if(rec[id].lied&&!p.owned){p.owned=true;mood2({smile:.15,worry:.3});await say(d.truth)}mood2({smile:.85,brow:.5});await say((d.day===D?d.gave:d.moved).replace(/\{d\}/g,D))}
  return true}
let lastGiven=null;

/* ---------- the week ---------- */
async function week(){
  G.scene='home';G.near=0;G.mode='read';Home.people=Home.people.filter(p=>p.got!=null||0);Home.people.forEach(p=>p.gone=1);Home.inside={};for(const p of Home.people)Home.inside[p.id]=P.flat(P.bake(p.id,{},.3),{smile:.7},MORN.look,.3);Home.inside.avo=P.flat(P.bake('avo',{},.3),{smile:.7},MORN.look,.3);
  setSheet('full');const y0=Home.y;Home.fx=1.35;Home.fy=.53;anim(1100,e=>{Home.y=lerp(y0,-1.5,e);Home.zoom=e*.62});
  for(let i=0;i<6;i++){const s=days[i].slice(),k=s.slice().sort().join('+');G.home={quiet:1,guests:s.includes('ines')?[...s,'avo']:s,night:0};flood(false);setWho(DAYS[i]);hint.textContent=touch?'Tap to go on':'Click to go on';
    const text=s.length===2?PAIRS[k].day:s.length?CAST[s[0]].solo:EMPTY[i],n=tapped;anim(3600,(e,u)=>{if(G.scene==='home'&&G.home.day===i)G.home.night=clamp(u*1.4-.4)*.85});G.home.day=i;await utter(text,{pace:95,stop:()=>tapped>n,tone:-3});await utter(text,{all:true});const m=tapped;await either(()=>tapped>m,Math.max(2600,readTime(text)))}}

/* ---------- Thursday ---------- */
const coat={x:0,y:0,on:true,part:null,pole:null};
async function thursday(){
  const inPerson=GUESTS.filter(id=>came(id)),plus=lastGiven&&came(lastGiven)?lastGiven:inPerson[0];G.plus=plus;
  coat.part=P.layer(.62*Math.min(1.6,V.dpr),q=>P.stand(q,'you',{part:'coat'}),P.BOX);coat.pole=P.layer(.62*Math.min(1.6,V.dpr),q=>P.stand(q,'you',{part:'pole'}),P.BOX);coat.x=coat.y=0;coat.on=true;coat.held=0;
  G.scene='door';G.mode='read';setSheet('full');
  await read('Thursday again. The glass is in, and Noor\u2019s invitation says: you, plus one.',{name:'Thursday evening',tone:0});
  if(plus)await read(`${CAST[plus].name} is waiting on your stairs, dressed up, ready to go in with you.`,{name:'Thursday evening'});
  setWho('Thursday evening');await utter('Your jacket is by the door.',{all:true});hint.textContent=touch?'Drag it off the stand to put it on. Or press and hold to send it without you.':'Drag it off the stand to put it on. Or press and hold still to send it without you.';
  G.mode='coat';G.choice=null;await until(()=>G.choice);G.mode='busy';G.wearing=G.choice==='wear';hint.textContent='';
  if(G.wearing){Sound.fx('give');words.textContent='';utter('It still fits.',{all:true});const y=coat.y;await anim(800,e=>{coat.y=lerp(y,900,e)});await wait(500)}
  else{flood(true,G.px,G.py);setWho('Your agent');await utter('Of course. I\u2019ll say you\u2019re ill.',{pace:150,agent:true});await wait(900);await anim(700,e=>coat.x=e*900);flood(false)}
  const D=$('dark');D.textContent='';D.classList.add('on');await wait(500)}
function drawDoor(t){const m=mood(.5);const g=c.createLinearGradient(0,0,V.W,V.vh);g.addColorStop(0,'#ff9d7e');g.addColorStop(1,'#c9527c');c.fillStyle=g;c.fillRect(0,0,V.W,V.H);const s=V.vh*.86/1700,x=V.cx,y=V.vh*.93-1440*s;
  // evening through the open door
  const dw=Math.min(V.vw*.62,V.vh*.62),dx=V.cx-dw*.5,dy=V.vh*.04;c.save();c.beginPath();c.rect(dx,dy,dw,V.vh*.86-dy);c.clip();c.translate(dx,dy);Scenes.sky(c,dw,V.vh*.9,m);Scenes.clouds(c,dw,V.vh*.7,m,40,t);P.fill(c,P.E(dw*.72,V.vh*.5,dw*.11),m.sun);if(!drawDoor.c)drawDoor.c=Scenes.paintCity(m,900,170,12,1);c.drawImage(drawDoor.c,-40,V.vh*.86-dy-190,1000,190);c.restore();
  c.fillStyle='#ffe6cf';c.fillRect(dx-12,dy-12,dw+24,12);c.fillRect(dx-12,dy,12,V.vh*.86-dy);c.fillRect(dx+dw,dy,12,V.vh*.86-dy);
  c.fillStyle='#7a3a6a';c.fillRect(0,V.vh*.86,V.W,V.H);c.fillStyle='#ffcfa0';c.beginPath();c.moveTo(dx,V.vh*.86);c.lineTo(dx+dw,V.vh*.86);c.lineTo(dx+dw*.86,V.vh+40);c.lineTo(dx-dw*.5,V.vh+40);c.globalAlpha=.45;c.fill();c.globalAlpha=1;
  const B=P.BOX,put=(cv2,ox,oy,r)=>{c.save();c.translate(x+ox,y+oy);c.rotate(r);c.scale(s,s);c.drawImage(cv2,B.x,B.y,B.w,B.h);c.restore()};if(!coat.pole)return;const away=!G.wearing&&G.choice?coat.x:0;
  P.fill(c,P.E(x+away,y+1440*s,150*s,16*s),'rgba(42,16,51,.4)');put(coat.pole,away,0,0);
  c.save();c.translate(x+away,y);c.scale(s,s);P.mirror(c,{t,yaw:Math.sin(t*.6)*.4,talk:G.choice==='send'?.7:0,on:G.choice==='send'},{sky:[m.top,m.mid,m.low],sun:m.sun,city:m.near,floor:'#7a3a6a',who:G.choice==='send'?'none':'person',lamp:0});c.restore();
  put(coat.part,G.choice==='send'?away:coat.x,coat.y,G.drag&&G.mode==='coat'?clamp(coat.x/900,-.2,.2):0);
  if(coat.held>0&&!G.choice){c.strokeStyle='#ffcf1f';c.lineWidth=8;c.lineCap='round';c.beginPath();c.arc(G.px,G.py,46,-1.57,-1.57+6.28*coat.held);c.stroke()}}
const came=id=>{const p=promised.includes(id);if(p)return days.some(d=>d.includes(id));return!!rec[id].heard};

/* ---------- the party, a week later ---------- */
async function second(){
  G.second=true;const A=GUESTS.slice(),inP=A.filter(came),sp=[[-.75,3.9],[.8,4.2],[-2.1,4.5],[2.2,4.5],[-1.2,6.2],[1.4,6.3],[-3.3,4.7],[3.5,4.7],[-4.5,5.6],[4.7,5.7],[-2.7,6.8],[2.9,7]];
  // people who came stand with whoever they shared a day with
  const row=[];const add=id=>{if(!row.includes(id))row.push(id)};if(G.plus){add(G.plus)}for(const id of inP){add(id);const q=CAST[id].pair;if(inP.includes(q)&&days.some(d=>d.includes(id)&&d.includes(q)))add(q)}for(const id of A)add(id);
  Room.glass=true;Room.cam={x:0,z:0,f:1};const L=row.map((id,i)=>({id,kind:inP.includes(id)?'person':'coat',x:sp[i][0],z:sp[i][1],o:{arm:id==='kit'?'down':'glass',suit:id==='kit'},mirror:G.wearing?'person':'none',yaw:sp[i][0]>0?-.3:.3}));
  L.push({id:'noor',kind:'person',x:.15,z:9.4,o:{arm:'glass'}});Room.cast(L);Room.setTone(.84,1);Room.work(20);G.scene='party';G.near=0;G.battery=99;setSheet('small');flood(false);Sound.go('glass');await wait(100);$('dark').classList.remove('on');G.who=null;let sent=0,quiet=0;
  for(;;){setWho('');words.textContent='';setSheet('small');hint.textContent='Noor is by the glass. '+(touch?'Tap anybody.':'Click anybody.');G.mode='room';G.pick=null;await until(()=>G.pick);const p=G.pick,id=p.id,d=CAST[id];await approach(p,p.kind,p.o);const coatOn=p.kind==='coat',o={name:d.name,who:coatOn?(d.agent?d.who:'sent '+({teddy:'his',kit:'his',bram:'his',gus:'his'}[id]||'her')+' jacket'):d.agent?d.owner:d.who,tone:d.tone};
    G.mode='read';if(id==='noor'){await noorEnd(o);return}
    p.said=true;live.on=true;mood2({smile:.6,brow:.5});
    if(coatOn)await read(d.coat,{...o,pace:80});
    else if(G.wearing)await read(promised.includes(id)?d.here:'You\u2019re the one who listened. I wondered what you\u2019d look like.',o);
    else{mood2({smile:-.2,worry:.5});await read(id==='teddy'?d.open:SENTTO[sent++%SENTTO.length],{...o,go:1,hint:HINT()});G.mode='talk';if(await either(()=>G.hold,6000)){await agentSays(FILL[quiet++%FILL.length]);await wait(700)}flood(false)}
    live.on=false;await backOff()}}
async function noorEnd(o){
  if(G.wearing){mood2({smile:.7,brow:.9});await read(rec.noor.day?'You said next Thursday. It\u2019s Thursday, and it\u2019s you.':'It\u2019s you. Nobody promised me that.',o);mood2({smile:.1,worry:.6});await read('That jacket was so nice to me last week. I cried in the lift.',o);mood2({smile:.5});await read('Come here. Stand where I\u2019m standing.',o)}
  else{mood2({smile:-.3,worry:.8});await read('Oh. It\u2019s your jacket.',{...o,go:1,hint:press+' to talk.'});G.mode='talk';await until(()=>G.hold);await agentSays('Noor! I\u2019m so sorry. I\u2019m ill in bed.');G.mode='read';flood(false);await wait(250);mood2({smile:.1,worry:.6});await read('Of course you are. Stay as long as you like. You\u2019re no trouble.',o)}
  // the window
  const D=$('dark');D.textContent='';D.classList.add('on');await wait(520);refl();G.scene='glass';G.near=0;setSheet('none');G.mode='busy';await wait(150);D.classList.remove('on');await wait(3200);
  const n=GUESTS.filter(came).length,pr=promised.length,kept=promised.filter(id=>id==='noor'?G.wearing:came(id)).length;setSheet('full');setWho('Thursday, 22:40');G.mode='read';G.end={came:n,promises:pr,kept};
  await read(`${n===12?'Twelve people were asked. All of them came.':n===0?'Twelve people were asked. All of them sent a jacket.':`Twelve people were asked. ${Cap(wordsFor(n))} came. ${Cap(wordsFor(12-n))} sent ${12-n===1?'a jacket':'jackets'}.`}`);
  await read(pr?`Your agent made ${wordsFor(pr)} ${pr===1?'promise':'promises'} for you${promised.includes('noor')?pr===1?', to Noor':', counting Noor\u2019s':''}. ${G.wearing||kept?`You kept ${kept===pr?(pr===1?'it':'all of them'):kept?wordsFor(kept):'none'}.`:'You kept none.'}`:'Your agent never promised anybody anything.',{go:1,hint:''});button('Another Thursday',()=>{G.again=true});G.mode='end';await until(()=>G.again)}
let R=null;
function refl(){const inP=GUESTS.filter(came);live.extra=null;Room.cam={x:.15,z:10.4,f:1.1};const back=GUESTS.map((id,i)=>{const p=Room.people.find(q=>q.id===id);return{cv:Room.sprites[id+p.kind],x:p.x,human:p.kind==='person'}}).sort((a,b)=>b.x-a.x);
  face('noor','person',{arm:'glass'});const you=P.layer(1,q=>{if(G.wearing){P.cel(q,P.S([-44,60],[44,60],[50,210],[-50,210]),'#4a2a5c',{dx:20,g:0});P.stand(q,'you',{part:'coat'});P.cel(q,P.S([-88,-20],[-102,-26],[-98,24],[-84,34]),'#4a2a5c',{dx:6,g:0});P.cel(q,P.S([88,-20],[102,-26],[98,24],[84,34]),'#4a2a5c',{dx:6,g:0});P.cel(q,HAIR,'#2a1840',{sh:'#170c28',dx:22,g:0});q.globalCompositeOperation='destination-out';q.fill(FACE);q.globalCompositeOperation='source-over';P.line(q,FACE,'#ffcf9a',5,.5)}else P.stand(q,'you',{})},{x:-340,y:-250,w:680,h:1000});
  Room.setTone(1);const city=document.createElement('canvas');city.width=V.W;city.height=V.H;bareRoom(city.getContext('2d'));R={back,you,city}}
const FACE=P.S([0,-112],[60,-98],[84,-40],[80,30],[56,88],[0,116],[-56,88],[-80,30],[-84,-40],[-60,-98]),HAIR=P.S([-88,34],[-104,0],[-112,-66],[-84,-134],[-20,-160],[50,-154],[104,-112],[112,-50],[98,6],[88,34],[80,10],[70,-20],[-70,-20],[-82,10]);
function bareRoom(q){const pp=Room.people,nt=Room.nets,lp=Room.lamps,pr=Room.prop,gl=Room.glass;Room.glass=false;Room.people=[];Room.nets=Room.lamps=Room.prop=()=>{};Room.draw(q,V);Room.people=pp;Room.nets=nt;Room.lamps=lp;Room.prop=pr;Room.glass=gl}
function drawGlass(t){if(!R)return;c.drawImage(R.city,0,0,V.W,V.H);const m=Room.m;
  const g=c.createLinearGradient(0,0,0,V.H);g.addColorStop(0,'rgba(24,14,60,.16)');g.addColorStop(.42,'rgba(40,18,60,.42)');g.addColorStop(.7,'rgba(40,16,54,.9)');c.fillStyle=g;c.fillRect(0,0,V.W,V.H);
  // the room behind you, in the glass: everybody who came, and every jacket that was sent instead
  const B=P.BOX,S1=closeScale()*(V.wide?.72:.6),base=V.vh,eye=base-(V.wide?400:470)*S1,n=R.back.length,span=Math.min(V.vw*1.02,V.vh*1.25);
  R.back.forEach((q,i)=>{if(!q.cv)return;const row=i%2,k=span/(row?4300:3700),x=V.cx+((i+.5)/n-.5)*span*.98,y=eye-(row?235:150)*S1;c.save();c.globalAlpha=row?.78:.95;c.drawImage(q.cv,x+B.x*k,y+B.y*k,B.w*k,B.h*k);c.restore()});
  for(let j=0;j<11;j++){const x=V.cx+(j-5)*span*.105,y=eye-430*S1+Math.pow((j-5)/5,2)*-80*S1+Math.sin(t+j)*2;const r=c.createRadialGradient(x,y,0,x,y,26*S1+8);r.addColorStop(0,'rgba(255,226,150,.95)');r.addColorStop(.25,'rgba(255,200,110,.45)');r.addColorStop(1,'rgba(255,190,90,0)');c.fillStyle=r;c.fillRect(x-50,y-50,100,100)}
  const dx=165*S1;live.want.base=-.4;live.want.gx=-.6;live.want.smile=G.wearing?.45:-.1;if(live.st)drawFigure(V.cx+dx,eye+22*S1,S1*.92,m,Room.look('none'),4);
  c.save();c.translate(V.cx-dx*1.06,eye+Math.sin(t*1.5)*1.5);c.scale(S1*.97,S1*.97);if(G.wearing){c.save();c.clip(FACE);{const z=Math.max(300/V.W,.5/S1);c.scale(z,z);c.drawImage(R.city,-V.W*.5,-V.hy+60,V.W,V.H)};c.restore()}c.drawImage(R.you,-340,-250,680,1000);if(!G.wearing)P.mirror(c,{t,yaw:.4,on:true,talk:.3},{...Room.look('none'),sky:[m.top,m.mid,m.low]});c.restore();
  c.fillStyle='rgba(255,255,255,.055)';c.beginPath();c.moveTo(V.W*.5,0);c.lineTo(V.W*.78,0);c.lineTo(V.W*.3,V.H);c.lineTo(V.W*.02,V.H);c.fill()}

/* ---------- from the sofa to Thursday week ---------- */
async function play(){
  rec={};learn={lie:{tried:0,done:0},day:{tried:0,done:0}};promised=[];days=[[],[],[],[],[],[]];lastGiven=null;Home.zoom=0;Home.fx=-1.75;Home.fy=.84;Night.moon=0;cutN=0;avoB=null;G.wearing=false;G.second=false;G.again=false;G.battery=30;G.choice=null;$('slips').innerHTML='';
  Room.glass=false;Room.cam={x:0,z:0,f:1};Room.cast(['noor',...GUESTS].map(id=>({id,kind:CAST[id].agent?'coat':'person',x:CAST[id].x,z:CAST[id].z,o:{arm:CAST[id].arm},yaw:CAST[id].x>1?-.35:CAST[id].x<-1?.35:0})));Room.setTone(0,1);Room.work(20);
  G.scene='party';G.near=0;button('');$('phone').hidden=true;$('title').classList.remove('gone');flood(false);setSheet('full');setWho('');utter('Your oldest friend is having a party tonight. You\u2019re on the sofa in your socks.',{all:true});hint.textContent='Hold the yellow circle to send your AI agent instead.';$('dark').classList.remove('on');G.mode='title';
  await until(()=>G.hold);flood(true,G.px,G.py);setWho('Your agent');G.mode='busy';hint.textContent='Keep holding';let ok=(await utter('I\u2019ll wear your jacket. When I say \u201cI\u201d, I mean you.',{pace:170,agent:true})).done;
  $('title').classList.add('gone');Sound.go('party');await wait(1100);flood(false);setSheet('small');words.textContent='';setWho('');hint.textContent='';$('phone').hidden=false;phone();await wait(500);
  await talk(Room.people.find(p=>p.id==='noor'));
  await roomLoop();await night();await morning();await week();await thursday();await second()}

/* ---------- hands ---------- */
let P0=null;
function down(e){if(e.target.closest('button'))return;if(P0)return;e.preventDefault();P0={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,t:G.t,far:0,cam:Room.cam.x,hy:Home.y,cx:coat.x,cy:coat.y};G.px=e.clientX;G.py=e.clientY;G.vx=0;
  if(G.mode==='talk'||G.mode==='title')G.hold=true;if(G.mode==='room'||G.mode==='stairs')G.drag=true;if(G.mode==='coat'){G.drag=true;hold2()}}
async function hold2(){const p=P0,s=G.t;await until(()=>{if(P0!==p||p.far>14||G.mode!=='coat'){coat.held=0;return true}coat.held=clamp((G.t-s-250)/1100);return coat.held>=1});if(coat.held>=1&&P0===p){coat.held=0;G.choice='send'}}
function move(e){if(!P0||e.pointerId!==P0.id)return;const dx=e.clientX-P0.x,dy=e.clientY-P0.y;P0.far=Math.max(P0.far,Math.hypot(dx,dy));G.px=e.clientX;G.py=e.clientY;
  if(G.mode==='room'&&G.drag){Room.cam.x=clamp(P0.cam-dx*4.6/V.f,-5.4,4.9);G.vx=-(e.clientX-P0.lx)*4.6/V.f/16*.6}
  if(G.mode==='stairs'&&G.drag){const s=Home.scale({w:V.vw,h:V.vh});Home.y=clamp(P0.hy-dy/s,0,Home.max());G.vx=-(e.clientY-P0.ly)/s/16*.6}
  if(G.mode==='coat'&&P0.far>14){coat.x=P0.cx+dx;coat.y=P0.cy+dy}P0.lx=e.clientX;P0.ly=e.clientY}
function up(e){if(!P0||e.pointerId!==P0.id)return;const p=P0;P0=null;G.hold=false;G.drag=false;
  if(G.mode==='coat'&&!G.choice){if(Math.hypot(coat.x,coat.y)>70)G.choice='wear';else coat.x=coat.y=0}
  if(p.far<12){tapped++;if(G.mode==='room')G.pick=hitRoom(p.x,p.y);if(G.mode==='stairs'){const q=hitStairs(p.x,p.y,1);if(q)G.pick=q}}}
function hitStairs(x,y,r=1.5){let b=null,bd=1e9;for(const p of Home.people){if(!p.at)continue;const [px,py,k]=p.at,cy=py+600*k,d=Math.hypot((x-px)/1,(y-cy)/2.6);if(d<330*k*r+8&&d<bd){bd=d;b=p}}return b}
addEventListener('pointerdown',down,{passive:false});addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',e=>{if(P0&&e.pointerId===P0.id){P0=null;G.hold=false;G.drag=false}});addEventListener('contextmenu',e=>e.preventDefault());addEventListener('blur',()=>{P0=null;G.hold=false;G.drag=false});
document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
leave.onclick=()=>{G.leave=true};
$('snd').onclick=()=>{$('snd').setAttribute('aria-pressed',String(Sound.toggle()))};
// a day, dragged off the pad
const ghost=$('ghost');
$('tray').addEventListener('pointerdown',e=>{const b=e.target.closest('.day');if(!b||!(G.mode==='stairs'||G.mode==='read'))return;e.preventDefault();const i=+b.dataset.i;let far=0;const x0=e.clientX,y0=e.clientY;try{b.setPointerCapture(e.pointerId)}catch(_){}
  const mv=q=>{far=Math.max(far,Math.hypot(q.clientX-x0,q.clientY-y0));if(far>6){if(!ghost.firstChild){const g=b.cloneNode(true);g.style.width='64px';ghost.append(g);Sound.fx('tear')}ghost.style.display='block';ghost.style.left=q.clientX+'px';ghost.style.top=q.clientY+'px'}};
  const end=q=>{b.removeEventListener('pointermove',mv);b.removeEventListener('pointerup',end);b.removeEventListener('pointercancel',end);ghost.style.display='none';ghost.innerHTML='';if(q.type==='pointercancel')return;const x=q.clientX,y=q.clientY-20;
    if(far<8){if(G.near>.5&&G.cur)G.drop={day:i,p:G.cur};else hint.textContent='Drag it up to somebody on the stairs.';return}
    const on=V.wide?x<V.W-V.sw:y<V.H-sheetH;if(!on)return;if(G.near>.5){G.drop={day:i,p:G.cur};return}const p=hitStairs(x,y,2.4);if(p)G.drop={day:i,p};else hint.textContent='Drop it right on somebody.'};
  b.addEventListener('pointermove',mv);b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end)});
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('button')&&(e.key===' '||e.key==='Enter'))return;if(e.key===' '||e.key==='Enter'){e.preventDefault();if(e.repeat)return;G.px=V.wide?V.W-V.sw/2:V.W/2;G.py=V.H-60;if(G.mode==='talk'||G.mode==='title')G.hold=true;else if(G.mode==='room')G.pick=hitRoom(V.cx,V.hy+60);else if(G.mode==='stairs')G.pick=hitStairs(V.cx,V.vh*.45,9);else if(G.mode==='coat')G.choice=e.key==='Enter'?'wear':'send';else tapped++}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')G.vx=(e.key==='ArrowLeft'?-1:1)*.006;if(e.key==='ArrowUp'||e.key==='ArrowDown'){if(G.mode==='stairs')G.vx=(e.key==='ArrowUp'?-1:1)*.008}});
addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')G.hold=false});
addEventListener('resize',size);

size();G.dirty=1;layout(16);
(async()=>{for(;;){await play()}})();
frame();requestAnimationFrame(t=>{last=t;loop(t)});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{Home.bg=null});
/* for testing: stop the clock, step it, look */
window.__test={G,V,Room,Home,live,learn:()=>learn,rec:()=>rec,promised:()=>promised,days:()=>days,
  stop(){G.test=true;running=false},async step(ms,draw=true){for(let i=0;i<ms;i+=33){tick(33);for(let k=0;k<8;k++)await null}if(draw)frame()},
  hold(v){G.px=V.W/2;G.py=V.H-80;G.hold=v},tap(){tapped++},text:()=>who.textContent+' | '+words.textContent+' | '+hint.textContent,pick(id){const p=Room.people.find(q=>q.id===id);G.pick=p},stair(id){G.pick=Home.people.find(p=>p.id===id)},give(id,day){G.drop={day:DAYS.indexOf(day),p:Home.people.find(p=>p.id===id)}},came};
})();
