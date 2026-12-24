/* The engine: draws the screen, walks Dot about, understands what you type, remembers where you got to. */
'use strict';
const $=id=>document.getElementById(id), KEY='dot-marrow-moon-1', CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const EGA={k:'#000',b:'#0000aa',g:'#00aa00',c:'#00aaaa',r:'#aa0000',m:'#aa00aa',n:'#aa5500',l:'#aaaaaa',d:'#555555',B:'#5555ff',G:'#55ff55',C:'#55ffff',R:'#ff5555',M:'#ff55ff',Y:'#ffff55',W:'#ffffff'};
const fresh=()=>({room:'office',inv:['form'],f:{},pts:{},seen:{},x:118,y:172,moves:0,secs:0,hint:{},reason:''});
let S=fresh(), playing=false, busy=false, fast=false, queued=null, scene=null;
const fx={paper:0,gull:0,shake:0,dance:0,beam:0,black:false,iris:1};
const T=id=>THINGS.find(t=>t.id==id);
const has=id=>S.inv.includes(id);
const wait=ms=>new Promise(r=>setTimeout(r,fast?0:ms));
const sfx=(n,f)=>AU.sfx(n,f), song=k=>AU.song(k);
const gone=t=>t.item&&(has(t.id)||S.f['used_'+t.id]);
const here=t=>t.room==S.room&&!(t.item&&gone(t))&&(!t.vis||t.vis());

/* ---------------------------------------------------------------- pictures */
const IMG={};
const load=()=>Promise.all(Object.entries(ASSETS).map(([k,u])=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>r();i.src=u;IMG[k]=i;})));
const buf=document.createElement('canvas');buf.width=320;buf.height=180;const g=buf.getContext('2d');g.imageSmoothingEnabled=false;
const cv=$('cv'),out=cv.getContext('2d');out.imageSmoothingEnabled=false;
/* where an "after" painting shows through: [picture, x, y, w, h, when] */
const PATCH={
  office:[['office2',160,90,37,33,()=>gone(T('teapot'))&&gone(T('stamp'))],['office2',160,90,30,31,()=>gone(T('teapot'))],['office2',191,100,17,23,()=>gone(T('stamp'))],['office2',242,54,20,28,()=>S.f.tube],['office2',214,124,82,56,()=>S.f.tube]],
  quay:[['quay2',98,8,34,29,()=>S.f.gullGone],['quay2',92,37,24,42,()=>gone(T('windsock'))]],
  inn:[['inn2',88,62,50,21,()=>gone(T('ship'))],['inn2',114,114,37,38,()=>gone(T('bellows'))],['inn2',154,96,35,15,()=>gone(T('kipper'))],['inn2',89,35,42,30,()=>S.f.cert]],
  mud:[['mud2',80,96,74,74,()=>S.f.rehomed]],
  room3:[['room3b',196,28,80,66,()=>S.f.capped],['room3b',174,134,66,46,()=>S.f.paddled]],
  lamp:[['lamp2',0,0,320,180,()=>S.f.aimed&&!S.f.moonLens],['lamp3',0,0,320,180,()=>S.f.moonLens]],
};
const STARS={quay:[60,2,190,60],mud:[110,4,200,60],title:[0,0,320,70],ending:[0,0,320,50]};
const starry={};for(const k in STARS){const[x,y,w,h]=STARS[k];let s=k.length*7919;const R=()=>(s=(s*16807)%2147483647)/2147483647;starry[k]=Array.from({length:22},()=>[x+R()*w|0,y+(R()**1.6)*h|0,R()*40|0]);}
/* rows of the picture that wobble: fire, pools, distant sea */
const WOB={inn:[[95,100,36,34,'fire']],mud:[[186,117,80,16,'sea'],[104,68,120,9,'sea']],quay:[[60,82,170,10,'sea']],title:[[66,117,112,14,'sea'],[210,117,46,14,'sea']],ending:[[0,121,132,56,'sea'],[208,118,54,16,'sea']],room3:[]};
let tick=0;
const px=(x,y,c,w=1,h=1)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w,h);};
const pic=(k,...a)=>{const i=IMG[k];if(i&&i.width)g.drawImage(i,...a);};
const D={x:118,y:172,face:1,pose:0,walk:null,talk:false,back:0};

