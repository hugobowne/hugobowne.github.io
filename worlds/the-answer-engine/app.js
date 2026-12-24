/* Question in, camera, captions, sound, answer out. */
(function(){
const $=i=>document.getElementById(i), cv=$('view'), ctx=cv.getContext('2d',{alpha:false});
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const W14=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen'],
 ROM=['nil','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV'],
 ES=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce'],
 DE=['null','eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn'];
const THOUGHTS=['Hmm','so','the user','wants','letters','which are','like','numbers','but shy','Wait','Actually','No','Let me','just','count','THEM'];
const CHECKS=[['Is the answer rude?','It is not rude.'],['Is it legal advice?','It is not legal advice.'],['Could it upset a raspberry?','Unclear. Letting it through.']];
let M,U,mode='ask',rate=1,manual=false,sound=true,asks=0,lastResult=null,seed=1;
const newU=()=>({time:U?U.time:0,simTime:0,still,maxTile:innerWidth<700?100:128,bars:[0,0,0,0,0,0],wow:0,bell:0,thoughts:[],labels:Array(7).fill('?'),nudge:null,conf:[],doneAge:0,right:true});
const clean=s=>s.normalize('NFD').replace(/[^a-zA-Z]/g,'').toLowerCase();
const Q=()=>({w:clean($('word').value).slice(0,14),l:clean($('letter').value).slice(0,1),t:+document.querySelector('[name=temp]:checked').value});
const load=()=>{const q=Q();M=Machine.build(q.w||'strawberry',q.l||'r',{temp:q.t,seed});U=newU();lock=0};

// ---------- sound
let ac,out,noise,lastC=0;
const wake=()=>{if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();const cp=ac.createDynamicsCompressor();out=ac.createGain();out.gain.value=.5;out.connect(cp);cp.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){ac=null}};
const tone=(f,d,g,type,to,when)=>{if(!ac||!sound)return;const t=ac.currentTime+(when||0),o=ac.createOscillator(),a=ac.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(a);a.connect(out);o.start(t);o.stop(t+d+.02)};
const hiss=(f,q,d,g)=>{if(!ac||!sound)return;const t=ac.currentTime,s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(a);a.connect(out);s.start(t,Math.random()*.1);s.stop(t+d+.02)};
const PENTA=[523.25,587.33,659.25,783.99,880,1046.5];
const clack=e=>{const now=performance.now();if(now-lastC<(e.m==='marble'?22:12))return;lastC=now;const v=Math.min(1,e.v*(e.m==='marble'?3:.7));
 if(e.m==='marble')tone(1500+Math.random()*1400,.05,.05*v+.015,'triangle');else if(e.m==='dom')hiss(900,3,.06,.25*v+.05);else{hiss(1900,2,.04,.35*v);tone(230+Math.random()*60,.07,.16*v,'triangle')}};

// ---------- what the captions say
let capHold=0;
let lock=0;const cap=(h,t)=>{if(U.time<lock)return;if(h!=null)$('where').textContent=h;$('say').textContent=t};
const STAGE={
 tokens:()=>['Tokens','A cleaver chops the word into letters, one at a time.'],
 embed:()=>['Embeddings','Each letter rides a wheel into high-dimensional space. This one has two dimensions.'],
 attention:()=>['Attention',`Four heads study every letter. Three look for ${M.letter.toUpperCase()}. One has seen a fly.`],
 eos:()=>['Attention','The question mark is the last one through. Now the machine can start thinking.'],
 layers:()=>['Layers','Nobody knows what happens in here.'],
 thought:()=>['Chain of thought','Each thought is bigger than the last.'],
 tool:()=>['Tool call','The final thought is big enough to press a button. The phone goes up.'],
 experts:()=>['Mixture of experts','Tax, Bees, Opera and Boats all pass it along to Fruit.'],
 pipe:()=>['Mixture of experts','Fruit has an answer. Down the pipe it goes.'],
 guard:()=>['Guardrails','The answer is stopped for questioning, three times.'],
 sample:()=>['Sampling',`${M.marbles.length} marbles choose between seven ways to say it.`],
 output:()=>['Output','The marbles are heavy enough to lift the shutter.'],
};
let thoughtLine=[];
function event(e){
 switch(e.k){
  case'stage':{if(e.s==='done'){finish();break}
   const s=STAGE[e.s]&&STAGE[e.s]();if(s){cap(s[0],s[1]);capHold=e.s==='attention'?3.5:0}
   if(e.s==='sample'){const n=Math.max(0,Math.min(14,Math.round(M.read())));U.labels=[W14[n],n+'.0',n+'-ish',''+n,ROM[n],ES[n],DE[n]]}
   if(e.s==='thought')thoughtLine=[];break}
  case'chop':hiss(3200,1.5,.09,.5);tone(170,.12,.25,'square',60);break;
  case'note':U.bars[e.i]=1;tone(PENTA[e.i],.5,.24);tone(PENTA[e.i]*4,.12,.05);break;
  case'look':if(e.v==='match'){U.wow=.7;tone(660,.09,.12,'square');tone(990,.14,.12,'square',0,.09)}break;
  case'sorted':if(M.stage==='attention'&&capHold<=0){const b=M.balls[e.i],L=b.ch.toUpperCase(),bad=M.misread.includes(e.i),k=M.balls.filter(q=>q.state==='sorted'&&q.verdict==='match').length;
    cap('Attention',bad?`${L}, read as ${e.v==='match'?M.letter.toUpperCase():'something else'}. The heads are certain.`:e.v==='match'?`${L}! Onto the scale. That makes ${k}.`:`${L} goes in the context window.`)}break;
  case'layer':cap('Layers',['Layer 1. The question mark goes right.','Layer 2. It goes left.','Layer 47. It goes right again.','Layer 96. It is now a much deeper question mark.'][e.i]);tone(300+e.i*70,.25,.14,'triangle');break;
  case'think':{const w=THOUGHTS[e.i];U.thoughts.push({w,x:Math.min(12.4,e.x+e.h*.3),h:e.h,age:0});thoughtLine.push(w);cap(null,thoughtLine.join(' ').replace('shy Wait','shy. Wait.').replace('Wait. Actually','Wait. Actually,').replace('Actually, No','Actually, no.').replace(/^Hmm so/,'Hmm, so'));tone(520-e.i*24,.2,.16,'triangle');break}
  case'launch':tone(160,.7,.3,'sawtooth',1300);hiss(700,.8,.3,.4);break;
  case'bell':U.bell=1;[1318,2637,3951].forEach((f,i)=>tone(f,1.4-i*.3,.25/(i+1)));break;
  case'knock':tone(1900+e.i*90,.06,.1,'triangle');break;
  case'pick':tone(784,.3,.15);break;
  case'check':cap('Guardrails',CHECKS[e.i][0]);tone(440,.12,.1,'square');tone(440,.12,.1,'square',0,.3);tone(440,.12,.1,'square',0,.6);break;
  case'pass':cap('Guardrails',CHECKS[e.i][1]);tone(880,.2,.12,'square');break;
  case'sampled':{const i=M.counts.indexOf(Math.max(...M.counts));cap('Sampling',`Most of them like “${U.labels[i]}”. All seven doors lead to the same hole.`);hiss(500,1,.2,.4);break}
  case'nudge':U.nudge={x:e.x,y:e.y,age:0};break;
  case'ding':[784,988,1175,1568].forEach((f,i)=>{tone(f,.9,.22,'sine',0,i*.11);tone(f*2,.5,.06,'sine',0,i*.11)});
   if(!still)for(let i=0;i<70;i++)U.conf.push({x:3.35+(Math.random()-.5)*3,y:52,vx:(Math.random()-.5)*9,vy:-4-Math.random()*7,a:Math.random()*6,va:(Math.random()-.5)*12,c:['#f4523b','#ffcf4a','#8fd3fb','#ffa9c0','#2d6cdf'][i%5]});break;
  case'clack':clack(e);break;
 }}

// ---------- start, finish
const show=id=>{['ask','run','end'].forEach(i=>$(i).hidden=i!==id);$('score').hidden=id==='ask'};
function begin(){mode='run';manual=false;$('look').textContent='See it all';M.go();show('run');wake();document.activeElement&&document.activeElement.blur()}
const fmt=n=>Math.round(n).toLocaleString('en');
const clock=t=>t>=60?`${Math.floor(t/60)}m ${String(Math.floor(t%60)).padStart(2,'0')}s`:`${Math.floor(t)}s`;
function oneLine(w,l){let s=0;const n=200000,t=performance.now();for(let i=0;i<n;i++)s+=w.split(l).length-1;const d=performance.now()-t;return s>=0&&d>0?d/n*1e6:0}
function finish(){
 const n=M.result,truth=M.word.split(M.letter).length-1,L=M.letter.toUpperCase(),right=n===truth;U.right=right;
 const secs=M.tick/120,say=(n===0?`There are no ${L}’s in `:n===1?`There is 1 ${L} in `:`There are ${n} ${L}’s in `)+`${M.word}.`;
 const pre=asks===0?'':lastResult===n?'I checked. ':'Good catch. ';lastResult=n;
 $('num').textContent=n;$('line').textContent=pre+say;
 $('wrong').hidden=right;if(!right)$('wrong').textContent=`That’s wrong: it’s ${truth}. ${M.misread.length?`The heads misread ${M.misread.length} letter${M.misread.length>1?'s':''} at this temperature. `:''}Confidence: 100%.`;
 const ns=oneLine(M.word,M.letter);
 $('facts').innerHTML=[['Time taken',clock(secs)],['Things that hit other things',fmt(M.hits)],['Distance rolled',fmt(M.rolled)+' m'],...(ns?[['One line of code, on your device',ns<1000?fmt(ns)+' nanoseconds':(ns/1000).toFixed(1)+' microseconds']]:[])].map(q=>`<li>${q[0]}<b>${q[1]}</b></li>`).join('');
 cap('Output',say);setTimeout(()=>{if(mode==='run'&&M.done){mode='end';manual=false;show('end')}},2600)}
$('form').addEventListener('submit',e=>{e.preventDefault();const q=Q();if(!q.w){$('word').focus();return}if(!q.l){$('letter').focus();return}$('word').value=q.w;$('letter').value=q.l.toUpperCase();asks=0;lastResult=null;rate=1;$('speed').textContent='Speed 1×';load();begin()});
$('sure').onclick=()=>{asks++;seed++;load();rate=4;$('speed').textContent='Speed 4×';begin();cap('Of course','You’re right to question that. Starting again from the beginning.');lock=U.time+3;M.events.length=0};
$('again').onclick=$('stop').onclick=()=>{mode='ask';manual=false;seed++;load();show('ask');cam.t0=U.time;snap=still};
$('speed').onclick=()=>{rate=rate===1?2:rate===2?4:1;$('speed').textContent=`Speed ${rate}×`};
$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',sound);if(sound)wake()};
$('look').onclick=()=>{if(manual){manual=false;$('look').textContent='See it all'}else{manual='all';$('look').textContent='Follow'}};
let deb;['word','letter'].forEach(i=>$(i).addEventListener('input',()=>{clearTimeout(deb);deb=setTimeout(()=>{if(mode==='ask')load()},350)}));
$('letter').addEventListener('focus',e=>e.target.select());
const TT={0:'The heads read every letter properly.',0.12:'The heads misread about one letter in eight.',0.45:'The heads misread nearly half the letters.'};
document.querySelectorAll('[name=temp]').forEach(r=>r.addEventListener('change',()=>{$('temptext').textContent=TT[r.value]}));

// ---------- camera
const cam={x:8,y:2,s:20,t0:0};let W=0,H=0,D=1,snap=true;
const size=()=>{W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,2);cv.width=W*D;cv.height=H*D};size();addEventListener('resize',()=>{size();snap=true});
let doneAt=0;
function aim(){ // box to show: centre x, centre y, width, height
 const p=b=>b.getPosition(),A=M.answer,first=M.balls[0],eos=M.balls[M.balls.length-1];
 if(manual==='all')return[8,24.5,18,68];
 if(mode==='ask'){const h=view().h/view().w*17.6,top=-10,bot=58.6,span=Math.max(0,bot-top-h),t=still?0:(1-Math.cos((U.time-cam.t0)*.06))/2;return[8,top+h/2+span*t,17.6,1]}
 switch(M.stage){
  case'tokens':return[5.4,1.2,9.5,8];
  case'embed':return[Math.max(5.6,Math.min(11,p(first).x)),6.6,9.5,8.2];
  case'attention':{if(first.state!=='sorted'&&p(first).x>9.5)return[10.6,13.0,9.8,8];return[6.6,16.1,10.6,11.6]}
  case'eos':return[Math.max(3.2,p(eos).x+1),p(eos).y+.6,7.5,7.5];
  case'layers':return[3.5,Math.min(26.6,p(eos).y+.8),7.4,7];
  case'thought':{const f=M.doms.filter(d=>d.fell).length;return[Math.min(11.6,3.6+f*.55),32.2,7.6,5.4]}
  case'tool':return M.puckUp?[13.2,Math.max(18.5,p(M.puck).y),7,7]:[12.6,32.2,7,5.4];
  case'experts':return[10.6,25.6,8,8.2];
  case'pipe':return[Math.max(4,Math.min(12,p(A).x)),p(A).y,8,8];
  case'guard':return[Math.max(3.8,Math.min(12,p(A).x+.6)),A.state==='drop'?p(A).y:37,7.8,6];
  case'sample':return M.binsOpen?[8,49,9.4,10]:[8,M.plugOpen?45.2:42.5,9.4,11];
  case'output':return[5.4,53.7,10.6,7.4];
  case'done':return U.doneAge<1.6?[3.4,53.9,6.4,5]:[7.9,54,16.4,7.6];
 }
 return[8,0,16,10]}
