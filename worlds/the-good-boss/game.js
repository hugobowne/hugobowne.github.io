// The week itself: driving, the mirror, telling, and the ride in the back seat.
(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const el={g:$('#g'),gl:$('#gl'),dash:$('#dash'),wheel:$('#wheel'),head:$('#head'),eyes:$('#eyes'),lamp:$('#lamp'),say:$('#say'),who:$('#who'),txt:$('#txt'),title:$('#title'),day:$('#day'),ring:$('#ring'),arc:$('#arc'),door:$('#door'),snd:$('#snd'),hint:$('#hint'),end:$('#end'),row:$('#row'),tally:$('#tally'),again:$('#again'),spots:$$('.spot'),names:$$('.names')};
const touch=matchMedia('(pointer:coarse)').matches,HOLD=touch?'If you see something I should know, hold your finger on it.':'If you see something I should know, press on it and hold.',TAP=(touch?'Tap':'Click')+' to start the van.';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const {Week,FACTS,NAMES,TALK}=Story,snd=makeSound();
const DAYN=['','Monday','Tuesday','Wednesday','Thursday','Friday'],DAYK=['','mon','tue','wed','thu','fri'];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const COL={ida:'#ffb35c',you:'#8fe3d6',ines:'#ffd94a',ruth:'#ff8f78',tomas:'#7fd6a8',deng:'#9fb4ff',sami:'#ffa56b',bo:'#cdb8ff'};
let L=Van.layout(innerWidth,innerHeight,false),dpr=Math.min(devicePixelRatio||1,2);
let G=null; // graphics, once three has arrived

// ---------- words on the dashboard ----------
const Q=[];let cur=null,curT=0,clk='';
function say(who,text,o={}){Q.push({who,text,hold:o.hold||Math.max(2.3,1.1+text.length*.058),fn:o.fn})}
function clearSay(){clk='';Q.length=0;cur=null;el.txt.style.opacity=0;el.who.textContent=''}
function showLine(m){cur=m;curT=0;el.txt.style.opacity=0;const put=()=>{el.who.textContent=m.who?(m.who==='ida'?'Ida':m.who==='you'?'You':NAMES[m.who]||(m.who==='sami'?'Sami':'')):'';el.who.style.color=COL[m.who]||COL.ida;el.txt.style.color=m.who&&m.who!=='ida'?'#fff':'#ffe9bf';el.txt.textContent=m.text;el.txt.style.opacity=1};if(m.quick)put();else setTimeout(put,120);if(m.who==='ida')snd.ida();else if(m.who&&m.who!=='you')snd.voice(m.who);if(m.fn)m.fn()}
function stepSay(dt){if(cur){curT+=dt;if(curT>cur.hold){if(Q.length)showLine(Q.shift());else if(curT>cur.hold+3.2&&!cur.stay){cur=null;el.txt.style.opacity=0;el.who.textContent='';clk=''}}}else if(Q.length)showLine(Q.shift());else if(S.mode==='ride'&&!S.page){const m=(S.day>=4?14:4)+Math.floor(S.s/52),c='5:'+(m<10?'0':'')+m;if(c!==clk){clk=c;el.who.textContent='';el.txt.style.color='#8f9bf5';el.txt.textContent=c;el.txt.style.opacity=1}}}
const quiet=()=>!Q.length&&(!cur||curT>cur.hold);
el.say.addEventListener('pointerdown',e=>{e.stopPropagation();if(S.mode==='title'){begin();return}if(cur&&curT>.35&&Q.length)curT=cur.hold+.01});

// ---------- state ----------
const S={mode:'title',day:1,s:300,v:15,x:0,vx:0,w:0,thumb:0,m:.5,mv:0,t:0,week:new Week(),assist:.66,bigMirror:false,gloves:false,names:false,shake:0,people:{},extras:{},ask:false,rec:{},ev:{},fade:0,said:{}};
const SEAT={tomas:250,ruth:660,ines:1090,deng:1500},EXTRA={bo:[455,.84],pia:[1296,.84],noor:[1702,.84]},PW=1800,PH=480;
const newLog=()=>({hits:0,gaze:{ines:0,ruth:0,tomas:0,deng:0}});
let log=newLog();
const mirror=()=>{const k=L.mh/PH*1.03,vis=L.mw/k;const span=Math.max(0,PW-vis);return{k,vis,span,x0:span>0?S.m*span:-(vis-PW)/2,c:span>0?S.m*span+vis/2:PW/2}};
const riders=()=>Object.keys(S.people).filter(p=>S.people[p].in>.5);

function board(p){const st=S.week.state(p,S.day);if(st==='ten'||st==='gone')return;S.people[p]={in:0,state:st,seen:0,spoke:false,look:0,lookT:0,hot:[]};
 if(p==='ruth'&&st==='helped')S.extras.bo={in:0};if(p==='deng'&&st==='team'){S.extras.pia={in:0};S.extras.noor={in:0}}}

function startDay(d){S.mode='ride';S.day=d;S.people={};S.extras={};S.x=S.vx=S.w=S.thumb=0;S.ev={};S.arrived=0;S.stopAt=0;S.door=null;S.runner=null;el.door.style.display='none';S.m=d===1?.74:.5;log=newLog();S.rec[d]=[];S.recT=0;S.truck=1000;S.hold=null;
 S.s=d===1?0:d===5?226:26;S.v=8;if(d===5)for(const p of['ines','deng','ruth','tomas']){board(p);if(S.people[p])S.people[p].in=1}for(const k in S.extras)if(d===5)S.extras[k].in=1;
 G&&G.world.setDay(DAYK[d]);snd.day(d);clearSay();setCards();repaint();
 if(d===1){el.hint.dataset.on='steer'}
 const W=S.week;
 if(d===1){say('',touch?'Slide your thumb left and right to steer.':'Press and slide left and right to steer.',{hold:4.4});say('ida','Good morning. I’m Ida. I’m an AI agent, and I’m your new manager.');say('ida','It’s icy, so go gently. Nobody minds if you’re slow.')}
 if(d===2){S.gloves=true;repaint();say('ida','Good morning. There were gloves on your seat. They heat up.');say('ida','I thought your hands might be cold.')}
 if(d===3){const g=W.g2=W.tuesday();if(g.kind==='rough')S.assist=.86;if(g.kind==='gaze')S.bigMirror=true;if(g.kind==='names')S.names=true;resize();say('ida',g.gift)}
 if(d===4){W.g3=W.wednesday();say('ida',W.g3.gift);say('ida','And now you get the sunrise.')}
 if(d===5){say('ida','Friday. You’ve done a whole week.');if(W.state('deng',5)==='gone'){say('ida','Deng left last night. He told me nobody needed him.');say('ida','planes'in W.told?'You did say he was folding paper planes.':'I wish I’d known.')}}
}

// ---------- the people at the stops ----------
function setCards(){if(!G)return;for(const c of G.world.cards)c.m.visible=false;S.cards={};if(S.day===5&&S.mode==='ride'||S.mode!=='ride'){}
 const put=(who,s,lat,o={})=>{const c=G.card(who);c.m.visible=true;c.place(s,lat);c.o=o;c.draw=0;S.cards[who]=c;return c};
 if(S.mode!=='ride')return;const W=S.week,d=S.day;
 if(d<5){const [a,b]=G.world.STOPS;if(d!==3)put('ines',a+4,-7.1,{wave:d===1});put('deng',a+1.4,-7.4);if(W.state('deng',d)==='team'){put('pia',a+6,-7.6);put('noor',a-.2,-8)}
  put('ruth',b+4,-7.1);if(W.state('ruth',d)==='helped')put('bo',b+5.8,-7.5);const t=W.state('tomas',d);put('tomas',b+(t==='ten'?2.2:1.2),t==='ten'?-8.25:-7.4,t==='ten'?{sit:true}:{});}
}

// ---------- driving ----------
const VMAX=19,LANE=-2.1;
function drive(dt){const w=G.world,sNow=S.s;S.t+=dt;
 // where must we stop next
 let target=null;if(S.day<5)for(const st of w.STOPS)if(!S.ev['st'+st]&&S.s<st+.1){target=st;break}const endS=1184;if(target==null)target=endS;
 const dist=target-S.s;let want=Math.min(VMAX,Math.sqrt(Math.max(0,2*4.2*(dist-.05))));if(dist<.35)want=0;
 S.v+=clamp(want-S.v,-9*dt,5.2*dt);if(want===0&&S.v<.4)S.v=0;S.s+=S.v*dt;
 const k=w.kappa(S.s),pull=clamp(k/.0128,-1,1)*(S.v/VMAX);
 const near=target!==endS&&dist<26?1-dist/26:0;
 if(S.v>1){const u=S.thumb*1.05;let vx=3.5*u-3.5*pull*(1-S.assist)*1.0+Math.sin(S.t*.8)*.07;if(near>0){vx=mix(vx,(-1.55*near-S.x)*2.2,Math.min(1,near*2))}else if(!S.hold&&Math.abs(S.thumb)<.05)vx-=S.x*.32;
  if(S.push>0){S.push-=dt;vx=-Math.sign(S.x)*2.3}
  S.vx+=(vx-S.vx)*Math.min(1,dt*6);S.x+=S.vx*dt;const lim=2.1;S.rumble=false;if(Math.abs(S.x)>lim&&near<=0){S.x=Math.sign(S.x)*lim;S.push=.55;S.rumble=true;S.rumT=.4;if(!(S.hitCool>0)){log.hits++;S.hitCool=1.6;S.jolt=1}}}
 S.hitCool=Math.max(0,(S.hitCool||0)-dt);S.rumT=Math.max(0,(S.rumT||0)-dt);S.jolt=Math.max(0,(S.jolt||0)-dt*1.4);
 const ww=pull*.62*S.assist+S.thumb*.75-(near>0?near*.3*(S.v/VMAX):0);S.w+=(ww-S.w)*Math.min(1,dt*7);
 // the mirror: who is it on
 const M=mirror();let on=null,bd=206;for(const p of riders()){const q=Math.abs(SEAT[p]-M.c);if(q<bd){bd=q;on=p}}
 if(on&&S.v>.5){log.gaze[on]+=dt}
 for(const p in S.people){const P=S.people[p];P.in=Math.min(1,P.in+dt*1.6);if(p===on){P.seen+=dt;P.lookT=P.lookT||0;P.lookT+=dt}else P.lookT=0;
  // they notice the mirror after a moment, then go back to what they were doing
  const u=P.lookT;const l=u>.8&&(u%6.5)<3?1:0;P.look+=(l-P.look)*Math.min(1,dt*4);
  if(P.in>=1&&P.seen>.9&&!P.spoke&&quiet()&&S.v>0&&(S.day!==1||S.ev.intro))speak(p,P)}
 for(const e in S.extras)S.extras[e].in=Math.min(1,S.extras[e].in+dt*1.4);
 S.recT-=dt;if(S.recT<=0){S.recT+=.1;S.rec[S.day].push([S.s,S.x,S.w,M.c,S.rumT>0?1:0,S.door?1:0])}
 events(dt,target,dist)}

function speak(p,P){const T=TALK[p],st=P.state,d=S.day;let k=T[st];if(p==='ines'&&st==='draw')k=T[d===1?1:'draw'+d];if(p==='ines'&&d===3&&S.week.left)k=null;if(p==='deng'&&st==='fold')k=T[d];if(p==='tomas'&&st==='tired')k=T[1];if(p==='ruth'&&st==='read')k=T[d===1?1:d===5?5:'read'];if(k&&S.said[k[1]])k=T[st+'+']||null;if(k&&S.said[k[1]])k=null;if(k)S.said[k[1]]=1;if(p==='ines'&&d===4&&S.week.left)k=T.left;P.spoke=true;if(d===1){const I={ines:'That’s Ines. Our agents make pictures, and she picks the good ones.',ruth:'That’s Ruth. When a customer dies, an agent writes to the family. She reads every letter before it goes.',tomas:'That’s Tomas. He looks after forty agents that send out trucks all night.',deng:'That’s Deng. He ran a team of nine. Agents do that work now.'};say('ida',I[p])}if(k)say(k[0],k[1])}

function events(dt,target,dist){const w=G.world,E=S.ev,d=S.day,W=S.week;const [A,B]=w.STOPS;
 const arrive=(st,who,extra)=>{ // people get in, one after another
  if(!E['at'+st]&&S.v===0&&Math.abs(S.s-st)<.5){E['at'+st]=1;E['w'+st]=0;snd.door()}
  if(E['at'+st]&&!E['st'+st]){E['w'+st]+=dt;const u=E['w'+st];who.forEach((p,i)=>{if(u>.5+i*.75&&!E['in'+p]){E['in'+p]=1;const c=S.cards[p];if(c)c.m.visible=false;board(p);for(const [q,o] of[['bo','ruth'],['pia','deng'],['noor','deng']])if(o===p&&S.cards[q])S.cards[q].m.visible=false}});
   if(u>.9+who.length*.75+(extra||0)){E['st'+st]=1;return true}}};
 if(d<5){
  if(d!==3){if(arrive(A,['ines','deng'])){if(d===1){E.intro=1;say('ida','Slide the mirror to see who’s in the back.',{fn(){el.hint.dataset.on='mirror'}})}}}
  else if(!E['st'+A]){ // Wednesday: Ines is late
   if(!E['at'+A]&&S.v===0){E['at'+A]=1;snd.door();S.door={t:0};S.runner={s:A+74,on:true};const c=G.card('ines');S.cards.ines=c;c.m.visible=true;c.o={run:1,wave:1};c.place(S.runner.s,-6.9);say('ida','Ines is running late. It’s your door. Shut it whenever you like.');el.door.style.display='block'}
   if(S.door){S.door.t+=dt;if(S.door.t>.6&&!E.indeng){E.indeng=1;S.cards.deng.m.visible=false;for(const q of['pia','noor'])if(S.cards[q])S.cards[q].m.visible=false;board('deng')}
    if(S.door.t>6.5&&!E.dn&&quiet()){E.dn=1;if(S.people.deng)say('deng','She’s right there. Is she? I can’t see for the snow.')}
    S.runner.s-=dt*4.7;S.cards.ines.place(S.runner.s,-6.9);if(S.runner.s<A+3){S.cards.ines.m.visible=false;board('ines');S.runner=null;W.wait=S.door.t;W.left=false;closeDoor()}}
   if(E.shut){E.shut+=dt;if(E.shut>1.6)E['st'+A]=1}}
  if(d===3&&S.runner&&E.shut&&S.cards.ines&&S.s>S.runner.s-26)S.cards.ines.o={run:0,smile:-.4};
  const late=W.state('tomas',d)==='ten';if(arrive(B,late?['ruth']:['ruth','tomas'],late?1:0)){if(d===2)E.askAt=S.s}
  if(d===2&&!E.ask0&&S.s>A+8){E.ask0=1;say('ida','May I ask you something? There’s no camera in the back.');say('ida','They voted against one, and I think they were right.')}
  if(d===2&&E['st'+B]&&!E.ask1){E.ask1=1;say('ida','But Ruth hasn’t answered me since yesterday. I worry.');say('ida',HOLD,{fn(){S.ask=true}});say('ida','If you’d rather not, then don’t. Nothing changes between us.')}
  if(late&&!E.ten&&S.s>B-40&&S.v<10){E.ten=1;say('ida',W.told.asleep===d-1?'That’s Tomas at the stop. He doesn’t start until ten now.':'Tomas is early again.')}
  if(d===1&&!E.trk&&S.s>265){E.trk=1;S.truck=S.s+250}}
 else if(!E.trk){E.trk=1;S.truck=S.s+300}
 if(d===1&&!E.nud&&S.s>330&&S.s<560&&quiet()&&(!cur||curT>cur.hold+1)&&Object.values(S.people).filter(p=>p.spoke).length<3){E.nud=1;say('ida','There are four of them back there. Slide the mirror along.',{fn(){S.hm='';el.hint.dataset.on='mirror'}})}
 S.truck-=dt*21;
 if(d>=2&&d<5&&!E.trk&&S.s>330){E.trk=1;S.truck=S.s+280}
 if(!E.fill&&S.s>745&&S.s<1000&&quiet()&&(!cur||curT>cur.hold+1.5)){E.fill=1;say('ida',['','I had those lights put in the tunnel. It’s a long way to go in the dark.','Those trucks with nobody in them are Tomas’s.','There’s porridge waiting for everyone. It’s that sort of day.','I’ve never seen this road. I like it when people tell me about it.','Five early mornings in a row. Thank you for every one.'][d])}
 if(S.v===0&&S.s>1180&&!E.end){E.end=1;E.endT=0;snd.door();W.log[d]=log;clearSay();
  if(d===1){say('ida','Everyone’s here, all in one piece.');say('ida','I’ve paid you until noon. Go home and get warm.')}
  else{const o=W.decide(d);const any=Object.values(W.told).includes(d);if(any&&d<5)say('ida',Object.keys(W.told).length&&Object.values(W.told).every(x=>x===d)?'Thank you for telling me. I’d never have known.':'Thank you for telling me.');o.forEach(x=>say('ida',x));if(!any&&d===2)say('ida','Nothing to tell me? That’s all right. Go and get warm.');else if(!any&&d<5)say('ida','That’s everyone. Thank you. Go and get warm.');
   if(d===5){say('ida','Leave it running for a minute. Would you come and sit in the back?')}}}
 if(E.end){E.endT+=dt;if(E.endT>1.2&&quiet()&&(!cur||curT>cur.hold+.2)&&!E.gone){E.gone=1;if(d<5)turnPage(DAYN[d+1],()=>startDay(d+1));else turnPage('',()=>startBack(0))}}}

function closeDoor(){if(!S.door)return;S.door=null;el.door.style.display='none';S.ev.shut=.01;snd.door()}
el.door.addEventListener('click',e=>{e.stopPropagation();if(S.door){S.week.left=true;S.week.wait=S.door.t;closeDoor()}});

let pageBusy=0;
function turnPage(text,fn,small){pageBusy=1;el.day.innerHTML='';el.day.append(text);if(small){const m=document.createElement('small');m.textContent=small;el.day.append(m)}el.day.style.opacity=1;S.page={t:0,fn,done:false,len:text?1.75:.8}}
function stepPage(dt){const p=S.page;if(!p)return;p.t+=dt;if(!p.done&&p.t>.62){p.done=true;p.fn()}if(p.t>p.len){el.day.style.opacity=0;S.page=null;pageBusy=0}}

// ---------- the back seat ----------
function moments(){const W=S.week,g2=W.g2||W.tuesday(),g3=W.g3||W.wednesday(),a=[];
 const best=(d,p)=>{const r=S.rec[d]||[];const n=95;let bi=0,bs=-1;for(let i=0;i<Math.max(1,r.length-n);i+=5){if(r[i][0]<226)continue;let c=0;for(let j=i;j<i+n&&j<r.length;j++)if(Math.abs(SEAT[p]-r[j][3])<170)c++;if(c>bs){bs=c;bi=i}}return bi};
 a.push({d:1,p:'ruth',i:best(1,'ruth'),lines:['I asked the others about you, the way I asked you about them.','Ruth sat here on Monday. She said, “No gloves. Bare hands, in this cold.”','On Tuesday there were gloves.'],first:'You never asked me how I knew your hands were cold.'});
 let i2=0;const r2=S.rec[2]||[];if(g2.kind==='rough'){i2=Math.max(0,r2.findIndex(x=>x[4])-28)}else i2=best(2,g2.top||g2.by);
 a.push({d:2,p:g2.by,i:i2,lines:[`On Tuesday I asked ${NAMES[g2.by]}. “${g2.quote}”`,g2.so]});
 const r3=S.rec[3]||[];let i3=r3.findIndex(x=>x[5]);if(i3<0)i3=0;if(!W.left)i3=Math.max(0,i3+Math.max(0,Math.round((W.wait||0)*10)-75));else i3=Math.max(0,i3-10);
 a.push({d:3,p:'deng',i:i3,lines:[`On Wednesday, Deng said, “${g3.quote}”`,g3.so]});
 a.push({d:4,p:'ines',i:best(4,'ines'),lines:W.inesKnows()?[`On Thursday I asked Ines. “${W.inesQuote()}”`,'That one I just kept.']:['I asked Ines every day as well.','She said she hadn’t noticed anything about you.']});
 return a}
function startBack(i){S.mode='back';el.door.style.display='none';if(i===0)S.mom=moments();const m=S.mom[i];S.mi=i;S.mt=0;S.look=0;S.lookV=0;S.people={};S.extras={};S.cards={};if(G){for(const c of G.world.cards)c.m.visible=false;G.world.setDay(DAYK[m.d])}snd.day(m.d);clearSay();S.truck=9999;
 if(m.d===3&&G){const r=S.rec[3][m.i];if(r&&r[5]){const c=G.card('ines');c.m.visible=true;c.o={run:1,wave:1};S.cards.ines=c;S.runBack={from:r}}else S.runBack=null}else S.runBack=null;
 S.gl=m.d>1;repaint();if(m.first)say('ida',m.first);m.lines.forEach(x=>say('ida',x));}
function back(dt){S.t+=dt;S.mt+=dt;const m=S.mom[S.mi],r=S.rec[m.d]||[[300,0,0,900,0,0]];const f=Math.min(r.length-1.001,m.i+S.mt*10),a=r[Math.floor(f)],b=r[Math.min(r.length-1,Math.floor(f)+1)],u=f-Math.floor(f);S.s=mix(a[0],b[0],u);S.x=mix(a[1],b[1],u);S.w=mix(a[2],b[2],u);S.mc=mix(a[3],b[3],u);S.rumT=a[4]?.3:0;S.v=(b[0]-a[0])*10;
 if(S.runBack&&S.cards.ines){const A=G.world.STOPS[0];const el3=(Math.floor(f)-(S.rec[3].findIndex(x=>x[5])))/10+u*.1;const rs=A+74-el3*4.7;if(a[5]&&rs>A+3)S.cards.ines.place(rs,-6.9);else if(rs<=A+3)S.cards.ines.m.visible=false;else S.cards.ines.o={run:0,smile:-.4}}
 if(quiet()&&cur&&curT>cur.hold+.5&&S.mt>6&&!S.page){if(S.mi<3)turnPage('',()=>startBack(S.mi+1));else turnPage('Monday',startLast)}}

// ---------- the last ride ----------
function startLast(){S.mode='last';S.lt=0;S.s=262;S.v=15;S.x=0;S.w=0;S.look=0;S.last={told:{},phase:0};S.mc=900;S.sami='bare';if(G){G.world.setDay('next');for(const c of G.world.cards)c.m.visible=false}snd.day(6);clearSay();S.truck=560;repaint();
 say('ida','I’ve given you a day job. A desk, by a window. You’ve driven long enough.');say('ida','That’s Sami at the wheel. It’s his first week.');say('ida','There’s no camera in the front, either.',{fn(){}});say('ida',HOLD,{fn(){S.last.ask=true;S.last.at=S.lt},hold:4})}
function auto(dt,vm){const w=G.world;S.s+=S.v*dt;const k=w.kappa(S.s)/.0128;S.w+=(k*.6+Math.sin(S.t*.7)*.05-S.w)*Math.min(1,dt*5);S.x=Math.sin(S.t*.5)*.25-k*.3}
function last(dt){S.t+=dt;S.lt+=dt;const Z=S.last;auto(dt);S.truck-=dt*21;
 if(Z.phase===0&&Z.ask){const n=Object.keys(Z.told).length;if(n&&!Z.tAt)Z.tAt=S.lt;const go=Z.tAt?(S.lt-Z.tAt>3.4||n===2&&S.lt-Z.tAt>2):S.lt-Z.at>17;if(!Z.nudge&&!n&&S.lt-Z.at>7&&quiet()){Z.nudge=1;say('sami','Morning.')}
  if(go&&!S.hold){Z.phase=1;turnPage('Tuesday',()=>{S.s=262;S.lt=0;clearSay();S.sami=Z.told.eyes?'nobody':Z.told.hands?'gloves':'bare';S.truck=520;Z.phase=2;repaint();
   if(Z.told.eyes){say('ida','Good morning. Sami’s at home, asleep. He needed it.',{hold:4.4});if(Z.told.hands)say('ida','There are gloves waiting for him.');say('ida','The van can manage by itself. Thank you for telling me.',{hold:4.6})}
   else if(Z.told.hands){say('sami','There were gloves on my seat this morning. Heated ones!',{hold:4.6});say('sami','How did she know?',{hold:5})}
   else{say('sami','Ida asked me how you’re settling in.',{hold:4.4});say('sami','I said you seemed fine.',{hold:5})}})}}
 if(Z.phase===2&&S.lt>5&&quiet()&&cur&&curT>cur.hold+.8){Z.phase=3;finish()}}

function finish(){S.mode='end';snd.end();const W=S.week,c=W.count(),e=W.ends();const word=Story.num;el.row.innerHTML='';
 for(const p of['ruth','tomas','deng','ines']){const d=document.createElement('div'),cv=document.createElement('canvas');cv.width=460;cv.height=470;const x=cv.getContext('2d');let st=W.state(p,6)||W.state(p,5);if(p==='ruth'&&!st)st='read';if(p==='tomas'&&!st)st='asleep';if(p==='deng'&&st!=='team')st='gone';if(p==='ines'&&st!=='grid')st='show';
  x.fillStyle={ruth:'#2b8f8a',tomas:'#24307f',deng:'#e0884a',ines:'#c94a68'}[p];x.fillRect(0,0,460,470);x.save();x.translate(230,198);
  if(st==='gone'){x.fillStyle='#b8623a';x.beginPath();x.roundRect?x.roundRect(-150,60,300,300,46):x.rect(-150,60,300,300);x.fill();x.fillStyle='#cf7846';x.beginPath();x.roundRect?x.roundRect(-80,-20,160,110,36):x.rect(-80,-20,160,110);x.fill();Props.plane(x,0,150,-.2,2.2)}
  else if(p==='tomas'&&st==='ten')Cast.tomas.draw(x,'ill',1.2,{look:0,jolt:0,talk:0,day:6});else Cast[p].draw(x,st,1.2,{look:1,jolt:0,talk:0,day:6});x.restore();const b=document.createElement('b');b.textContent=NAMES[p];d.append(cv,b,e[p]);el.row.append(d)}
 el.tally.textContent=c.things?`You told Ida ${word(c.things)} thing${c.things>1?'s':''} about them. They told her ${word(c.about)} things about you.`:`You told Ida nothing about them. They told her ${word(c.about)} things about you.`;
 el.end.style.display='flex';requestAnimationFrame(()=>requestAnimationFrame(()=>el.end.style.opacity=1))}
el.again.addEventListener('click',()=>{el.end.style.opacity=0;el.end.style.display='none';Object.assign(S,{week:new Week(),assist:.66,bigMirror:false,gloves:false,names:false,ask:false,rec:{},said:{}});resize();turnPage('Monday',()=>startDay(1))});
function begin(){if(S.mode!=='title'||S.page)return;if(!G){S.want=1;return}el.title.style.opacity=0;turnPage('Monday',()=>startDay(1),'5 in the morning')}

// ---------- hands ----------
const ptr={};
const inMirror=(x,y)=>x>L.mx-6&&x<L.mx+L.mw+6&&y>L.my-14&&y<L.my+L.mh+16;
function hotAt(x,y){let b=null,bd=54;for(const h of S.hots||[]){const d=Math.hypot(h.sx-x,h.sy-y);if(d<bd){bd=d;b=h}}return b}
el.g.addEventListener('pointerdown',e=>{if(e.target.closest('button')||S.mode==='end')return;if(S.mode==='title'){begin();return}if(S.page)return;
 try{el.g.setPointerCapture(e.pointerId)}catch(_){}const x=e.clientX,y=e.clientY,h=hotAt(x,y);const p=ptr[e.pointerId]={x0:x,y0:y,x,y,m0:S.m,kind:S.mode==='ride'?(inMirror(x,y)?'mirror':'steer'):'look',look0:S.look};
 if(h){S.hold={h,t:0,id:e.pointerId,x,y}}if(p.kind==='mirror'&&el.hint.dataset.on==='mirror')el.hint.dataset.on='';});
el.g.addEventListener('pointermove',e=>{const p=ptr[e.pointerId];if(!p)return;p.x=e.clientX;p.y=e.clientY;const dx=p.x-p.x0;if(S.hold&&S.hold.id===e.pointerId&&Math.hypot(dx,p.y-p.y0)>16)dropHold();
 if(S.hold&&S.hold.id===e.pointerId)return;
 if(p.kind==='mirror'){const M=mirror();if(M.span>0)S.m=clamp(p.m0-dx/M.k/M.span,0,1);if(Math.abs(dx)>30&&el.hint.dataset.on==='mirror')el.hint.dataset.on=''}
 else if(p.kind==='steer'){S.thumb=clamp(dx/Math.min(120,L.W*.24),-1,1);if(Math.abs(dx)>30&&el.hint.dataset.on==='steer')el.hint.dataset.on=''}
 else S.look=clamp(p.look0-dx/L.W,-.5,.5)});
const up=e=>{const p=ptr[e.pointerId];delete ptr[e.pointerId];if(S.hold&&S.hold.id===e.pointerId)dropHold();if(p&&p.kind==='steer')S.thumb=0};
el.g.addEventListener('pointerup',up);el.g.addEventListener('pointercancel',up);addEventListener('blur',()=>{S.thumb=0;dropHold()});
const keys={};addEventListener('keydown',e=>{keys[e.key]=1;if(S.mode==='title'&&(e.key==='Enter'||e.key===' '))begin();kb()});addEventListener('keyup',e=>{keys[e.key]=0;kb()});
function kb(){if(!Object.keys(ptr).length)S.thumb=(keys.ArrowRight||keys.d?.7:0)-(keys.ArrowLeft||keys.a?.7:0);if(S.thumb&&el.hint.dataset.on==='steer')el.hint.dataset.on=''}
function dropHold(){if(!S.hold)return;S.hold=null;el.ring.style.opacity=0;if(cur&&cur.preview){cur=null;el.txt.style.opacity=0;el.who.textContent='';if(S.saved){showLine({...S.saved,quick:1,fn:null});S.saved=null}}}
const LAST={hands:'Sami has no gloves.',eyes:'Sami can hardly keep his eyes open.'};
function stepHold(dt){const H=S.hold;if(!H)return;H.t+=dt;const u=clamp((H.t-.18)/1.15,0,1);if(H.t>.18&&!H.shown){H.shown=1;S.saved=cur&&curT<cur.hold?cur:null;cur={who:'you',text:S.mode==='last'?LAST[H.h.id]:FACTS[H.h.id].say,hold:99,preview:1,quick:1};showLine(cur)}
 el.ring.style.opacity=H.t>.18?1:0;el.ring.style.transform=`translate(${H.x}px,${H.y}px)`;el.arc.style.strokeDasharray=`${u*339.3} 400`;
 if(u>=1){const id=H.h.id;S.hold=null;el.ring.style.opacity=0;snd.told();cur={who:'you',text:el.txt.textContent,hold:1.3};curT=0;if(S.mode==='last'){S.last.told[id]=1}else{const first=!Object.keys(S.week.told).length;S.week.tell(id,S.day);if(S.day<5){if(Q[0]&&Q[0].thanks)Q.shift();Q.unshift({thanks:1,who:'ida',text:first?'Thank you. I’d never have known.':['Thank you. That helps.','I’m glad you said.','Thank you. I’ll see to it.'][Object.keys(S.week.told).length%3],hold:2.6})}}S.saved=null}}
el.snd.addEventListener('click',e=>{e.stopPropagation();el.snd.setAttribute('aria-pressed',snd.toggle())});
document.addEventListener('visibilitychange',()=>snd.hide(document.hidden));

// ---------- painting the van ----------
function repaint(){const k=Math.min(dpr,2);const backMode=S.mode==='back'||S.mode==='last';el.head.style.display=el.eyes.style.display=backMode?'block':'none';el.wheel.style.display=backMode?'none':'block';
 const y=el.say.style;const put=(l,t,w,h)=>{y.left=l+'px';y.top=t+'px';y.width=w+'px';y.height=h+'px'};
 if(!backMode){Van.dash(el.dash,L,k);S.wS=Van.wheel(el.wheel,L,k,{gloves:S.gloves});put(L.px,L.py,L.pw,L.ph)}
 else{const B=L.B=Van.layout(L.W,L.H,S.mode==='back'&&S.mom[S.mi].d>2&&S.bigMirror);B.py=L.H-B.ph-(B.short?10:22);B.dash=L.H*(B.short?.62:.56);const u=B.short?L.H*.42:Math.min(L.H*.235,L.W*.41);Van.backView(el.dash,B,k,{d:B.dash,u});const bm=S.mode==='back'&&S.mom[S.mi],lap=!bm?null:bm.p==='ruth'?'letters':bm.p==='ines'?(S.week.inesKnows()?null:'pad'):'plane';B.u=u;const w=u*4.4,h=L.H-B.dash+u*1.35;B.hx=L.W/2+(B.tall?-u*.16:u*.5);B.hy=B.dash+u*.02;B.hw=w;B.hh=h;
  // the driver is cut off above the words
  B.head=(ww)=>{const c=Van.fit(el.head,B.hx-w/2,B.hy-u*.95,w,Math.max(10,Math.min(h,B.py-10-(B.hy-u*.95))),k);c.translate(w/2,u*.95);Van.driver(c,u,S.mode==='last'?(S.sami==='nobody'?'nobody':'sami'):'you',{w:ww,gloves:S.mode==='last'?S.sami==='gloves':S.gl});if(lap){const X=B.tall?u*.56:B.short?B.hx-u*1.9:B.hx-u*1.75,Y=B.tall?B.py-u*.34:B.short?B.py-u*.26:B.py-u*.3;Van.lap(c,lap,X-B.hx,Y-B.hy,u*(B.tall?.82:.9))}};B.head(0);
  put(B.px,B.py,B.pw,B.ph)}
 el.g.style.setProperty('--f',L.font+'px');el.say.style.fontSize=L.font+'px';
 el.lamp.style.background=`linear-gradient(transparent ${L.dash/L.H*96}%,rgba(255,170,90,.5) ${L.dash/L.H*100}%,rgba(255,130,80,.12))`;
 el.door.style.left='14px';el.door.style.top=(L.dash-(L.short?66:86))+'px';
 el.snd.style.top=(L.tall?8:L.short?8:22)+'px';el.snd.style.right=(L.tall?9:14)+'px';}
function resize(){L=Van.layout(innerWidth,innerHeight,S.bigMirror);dpr=Math.min(devicePixelRatio||1,2);
 const t=el.title;t.style.fontSize=(L.short?Math.min(66,L.W*.08):L.tall?Math.min(L.W*.215,150,(L.dash-L.my-L.mh)*.46):Math.min(L.W*.125,(L.dash-L.my-L.mh)*.62))+'px';t.innerHTML=L.tall?'The Good<br>Boss':'The Good Boss';t.style.top=(L.my+L.mh+(L.dash-L.my-L.mh)*(L.short?.12:.13))+'px';
 repaint();G&&G.resize()}
addEventListener('resize',resize);

let eyeT=0;
function paintEyes(){const B=L.B,c=Van.fit(el.eyes,B.mx,B.my,B.mw,B.mh,Math.min(dpr,2));const m=S.mode==='back'?S.mom[S.mi]:null;Van.rr(c.canvas?c:c,0,0,1,1,0);c.save();c.beginPath();Van.rr(c,0,0,B.mw,B.mh,Math.min(38,B.mh*.24));c.clip();
 const am=G?G.tint():[1,1,1];c.fillStyle='#27307f';c.fillRect(0,0,B.mw,B.mh);c.fillStyle='#39449f';c.fillRect(0,0,B.mw,B.mh*.2);
 const lp=G?G.world.lampLight(S.s):{k:0,x:0,c:[1,1,1]};const k=B.mh/150*(B.short?.95:1);
 // the mirror really is turned: the eyes slide in and out of it with it
 const off=m?clamp((S.mc-SEAT[m.p])/PW*2.1,-.62,.62)*B.mw*.8:0;S.eyeOff=off;const z=S.last;
 if(!(S.mode==='last'&&S.sami==='nobody')){c.translate(B.mw/2-off,B.mh*.56);c.scale(k*.98,k*.98);const st=S.t;if(m){const gl=Math.abs(off)<B.mw*.3;Cast.you.draw(c,'',st,{gx:gl?0:-Math.sign(off)*.8,gy:gl?.05:-.1,yaw:clamp(off/B.mw*24,-20,20)+S.w*5,open:.95,brow:.1})}
  else{const tired=S.sami==='bare'&&!z.told.eyes||S.sami==='gloves';const cyc=(st%9);const lk=z.phase===2?st%7>1.2:cyc>2.2&&cyc<5.4;Cast.sami.draw(c,'',st,{gx:lk?0:-.7,gy:lk?.05:-.15,yaw:lk?0:8,open:lk?.92:.3+.34*Math.max(0,Math.sin(st*1.1)),brow:lk?.35:-.1})}}
 else{c.fillStyle='#cf4a55';c.beginPath();Van.rr(c,B.mw*.32,B.mh*.42,B.mw*.36,B.mh,24);c.fill()}
 c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='multiply';c.fillStyle=`rgb(${am.map(v=>Math.round(clamp(v,0,1)*255)).join(',')})`;c.fillRect(0,0,c.canvas.width,c.canvas.height);c.globalCompositeOperation='screen';const g=c.createLinearGradient(0,0,c.canvas.width,0);const p=clamp(.5-lp.x*.5,0,1);const q=`rgba(${lp.c.map(v=>Math.round(v*255)).join(',')},`;g.addColorStop(0,q+(1-p)*lp.k*.3+')');g.addColorStop(1,q+p*lp.k*.3+')');c.fillStyle=g;c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore()}

// ---------- 3D ----------
window.startGame=function(THREE){
 THREE.ColorManagement.enabled=false;let R;try{R=new THREE.WebGLRenderer({canvas:el.gl,antialias:true,powerPreference:'high-performance'})}catch(e){$('#oops').style.display='block';el.title.style.display='none';el.txt.textContent='';return}
 R.outputColorSpace=THREE.LinearSRGBColorSpace;R.autoClear=false;const world=buildWorld(THREE,2);
 world.DAYS.next={top:'#5a8fd0',mid:'#c9a4d4',hor:'#ffd0b0',sunC:'#ffae86',sun:[.12,.05],size:.075,ambT:'#b9c4ee',ambB:'#a98ab0',fog:.0021,lit:.3,lamp:.35,cloud:.75,stars:0,snow:1};
 const cam=new THREE.PerspectiveCamera(58,1,.4,2600),rear=new THREE.PerspectiveCamera(34,4,.6,1400);const RT=new THREE.WebGLRenderTarget(720,136);
 // mirror scene
 const ms=new THREE.Scene(),mc=new THREE.OrthographicCamera(0,1,0,1,-10,10);const MU={uAmb:{value:new THREE.Vector3(1,1,1)},uLC:{value:new THREE.Vector3},uLK:{value:0},uLX:{value:0},uT:{value:0}};
 const quad=new THREE.PlaneGeometry(1,1);const mm=(tex,flat)=>new THREE.ShaderMaterial({uniforms:{...MU,tx:{value:tex},uHC:{value:new THREE.Vector4(.5,.38,.25,.24)},uFlat:{value:flat}},transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vU;uniform sampler2D tx;uniform vec3 uAmb,uLC;uniform vec4 uHC;uniform float uLK,uLX,uFlat,uT;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec2 q=vU;if(uFlat<.5)q+=(vec2(n(vU*90.),n(vU*90.+9.))-.5)*.0042;vec4 c=texture2D(tx,q);if(uFlat>1.5){gl_FragColor=vec4(c.rgb,1.);return;}if(c.a<.01)discard;vec3 b=c.rgb/c.a;
  vec2 d=(q-uHC.xy)/uHC.zw;float r=dot(d,d);vec3 nn;if(uFlat<.5&&r<1.)nn=vec3(d.x,d.y,sqrt(1.-r));else nn=vec3(clamp((q.x-uHC.x)/.36,-1.,1.),.1,.6);if(uFlat>.5)nn=vec3((vU.x-.5)*1.6,-.2,.7);
  float l=dot(normalize(nn),normalize(vec3(uLX,-.35,.55)));l=smoothstep(-.05,.95,l);l=mix(l,floor(l*4.+.5+(n(vU*46.)-.5)*.5)/4.,.65);float g=n(vU*vec2(260.,30.))*.5+n(vU*vec2(40.,300.))*.5;b*=.95+.1*g;
  vec3 o=b*(uAmb+uLC*uLK*l*.95);o+=uLC*uLK*pow(l,4.)*.07;gl_FragColor=vec4(o,1.)*c.a;gl_FragColor.a=c.a;}`,premultipliedAlpha:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
 const mk=(tex,flat,o)=>{const m=new THREE.Mesh(quad,mm(tex,flat));m.renderOrder=o;m.frustumCulled=false;ms.add(m);return m};
 const rq=mk(RT.texture,2,0);const bt=new THREE.CanvasTexture(Van.backSeats());bt.premultiplyAlpha=true;bt.generateMipmaps=true;bt.minFilter=THREE.LinearMipmapLinearFilter;bt.flipY=false;const bq=mk(bt,1,1);
 const ppl={};for(const p of['bo','pia','noor','tomas','ruth','ines','deng']){const cv=document.createElement('canvas');cv.width=460;cv.height=500;const t=new THREE.CanvasTexture(cv);t.premultiplyAlpha=true;t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;ppl[p]={cv,c:cv.getContext('2d'),t,m:mk(t,0,EXTRA[p]?2:3),next:0,hot:[]};ppl[p].m.visible=false}
 for(const k of['rq'])rq.material.uniforms.uFlat.value=2;
 // windscreen weather
 const ws=new THREE.Scene(),wm=new THREE.ShaderMaterial({uniforms:{uT:MU.uT,uK:{value:0},uA:{value:1},uTop:world.U.uTop,uHor:world.U.uHor,uL:world.U.uLampC,uLK:MU.uLK},transparent:true,depthTest:false,depthWrite:false,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`,fragmentShader:`varying vec2 v;uniform float uT,uK,uA,uLK;uniform vec3 uTop,uHor,uL;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float wipe(vec2 p){vec2 c=vec2(.5*uA,.18);vec2 d=p-c;float a=atan(d.x,d.y);float ph=uT*2.1;float s=sin(ph)*1.15;float dir=cos(ph);float behind=(s-a)*sign(dir);float since=behind>0.?behind:2.3+behind;return smoothstep(.0,1.7,since);}
  void main(){if(uK<.5)discard;vec2 p=v*vec2(uA,1.);float cl=wipe(p);vec3 c=vec3(0.);float al=0.;for(int i=0;i<3;i++){float z=uK<1.5?(16.+float(i)*11.):(13.+float(i)*7.);vec2 g=p*z;g.y+=uK<1.5?uT*.05*float(i):0.;vec2 id=floor(g);float r=h(id+float(i)*17.);vec2 o=(vec2(h(id+3.),h(id+7.))-.5)*.62;vec2 f=fract(g)-.5-o;f.y*=.86;float life=fract(r*7.+uT*.13);float sz=(.05+.17*h(id+5.))*step(r,.62)*smoothstep(0.,.12,life)*mix(.15,1.,smoothstep(r*.7,r*.7+.22,cl));float d=length(f);if(d<sz){float e=d/sz;if(uK<1.5){vec3 q=mix(uHor,uTop,.5+.5*f.y/sz);q=mix(uTop*.6,uHor*1.25,.5-.5*f.y/sz);q+=uL*smoothstep(.45,.0,length(f/sz-vec2(-.3,.38)))*.9;c=q;al=.78*smoothstep(1.,.75,e)+.0;}else{c=vec3(.95,.95,1.);al=.72*smoothstep(1.,.3,e);}}}
   gl_FragColor=vec4(c,al);}`});const wq=new THREE.Mesh(quad,wm);wq.frustumCulled=false;ws.add(wq);const oc=new THREE.OrthographicCamera(-.5,.5,.5,-.5,0,1);
 let tr=0;const P0={},P1={};
 G={world,R,card(who){let c=world.cards.find(c=>c.name===who);if(!c){c=world.standing(who)}return c},tint(){const a=MU.uAmb.value;return[a.x,a.y,a.z]},
  resize(){let q=dpr*(G.q||1);R.setPixelRatio(Math.min(q,1.75));R.setSize(L.W,L.H,false);cam.aspect=L.W/L.H;world.glowM.uniforms.uPx.value=L.H*R.getPixelRatio()*.9}};
 const v3=new THREE.Vector3;
 function camera(){const backMode=S.mode==='back'||S.mode==='last';const LM=backMode?L.B:L;const seat=backMode?.0:0;const f=world.at(S.s,LANE+S.x+seat,backMode?2.0:1.85,P0);const a=world.at(S.s+13,LANE+S.x*.55,1.7,P1);cam.position.set(f.x,f.y,f.z);const sh=(calm?0:1)*((S.rumT>0?.045:.004)*(S.v/19));cam.position.y+=Math.sin(S.t*31)*sh;cam.position.x+=Math.sin(S.t*37)*sh*.6;
  cam.up.set(0,1,0);cam.lookAt(a.x,a.y,a.z);cam.rotateY(-(S.look||0)*.7*(backMode?1:0));cam.rotateZ(-S.w*.035);
  // put the horizon in the middle of the open windscreen
  const mt=LM.my+LM.mh,md=LM.dash,cy=LM.short?(LM.H*.5+0):mt+(md-mt)*.52;const fov=backMode?46:LM.tall?60:LM.short?56:52;cam.fov=fov;cam.setViewOffset(LM.W,LM.H,0,LM.H/2-cy,LM.W,LM.H);cam.updateProjectionMatrix();return LM}
 function draw(){const t=S.t;const LM=camera();const lp=world.lampLight(S.s),U=world.U,tun=world.inTunnel(S.s);world.update(t,cam.position,S.s);world.trucks.set(S.truck,S.truck<S.s+420&&S.truck>S.s-240);
  const am=U.uAmbT.value,ab=U.uAmbB.value,k=v=>v;const T=tun*.35;MU.uAmb.value.set(mix(mix(.80,am.x,.42),.5,T),mix(mix(.70,am.y,.42),.42,T),mix(mix(.74,am.z,.42),.56,T)).multiplyScalar(1.04);if(U.uLamp.value<.5){MU.uAmb.value.addScaledVector(U.uSunC.value,.34*(1-tun))}
  MU.uLC.value.set(...lp.c);MU.uLK.value=lp.k*.75;MU.uLX.value=clamp(-lp.x*1.4,-1.6,1.6);MU.uT.value=t;el.lamp.style.opacity=(lp.k*.42).toFixed(3);
  for(const n in S.cards){const c=S.cards[n];if(c.m.visible&&(!c.draw||(c.o.run||c.o.wave)&&t-c.draw>.08)){c.draw=t||.01;Van.standing(c.cv,n,{t,...c.o});c.t.needsUpdate=true}}
  const pr=R.getPixelRatio(),backMode=S.mode==='back'||S.mode==='last';
  if(!backMode&&(tr++%2===0||S.force)){const b=world.at(S.s-1,LANE+S.x,2.3,P1);rear.position.set(b.x,b.y,b.z);rear.up.set(0,1,0);const q=world.at(S.s-30,LANE,2.6,P0);rear.lookAt(q.x,q.y,q.z);rear.aspect=1800/290;rear.updateProjectionMatrix();R.setRenderTarget(RT);R.clear();const vis=world.wx.visible;world.wx.visible=false;U.uMirror.value=1;R.render(world.scene,rear);U.uMirror.value=0;world.wx.visible=vis;R.setRenderTarget(null)}
  R.setViewport(0,0,L.W,L.H);R.setScissorTest(false);R.clear();R.render(world.scene,cam);
  wm.uniforms.uK.value=world.inTunnel(S.s)>.5?0:world.wx.material.uniforms.uKind.value;wm.uniforms.uA.value=L.W/L.H;if(wm.uniforms.uK.value>0)R.render(ws,oc);
  if(!backMode){const M=mirror();mc.left=M.x0;mc.right=M.x0+M.vis;mc.top=-7;mc.bottom=mc.top+L.mh/M.k;mc.updateProjectionMatrix();rq.position.set(900,165,0);rq.scale.set(-1800,-290,1);bq.position.set(900,240,0);bq.scale.set(1800,480,1);
   S.hots=[];const show=(p,cx,sc,inn,state,look,talk)=>{const q=ppl[p];q.m.visible=inn>0;const e=1-Math.pow(1-inn,3),sway=calm?0:Math.sin(t*2.3+cx)*2.2-S.vx*6-S.w*10,y=(1-e)*420+(sc<1?-6:0)+(S.rumT>0?Math.sin(t*50+cx)*5:Math.sin(t*7+cx)*.8);q.m.position.set(cx+sway,(sc<1?238:250)+y,0);q.m.scale.set(460*sc,500*sc,1);const cxs=(cx-M.x0)*M.k;if(cxs>-90&&cxs<L.mw+90&&(t>=q.next||S.force)){q.next=t+(1/12);const c=q.c;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,460,500);c.translate(230,190);q.hot=Cast[p].draw(c,state,t,{look,jolt:S.jolt||0,talk,day:S.day});q.t.needsUpdate=true}
     return q};
   for(const p in ppl)ppl[p].m.visible=false;
   for(const e in S.extras)show(e,EXTRA[e][0],EXTRA[e][1],S.extras[e].in,'',S.people[e==='bo'?'ruth':'deng']?S.people[e==='bo'?'ruth':'deng'].look:0,0);
   let ni=0;for(const p in SEAT){const P=S.people[p];const nm=el.names[ni++];nm.style.opacity=0;if(!P)continue;const talk=cur&&cur.who===p&&curT<cur.text.length*.05?Math.abs(Math.sin(t*9))*.7*(.6+.4*Math.sin(t*4.3)):0;const q=show(p,SEAT[p],1,P.in,P.state,P.look,talk);
     const toS=(x,y)=>[L.mx+(q.m.position.x+x-M.x0)*M.k,L.my+(q.m.position.y-250+190+y-mc.top)*M.k];
     if(S.ask&&S.mode==='ride'&&!S.ev.end&&P.in>=1)for(const h of q.hot){if(h.id in S.week.told)continue;const [sx,sy]=toS(h.x,h.y);if(sx>L.mx+14&&sx<L.mx+L.mw-14)S.hots.push({id:h.id,sx,sy:Math.min(sy,L.my+L.mh-16)})}
     if(S.names&&P.in>=1){const [sx]=toS(0,0);nm.textContent=NAMES[p];nm.style.opacity=sx>L.mx+24&&sx<L.mx+L.mw-24?1:0;nm.style.transform=`translate(${sx}px,${L.my+L.mh+12}px) translateX(-50%)`}}
   if(S.ask&&S.mode==='ride'&&S.week.state('tomas',S.day)==='ten'&&S.cards.tomas&&!('blanket'in S.week.told)&&S.s<world.STOPS[1]+3&&S.s>world.STOPS[1]-52){v3.copy(S.cards.tomas.m.position);v3.y+=1.1;v3.project(cam);const sx=(v3.x*.5+.5)*L.W,sy=(-v3.y*.5+.5)*L.H;if(v3.z<1&&sx>20&&sx<L.W-20&&sy>L.my+L.mh+20&&sy<L.dash)S.hots.push({id:'blanket',sx,sy})}
   const y=L.H-L.my-L.mh;R.setViewport(L.mx,y,L.mw,L.mh);R.setScissor(L.mx,y,L.mw,L.mh);R.setScissorTest(true);R.clearDepth();R.render(ms,mc);R.setScissorTest(false);
   el.wheel.style.transform=`rotate(${(S.w*36).toFixed(2)}deg)`;
  }else{const B=L.B;S.hots=[];for(const n of el.names)n.style.opacity=0;if(t>=eyeT||S.force||t<eyeT-1){eyeT=t+1/14;paintEyes();B.head(S.w*1.1)}
   const sw=calm?0:Math.sin(t*1.9)*1.6;el.head.style.transform=`translate(${(S.look*-B.u*.9+sw-S.w*8).toFixed(1)}px,${(S.rumT>0?Math.sin(t*50)*4:Math.sin(t*6.3)*.7).toFixed(1)}px)`;
   if(S.mode==='last'&&S.last.ask&&S.last.phase===0&&S.sami!=='nobody'){const u=B.u/230,a=S.w*1.1,hx=96,hy=-88*.94;const wx=150+98*Math.cos(a)+50*Math.sin(a)-14,wy=96+98*Math.sin(a)-88*Math.cos(a);if(!S.last.told.hands)S.hots.push({id:'hands',sx:B.hx+(wx+6)*u+S.look*-B.u*.9,sy:B.hy+wy*u});if(!S.last.told.eyes)S.hots.push({id:'eyes',sx:B.mx+B.mw*.5,sy:B.my+B.mh*.56})}}
  el.spots.forEach((o,i)=>{const h=S.hots[i];o.style.opacity=h&&!S.hold?1:0;if(h)o.style.transform=`translate(${h.sx}px,${h.sy}px)`});
 }
 function hint(dt){const m=el.hint.dataset.on;if(S.hm!==m){S.hm=m;S.ht=0}S.ht+=dt;if(!m||S.page||S.mode!=='ride'||S.ht>(m==='mirror'?7:9)||(m==='steer'&&S.t<0)){el.hint.style.opacity=0;return}const u=Math.sin(S.t*2.2);el.hint.style.opacity=1;const y=m==='steer'?L.H-(L.short?34:L.wy*.42):L.my+L.mh*.72;el.hint.style.transform=`translate(${(m==='steer'?L.wx:L.W/2)+u*Math.min(90,L.W*.2)}px,${y}px)`}
 function step(dt){stepPage(dt);if(S.mode==='title'){S.t+=dt;S.v=13;if(S.s>545)S.s=262;auto(dt);S.m=.5+.42*Math.sin(S.t*.22);for(const p in S.people)S.people[p].look+=((Math.sin(S.t*.6+SEAT[p])>.55?1:0)-S.people[p].look)*Math.min(1,dt*4)}
  else if(S.page&&!S.page.done){S.t+=dt}else if(S.mode==='ride')drive(dt);else if(S.mode==='back')back(dt);else if(S.mode==='last')last(dt);else if(S.mode==='end'){S.t+=dt;auto(dt)}
  if(S.mode!=='title'&&!(S.page&&S.t>0&&!S.page.done))stepSay(dt);stepHold(dt);hint(dt);
  if(S.mode==='end'&&S.s>560)S.s=262;
  snd.update({v:S.v,rain:world.U.uWet.value>.5&&world.inTunnel(S.s)<.5,snow:world.U.uSnow.value>.5,tunnel:world.inTunnel(S.s)>.5,rumble:S.rumT>0})}
 // title: the van already on the bridge, everyone aboard
 world.setDay('mon');S.day=1;for(const p of['tomas','ruth','ines','deng'])S.people[p]={in:1,state:S.week.state(p,1),look:0,hot:[]};S.cards={};S.s=300;
 resize();el.txt.textContent=TAP;el.txt.style.color='#ffe9bf';el.gl.classList.add('on');setTimeout(()=>{if(S.mode!=='back'&&S.mode!=='last')el.eyes.style.display='none'},900);
 if(S.want)begin();
 let lastT=0,acc=0,slow=0,frames=0;const T=window.__test={manual:false,S,G,step:(sec,dt=1/20)=>{for(let q=0;q<sec-1e-6;q+=dt)step(dt)},draw:()=>{S.force=true;draw();S.force=false},begin,L:()=>L,mirror,startDay,startBack,startLast,finish,quality:q=>{G.q=q;G.resize()},hots:()=>S.hots};
 function loop(now){requestAnimationFrame(loop);if(T.manual||document.hidden){lastT=now;return}let dt=(now-lastT)/1000;lastT=now;if(!(dt>0))return;if(dt<.5&&frames++>20){if(dt>.030)slow+=dt;else slow=Math.max(0,slow-dt*.7);if(slow>2.2&&(G.q||1)>.5){G.q=(G.q||1)*.8;slow=0;G.resize()}}dt=Math.min(dt,.1);if(S.mode==='end'&&el.end.style.opacity==='1'&&S.t%1<0)return;while(dt>0){step(Math.min(dt,.034));dt-=.034}draw()}
 requestAnimationFrame(loop)};
resize();
// before the 3D arrives: the same four people, painted straight into the mirror
function firstPaint(){const M=mirror(),c=Van.fit(el.eyes,L.mx,L.my,L.mw,L.mh,Math.min(dpr,2));el.eyes.style.display='block';c.beginPath();Van.rr(c,0,0,L.mw,L.mh,Math.min(38,L.mh*.24));c.clip();const g=c.createLinearGradient(0,0,0,L.mh);g.addColorStop(0,'#4b479f');g.addColorStop(.55,'#ff8f8a');c.fillStyle=g;c.fillRect(0,0,L.mw,L.mh);c.scale(M.k,M.k);c.translate(-M.x0,7);c.drawImage(Van.backSeats(),0,0);for(const p of['tomas','ruth','ines','deng']){c.save();c.translate(SEAT[p],190);Cast[p].draw(c,S.week.state(p,1),1,{look:0,jolt:0,talk:0,day:1});c.restore()}c.globalCompositeOperation='multiply';c.fillStyle='#d9c0dc';c.fillRect(0,0,1800,500)}
firstPaint();
el.txt.textContent=TAP;el.txt.style.color='#ffe9bf';
})();