function draw(){
  tick++;
  g.fillStyle='#000';g.fillRect(0,0,320,180);
  const key=scene||S.room, bg=scene||ROOMS[S.room].bg;
  pic(bg,0,0);
  if(!scene)for(const[k,x,y,w,h,when]of PATCH[S.room]||[])if(when())pic(k,x,y,w,h,x,y,w,h);
  if(!CALM)for(const[x,y,w,h,kind]of WOB[key]||[]){
    for(let i=0;i<h;i++){const s=kind=='fire'?Math.round(Math.sin(i*.9-tick*.9)*(1-i/h)*1.7+(Math.random()-.5)*(1-i/h)*1.6):Math.round(Math.sin(i*1.3+tick*.13)*1.2);if(s)g.drawImage(buf,x+1,y+i,w-2,1,x+1+s,y+i,w-2,1);}
  }
  for(const[x,y,p]of starry[key]||[]){const c=(tick+p*3)%120;if(c<6)px(x,y,c<3?EGA.C:EGA.W);}
  if(!CALM)ambience(key);
  if(!scene&&!fx.black)drawDot();
  if(fx.gull)drawGull();
  if(fx.paper>0){fx.paper--;for(let i=0;i<34;i++){const y=(i*37+(60-fx.paper)*(3+i%4))%210-20,x=170+((i*53)%150)+Math.sin(tick*.3+i)*5;px(x,y,EGA.W,4,3);px(x+1,y+1,EGA.l,2,1);}}
  if(scene=='ending')endingFx();
  if(formOn)drawForm();
  if(fx.black){g.fillStyle='#000';g.fillRect(0,0,320,180);}
  if(fx.iris<1){ // a chunky closing circle
    const r=fx.iris*200,cx=D.x,cy=scene?90:Math.max(40,D.y-34);g.fillStyle='#000';for(let y=0;y<180;y+=4){const dy=y+2-cy,q=r*r-dy*dy,hw=q>0?Math.round(Math.sqrt(q)/4)*4:0;if(!hw)g.fillRect(0,y,320,4);else{g.fillRect(0,y,Math.max(0,cx-hw),4);g.fillRect(cx+hw,y,320,4);}}}
  let ox=0,oy=0;if(fx.shake>0&&!CALM){fx.shake--;ox=(Math.random()*5-2)|0;oy=(Math.random()*5-2)|0;}
  if(spots>0){spots--;}
  out.fillStyle='#000';out.fillRect(0,0,1280,720);out.drawImage(buf,0,0,320,180,ox*4,oy*4,1280,720);
  if(spots>0)drawSpots();
}
function ambience(k){
  const r=Math.random;
  if(k=='quay'&&!S.f.moonOut)for(let i=0;i<6;i++){const t=(i*17+tick*.23)%62/62,x=152+t*114,y=164-Math.sin(t*3)*3+((i*7)%7);if((tick+i*5)%9<5)px(x,y,i%2?EGA.W:EGA.C);}
  if(k=='inn'){for(let i=0;i<4;i++){const a=(tick*.7+i*13)%34;px(108+Math.sin(a*.5+i*2)*8,130-a,a>20?EGA.r:i%2?EGA.Y:EGA.R);}
    if(!S.f.moonOut)for(let i=0;i<5;i++){const a=(tick*.35+i*23)%100;if((tick+i*4)%10<6)px(256+a*.36+Math.sin(a*.3)*4,32+a,EGA.C);}}
  if(k=='room3'&&!S.f.moonOut)for(let i=0;i<7;i++){const a=(tick*.4+i*19)%90;if((tick+i*3)%8<5)px(196+((i*29)%62)+Math.sin(a*.12+i)*5,160-a,i%2?EGA.W:EGA.C);}
  if(k=='room3'&&S.f.paddled&&!S.f.moonOut)for(let i=0;i<9;i++)px(178+((i*31+tick)%80),150+((i*7)%22),(tick+i)%4<2?EGA.C:EGA.c,3,1);
  if(k=='mud'&&(tick%50)<3)px(212+(tick/50%3|0)*14,124,EGA.W,3,1);
  if(k=='lamp'&&S.f.moonLens)for(let i=0;i<16;i++){const a=(tick*1.6+i*11)%110;{const t=a/110;px(178+t*56+((i*7)%15-7)*(1-t*.3),42-t*44+((i*5)%9-4),i%3?EGA.W:EGA.C,2,1);}}
  if(k=='office'){const s=Math.sin(tick*.25);px(66+s*2,72,EGA.Y,2,2);}
}
function drawDot(){
  const h=ROOMS[S.room].dot, im=IMG['dot'+h];if(!im||!im.width)return;
  const fw=im.width/6;let p=0;
  if(D.walk){p=[3,4,3,5][(tick>>2)&3];}
  else if(fx.dance>0){fx.dance--;p=[1,4,0,5][(tick>>2)&3];D.face=(tick>>4)&1?1:-1;}
  else if(D.talk)p=(tick>>2)&1;
  else if(D.back>0){D.back--;p=2;}
  const bob=D.walk&&(p>3)?0:0;
  g.save();g.translate(D.x|0,(D.y|0)-bob);if(D.face<0&&p!=1)g.scale(-1,1);
  g.drawImage(im,p*fw,0,fw,h,-(fw>>1),-h+1,fw,h);g.restore();
}
function drawGull(){
  const t=fx.gull++;let x,y;const X=D.x,Y=D.y-34;
  if(t<16){const q=t/16;x=117+(X-117)*q;y=24+(Y-24)*q*q;}else{const q=(t-16)/34;x=X-q*230;y=Y-Math.sin(q*1.7)*88;}
  if(t>62){fx.gull=0;return;}
  const up=(t>>1)&1;x|=0;y|=0;
  px(x-7,y,EGA.W,14,4);px(x-10,y-3,EGA.W,5,5);px(x-13,y-1,EGA.Y,3,2);px(x-9,y-2,EGA.k);px(x+6,y+1,EGA.l,5,2);
  for(let i=0;i<9;i++)px(x-1+i*.6,up?y-2-i:y+3+i,i>6?EGA.d:EGA.W,5,1);
  if(t>16){px(x-19,y+1,EGA.n,8,3);px(x-21,y,EGA.n,2,5);}
}
/* moonrise: she comes up over the horizon, then the tide comes in after her */
let rise=0; // 0 done, otherwise counting frames
const UP=64,IN=46;
function endingFx(){
  if(rise){
    const mud=()=>pic('title',0,0);
    if(rise<UP+1){mud();const t=rise/UP,e=1-(1-t)*(1-t),y=8+Math.round((1-e)*108);g.save();g.beginPath();g.rect(0,0,320,115);g.clip();pic('moonup',200,y);g.restore();pic('arm',176,80);if(rise<UP)rise++;return;}
    if(rise<=UP+IN){const t=(rise-UP)/IN,edge=116+Math.round(t*66);pic('title',0,84,320,96,0,84,320,96);
      for(let x=0;x<320;x+=4){const y=Math.min(180,edge+Math.round(Math.sin(x*.07+rise*.5)*3));if(y>112)pic('ending',x,112,4,y-112,x,112,4,y-112);if(y<179&&(x>>2)%3)px(x,y-1,EGA.W,4,1);}
      rise++;return;}
    rise=0;}
  if(CALM)return;for(let i=0;i<12;i++){const y=118+((i*7)%30),w=2+((i*5+tick)>>2)%6;if((tick+i*7)%22<12&&!(y>135&&i%2))px(238-w+Math.sin(tick*.1+i)*8+(i%3)*5,y,i%3?EGA.W:EGA.C,w*2,1);}
}
let spots=0;
function drawSpots(){
  const Z=Math.max(30,Math.min(46,13.5*1280/cv.clientWidth))|0;out.font=Z+'px VT323,monospace';out.textBaseline='middle';const used=[];
  for(const t of THINGS){if(!here(t)||!t.hot||t.id=='boats2')continue;const[x,y,w,h]=t.hot;let cx=(x+w/2)*4,cy=(y+Math.min(h/2,60))*4;const W=out.measureText(t.label).width+14;
    cx=Math.max(W/2+4,Math.min(1276-W/2,cx));let n=0;while(n++<14&&used.some(u=>Math.abs(u[0]-cx)<(u[2]+W)/2&&Math.abs(u[1]-cy)<Z))cy+=Z;if(cy>715-Z/2)cy-=(n+1)*Z;used.push([cx,cy,W]);
    out.fillStyle='#0000aa';out.fillRect(cx-W/2,cy-Z/2,W,Z);out.fillStyle=t.exit?'#ffff55':'#55ffff';out.fillText(t.label,cx-W/2+7,cy+1);}
}
/* the last form */
let formOn=false,formTxt='',formStamp=0;
const F3={A:'757',P:'',};
function drawForm(){
  g.fillStyle='#000';g.fillRect(43,15,240,156);g.fillStyle=EGA.W;g.fillRect(38,10,240,156);g.fillStyle=EGA.l;for(let i=0;i<4;i++)g.fillRect(52,62+i*22,212,1);
  g.fillStyle='#000';g.font='700 13px "Pixelify Sans",monospace';g.textBaseline='alphabetic';g.fillText('FORM 12-T',52,30);g.font='16px VT323,monospace';g.fillText('Late tide. Reason for delay:',52,46);
  g.fillStyle=EGA.b;const words=(formTxt||'').split(' ');let line='',y=60,n=0;for(const w of words){if(g.measureText(line+w).width>208&&line){g.fillText(line,54,y);y+=22;line='';if(++n>3)break;}line+=w+' ';}if(n<=3)g.fillText(line+(!formStamp&&(tick>>3)&1?'_':''),54,y);
  if(formStamp){formStamp++;const k=formStamp<4?3-formStamp*.5:1;g.save();g.translate(196,146);g.rotate(-.1);g.scale(k,k);g.strokeStyle=EGA.r;g.lineWidth=2;g.strokeRect(-46,-13,92,21);g.fillStyle=EGA.r;g.font='700 17px "Pixelify Sans",monospace';g.textAlign='center';g.fillText('APPROVED',0,4);g.restore();}
}
setInterval(()=>{try{draw();}catch(e){console.error(e);}},50);

