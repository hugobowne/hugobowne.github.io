'use strict';
const $=s=>document.querySelector(s),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,touch=matchMedia('(pointer: coarse)').matches;
const ART={},stage=$('#stage'),list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1],nm=i=>PEOPLE[i].n,NUM=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen'],Cap=s=>s[0].toUpperCase()+s.slice(1);
// ---------- one clock for everything, so a test can run it as fast as it likes
let now=0,waits=[],anis=[];
const wait=ms=>new Promise(r=>waits.push({t:now+ms,r})),until=f=>new Promise(r=>waits.push({f,r}));
const ani=(ms,fn)=>new Promise(r=>{if(ms<=0){fn(1);return r()}anis.push({t0:now,ms,fn,r})});
function clock(dt){now+=dt;for(const a of anis.slice()){const k=clamp((now-a.t0)/a.ms);a.fn(k);if(k>=1){anis.splice(anis.indexOf(a),1);a.r()}}for(const w of waits.slice())if(w.f?w.f():now>=w.t){waits.splice(waits.indexOf(w),1);w.r()}}
// ---------- where everything is
let W=0,H=0,cells=[],building=[0,0,1,1],strip={x:0,y:0,w:0,h:0},leaves=[];
const view={x:0,y:0,z:1},names=[],G={w:0,h:0,s:6,F:new Float32Array(0),D:new Uint8Array(0),buf:null,dirty:true};
const S={phase:'title',wipe:false,breath:false,tap:false,night:0,cold:0,ink:1,waveT:-60,waveA:0,waveC:[1,1,1],pool:null,clearAll:0,late:-1,you:false};
const folk=PEOPLE.map((_,i)=>({i,face:'glad',a:0,to:0,blink:0,next:1500+i*700,warm:0,on:false}));
function layout(){
 const w=innerWidth,h=innerHeight,side=w>h&&h<521,wide=!side&&w/h>1.05,old={w:G.w,h:G.h,F:G.F},ow=W;
 W=w;H=h;let cols=wide||side?3:2,rows=6/cols,x0=6,y0=46,x1=w-6,y1,gap=8,slab=26;
 if(side){strip={x:w-236,y:44,w:228,h:h-52};x1=w-246;y0=4;y1=h-6}else{const sh=h<700?112:126;strip={x:Math.max(8,(w-780)/2),y:h-sh-6,w:Math.min(w-16,780),h:sh};y1=h-sh-12;if(wide)y0=52}
 const ch=(y1-y0)/rows,wh=ch-slab-4,ww=Math.min((x1-x0)/cols-gap,wh*1.28),bw=cols*(ww+gap),bx=x0+(x1-x0-bw)/2;
 const order=cols===2?[0,1,2,3,4,5]:[0,1,3,2,4,5];cells=[];order.forEach((p,k)=>{const c=k%cols,r=k/cols|0;cells[p]={x:bx+gap/2+c*(ww+gap),y:y0+r*ch+slab,w:ww,h:wh}});
 building=[bx-6,y0-4,bw+12,y1-y0+8];
 leaves=[];const L=(t,x,y,w,hang,sway)=>leaves.push({t,x,y,w,h:w*(ART.leafAspect?.[t]||1),hang,ph:x*.03+y,k:sway,sway:0});
 const u=Math.min(ww*.75,230);if(!side){L('leafpalm',bx-u*1.15,y0+ch*.15,u*1.7,false,.02);L('leafpalm',bx+bw-u*.45,y0+ch*rows*.42,u*1.7,false,.02);L('leafbush',bx-u*.9,h-u*1.15,u*1.9,false,.012);L('leafbush',bx+bw-u*.85,h-u*1.25,u*1.9,false,.012)}else{L('leafpalm',bx+bw+4,h-u*2.2,u*1.9,false,.015);L('leafbush',bx+bw+6,h-u*1.2,u*1.9,false,.012)}
 for(let r=0;r<rows;r++){L('leafhang',bx-u*.34,y0+r*ch-2,u*.62,true,.03);L('leafhang',bx+bw-u*.30,y0+r*ch+ch*.02,u*.62,true,.03)}
 if(wide){L('leafpalm',bx-u*2.6,h-u*2.6,u*2.4,false,.015);L('leafpalm',bx+bw+u*.3,h-u*2.8,u*2.4,false,.015)}
 // the glass itself: a coarse grid of how steamed-up each bit is
 G.s=clamp(Math.sqrt(w*h/9500),5.5,11);G.w=Math.ceil(w/G.s);G.h=Math.ceil(h/G.s);G.F=new Float32Array(G.w*G.h).fill(1);G.D=new Uint8Array(G.w*G.h).fill(255);G.buf=new Uint8Array(G.w*G.h*2);G.lab=new Int16Array(G.w*G.h);
 if(old.w){for(let y=0;y<G.h;y++)for(let x=0;x<G.w;x++)G.F[y*G.w+x]=old.F[Math.min(old.h-1,y*old.h/G.h|0)*old.w+Math.min(old.w-1,x*old.w/G.w|0)]}
 G.dirty=true;
 document.documentElement.style.setProperty('--topx',side?strip.x-6+'px':'0px');document.body.classList.toggle('side',side);const st=$('#strip').style;st.left=strip.x+'px';st.top=strip.y+'px';st.width=strip.w+'px';st.height=strip.h+'px';
 cells.forEach((c,i)=>{const e=names[i]??=Object.assign(stage.appendChild(document.createElement('div')),{className:'name'});e.innerHTML=`<b>${nm(i)}, ${PEOPLE[i].job}</b>`;Object.assign(e.style,{left:c.x+'px',top:c.y-25+'px',width:c.w+'px'})});
 document.querySelectorAll('.note').forEach(place);
 size();if(ow&&zoomed>=0)lean(zoomed,0);else if(!zoomBusy){view.x=W/2;view.y=H/2;view.z=1}
 if(S.ink>0)drawTitle();
}
let ratio=Math.min(devicePixelRatio||1,2);
function size(){const cap=Math.sqrt(1.75e6/(W*H));Glass.size(W,H,Math.min(ratio,cap))}
const spot=i=>i===6?{x:strip.x+(strip.w-(strip.w>300?112:0))/2,y:strip.y+(strip.w>300?strip.h/2:40),r:Math.min(strip.h,120)*.42}:{x:cells[i].x+cells[i].w/2,y:cells[i].y+cells[i].h*.44,r:Math.min(cells[i].w,cells[i].h)*.25};
const hit=(x,y)=>{const i=cells.findIndex(c=>x>c.x&&x<c.x+c.w&&y>c.y-24&&y<c.y+c.h);return i<0&&x>strip.x&&x<strip.x+strip.w&&y>strip.y?6:i};
// ---------- the glass
function stamp(x,y,r,breath,amt=1){const s=G.s,a=Math.max(0,(x-r*1.3)/s|0),b=Math.min(G.w-1,(x+r*1.3)/s|0),c=Math.max(0,(y-r*1.3)/s|0),d=Math.min(G.h-1,(y+r*1.3)/s|0);
 for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const q=Math.hypot((i+.5)*s-x,(j+.5)*s-y)/r,k=j*G.w+i;if(breath){const f=1-ease(clamp((q-.75)/.5));G.F[k]+=(1-G.F[k])*f*amt}else{const f=ease(clamp((q-.62)/.55));if(f<G.F[k])G.F[k]=f}}G.dirty=true}