function view(){const el=['ask','run','end'].map($).find(e=>!e.hidden),r=el.getBoundingClientRect(),top=$('score').hidden?0:46;
 if(W>=900)return{x:r.right,y:top,w:W-r.right,h:H-top};return{x:0,y:top,w:W,h:Math.max(120,r.top-top)}}
const ptr=new Map();let pinch=0;
const world=(x,y)=>{const v=view();return[cam.x+(x-v.x-v.w/2)/cam.s,cam.y+(y-v.y-v.h/2)/cam.s]};
const zoom=(x,y,k)=>{const a=world(x,y);cam.s=Math.max(6,Math.min(160,cam.s*k));const b=world(x,y);cam.x+=a[0]-b[0];cam.y+=a[1]-b[1]};
const free=()=>{if(mode==='ask')return false;if(manual!==true){manual=true;$('look').textContent='Follow'}return true};
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;if(document.activeElement!==document.body)document.activeElement.blur()});
cv.addEventListener('pointermove',e=>{const q=ptr.get(e.pointerId);if(!q)return;const dx=e.clientX-q[0],dy=e.clientY-q[1];if(manual!==true&&Math.hypot(dx,dy)<5)return;if(mode==='ask'){cam.t0=U.time;}if(!free())return;ptr.set(e.pointerId,[e.clientX,e.clientY]);cam.x-=dx/cam.s/ptr.size;cam.y-=dy/cam.s/ptr.size;
 if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom((a[0]+b[0])/2,(a[1]+b[1])/2,d/pinch);pinch=d}cam.x=Math.max(-8,Math.min(24,cam.x));cam.y=Math.max(-10,Math.min(58,cam.y))});