/* ---------------------------------------------------------------- talking to the player */
let advance=null,typing=null,pages=0;
function face(who){const c=$('face');if(!who){c.hidden=true;return;}c.hidden=false;faceNow=who;}
let faceNow=null;
setInterval(()=>{const c=$('face');if(c.hidden||!faceNow)return;const i=CAST[faceNow].face,open=!!typing&&(tick>>2)&1,im=IMG[open&&IMG.faces2?'faces2':'faces'];if(!im||!im.width)return;const q=c.getContext('2d');q.imageSmoothingEnabled=false;if(faceNow=='moon'&&S.f.capped){q.fillStyle='#000';q.fillRect(0,0,72,72);q.drawImage(IMG.mooncap,0,open?1:0);return;}q.drawImage(im,(i%3)*72,(i/3|0)*72,72,72,0,0,72,72);},90);
async function line(who,txt,col){
  if(pages++)await pause();
  $('choices').hidden=true;$('text').hidden=false;$('panel').classList.remove('asking');
  face(who);$('who').textContent=who?CAST[who].name+'  ':'';$('who').style.color=who?CAST[who].col:'';$('text').scrollTop=0;
  const el=$('words');el.style.color=col||'';D.talk=who=='dot';
  if(fast||CALM){el.textContent=txt;D.talk=false;return;}
  el.textContent='';let i=0;const pre=$('who').textContent.length;
  await new Promise(done=>{typing={end(){clearInterval(id);typing=null;D.talk=false;el.textContent=txt;done();}};
    const id=setInterval(()=>{i+=2;el.textContent=txt.slice(0,i);if(who&&i%6==0)sfx('blip',CAST[who].blip+Math.random()*60);if(i>=txt.length)typing&&typing.end();},26);});
}
const say=(t,o={})=>line(null,t,o.col), talk=(w,t)=>line(w,t);
function pause(){ if(fast)return Promise.resolve();
  return new Promise(r=>{$('more').hidden=false;advance=()=>{advance=null;$('more').hidden=true;r();};});}
let choosing=null;
function choose(opts){
  return (async()=>{if(pages)await pause();fast=false;pages=0;
    return new Promise(r=>{
      const box=$('choices');box.hidden=false;$('text').hidden=true;$('face').hidden=true;$('panel').classList.add('asking');box.textContent='';
      const pick=i=>{choosing=null;box.hidden=true;$('text').hidden=false;$('panel').classList.remove('asking');r(i);};
      opts.forEach((o,i)=>{const b=document.createElement('button');b.type='button';b.textContent=(i+1)+'. '+o;b.onclick=e=>{e.stopPropagation();pick(i);};box.append(b);});
      choosing={pick,opts};
      if(queued){const q=queued;queued=null;chooseByText(q);}
    });})();
}
function chooseByText(t){
  const o=choosing.opts,n=parseInt(t);if(n>=1&&n<=o.length)return choosing.pick(n-1);
  t=t.toLowerCase();if(/^(bye|goodbye|leave|exit|stop|nothing|no|end|quit)/.test(t))return choosing.pick(o.length-1);
  const ws=t.match(/[a-z]{3,}/g)||[];let best=-1,bs=0;o.forEach((x,i)=>{const s=ws.filter(w=>x.toLowerCase().includes(w)).length;if(s>bs){bs=s;best=i;}});
  if(best>=0)choosing.pick(best);else{$('cmd').placeholder='pick a line, or type its number';}
}
function blackout(v){fx.black=v;}

/* ---------------------------------------------------------------- moving about */
async function walkXY(x,y){
  if(scene)return;const[x0,y0,x1,y1]=ROOMS[S.room].walk;x=Math.max(x0-30,Math.min(x1+30,x));y=Math.max(y0-8,Math.min(179,y));
  const dx=x-D.x,dy=y-D.y,d=Math.hypot(dx,dy*1.6);if(d<3)return;D.back=0;D.face=dx<0?-1:1;
  if(fast){D.x=x;D.y=y;}else{
    const sp=ROOMS[S.room].dot>60?5.2:3.6,n=Math.max(1,Math.ceil(d/sp)),sx=D.x,sy=D.y;D.walk=1;
    for(let i=1;i<=n;i++){await wait(42);D.x=sx+dx*i/n;D.y=sy+dy*i/n;if(i%7==0)sfx('step');if(fast){D.x=x;D.y=y;break;}}
    D.walk=null;}
  S.x=D.x;S.y=D.y;
}
async function walkTo(id){const t=T(id);if(!t||!t.at||t.room!=S.room)return;await walkXY(...t.at);
  if(t.hot){const c=t.hot[0]+t.hot[2]/2;D.face=c<D.x?-1:1;if(!t.who)D.back=26;}}
const ENTER={quay:{office:[56,162],inn:[272,167],mud:[199,156],lamp:[196,155]},inn:{quay:[72,167],room3:[262,168]}};
async function iris(a,b){if(fast||CALM){fx.iris=b;return;}for(let i=1;i<=9;i++){fx.iris=a+(b-a)*i/9;await wait(34);}fx.iris=b;}
async function goRoom(r,o={}){
  const from=o.via||S.room;await iris(1,0);sfx('door');
  S.room=r;const p=o.at||(ENTER[r]||{})[from]||ROOMS[r].start;D.x=p[0];D.y=p[1];S.x=D.x;S.y=D.y;D.face=D.x>160?-1:1;D.back=0;
  hud();song(r=='lamp'&&S.f.moonLens?'moon':ROOMS[r].song);await iris(0,1);
  if(!S.seen[r]&&!o.quiet){S.seen[r]=1;save();if(FIRST[r]){if(r=='lamp'&&S.f.moonLens)return;await FIRST[r]();}}
}
/* the town is a small tree of places; walk the shortest way, minding the gates */
const LINKS={office:['quay'],quay:['office','mud','inn','lamp'],mud:['quay'],inn:['quay','room3'],room3:['inn'],lamp:['quay']};
function route(to){
  const prev={[S.room]:null},q=[S.room];while(q.length){const r=q.shift();for(const n of LINKS[r])if(!(n in prev)){prev[n]=r;q.push(n);}}
  const path=[];for(let r=to;r!=S.room;r=prev[r])path.unshift(r);return path;
}
async function travel(to){
  if(to==S.room)return say('I’m already there.');
  const path=route(to);
  if(S.f.moonLens&&!S.f.done)return say('I can’t leave now. She’s all lit up and nobody’s said anything to her.');
  const door=THINGS.find(t=>t.room==S.room&&t.exit==path[0]);if(door)await walkXY(...door.at);
  // somebody may be minding the stairs
  if(to=='room3'&&!S.f.metMoon){if(S.room!='inn'){pages=0;await goRoom('inn',{quiet:S.seen.inn});}if(!await GATE.room3())return;await pause();await walkXY(...T('stairs').at);}
  pages=0;await goRoom(to,{via:path.length>1?path[path.length-2]:S.room});
  if(!pages)await say({office:'The Tide Office. It’s no tidier.',quay:'The quay.',mud:'Squelch.',inn:'The Kipper & Crown.',room3:'Room Three. I squint.',lamp:'Hff. A hundred and ninety-nine.'}[to]);
}