function streak(x0,y0,x1,y1,r){const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/(r*.35)));for(let i=1;i<=n;i++)stamp(lerp(x0,x1,i/n),lerp(y0,y1,i/n),r)}
const OPEN=.46;
let groups=[],flags='';
// Two people are joined if clear glass runs, unbroken, from one to the other. This is worked out from the glass itself.
function look(){const{w,h,F,lab}=G;lab.fill(0);let n=0;const q=[];
 for(let k=0;k<F.length;k++)if(!lab[k]&&F[k]<OPEN){n++;lab[k]=n;q.push(k);while(q.length){const c=q.pop(),x=c%w,y=c/w|0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const m=Y*w+X;if(!lab[m]&&F[m]<OPEN){lab[m]=n;q.push(m)}}}}
 const up=[0,1,2,3,4,5,6],find=a=>up[a]===a?a:up[a]=find(up[a]),own={},P=S.you?7:6;
 for(let i=0;i<P;i++){const s=spot(i),cnt={};each(s,k=>{const l=lab[k];if(l)cnt[l]=(cnt[l]||0)+1});for(const l in cnt)if(cnt[l]>2){if(own[l]!=null)up[find(i)]=find(own[l]);else own[l]=i}}
 const g={};for(let i=0;i<P;i++)(g[find(i)]??=[]).push(i);groups=Object.values(g).filter(a=>a.length>1);
 const f=JSON.stringify(groups);if(f!==flags){const was=flags;flags=f;joined(was?JSON.parse(was):[])}}
function each(s,fn){const r=s.r/G.s,cx=s.x/G.s,cy=s.y/G.s;for(let j=Math.max(0,cy-r|0);j<=Math.min(G.h-1,cy+r);j++)for(let i=Math.max(0,cx-r|0);i<=Math.min(G.w-1,cx+r);i++)if((i+.5-cx)**2+(j+.5-cy)**2<r*r)fn(j*G.w+i)}
const clearOf=i=>{const c=cells[i];let a=0,b=0;for(let j=c.y/G.s|0;j<(c.y+c.h)/G.s;j++)for(let k=c.x/G.s|0;k<(c.x+c.w)/G.s;k++){b++;if(G.F[j*G.w+k]<OPEN)a++}return b?a/b:0};
const open=i=>{let c=0;each(spot(i),k=>{if(G.F[k]<OPEN)c++});return c>2};
const with_=i=>groups.find(g=>g.includes(i))||[i];
function joined(was){const all=groups.flat();folk.forEach((f,i)=>{const on=all.includes(i);const k=groups.findIndex(g=>g.includes(i));f.on=on;names[i].className=names[i].className.replace(/ ?(on|g\d)\b/g,'')+(on?' on g'+k:'')});
 for(const g of groups)if(!was.some(o=>o.length===g.length&&o.every(p=>g.includes(p)))&&S.wipe&&g.length>Math.max(0,...was.filter(o=>o.some(p=>g.includes(p))).map(o=>o.length)))Sound.chord(g.filter(p=>p<6));
 share();S.onjoin?.()}