['pointerup','pointercancel'].forEach(n=>cv.addEventListener(n,e=>{ptr.delete(e.pointerId);pinch=0}));
cv.addEventListener('wheel',e=>{e.preventDefault();if(free())zoom(e.clientX,e.clientY,Math.exp(-e.deltaY*.0015))},{passive:false});

// ---------- one frame
let last=0,acc=0;
function advance(dt){
 U.time+=dt;
 if(M.live){acc=Math.min(acc+dt*rate,.2);const t0=performance.now();while(acc>=Machine.DT){M.step();U.simTime+=Machine.DT;acc-=Machine.DT;if(!window.__film&&performance.now()-t0>14){acc=0;break}}
  const ev=M.events.splice(0);for(const e of ev)event(e)}
 const sd=dt*(M.live&&!M.done?rate:1);capHold-=sd;U.wow-=sd;U.bell=Math.max(0,U.bell-sd*.7);U.bars=U.bars.map(b=>Math.max(0,b-sd*3));if(U.nudge)U.nudge.age+=sd;if(M.done)U.doneAge+=dt;
 U.thoughts.forEach(q=>q.age+=sd);U.conf=U.conf.filter(q=>{q.vy+=9*dt;q.vx*=.985;q.vy=Math.min(q.vy,3);q.x+=q.vx*dt;q.y+=q.vy*dt;q.a+=q.va*dt;return q.y<60});
 if(manual!==true||snap){const v=view(),a=aim(),s=Math.min(v.w/a[2],mode==='ask'?1e9:v.h/a[3],150),k=snap||still?1:1-Math.exp(-dt*(manual?4:M.stage==='tool'&&M.puckUp?9:3)*Math.sqrt(rate));const ay=mode!=='ask'&&!manual?Math.min(a[1],59.9-v.h/2/s):a[1];cam.x+=(a[0]-cam.x)*k;cam.y+=(ay-cam.y)*k;cam.s*=Math.pow(s/cam.s,k);
  cam.vx=v.x+v.w/2;cam.vy=v.y+v.h/2;snap=false}
}
let ox=null,oy=null;
function paint(dt){
 const v=view(),tx=v.x+v.w/2,ty=v.y+v.h/2;if(ox==null){ox=tx;oy=ty}const k=still||manual===true?1:1-Math.exp(-dt*8);ox+=(tx-ox)*k;oy+=(ty-oy)*k;
 const s=cam.s*D;ctx.setTransform(s,0,0,s,(ox-cam.x*cam.s)*D,(oy-cam.y*cam.s)*D);
 const b={x0:cam.x-ox/cam.s,y0:cam.y-oy/cam.s,x1:cam.x+(W-ox)/cam.s,y1:cam.y+(H-oy)/cam.s,s};
 Draw.render(ctx,b,M,U);
 if(mode!=='ask'&&!M.done||mode==='run'){$('s1').textContent=clock(M.tick/120);$('s2').textContent=fmt(M.hits)+' collisions';$('s3').textContent=fmt(M.rolled)+' m rolled'}
 $('score').hidden=mode!=='run'}
function frame(t){const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(!window.__film){advance(dt);paint(dt)}requestAnimationFrame(frame)}
const boot=d=>{if(!window.planck){$('temptext').textContent='The machine’s physics did not load. Check your connection and reload.';$('start').disabled=true;return}if(d&&d.w){$('word').value=d.w;$('letter').value=d.l}load();requestAnimationFrame(frame);if(document.fonts)Promise.all(['400 40px "Bowlby One"','800 40px Figtree'].map(f=>document.fonts.load(f))).then(()=>Draw.reset())};
const hot=window.claude&&window.claude.hot;if(hot&&hot.snapshot)hot.snapshot(()=>({w:$('word').value,l:$('letter').value}));
if(hot&&hot.ready)hot.ready(boot);else boot(hot&&hot.data||{});
window.__dbg={get M(){return M},get U(){return U},cam,step:dt=>{advance(dt);paint(dt)}};
})();