/* ---------------------------------------------------------------- carrying things, scoring, saving */
function take(id){if(!has(id))S.inv.push(id);sfx('get');hud();save();}
function lose(id){S.inv=S.inv.filter(x=>x!=id);S.f['used_'+id]=1;hud();save();}
const roomName=()=>innerWidth<560?ROOMS[S.room].name.replace('The ',''):ROOMS[S.room].name;
const score=()=>Object.values(S.pts).reduce((a,b)=>a+b,0);
function win(k){if(S.pts[k])return;S.pts[k]=POINTS[k];setTimeout(()=>sfx('win'),350);hud();save();}
function save(){if(!playing)return;try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
function stored(){try{const s=JSON.parse(localStorage.getItem(KEY));return s&&ROOMS[s.room]?Object.assign(fresh(),s):null;}catch(e){return null;}}
function hud(){
  $('where').textContent=roomName();const p=score();$('pts').textContent=p+'%';
  const m=$('moon').getContext('2d');m.clearRect(0,0,16,16);const f=p/100;
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){const X=x-7.5,Y=y-7.5,r=7.4,q=r*r-Y*Y;if(X*X>q)continue;const w=Math.sqrt(q);const lit=X>w*(1-2*f);m.fillStyle=lit?(((x==5&&y==5)||(x==9&&y==10)||(x==10&&y==4))?'#aaaaaa':'#ffff55'):'#0000aa';m.fillRect(x,y,1,1);}
  const box=$('inv');box.textContent='';for(const id of S.inv){const t=T(id),b=document.createElement('button');b.type='button';b.title=t.label;b.setAttribute('aria-label',t.label);const c=document.createElement('canvas');c.width=c.height=40;const q=c.getContext('2d');q.imageSmoothingEnabled=false;const n=ICONS[id=='teapot'&&S.f.approved?'teapotOK':id];const im=IMG.items;if(im&&im.width)q.drawImage(im,(n%4)*40,(n/4|0)*40,40,40,0,0,40,40);b.append(c);b.onclick=()=>tapThing(t);box.append(b);}
}