function flow(from){ // how far along the clear glass every point is from the people who spoke
 const{w,h,F,D}=G;D.fill(255);let q=[],d=0,far=0;const seen=new Uint8Array(w*h);for(const i of from)each(spot(i),k=>{if(F[k]<.6&&!seen[k]){seen[k]=1;q.push(k)}});
 const st=Math.max(1,(w+h)*1.25/235);while(q.length&&d<4000){const nx=[];for(const k of q){D[k]=Math.min(250,d/st);const x=k%w,y=k/w|0;for(const[a,b]of d%2?[[1,0],[-1,0],[0,1],[0,-1]]:[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const X=x+a,Y=y+b;if(X<0||Y<0||X>=w||Y>=h)continue;const m=Y*w+X;if(!seen[m]&&F[m]<.6){seen[m]=1;nx.push(m)}}}far=d/st;q=nx;d++}G.dirty=true;return Math.min(250,far)}
async function carry(from,col,ms=1500){const far=flow(from);if(!from.length||far<4)return wait(400);S.waveC=col;S.waveA=1;await ani(ms+far*7,k=>{S.waveT=lerp(-4,far+26,k);S.waveA=clamp((1-k)*6)});S.waveA=0}
const steam=(ms,v=1)=>{const a=G.F.slice();return ani(ms,k=>{if(a.length!==G.F.length){if(k>=1)G.F.fill(v);}else for(let i=0;i<a.length;i++)G.F[i]=lerp(a[i],v,ease(k));G.dirty=true})};
// ---------- looking closer
let zoomed=-1,zoomBusy=false;
function aim(i){const c=cells[i],side=strip.w<300,aw=side?strip.x:W,top=side?6:48,ah=(side?H:strip.y)-top-6,z=Math.min((aw-6)/c.w,ah/(c.h+(side?0:26)));return{x:c.x+c.w/2+(W/2-aw/2)/z,y:c.y+c.h/2-(top+ah/2-H/2)/z-(side?0:12/z),z:Math.max(1.05,Math.min(z,3.1))}}
function lean(i,ms=900){zoomed=i;const a={...view},b=i<0?{x:W/2,y:H/2,z:1}:aim(i);if(calm)ms=0;zoomBusy=true;stage.dataset.zoom=i;document.querySelectorAll('.note').forEach(n=>{n.classList.toggle('away',i>=0&&+n.dataset.p!==i);n.style.setProperty('--fs',+n.dataset.p===i&&b.z>1.3?Math.min(27,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs'))*1.35)/b.z+'px':'')});
 return ani(ms,k=>{k=ease(k);view.z=Math.exp(lerp(Math.log(a.z),Math.log(b.z),k));view.x=lerp(a.x,b.x,k);view.y=lerp(a.y,b.y,k);if(k>=1)zoomBusy=false})}
// ---------- words
const words=t=>t.split(' ').map(w=>`<span>${w}</span>`).join(' ');
const heb='<i class="heb"></i>';
function place(e){const p=+e.dataset.p;if(p===6)return;const c=cells[p];Object.assign(e.style,{left:c.x+3+'px',top:c.y+'px',width:c.w-6+'px',height:c.h-5+'px'})}
const notes={};
function note(p,html,keep){if(notes[p]){const o=notes[p];o.classList.remove('in');setTimeout(()=>o.remove(),600);notes[p]=null}if(!html)return;const e=document.createElement('div');e.className='note';e.dataset.p=p;e.innerHTML='<div>'+html+'</div>';place(e);stage.append(e);notes[p]=e;if(zoomed===p)e.style.setProperty('--fs',Math.min(27,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs'))*1.35)/view.z+'px');
 e.offsetWidth;e.classList.add('in');const sp=[...e.querySelectorAll('span')];sp.forEach((s,k)=>keep||calm?s.classList.add('w'):wait(120+k*62).then(()=>s.classList.add('w')));return e}
const wipeNotes=()=>{for(const p in notes)note(p,'')};
let message='';
function say(t,cls='h'){message=t?`<span class="${cls}">${heb}${t}</span>`:'';share()}
function share(){const box=$('#say');let em='';if(S.wipe&&S.phase==='day'&&groups.length)em='<em>'+(groups[0].length===6?'Everybody hears everything.':groups.length===1?list(groups[0].map(nm))+' hear each other.':groups.map((g,k)=>`<b class="g${k}">${g.map(nm).join(', ')}</b>`).join(' '))+'</em>';box.innerHTML=message+em;$('#strip').classList.toggle('in',!!message)}
const day=t=>{const d=$('#day');d.classList.toggle('in',!!t);if(t)d.textContent=t};
let pressed=0;const go=$('#go');
go.onclick=()=>{pressed++};
function button(label,ready=true){go.disabled=!label;if(label)go.querySelector('span').textContent=label;go.style.visibility=label?'':'hidden';go.classList.toggle('ready',!!label&&ready)}
const press=async(label,ready)=>{button(label,ready);const p=pressed;await until(()=>pressed>p);button('')};
const face=(i,f)=>{const o=folk[i];if(!f){o.to=0;return}o.face=f;o.to=1};
const calmAll=()=>folk.forEach(f=>f.to=0);
// ---------- hands
let ptr=null;
const toWorld=(x,y)=>[(x-W/2)/view.z+view.x,(y-H/2)/view.z+view.y];
addEventListener('pointerdown',e=>{if(e.target.closest('button,#end'))return;if(ptr)return;ptr={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:now,mode:'',v:0,age:0}});
addEventListener('pointermove',e=>{if(!ptr){par[2]=(e.clientX/W-.5);par[3]=(e.clientY/H-.5);return}if(e.pointerId!==ptr.id)return;const x=e.clientX,y=e.clientY;
 if(!ptr.mode&&Math.hypot(x-ptr.x0,y-ptr.y0)>7){ptr.mode='wipe';ptr.x=ptr.x0;ptr.y=ptr.y0}
 if(ptr.mode==='wipe'){if(S.wipe){const[a,b]=toWorld(ptr.x,ptr.y),[c,d]=toWorld(x,y);streak(a,b,c,d,(touch?21:20)*Math.max(1,Math.min(W,H)/620)/view.z);ptr.v+=Math.hypot(x-ptr.x,y-ptr.y)}ptr.x=x;ptr.y=y}else if(ptr.mode==='breath'){ptr.x=x;ptr.y=y}par[2]=(x/W-.5);par[3]=(y/H-.5)});
function lift(e){if(!ptr||e&&e.pointerId!==ptr.id)return;const p=ptr;ptr=null;Sound.breath(false);Sound.wipe(0);if(!p.mode&&S.tap){const[a,b]=toWorld(p.x,p.y);S.tapped?.(hit(a,b))}}
addEventListener('pointerup',lift);addEventListener('pointercancel',lift);
addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());
addEventListener('touchmove',e=>{if(!e.target.closest('#end'))e.preventDefault()},{passive:false});
const par=[0,0,0,0];
function hands(dt){if(!ptr)return;if(!ptr.mode&&now-ptr.t>340&&S.breath)ptr.mode='breath';
 if(ptr.mode==='breath'&&S.breath){ptr.age+=dt;const[x,y]=toWorld(ptr.x,ptr.y),r=lerp(26,Math.min(W,H)*.19,clamp(ptr.age/900));stamp(x,y,r/view.z,true,clamp(dt*.006));Sound.breath(true);S.breathed?.(hit(x,y),dt)}
 if(ptr.mode==='wipe'){Sound.wipe(ptr.v/Math.max(1,dt)*16);ptr.v=0}}
// ---------- a finger showing the way
const hand=stage.appendChild(Object.assign(document.createElement('div'),{id:'hand'}));let show=null;
function hint(dt){if(!show){hand.style.opacity=0;return}const k=(now-show.t0)%2600/2600,a=show.a(),b=show.b?show.b():a,m=ease(clamp((k-.12)/.62));const x=lerp(a.x,b.x,m),y=lerp(a.y,b.y,m)+0;const s=show.b?1:1.15-.35*ease(clamp(k*3))+(k>.8?.35:0);hand.style.opacity=ptr?0:clamp(Math.min(k*8,(1-k)*6));hand.style.transform=`translate(${x}px,${y}px) scale(${s})`}
// ---------- the title, written on the wet window with a finger
function drawTitle(){const k=Math.min(1.4,Math.max(1,ratio*.7)),c=document.createElement('canvas');c.width=W*k;c.height=H*k;const x=c.getContext('2d');x.scale(k,k);const tall=W/H<1,lines=tall?['Off','the','Record']:['Off the Record'];const f='"Patrick Hand","Comic Neue",sans-serif';let fs=100;x.font=fs+'px '+f;const mw=Math.max(...lines.map(l=>x.measureText(l).width));fs=Math.min(fs*W*(tall?.86:.74)/mw,H*(tall?.24:.42));x.font=fs+'px '+f;x.lineJoin=x.lineCap='round';x.textAlign='center';x.fillStyle=x.strokeStyle='#000';x.lineWidth=fs*.035;const lh=fs*.86,top=tall?H*.40-lh*1.0:H*.46;
 lines.forEach((l,i)=>{const y=top+i*lh+(tall?fs*.12:0);x.fillText(l,W/2,y);x.strokeText(l,W/2,y);const lw=x.measureText(l).width;let r=i*7+3;for(let j=0;j<4;j++){r=(r*37+11)%101;const dx=W/2-lw*.42+lw*.84*(j+r/140)/4,len=fs*(.12+.35*((r*7)%10)/10);x.beginPath();x.moveTo(dx,y-2);x.lineTo(dx,y+len);x.lineWidth=fs*.018;x.stroke();x.beginPath();x.arc(dx,y+len,fs*.022,0,7);x.fill()}x.lineWidth=fs*.035});Glass.ink(c)}
// ---------- the story
const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Monday','Tuesday','Wednesday'],LEFT=[11,10,9,8,7,4,3,2];
let first=0,hist,X=-1,taken=false,choice=-1,result;
const heard=()=>groups.map(g=>g.filter(p=>p<6)).filter(g=>g.length>1);
const dusk=async(v,ms=1300)=>{const a=S.night;Sound.rain(v>.5?.10:.05);await ani(ms,k=>S.night=lerp(a,v,ease(k)))};
const text=(t,c='')=>`<p class="${c}">${words(t)}</p>`,ans=(t,c='')=>`<p class="a ${c}">${heb}${words(t)}</p>`;
async function title(){S.phase='title';document.body.classList.add('titling');S.wipe=true;G.F.fill(1);G.dirty=true;$('#title').classList.remove('out');button('');
 await until(()=>{let n=0;for(const f of G.F)if(f<OPEN)n++;return n/G.F.length>.07&&ready>=6&&(!ptr||n/G.F.length>.2)});
 $('#title').classList.add('out');document.body.classList.remove('titling');await ani(900,k=>S.ink=1-k);S.wipe=false;await steam(900)}
async function oneDay(d){
 S.phase='day';const P=plan(d,X),sim=play([...hist,{groups:[],clear:[0,0,0,0,0,0]}],{who:X<0?undefined:X}),today=sim.days[d];
 day(`${DAYS[d]}. ${LEFT[d]} days to the concert.`);await dusk(0,d?1500:0);await wait(300);
 S.wipe=S.breath=S.tap=true;S.tapped=i=>{if(zoomed>=0)lean(-1);else if(i>=0&&i<6)lean(i)};
 const asks=[...P.asks,...P.about];
 for(const t of today.tells){note(t.who,text(t.silent?'Nothing to tell you today.':'“'+t.says+'”',t.silent?'gone':''));Sound.person(t.who);await wait(420)}
 for(const a of asks){note(a.who,text(a.q,'q'));Sound.person(a.who,0,.08);await wait(420)}
 const xn=X>=0?nm(X):'';
 const lines=[`Raff has a question. Tobi knows the answer. Wipe a path between them.`,`Clear glass stays clear. I tell everyone along it everything.`,`Noor is cross with Margo. To close glass again, hold a finger on it and breathe.`,`Three questions. And careful who hears about the canal.`,`Nobody is grumbling today. Clear as much as you like.`,
  `They've started asking me what to do. I like that.`,taken?`I've forgotten what ${xn} said. ${PEOPLE[X].they==='he'?'He':'She'} knows something useful today, too.`:`They ask me about everything now. Even each other.`,`Two days left. They don't decide much without me.`];
 say(lines[d]);share();
 const fit=()=>P.asks.every(a=>with_(a.who).includes(a.need));
 if(d===0){const A=()=>spot(T),B=()=>spot(R);show={t0:now,a:A,b:B};button('Send Hollis round',false);go.disabled=true;S.onjoin=()=>{if(fit()){show=null;go.disabled=false;go.classList.add('ready');say(`Now whatever Tobi tells me, Raff can hear. Send me round.`)}else if(S.phase==='day'&&hist.length===0){go.disabled=true}};S.onjoin();const p=pressed;await until(()=>pressed>p&&fit());button('');S.onjoin=null}
 else{if(d===2){show={t0:now,a:()=>({x:spot(N).x,y:spot(N).y})};until(()=>!open(N)||S.phase!=='day'||hist.length>2).then(()=>show=null)}
  await press('Send Hollis round',true)}
 show=null;S.wipe=S.breath=S.tap=false;if(zoomed>=0)await lean(-1,500);share();
 hist.push({groups:heard(),clear:[0,1,2,3,4,5].map(clearOf),taken});
 result=play(hist,{who:X<0?undefined:X});const o=result.days[d];
 const speak=o.tells.filter(t=>!t.silent).map(t=>t.who);await carry(speak,[1,.93,.72]);
 if(d===5){Sound.secret();await carry([X],[1,.38,.25],1900)}
 for(const a of [...o.asks,...o.about]){const good=a.ok??true;note(a.who,`<p class="old">${a.q}</p>`+ans(a.a));if(good){Sound.good(a.who);if(a.ok)face(a.who,'glad')}else Sound.poor(a.who);await wait(850)}
 for(const s of o.stings){await wait(1300);note(s.who,text('“'+s.ouch+'”'));face(s.who,'hurt');face(s.by,'hurt');Sound.sting();await wait(500)}
 const miss=o.asks.filter(a=>!a.ok),bits=[];
 if(o.stings.length)bits.push(`${nm(o.stings[0].who)} heard what ${nm(o.stings[0].by)} said. ${PEOPLE[o.stings[0].by].they==='he'?'He':'She'} won't tell me anything next time.`);
 if(miss.length)bits.push(`I had to guess for ${list(miss.map(a=>nm(a.who)))}. The person who knew ${o.tells.some(t=>t.silent&&miss.some(m=>m.need===t.who))?"wouldn't say":"wasn't joined to "+(miss.length>1?'them':PEOPLE[miss[0].who].them)}.`);
 if(!bits.length)bits.push(d===0?`That was a good answer. ${o.asks.length?'Raff trusts me a little more.':''}`:d===4?`They tell me more every day. More than they tell each other.`:d<5?`Every answer today was right.`:d===5?`I've been round. Everybody has an answer.`:`I've been round.`);
 say(bits.join(' '));await wait(500);
 if(d===7)return;
 if(d!==5){await press(d===4?'To Monday':'Next day');wipeNotes();calmAll();say('');day('');await dusk(1,900);await wait(250);if(d===4)X=result.who}
 else await press('Evening');
}
async function confession(){
 S.phase='night';wipeNotes();calmAll();say('');S.late=X;names.forEach((n,i)=>n.classList.toggle('keep',i===X));document.body.classList.add('night');await dusk(1,1500);
 // she's the last one in, and the glass in front of her clears by itself
 const c=cells[X],a=G.F.slice();
 day(`Monday, 7.10pm. Only ${nm(X)} is here.`);lean(X,1700);await ani(1500,k=>{if(a.length!==G.F.length)return;for(let j=0;j<G.h;j++)for(let i=0;i<G.w;i++){const x=(i+.5)*G.s,y=(j+.5)*G.s,q=j*G.w+i;const inx=clamp(Math.min(x-c.x,c.x+c.w-x)/12+.5)*clamp(Math.min(y-c.y,c.y+c.h-y)/12+.5);G.F[q]=lerp(a[q],Math.min(a[q],1-inx),ease(k))}G.dirty=true});
 await wait(500);const s=SECRETS[X];Sound.secret();note(X,text('“'+s.says[0])+text(s.says[1]+'”'));await wait(3000);
 const n=result.days[5].touched.length,She=PEOPLE[X].they==='she'?'She':'He',her=PEOPLE[X].them;
 say(`${She} told me this at ten past two. ${n?`I've been round ${n===5?'everyone':list(result.days[5].touched.map(nm))} since then.`:`${She} wasn't joined to anyone, so it went nowhere. Only to you.`}`,'h');await wait(2600);
 message+=` <span>To take it back, hold a finger on ${her==='her'?'her':'his'} words.</span>`;share();
 button('Leave it',false);S.breath=true;let heat=0;show={t0:now,a:()=>({x:c.x+c.w/2,y:c.y+c.h*.80})};S.breathed=(i,dt)=>{if(i===X){heat+=dt;show=null;if(notes[X])notes[X].style.opacity=clamp(1.2-heat/1300)}};
 const p=pressed;await until(()=>pressed>p||heat>1400);show=null;button('');S.breathed=null;S.breath=false;
 if(heat>1400){taken=true;const b=G.F.slice();note(X,'');await ani(700,k=>{for(let j=0;j<G.h;j++)for(let i=0;i<G.w;i++){const x=(i+.5)*G.s,y=(j+.5)*G.s,q=j*G.w+i;if(x>c.x-14&&x<c.x+c.w+14&&y>c.y-26&&y<c.y+c.h+14)G.F[q]=lerp(b[q],1,ease(k))}G.dirty=true});if(ptr)ptr=null;Sound.breath(false);say(`Gone. I won't repeat it to anyone.`)}
 else say(`All right. I'll be careful with it.`);
 await press('Go home');say('');day('');wipeNotes();await lean(-1,900);S.late=-1;names.forEach(n=>n.classList.remove('keep'));document.body.classList.remove('night')
}
async function choose(){
 const s=SECRETS[X].you;await press('Go on');wipeNotes();calmAll();await wait(400);
 say(`This one is for you. Someone has to welcome nine hundred people on Friday. I'd ask ${nm(s.other)}. ${s.bent} <span class="do">Tap the one you want.</span>`);
 S.phase='choose';S.tap=true;choice=-1;S.tapped=i=>{if(i<0||i>5)return;if(choice>=0){note(choice,'');face(choice)}choice=i;face(i,'glad');Sound.good(i);note(i,text(i===X?'“Me? I’d love to.”':'“Me? All right then.”'));button('Ask '+nm(i),true)};
 const p=pressed;await until(()=>pressed>p&&choice>=0);S.tap=false;button('');wipeNotes();calmAll();say('');day('');await dusk(1,900)
}
async function thursday(){
 S.phase='cold';S.you=true;const s=SECRETS[X],bent=result.days.flatMap(d=>d.about).filter(a=>a.isBent),n=bent.length,She=PEOPLE[X].they==='she'?'She':'He',her=PEOPLE[X].them;
 S.cold=1;G.F.fill(1);G.dirty=true;await wait(300);await dusk(0,1700);day('Thursday. A cold morning.');
 const c=cells[X],lower=()=>({x:c.x,y:c.y,w:c.w,h:c.h});
 const clearWin=async(i,ms)=>{const a=G.F.slice(),q=cells[i];await ani(ms,k=>{for(let j=0;j<G.h;j++)for(let m=0;m<G.w;m++){const x=(m+.5)*G.s,y=(j+.5)*G.s,z=j*G.w+m;const inx=clamp(Math.min(x-q.x,q.x+q.w-x)/12+.2)*clamp(Math.min(y-q.y,q.y+q.h-y)/12+.2);G.F[z]=Math.min(a[z],lerp(a[z],1-inx,ease(k)))}G.dirty=true})};
 lean(X,1300);await clearWin(X,1300);folk[X].to=1;folk[X].face='you';
 if(!n){
  if(choice!==X){note(X,text(`“You asked ${nm(choice)} to do the welcome. I'd have said yes, you know.`)+text('What did Hollis tell you?”'));await wait(2600)}
  else{note(X,text('“Nobody’s said a thing. It’s been a kind week. Thank you.”'));await wait(2400);say(`I never told anyone. Except you.`);await press('To Friday');return finish('quiet',0,0,0,true)}
 }else{const f=bent.map(b=>b.felt),q=text('What has Hollis been telling them? And what did it tell you?”');
  if(n===1)note(X,text('“'+f[0])+q);else{note(X,text('“'+f[0])+text(f[1]+'”'));await wait(2600);await press('Go on');note(X,(n>2?text('“'+f[2])+q:q.replace('<span>What','<span>“What')))}await wait(1700);S.asks=true}
 await press('Look');if(S.asks)note(X,text('“What has Hollis been telling them?')+text('And what did it tell you?”'));S.asks=false;await lean(-1,900);
 say(`It's cold, so everything I ever wrote is coming back up. Hold a finger on a window and breathe.`);
 // the old writing. Every window has some; only some of it is about her.
 const ghost=[];for(let i=0;i<6;i++){if(i===X)continue;const b=bent.find(a=>a.who===i);if(b)ghost[i]={q:b.q,a:b.a,bent:true};else{const all=result.days.flatMap(d=>[...d.asks,...d.about]).filter(a=>a.who===i);const l=all[all.length-1];ghost[i]={q:l.q,a:l.a}}}
 const heat=[0,0,0,0,0,0,0],seen=[];const reveal=i=>{if(seen[i]||i===X)return;seen[i]=true;Sound.ghost(i%6);if(i===6){mine=true;const m=`<span class="bent">${heb}I'd ask ${nm(s.you.other)}. ${s.you.bent}</span>`;message=m+(told?` <span>Wipe a path to ${nm(X)} from anything ${PEOPLE[X].they} should see.</span>`:'');share();$('#say').style.background='rgba(255,255,255,.96)'}else{note(i,`<p class="old">${ghost[i].q}</p>`+ans(ghost[i].a,ghost[i].bent?'bent':''));if(ghost[i].bent)folk[i].face='hurt',folk[i].to=.0}
  const found=seen.filter(Boolean).length;if(found===1&&i!==6&&!mine)say(`Still there. Nothing you write on glass goes away. Try the others.`);if(!told&&(bent.every(b=>seen[b.who]))){told=true;const t=`Now wipe a path to ${nm(X)} from anything ${PEOPLE[X].they} should see.`;if(mine){message+=` <span>${t}</span>`;share()}else say(t);S.wipe=true;S.onjoin?.()}};
 let mine=false,told=false;S.breath=true;S.tap=true;S.tapped=i=>{if(zoomed>=0)lean(-1);else if(i>=0&&i<6)lean(i)};S.breathed=(i,dt)=>{if(i<0||i===X)return;show=null;heat[i]+=dt;if(heat[i]>520)reveal(i)};
 const first=n?bent[0].who:(X+1)%6;show={t0:now,a:()=>spot(first)};
 // if somebody gets stuck, the button still lets them go on
 const linked=()=>{const g=with_(X);return{o:bent.filter(b=>g.includes(b.who)),you:g.includes(6)}};
 const label=()=>{const l=linked(),k=l.o.length+(l.you?1:0);button(k?(k===1?`Show ${her} one`:`Show ${her} ${NUM[k]}`):`Show ${her} nothing`,k>0)};
 S.onjoin=()=>{label();if(with_(X).includes(6)&&!seen[6])reveal(6);for(const b of linked().o)reveal(b.who)};S.wipe=true;label();
 const p=pressed;await until(()=>pressed>p);const l=linked();button('');show=null;S.wipe=S.breath=S.tap=false;S.onjoin=S.breathed=null;if(zoomed>=0)await lean(-1,400);say('');$('#say').style.background='';
 const from=[...l.o.map(b=>b.who),...(l.you?[6]:[])];if(from.length)await carry(from,[1,.38,.25],1500);
 const sN=l.o.length,all=sN===n&&l.you;let how=all?'all':n&&sN===n?'notyours':!n?'none':sN||l.you?'some':'none';
 for(let i=0;i<6;i++)if(i!==X)note(i,'');
 const line=all?(choice===X?`Hollis told you to leave me out. And you asked me anyway.`:n?`So that's all of it. Even yours. I'm furious. I'll see you tomorrow.`:`So that's why you didn't ask me. Thank you for showing me.`):how==='notyours'?`And you? Did Hollis never say anything to you?`:how==='some'?(l.you&&sN<n?`Thank you for yours. But I can count, and there were more.`:sN===1?`There was more than one. I can count.`:`There were more than ${NUM[sN]}. I can count.`):n?`Nothing? Right.`:`All right. It doesn't matter.`;
 folk[X].face=all?(choice===X||!n?'glad':'you'):'hurt';folk[X].to=1;note(X,'');await lean(X,1000);note(X,text('“'+line+'”'));all?Sound.good(X):Sound.sting();await wait(2600);
 await press('To Friday');await finish(how,n,sN,l.you,all)
}
let poolOn=Promise.resolve();
async function finish(how,n,shown,you,ok){
 result.how=how;result.ok=ok;result.shown=shown;result.youShown=you;wipeNotes();say('');day('');await dusk(1,900);await steam(700);S.phase='concert';S.you=false;calmAll();view.x=W/2;view.y=H/2;view.z=1;zoomed=-1;document.body.classList.add('night');
 names.forEach(e=>e.style.display='none');await loadPool();const m=ART.poolmeta,bad=q=>result.fails.some(f=>f.id===q||f.q.startsWith(q));
 S.cold=0;S.pool={speaker:choice,seats:m.seats.flat(),on:[0,1,2,3,4,5].map(i=>i===X&&!ok?0:1),screen:m.screen,choir:m.choir,tin:bad('roof')?1:0,few:bad('How many microphones')?1:0,face:1,up:.61,zoom:1.0};
 day('Friday night.');Sound.choir();Sound.rain(.09);S.wipe=true;$('#strip').classList.add('low');say('');message='<span class="do">Wipe the glass.</span>';share();show={t0:now,a:()=>({x:W*.25,y:H*.42}),b:()=>({x:W*.75,y:H*.36})};
 await until(()=>{let c=0;for(const f of G.F)if(f<OPEN)c++;return c/G.F.length>.07});show=null;ani(1600,k=>S.clearAll=ease(k));S.wipe=false;
 const say2=t=>{message=t;share()};
 say2(`<span>Nine hundred people on the floor of an empty swimming pool. ${nm(choice)} gives the welcome.</span>`);await wait(1200);await press('Go on');
 const f=result.fails.map(a=>a.fail);
 say2(`<span>They asked Hollis ${NUM[result.asked]} practical questions in two weeks. ${f.length?`It got ${NUM[result.good]} right. ${f.slice(-2).join(' ')}`:'Every answer was right, and tonight everything works.'}</span>`);await wait(1200);await press('Go on');
 say2(`<span>${ok?'':'One red chair is empty. '}${ok?SECRETS[X].good:SECRETS[X].bad}</span>`);await wait(1600);await press('Go on');say('');day('');await ending()
}
async function ending(){
 S.phase='end';let found=[];try{found=JSON.parse(localStorage.getItem('off-the-record')||'[]')}catch{}if(!found.includes(X))found.push(X);try{localStorage.setItem('off-the-record',JSON.stringify(found))}catch{}
 // The same clear glass, day for day, with nobody ever telling Hollis anything private.
 const other=play(hist,{who:X,without:true}),s=SECRETS[X],e=$('#end'),me=PEOPLE[X];let rows='',c=0;
 result.days.forEach((d,k)=>d.about.forEach((a,j)=>{const b=other.days[k].about[j];if(a.a!==b.a){c++;rows+=`<div class="r"><div class="f" style="background-image:url(${ART.small?.[a.who]||''})"></div><div><p class="q">${nm(a.who)}: ${a.q}</p><p class="b">${heb}${a.a}</p><p class="p">${heb}${b.a}</p></div></div>`}}));
 rows+=`<div class="r"><div class="f you">You</div><div><p class="q">You: Who should welcome everyone?</p><p class="b">${heb}${nm(s.you.other)}. ${s.you.bent}</p><p class="p">${heb}${nm(X)}. ${s.you.plain}</p><small>${choice===X?`You asked ${nm(X)} anyway.`:choice===s.you.other?`You asked ${nm(choice)}.`:`You asked ${nm(choice)}.`}</small></div></div>`;
 const left=6-found.length;
 e.innerHTML=`<h2><span class="b">What Hollis said,</span> <span class="p">and what it would have said if ${nm(X)} had never told it anything.</span></h2>${rows}<div class="last"><p>${Cap(NUM[c+1])} answer${c?'s':''} changed, and not one of them says why.</p><p class="h">${heb}I never repeated a word of it.</p><p>${result.then[X]?`${nm(X)} told Hollis because it had been good to ${me.them}: ${NUM[result.then[X]]} right answer${result.then[X]===1?'':'s'} in the first week.`:`${nm(X)} had nobody else to tell.`} ${left===5?`The other five in that building are each keeping something too.`:left>1?`${Cap(NUM[left])} of the others are still keeping something.`:left?`One of the others is still keeping something.`:`You know all six of them now. So does Hollis.`}</p></div><button id="again">Start again</button>`;
 e.hidden=false;e.scrollTop=0;e.offsetWidth;e.classList.add('in');let again=false;$('#again').onclick=()=>again=true;await until(()=>again);e.classList.remove('in');await wait(900);e.hidden=true
}
async function game(){for(;;){hist=[];X=-1;taken=false;choice=-1;result=null;Object.assign(S,{ink:1,night:0,cold:0,pool:null,clearAll:0,late:-1,you:false,waveA:0});document.body.classList.remove('night');names.forEach(n=>{n.style.display='';n.classList.remove('keep')});Sound.rain(.05);drawTitle();
 await title();for(let d=first;d<8;d++){await oneDay(d);if(d===5)await confession();if(d===7)await choose()}await thursday()}}
// ---------- pictures
let ready=0;const script=src=>new Promise(r=>{const s=document.createElement('script');s.src=src;s.onload=()=>r(true);s.onerror=()=>r(false);document.head.append(s)});
const FILES=['margo','tobi','noor','ines','raff','kit'];
async function pictures(i){const w=FILES[i];if(!ART[w]&&!await script(`art-${w}.js`)&&!await script(`art-${w}.js?again`)){ready=Math.max(ready,i+1);return}const a=ART[w];await Glass.load('day'+i,a.day);await Glass.load('depth'+i,a.depth);if(i>ready-1)ready=Math.max(ready,i+1);(ART.small??=[])[i]=a.small;for(const k of['idleblink','glad','hurt','you','off','dusk','duskblink'])if(a[k])Glass.load(k+i,a[k])}
async function loadPool(){if(!ART.pool&&!await script('art-pool.js'))return;const a=ART.pool;await Promise.all(Object.keys(a).map(k=>Glass.load('pool'+k,a[k])))}
async function allPictures(){if(ART.leaf||await script('art-leaf.js')){for(const k in ART.leaf)Glass.load('leaf'+k,ART.leaf[k]);layout()}for(let i=0;i<6;i++)await pictures(i);script('art-pool.js')}
// ---------- every frame
let last=0,slow=0,frames=0;
function state(){const W2=[];for(const c of cells)W2.push(c.x,c.y,c.w,c.h);for(const l of leaves)l.sway=calm?0:Math.sin(now*.0009+l.ph)*l.k+Math.sin(now*.0023+l.ph*2)*l.k*.3;
 return{t:now/1000,night:S.night,cold:S.cold,ink:S.ink,waveT:S.waveT,waveA:S.waveA,waveC:S.waveC,move:calm?0:1,clearAll:S.clearAll,view:[view.x,view.y,view.z],building,wins:W2,leaves,pool:S.pool,
 rooms:folk.map(f=>{const c=cells[f.i];return{i:f.i,rect:[c.x,c.y,c.w,c.h],par:[-(par[0]*.022+(calm?0:Math.sin(now*.0004+f.i)*.004)),-(par[1]*.016)],night:S.night,late:S.late===f.i,face:f.face,faceA:f.a,blink:f.blink*((S.night>.5&&S.late===f.i)||(S.night<.5&&f.a<.1)?1:0),warm:f.on?1:0}})}}
function step(dt){clock(dt);hands(dt);hint(dt);par[0]+=(par[2]-par[0])*Math.min(1,dt*.004);par[1]+=(par[3]-par[1])*Math.min(1,dt*.004);
 for(const f of folk){f.a+=(f.to-f.a)*Math.min(1,dt*.009);if(Math.abs(f.to-f.a)<.01)f.a=f.to;f.next-=dt;if(f.next<0){f.next=2200+Math.random()*3800}f.blink=f.next<130?1:0}
 if(G.dirty){G.dirty=false;look();const b=G.buf;for(let k=0;k<G.F.length;k++){b[k*2]=G.F[k]*255;b[k*2+1]=G.D[k]}Glass.mask(b,G.w,G.h)}
 stage.style.transform=`translate(${W/2-view.x*view.z}px,${H/2-view.y*view.z}px) scale(${view.z})`}
function frame(t){requestAnimationFrame(frame);if(testing)return;const dt=Math.min(60,t-last||16);last=t;if(document.hidden)return;step(dt);Glass.draw(state());
 if(++frames>30&&frames%30===0){if(slow/30>27&&ratio>1){ratio=Math.max(1,ratio-.25);size()}slow=0}slow+=dt}
document.addEventListener('visibilitychange',()=>{Sound.pause(document.hidden);last=performance.now()});
$('#snd').onclick=e=>{const b=$('#snd');b.setAttribute('aria-pressed',Sound.toggle())};
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(layout,80)});
let testing=false;
if(!Glass.init($('#c'),()=>{G.dirty=true;ready=0;allPictures();if(S.pool)loadPool();drawTitle()})){$('#nogl').hidden=false;$('#title').hidden=true;$('#strip').hidden=true}
else{layout();allPictures();requestAnimationFrame(frame);until(()=>ready>0).then(()=>document.body.classList.add('live'));(document.fonts?.load('40px "Patrick Hand"')||Promise.resolve()).then(()=>{if(S.ink>0)drawTitle()}).catch(()=>{});game()}
// For trying the game out quickly: nothing here runs unless it is called.
window.__test={async run(ms,dt=40){testing=true;for(let t=0;t<ms;t+=dt){step(dt);await new Promise(r=>setTimeout(r,0))}},draw(){Glass.draw(state())},live(){testing=false;last=performance.now()},S,G,view,folk,spot,streak,stamp,
 path(pts){for(let i=1;i<pts.length;i++)streak(pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],21)},get cells(){return cells},get strip(){return strip},get groups(){return groups},get hist(){return hist},get result(){return result},get who(){return X},get choice(){return choice},go(){go.click()},get button(){return go.disabled?'':go.textContent},fogAll(){G.F.fill(1);G.dirty=true},skip(h,x){hist=h;X=x;first=h.length;result=play(h,{who:x})}};