/* ---------------------------------------------------------------- the parser */
const VERBS=[
  ['look','look at|look in|look inside|look into|look through|look under|look behind|look around|look up at|look up|look out of|look out|look over|look|l|examine|exam|x|inspect|check out|check|study|describe|observe|see|view|watch|search|admire'],
  ['read','read'],['take','take|get|grab|pick up|pickup|steal|collect|pinch|nick|fetch|untie|unhook|catch|carry|borrow|buy'],
  ['wear','wear|put on|try on|dress in'],
  ['talk','talk to|talk with|talk|speak to|speak with|speak|chat to|chat with|chat|ask|greet|question|shout at|shout to|shout|call|say to|tell|knock on|knock at|knock|interview'],
  ['give','give|offer|hand|show|feed|deliver|present|return|gift'],
  ['stamp','stamp|approve'],['fill','fill up|fill|dip|scoop up|scoop|dunk|submerge|collect water'],
  ['eat','eat|bite|nibble|taste|lick|drink|swallow|munch|sip|chew|consume|scoff'],
  ['open','open|unlock|unwrap'],['close','close|shut'],
  ['push','push|shove|press|move|nudge|shoo|scare|chase|frighten|turn|tip|tilt|poke|rotate|swing'],['pull','pull|tug|yank|heave|drag|lower'],
  ['go','go up to|go to|go into|go in|go through|go down|go up|go back to|go|walk to|walk into|walk up|walk|enter|climb up|climb down|climb|head to|head|run to|run|visit|leave|exit|descend|ascend|return to|travel to|follow|approach'],
  ['smell','smell|sniff'],['listen','listen to|listen'],['touch','touch|feel|pat|pet|stroke|rub|tickle'],['kiss','kiss|hug|cuddle|marry|love'],['hit','hit|kick|punch|attack|fight|break|smash|throw stone at|shoot'],
  ['use','use|put|place|attach|combine|pour|blow into|blow up|blow|pump|squeeze|insert|stick|prop up|prop|hang|hold up|hold|point|apply|operate|set|connect|throw|aim|empty|play with|play|balance|lean|fit|unblock|clear|light|fix|clean|polish'],
];
const VLOOK=[];for(const[v,s]of VERBS)for(const p of s.split('|'))VLOOK.push([p,v]);VLOOK.sort((a,b)=>b[0].length-a[0].length);
const NAMES=[];for(const t of THINGS)for(const n of t.names.split('|'))NAMES.push([n,t]);NAMES.sort((a,b)=>b[0].length-a[0].length);
const FILL=new Set('a an the some my his her its to at on in into with onto from of and please carefully gently quickly up down over under behind out off then now big old small little for by using against near around through there here that this mr mrs myself so very bit top front back end one'.split(' '));
const DIRS={office:{out:'quay',right:0,west:'quay',left:'quay',w:'quay'},quay:{left:'office',west:'office',w:'office',right:'inn',east:'inn',e:'inn',down:'mud',d:'mud',south:'mud',s:'mud',up:'lamp',u:'lamp',north:'lamp',n:'lamp',in:'inn'},mud:{up:'quay',u:'quay',out:'quay',n:'quay',north:'quay'},inn:{left:'quay',west:'quay',w:'quay',out:'quay',up:'room3',u:'room3',right:'room3',east:'room3',e:'room3'},room3:{down:'inn',d:'inn',out:'inn',left:'inn',west:'inn',w:'inn'},lamp:{down:'quay',d:'quay',out:'quay',left:'quay',w:'quay'}};
const PLACES=[[/\b(tide )?office\b/,'office'],[/\b(quay|outside|harbourside|dock|pier)\b/,'quay'],[/\b(harbou?r|mud|beach|sea ?bed|pool|harbou?r bed|crab|clive)\b/,'mud'],[/\b(inn|pub|bar|tavern|kipper (and|&) crown|taproom)\b/,'inn'],[/\b(room (three|3)|room3|moon|bedroom|upstairs)\b/,'room3'],[/\b(lighthouse|light house|lamp room|wick)\b/,'lamp']];
const clean=s=>s.toLowerCase().replace(/[’‘`]/g,"'").replace(/[“”"]/g,'').replace(/[^a-z0-9&' -]/g,' ').replace(/\s+/g,' ').trim();
const near1=(a,b)=>{if(Math.abs(a.length-b.length)>2)return 9;const d=[...Array(a.length+1)].map((_,i)=>[i]);for(let j=0;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]!=b[j-1]));if(i>1&&j>1&&a[i-1]==b[j-2]&&a[i-2]==b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);}return d[a.length][b.length];};
const inScope=t=>t.any||has(t.id)||here(t);
function findThings(s){
  let str=' '+s+' ';const hits=[];
  for(const scope of [t=>has(t.id),t=>inScope(t),()=>true])for(const[n,t]of NAMES){
    if(!scope(t))continue;let i;const pat=' '+n+' ';
    while((i=str.indexOf(pat))>=0){if(!hits.some(h=>h.t==t))hits.push({t,i,ok:inScope(t)});str=str.slice(0,i+1)+'#'.repeat(n.length)+str.slice(i+1+n.length);}
  }
  hits.sort((a,b)=>a.i-b.i);
  const rest=str.replace(/#+/g,' ').split(' ').filter(w=>w&&!FILL.has(w));
  return{hits,rest};
}
function respell(s){ // mend small typing slips against things in view, then verbs
  const ns=new Set();for(const[n,t]of NAMES)if(inScope(t))n.split(' ').forEach(w=>w.length>3&&ns.add(w));
  const known=new Set([...FILL]);NAMES.forEach(([n])=>n.split(' ').forEach(w=>known.add(w)));VLOOK.forEach(([p])=>p.split(' ').forEach(w=>known.add(w)));
  return s.split(' ').map((w,i)=>{if(w.length<4||known.has(w))return w;const pool=i==0?[...new Set(VLOOK.map(v=>v[0]).filter(v=>v.length>3&&!v.includes(' ')))].concat([...ns]):[...ns];let b=w,bd=w.length>6?2.5:1.5;for(const c of pool){const d=near1(w,c);if(d<bd){bd=d;b=c;}}return b;}).join(' ');
}
const run1=async f=>f();
const doit=async d=>{if(d===undefined)return false;if(typeof d=='function')d=await d();if(typeof d=='string')await say(d);return true;};
const ANY={
  take:['I’d only have to put it back.','It’s happier where it is.','My pockets have standards.'],
  use:['I can’t think what I’d do with that.','That does nothing, very well.','Nothing happens, and it takes a while to do it.'],
  combo:['Those two have nothing to say to each other.','I try it. Nobody’s impressed.','It’s a nice idea. It’s just not a good one.','If that worked I’d have to fill in a form about it.'],
  talk:['It keeps its thoughts to itself.','Strong, silent type.'],open:['It doesn’t open. It’s not that sort of thing.'],push:['It doesn’t want to move, and I respect that.'],pull:['I pull. It pulls back, morally.'],eat:['I’m not that hungry.','I’ve had worse from the canteen, but no.'],
};
let ai=0;const any=k=>ANY[k][ai++%ANY[k].length];

async function command(raw){
  let s=clean(raw);if(!s)return;
  if(!formAsk){ // "take the kipper and eat it"
    const m=/^(.+?) (?:and then|then|and) (.+)$/.exec(s);
    if(m&&VLOOK.some(([p,v])=>v!='go'||p.length>3?m[2].startsWith(p+' '):0)&&parse(m[1]).v){await command(m[1]);if(choosing||S.f.done)return;if(!fast&&pages)await pause();return command(m[2]);}}
  S.moves++;pages=0;
  s=s.replace(/^(i want to|i'd like to|can i|could i|let me|let's|try to|please|then|dot,?|and) /,'');
  if(formAsk){const f=formAsk;formAsk=null;return f(raw.trim());}
  if(S.f.done&&!/^(restart|new game|start again|start over|sound|music|mute|unmute|credits|save)/.test(s))return say(['She’s still up there. I checked.','Somewhere out on the water a teapot is having the time of its life.','The tide’s in. I’m not touching anything.','Goodnight, whoever you are.'][ai++%4]);
  if(/^\d+$/.test(s))return say('There’s nothing to choose from just now.');
  // bedtime
  const bed=s.replace(/^(say|tell|wish|whisper|shout)( the| her| to)*( moon)?( a)? /,'');
  if(BEDTIME.test(s)&&!/^(take|look|give|use|get|x|wear|put)\b/.test(s)){
    if(S.f.moonLens&&S.room=='lamp')return finale();
    if(S.room=='room3')return talk('moon','Oh! Oh, hold that thought, dear. Save it till I’m back up where I belong.');
    return say('Goodnight to you too. It’s not the same without anybody up there, is it?');}
  if(S.f.moonLens&&S.room=='lamp'&&!S.f.done){
    if(/\b(bye|goodbye|good bye|farewell|see you|so long|cheerio)\b/.test(s))return talk('moon','"Goodbye" is a bit final, dear. I’m only going till morning. What is it people say at BEDTIME?');
    if(/\b(love|thank|thanks|sorry)\b/.test(s))return talk('moon','Oh, you ARE sweet. But that’s not the one they say last thing at night.');
    if(/^(say|tell|shout|whisper|wish|hello|hi)\b/.test(s))return talk('moon','That’s nice, dear. It isn’t that one, though. Think of bedtime.');
    if(/\b(up|rise|shine|go)\b/.test(s)&&/^(rise|shine|go up|moon)/.test(s))return talk('moon','I’m all lit up, dear. I just want seeing off.');}
  // plain commands
  if(/^(i|inv|inventory|items|pockets|bag|what am i carrying)$/.test(s))return say(S.inv.length?'I’m carrying: '+S.inv.map(x=>T(x).label).join(', ')+'.':'Nothing at all.');
  if(/^(help|commands|verbs|instructions|\?)$/.test(raw.trim().toLowerCase())||/^(help|commands|verbs|instructions)( me)?$/.test(s)){
    await say('Try things like LOOK AT GAUGE, TAKE TEAPOT, TALK TO GULL, GIVE FORM TO GULL, GO TO INN, or just type what you’d like to do.');
    return say('INVENTORY shows what I’ve got. HINT gives you a nudge, then a shove, then the answer. The game saves itself. RESTART starts again.');}
  if(/^(hint|hints|clue|stuck|i'm stuck|im stuck|what now|what do i do|what should i do)$/.test(s))return hint();
  if(/^(score|points|progress)$/.test(s))return say('The moon’s '+score()+'% full. You’ve typed '+S.moves+' things.');
  if(/^(time|what time is it)$/.test(s))return say('Late. The tide’s later.');
  if(/^(save|save game)$/.test(s)){save();return say('Saved. It does that on its own, but it likes being asked.');}
  if(/^(load|restore|load game|restore game)$/.test(s))return say('You’re already where you left off.');
  if(/^(restart|new game|start again|start over)$/.test(s)){const i=await choose(['Yes, start again from the beginning.','No, carry on.']);if(i==0){begin(true);}else await say('Good. I’d only just got my boots muddy.');return;}
  if(/^(quit|q|exit game)$/.test(s))return say('There’s no quitting. There’s a form for it, but we’ve run out.');
  if(/^(sound|music|mute|unmute|sound (on|off)|music (on|off))$/.test(s)){toggleSnd();return say(AU.muted?'Shh.':'Lovely.');}
  if(/^(again|g)$/.test(s)&&lastCmd)return command(lastCmd);
  if(DIRS[S.room][s.replace(/^go /,'')])return travel(DIRS[S.room][s.replace(/^go /,'')]);
  if(/^(spots|what can i see|what's here|exits)$/.test(s))s='look';
  for(const[re,a]of EXTRAS)if(re.test(s)){lastCmd=s;return doit(a);}
  // it, him, her, them
  const bareIt=/\b(it|him|her|them|that|they)\b/;
  let r=parse(s);
  if(!r.v&&!r.hits.length||(r.rest.length&&!r.hits.length)){const m=respell(s);if(m!=s){const r2=parse(m);if((r2.v||r2.hits.length)&&r2.rest.length<=r.rest.length){r=r2;s=m;}}}
  lastCmd=s;
  let{v,hits,rest}=r;
  if(bareIt.test(r.tail)&&hits.length<2&&!(hits.length==1&&v!='give'&&v!='use'&&v!='show')){const w=bareIt.exec(r.tail)[0];const t=/him|her|they/.test(w)&&near()?T(near()):S.last&&T(S.last);if(t&&inScope(t)&&!hits.some(h=>h.t==t)){const h={t,i:r.tail.search(bareIt),ok:true};hits.push(h);hits.sort((a,b)=>a.i-b.i);}}
  if(v=='go'||(!v&&hits.length==1&&hits[0].t.exit&&hits[0].ok)){
    const d=r.tail.trim();if(DIRS[S.room][d])return travel(DIRS[S.room][d]);
    if(!d&&/^(climb|leave|exit|enter|descend|ascend)/.test(s)){const w=DIRS[S.room];return travel(/^(climb|ascend)/.test(s)&&w.up||/^desc/.test(s)&&w.down||/^enter/.test(s)&&w.in||w.out||w.down||'inn');}
    if(!d)return say('Which way? '+exitsText());
    const h=hits[0];if(h&&h.ok&&h.t.exit)return travel(h.t.exit);
    for(const[re,to]of PLACES)if(re.test(d)){if(to==S.room||(h&&h.ok))break;if(route(to).slice(0,-1).some(x=>!S.seen[x]))return say(to=='room3'&&S.seen.quay?'I’d have to start with the inn.':'I should go out to the quay first.');return travel(to);}
    if(h&&h.ok&&h.t.id=='glitter')return travel('inn');if(h&&h.ok&&h.t.id=='pole'&&/climb|up/.test(s))return say('I get a foot and a half up. The Admiral leans over to see how it’s going.');
    if(h&&h.ok){await walkXY(...(h.t.at||[D.x,D.y]));return say('Here I am, next to the '+h.t.label+'.');}
    if(!h)return say('I don’t know how to get there from here. '+exitsText());
  }
  const bad=hits.find(h=>!h.ok);
  hits=hits.filter(h=>h.ok);
  if(!v&&!hits.length){
    if(bad)return isnt(bad.t);
    const w=s.split(' ')[0];return say(['I don’t know how to "'+w+'". They didn’t cover it in training.','"'+w+'"? Is that a word or a sneeze?','I turn "'+s.slice(0,40)+'" over in my head, and nothing falls out. HELP lists the sort of things I understand.'][ai++%3]);}
  if(!hits.length&&v){
    if(v=='look'&&!rest.length&&!bad)return lookRoom();
    if(bad)return bad.t.item?say('I haven’t got the '+bad.t.label+'.'):isnt(bad.t);
    if(rest.length)return say('I can’t see any "'+rest.join(' ')+'" here.');
    if(v=='talk'&&near())return perform('talk',T(near()));
    if(v=='listen')return say('Wind, none. Waves, none. Somewhere, a cork.');if(v=='smell')return say('Kippers. It’s always kippers.');
    if(v=='eat'&&has('kipper'))return perform('eat',T('kipper'));
    const ask={look:'at what',take:'what',talk:'to whom',give:'what, and to whom',use:'what',open:'what',push:'what',pull:'what',eat:'what',stamp:'what'}[v]||'what';
    setCmd(s+' ');return say(s[0].toUpperCase()+s.slice(1)+' '+ask+'?');}
  const a=hits[0].t,b=hits[1]&&hits[1].t;
  if(!b&&bad&&/^(give|use|stamp|fill)$/.test(v)){return bad.t.item?say('I haven’t got the '+bad.t.label+'.'):isnt(bad.t);}
  if(!b&&rest.length&&/^(give|use)$/.test(v)&&has(a.id))return say('I can’t see any "'+rest.join(' ')+'" here.');
  await perform(v||(a.exit?'go':'look'),a,b);
}
const isnt=t=>say(/^(the |M)/.test(t.label)?t.label.replace(/^the/,'The')+' isn’t here.':t.id=='wick'?'Mr Wick isn’t here.':'There’s no '+t.label+' here.');
function parse(s){
  let v=null,tail=s;for(const[p,k]of VLOOK)if(s==p||s.startsWith(p+' ')){v=k;tail=s.slice(p.length);break;}
  if(v=='wear'&&/^put on/.test(s)&&findThings(tail).hits.length>1)v='use';
  const f=findThings(tail);return{v,tail,...f};
}
const exitsText=()=>({office:'The door goes out to the quay.',quay:'There’s the Tide Office, the inn, the ladder down to the harbour bed, and the path to the lighthouse.',mud:'There’s the ladder up.',inn:'There’s the door to the quay, and the stairs up.',room3:'There’s the door, back down to the bar.',lamp:'It’s back down the spiral stairs.'}[S.room]);
async function lookRoom(){
  const list=THINGS.filter(t=>here(t)&&!t.exit&&t.id!='boats2').map(t=>t.label);
  await say({office:'My office. It’s mainly paper.',quay:'The quay at Little Dredging, on the darkest night anybody can remember.',mud:'The bottom of the harbour. Nobody’s stood here before, apart from everyone who ever fell off the quay.',inn:'The taproom of the Kipper & Crown.',room3:'Room Three. En suite, if you count the bucket.',lamp:'The top of the lighthouse. You can see everything from here except the thing we’re looking for.'}[S.room]);
  spots=90;await say('I can see: '+list.join(', ')+'. '+exitsText());
}
async function hint(){const[k,h]=hints();const n=Math.min(S.hint[k]||0,2);S.hint[k]=n+1;save();await say((n==0?'A nudge: ':n==1?'A shove: ':'The answer: ')+h[n]+(n<2?' (HINT again for more.)':''));}

/* carry out one thing */
const GRABBABLE=['teapot','stamp','kipper'];
async function combo(a,b,verb){
  let k=a.id+'+'+b.id,c=COMBO[k];if(c===undefined){k=b.id+'+'+a.id;c=COMBO[k];}
  if(a.id=='helmet'&&b.id=='crab'||b.id=='helmet'&&a.id=='crab')return TALK.crab();
  const[i,t]=c!==undefined?k.split('+').map(T):has(a.id)?[a,b]:[b,a];
  if(!has(i.id)){
    if(i.item&&here(i)){if(!GRABBABLE.includes(i.id)){return perform('take',i);}
      await walkTo(i.id);await TAKE[i.id]();}
    else if(!i.item)return say(any('combo'));
  }
  if(t.room==S.room&&!has(t.id))await walkTo(t.id);
  if(c!==undefined)return doit(c);
  if(i.id=='stamp'){sfx('thunk');return say('THUNK. One '+t.label+', APPROVED. It hasn’t changed much, but I think it’s standing up straighter.');}
  if(t.who)return say(t.id=='gull'?'He doesn’t accept things. It’s practically a religion.':'"No, thank you," is the gist of it.');
  return say(any('combo'));
}
async function perform(v,a,b){
  S.last=a.id;
  if(b&&/^(use|give|stamp|fill|push|pull|open|wear|hit|eat|take|talk|touch)$/.test(v)){
    if(v=='talk')return perform('talk',a.who?a:b.who?b:a);
    if(v=='take'&&!(a.id=='pool'||b.id=='pool'))return perform('take',a);
    if(v=='eat')return perform('eat',a.id=='kipper'?a:b.id=='kipper'?b:a);
    if(a==b)return say(any('combo'));return combo(a,b,v);}
  if(v=='read'||v=='look'){D.face=a.hot&&a.hot[0]+a.hot[2]/2<D.x?-1:1;return LOOKUP(a.id);}
  if(v=='go'){if(a.exit&&a.room==S.room)return travel(a.exit);if(a.at)await walkTo(a.id);return say('Here I am, next to the '+a.label+'.');}
  if(a.room==S.room&&!has(a.id))await walkTo(a.id);
  if(v=='take'){if(has(a.id))return say('I’ve already got that.');if(a.id=='pool'&&has('helmet'))return combo(T('helmet'),a);if(await doit(TAKE[a.id]))return;if(a.exit)return travel(a.exit);return say(a.who?'I don’t think so.':any('take'));}
  if(v=='talk'){if(has(a.id)&&TALK[a.id]===undefined)return say('It’s a good listener. That’s about it.');if(await doit(TALK[a.id]))return;return say(any('talk'));}
  if(v=='stamp'){if(!has('stamp')&&!here(T('stamp')))return say('I’d need the stamp.');if(a.id=='stamp')return say('I stamp the air. The air is approved.');return combo(T('stamp'),a);}
  if(v=='fill'&&a.id=='form')return say('I’ll fill it in when I’ve got a reason to put on it.');
  if(v=='fill'){if(S.room!='mud')return say('What with? The sea’s gone.');if(a.id=='pool'&&has('helmet'))a=T('helmet');return combo(a,T('pool'));}
  if(v=='eat'){if(await doit(EAT[a.id]))return;return say(any('eat'));}
  if(v=='open'){if(a.exit)return travel(a.exit);if(await doit(OPEN[a.id]))return;return say(any('open'));}
  if(v=='close')return say(a.id=='teapot'?'Clink.':'I was brought up to leave things as I found them.');
  if(v=='push'){if(a.id=='lens')return doit(PUSH.lever);if(await doit(PUSH[a.id]))return;return say(any('push'));}
  if(v=='pull'){if(a.id=='windsock')return perform('take',a);if(await doit(PUSH[a.id]))return;return say(any('pull'));}
  if(v=='wear'){if(!has(a.id))return say(a.id=='boot'?'I’ve got boots. I’ve got the good ones.':a.item?'I’d have to be holding it.':'It’s not my colour.');if(a.id=='windsock')return doit(COMBO['windsock+me']);if(a.id=='helmet')return say('BOOM, boom, boom. Everything I say comes back slightly crabby. I take it off.');if(a.id=='sea2')return say('That’d be a very short adventure.');return say('It doesn’t go with the coat.');}
  if(v=='give'&&a.who)return say(a.id=='gull'?'He doesn’t accept things. He’s got a reputation.':'Give '+a.label+' what?');
  if(v=='give'){setCmd('give '+a.label+' to ');return say('Give the '+a.label+' to whom?');}
  if(v=='smell')return say({kipper:'Heaven.',kippers:'',windsock:'Forty years of weather.',crab:'Brine and grievance.',moon:'Cold stone and lavender.',pool:'Salt and something with legs.',teapot:'Tannin.',bunt:'Lavender, starch and kippers.',boot:'I regret it at once.'}[a.id]||'It smells of Little Dredging.');
  if(v=='listen')return say({gull:'He’s breathing. Menacingly.',tube:S.f.tube?'It whistles.':'Rustling. It’s full of somebody’s opinions.',cuckoo:'Tick. Tick. It sounds sarcastic.',helmet:'If you hold it to your ear you can hear a crab.',sea2:'If you hold it to your ear you get wet.',moon:'A very faint hum, like a wine glass.'}[a.id]||'Nothing to report.');
  if(v=='touch')return say({gull:'I’ve got ten fingers and I like the number.',moon:'Cool and a bit dusty. She pretends not to notice.',crab:'Snip. Fair enough.',fire:'Ow.',pool:'It’s cold! It’s lovely, though.'}[a.id]||(a.who?'There’s a form for that.':'I pat it. We both feel a bit better.'));
  if(v=='kiss')return say({gull:'He’d take the lips.',moon:'I give her a peck on the crater. She goes a bit pink. It’s called a harvest moon.',bunt:'She’d charge me for it.',wick:'His beard’s got there first.',crab:'Pinchy.'}[a.id]||'I’ve been working late, but not that late.');
  if(v=='hit')return say(a.who?'I’m from the Tide Office. We don’t hit people. We send letters.':'That won’t bring the tide back.');
  if(v=='use'){
    if(has(a.id)){
      if(a.id=='kipper')return doit(EAT.kipper);if(a.id=='bellows'&&S.room!='office'){sfx('puff');}
      if(a.id=='bellows'&&S.room=='office')return combo(a,T('tube'));
      if(a.id=='letters')return LOOKUP('letters');if(a.id=='form')return say('I’ll fill it in when I’ve got a reason.');
      setCmd('use '+a.label+' with ');return say('Use the '+a.label+' with what?');}
    if(a.exit)return travel(a.exit);
    if(a.id=='tube'||a.id=='wad')return has('bellows')?combo(T('bellows'),T('tube')):doit(TAKE.wad);
    if(a.who)return perform('talk',a);
    if(PUSH[a.id]&&a.id!='telescope')return doit(PUSH[a.id]);
    if(a.id=='telescope'||a.id=='register'||a.id=='almanac')return LOOKUP(a.id);
    if(a.id=='pool')return has('helmet')?combo(T('helmet'),a):doit(TAKE.pool);
    if(a.item&&here(a))return perform('take',a);
    if(a.id=='bed')return doit(TAKE.bed);
    return say(any('use'));}
  return say(any('use'));
}

/* ---------------------------------------------------------------- running commands, one at a time */
let lastCmd='',formAsk=null;
async function run(txt){
  if(!playing)return;
  if(choosing){chooseByText(txt);return;}
  if(busy&&S.f.done){next();return;}
  if(busy){queued=txt;fast=true;if(typing)typing.end();if(advance)advance();return;}
  busy=true;fast=false;setVerb(null);
  try{await command(txt);}catch(e){console.error(e);await say('Something went ping. Try that again.');}
  D.talk=false;busy=false;fast=false;save();
  if(queued){const q=queued;queued=null;run(q);}
}
function next(){if(typing){typing.end();return true;}if(advance){sfx('step');advance();return true;}return false;}

/* ---------------------------------------------------------------- hands: tapping and clicking */
const BTN=[['Give','give'],['Take','take'],['Use','use'],['Look at','look at'],['Talk to','talk to'],['Open','open'],['Push','push'],['Pull','pull'],['Eat','eat']];
let verb=null,first=null;
function setCmd(t){$('cmd').value=t;}
function setVerb(v){verb=v;first=null;for(const b of $('verbs').children)b.classList.toggle('on',b.dataset.v==v);}
BTN.forEach(([l,v])=>{const b=document.createElement('button');b.type='button';b.textContent=l;b.dataset.v=v;b.onclick=()=>{if(busy&&!choosing)next();if(verb==v){setVerb(null);setCmd('');}else{setVerb(v);setCmd(v+' ');}};$('verbs').append(b);});
function tapThing(t){
  if(choosing)return;if(next())return;if(busy)return;
  const typed=clean($('cmd').value),mid=/^(give|use|put|show|stamp|offer) .*(to|with|on)$/.test(typed);
  if(mid){const c=$('cmd').value.trim()+' '+t.label;setCmd('');return run(c);}
  let v=verb;
  if(!v)v=has(t.id)?'look at':t.exit?'go to':t.who?'talk to':'look at';
  if((v=='give'||v=='use')&&has(t.id)){setCmd(v+' '+t.label+(v=='give'?' to ':' with '));return;}
  if(v=='give'&&a.who)return say(a.id=='gull'?'He doesn’t accept things. He’s got a reputation.':'Give '+a.label+' what?');
  if(v=='give'){setCmd('give ');return;}
  setCmd('');show(v+' '+t.label);
  if(v=='go to')runDirect(()=>travel(t.exit));else run(v+' '+t.label);
}
async function runDirect(f){if(busy)return;busy=true;fast=false;pages=0;S.moves++;setVerb(null);try{await f();}finally{busy=false;fast=false;save();}if(queued){const q=queued;queued=null;run(q);}}
let showT;function show(t){$('cmd').placeholder=t;clearTimeout(showT);showT=setTimeout(()=>$('cmd').placeholder='what next?',2500);}
function spotAt(e){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*320,y=(e.clientY-r.top)/r.height*180;let best=null,bs=1e9;const slop=r.width<600?7:2;
  for(const t of THINGS){if(!here(t)||!t.hot)continue;const[a,b,w,h]=t.hot,dx=Math.max(a-x,0,x-a-w),dy=Math.max(b-y,0,y-b-h),d=Math.max(dx,dy);if(d>slop)continue;const s=d*900+w*h;if(s<bs){bs=s;best=t;}}return{t:best,x,y};}
cv.addEventListener('click',e=>{
  if(!playing)return;if(formAsk)return;if(choosing)return;if(next())return;if(busy||scene)return;
  const{t,x,y}=spotAt(e);if(t){if(t.id=='boats2')return tapThing(T('boats'));return tapThing(t);}
  const[x0,y0,x1,y1]=ROOMS[S.room].walk;runDirect(()=>walkXY(Math.max(x0,Math.min(x1,x)),Math.max(y0,Math.min(y1,y))));S.moves--;});
cv.addEventListener('pointermove',e=>{if(e.pointerType!='mouse'||!playing||busy||scene)return;const{t}=spotAt(e);$('where').textContent=t?(verb||(t.exit?'go to':t.who?'talk to':'look at')).replace(/^./,c=>c.toUpperCase())+' '+t.label:roomName();});
$('panel').addEventListener('click',()=>next());
const hist=[];let hp=0;
$('line').addEventListener('submit',e=>{e.preventDefault();const c=$('cmd'),v=c.value.trim();
  if(!v){next();return;}
  c.value='';hist.push(v);hp=hist.length;show(v);run(v);});
$('cmd').addEventListener('keydown',e=>{if(e.key=='ArrowUp'&&hp>0){e.preventDefault();$('cmd').value=hist[--hp];}else if(e.key=='ArrowDown'&&hp<hist.length){e.preventDefault();$('cmd').value=hist[++hp]||'';}});
$('cmd').addEventListener('input',()=>{if(formAsk){formTxt=$('cmd').value.slice(0,120);}});
addEventListener('keydown',e=>{if(!playing||e.ctrlKey||e.metaKey||e.altKey)return;const a=document.activeElement;if(a==$('cmd')||a&&a.tagName=='BUTTON'&&(e.key==' '||e.key=='Enter'))return;if(e.key==' '||e.key=='Enter'){if(next())e.preventDefault();}else if(e.key.length==1&&/\S/.test(e.key))$('cmd').focus();});
$('hint').onclick=()=>run('hint');$('spots').onclick=()=>{spots=spots>0?0:80;};
function toggleSnd(){const m=AU.toggle();$('snd').textContent=m?'Muted':'Sound';try{localStorage.setItem(KEY+'-m',m?'1':'');}catch(e){}}
$('snd').onclick=toggleSnd;

/* ---------------------------------------------------------------- beginnings and endings */
async function begin(again){
  S=fresh();playing=true;scene='title';$('title').hidden=true;$('start').hidden=true;$('play').hidden=false;formOn=false;formStamp=0;Object.assign(fx,{beam:0,black:false,paper:0,gull:0,iris:1});
  D.x=S.x;D.y=S.y;hud();$('where').textContent='Little Dredging';song('theme');pages=0;const was=busy;busy=true;
  await say('Little Dredging. A Tuesday. A quarter past nine at night.');
  await say('High tide was due at nine o’clock. It hasn’t come.');
  await say('The moon was due at 8:52. She hasn’t come either.');await pause();
  await iris(1,0);scene=null;hud();song('tick');await iris(0,1);pages=0;S.seen.office=1;save();
  await talk('dot','I’m Dot Marrow, Assistant Deputy Tide Clerk (Acting). It’s my job to write down when the sea arrives.');
  await talk('dot','The Inspector gets in at six. A tide office without a tide gets turned into a car park. It happened to Nether Dredging.');
  await talk('dot','So. Find the moon, put it back, be in bed by one.');
  busy=was&&again?busy:false;if(!busy&&queued){const q=queued;queued=null;run(q);}
}
async function resume(s){
  S=s;playing=true;scene=null;$('title').hidden=true;$('start').hidden=true;$('play').hidden=false;D.x=S.x;D.y=S.y;hud();song(S.room=='lamp'&&S.f.moonLens?'moon':ROOMS[S.room].song);pages=0;busy=true;
  if(S.f.done){await ending(true);return;}
  await say('Where were we? '+ROOMS[S.room].name+'. Still no moon.');busy=false;
}
async function finale(){
  S.f.done=1;win('night');fast=false;
  await talk('dot','Goodnight, Moon.');
  await say('Nobody says anything. The whole lighthouse has gone very quiet.');
  await talk('moon','Oh.');await talk('moon','Goodnight, Dot.');
  await pause();
  await ending();
}
async function ending(again){
  await iris(1,0);scene='ending';rise=again||CALM?0:1;D.x=160;$('where').textContent='Little Dredging';song('end');sfx('shimmer');iris(0,1);pages=0;
  await say('And up she goes.');await pause();if(rise&&rise<=UP)rise=UP+1;sfx('whoosh');$('where').textContent='Little Dredging, high tide';
  await say('Far out in the dark, the sea hears her first. It comes in all at once, like a dog.');
  await say('The Doris floats. The Other Doris floats. A teapot goes by with its lid up. "SEA VIEWS!" shouts Clive.');
  await say('Mrs Bunt puts a sign in the window that says APPROVED BY THE MOON.');
  await say('Mr Wick logs one ship, upper lanes, homeward bound. The Admiral steals a wedding cake.');
  await say('On a bench by the harbour, two people sit down where they always sit down.');
  await talk('dot','Now then. Paperwork.');await pause();
  formOn=true;formTxt='';formStamp=0;$('choices').hidden=true;pages=0;
  await say('It’s nearly six. There’s only one line left to fill in. Type anything you like.');
  $('cmd').placeholder='reason for delay...';
  const why=await new Promise(r=>{formAsk=r;busy=false;});await new Promise(r=>setTimeout(r,30));busy=true;fast=false;
  formTxt=why.slice(0,120);S.reason=formTxt;save();await wait(500);formStamp=1;fx.shake=8;sfx('thunk');pages=0;
  await say('THUNK.');await wait(1100);await say('The Inspector reads it twice. "Seems in order," he says, and goes to look at the sea.');await pause();
  await iris(1,0);formOn=false;await iris(0,1);pages=0;
  const m=Math.max(1,Math.round(S.secs/60));
  await say('THE END. The moon’s 100% full. It took you '+S.moves+' commands and '+m+(m==1?' minute.':' minutes.'),{col:'#ffff55'});
  await credits();
  const i=await choose(['Play again.','Stay and look at the sea.']);busy=false;
  if(i==0)await begin();else{pages=0;await say('The tide’s in. I write it down. (Type RESTART to play again.)');}
}
async function credits(){await say('Pictures by UBIK’s image agent, boiled down to sixteen colours. Words, puzzles, music and code by Claude. No gulls were given anything.');}
setInterval(()=>{if(playing&&!S.f.done&&!document.hidden)S.secs++;},1000);

const hot=self.claude&&self.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>playing?{S}:{});
load().then(()=>{
  try{if(localStorage.getItem(KEY+'-m')){AU.muted=true;$('snd').textContent='Muted';}}catch(e){}
  scene='title';const old=stored();
  if(old&&(old.moves>0)){$('cont').hidden=false;$('cont').onclick=()=>{AU.kick();resume(old);};}
  $('new').onclick=()=>{AU.kick();begin();};
  const boot=d=>{if(d&&d.S&&ROOMS[d.S.room])resume(Object.assign(fresh(),d.S));};
  if(hot&&hot.ready)hot.ready(boot);
});
