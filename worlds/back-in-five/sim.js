// The company and the city. Five minutes upstairs is a hundred years below, always.
(function(G){
const W=G.WORDS,YEARS=20,DAY=540,N=18;
const rngOf=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// The same thousand people get the letter in every game. Each has things that would stop them going.
const ODDS={calm:.12,read:.08,remind:.09,door:.08,ride:.08,time:.07,swap:.06,company:.05,ashamed:.05,other:.03};
const crowd=(()=>{const r=rngOf(1408),a=[];for(let i=0;i<1000;i++){const p={need:[]};for(const k in ODDS)if(r()<ODDS[k])p.need.push(k);p.tender=r()<.35;p.rings=r()<.05;p.knows=r()<.55;a.push(p)}return a})();
const count=k=>crowd.filter(p=>p.need.includes(k)).length;
function post(has){const why={};let came=0;const out=crowd.map(p=>{let x=null;
  if(!has.has('day')&&!p.rings)x='day';
  else if(!has.has('place')&&!has.has('door')&&!p.knows)x='place';
  else if(has.has('scary')&&p.tender&&!has.has('calm'))x='calm';
  else x=p.need.find(k=>!has.has(k))||null;
  if(x)why[x]=(why[x]||0)+1;else came++;return x});return{came,why,out}}
const lastYear=post(new Set(['day','place']));
const reserved=(i,j)=>(j>=7&&j<=9&&i>=1&&i<=16)||(j>=14&&i>=7&&i<=10);
const neigh=[];for(let k=0;k<N*N;k++){const i=k%N,j=k/N|0,a=[];for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]){let x=i+di,y=j+dj;while(x>=0&&x<N&&y>=0&&y<N&&reserved(x,y)){if(dj)y+=dj;else x+=di}if(x>=0&&x<N&&y>=0&&y<N)a.push(x+y*N)}neigh.push(a)}
const free=[];for(let k=0;k<N*N;k++)if(!reserved(k%N,k/N|0))free.push(k);

G.newGame=function(seed){
 const R=rngOf(seed??(Math.random()*1e9|0));
 const S={t:0,seed,over:false,plots:Array.from({length:N*N},(_,k)=>({s:null,h:0,born:0,told:0})),zeal:{},ever:{},told:[],works:[],offer:null,used:[],ruler:null,remark:null,frozen:null,war:null,events:[],log:[],layers:[],progress:0,workQ:Object.keys(W.works).sort(()=>R()-.5),hush:0,trips:[],down:0,built:0,cathedral:false,shares:{},
  people:Object.keys(W.people).map(id=>({id,trust:.68+R()*.1,work:.62+R()*.12,told:0,busy:0,job:null,gone:null,asleep:false,heard:0,lastAsk:-99}))};
 const year=()=>Math.round(S.t*YEARS);
 const ev=(type,text,o)=>{const e={type,text,t:S.t,y:year(),...o};S.events.push(e);if(text)S.log.push(e);return e};
 const P=id=>S.people.find(p=>p.id===id);
 const sch=id=>W.schools[id];const Cap=s=>s[0].toUpperCase()+s.slice(1);
 function shares(){const c={};let n=0;for(const k of free){const s=S.plots[k].s;if(s){c[s]=(c[s]||0)+1;n++}}S.built=n/free.length;const o={};for(const s in c)o[s]=c[s]/n;S.shares=o;return Object.entries(o).sort((a,b)=>b[1]-a[1])}
 function set(k,s){const p=S.plots[k];if(p.s===s)return;p.s=s;p.h=.12;p.born=year();p.v=R()}
 const stage=s=>Math.min(3,Math.floor(S.zeal[s]||0));S.stage=stage;
 S.say=function(id,plot){
  const r=W.remarks[id];S.used.push(id);S.remark=id;S.frozen=S.letterBase?{...S.letterBase}:{lines:W.original,has:['day','place']};
  const first=S.used.length===1;let c=plot??free[R()*free.length|0];const ci=c%N,cj=c/N|0;
  ev('say',first?`You say \u201C${r.say.replace('.','')}\u201D and go to get a coffee.`:`You say \u201C${r.say}\u201D`,{remark:id});
  const near=free.map(k=>({k,d:Math.hypot(k%N-ci,(k/N|0)-cj)+R()*.9})).sort((a,b)=>a.d-b.d);
  const n=first?26:44;const[a,b]=r.hear,tilt=R()<.5;near.slice(0,n).forEach((o,i)=>{if(!S.plots[o.k].told){const left=(o.k%N-ci)+(R()-.5)*2>0;set(o.k,left===tilt?a:b)}});
  S.zeal[a]=.1;S.zeal[b]=.1;S.split=false;S.cathedral=false;shares();rule(true)};
 function rule(force){const a=shares();if(!a.length)return;const[top,q]=a[0];const cur=S.shares[S.ruler]||0;
  if(!S.ruler||(top!==S.ruler&&(q>cur+.07))){const old=S.ruler;S.ruler=top;if(old)ev('rule',`${Cap(sch(top).name)} take over the city.`,{s:top});ev('word',null,{word:sch(top).word[stage(top)],s:top})}}
 S.base=function(){const s=S.ruler;if(!s)return{lines:W.original,has:['day','place']};const z=stage(s);
  if(s==='keep')return{lines:S.frozen.lines,has:z>=3?[]:S.frozen.has};
  if(s==='more'){let l=[];for(let i=0;i<=Math.min(3,z+0)+1;i++)l=l.concat(S.frozen.lines);return{lines:l.slice(0,10),has:S.frozen.has}}
  return{lines:sch(s).letter[z],has:sch(s).has[z]}};
 S.letter=function(){const b=S.base();const lines=[],first=S.told.filter(x=>x.first),rest=S.told.filter(x=>!x.first);
  for(const x of first)lines.push({t:x.line,who:x.who});for(const l of b.lines)lines.push({t:l,s:S.ruler});for(const x of rest)lines.push({t:x.line,who:x.who});
  const has=new Set(b.has);for(const x of S.told)has.add(x.fix);return{lines,has}};
 S.result=()=>post(S.letter().has);
 S.next=function(id){const p=P(id),q=W.people[id].tells[p.told];if(!q||p.gone!=null)return null;const at=[0,130,330][p.told];if(S.t<at)return null;if(p.asleep||p.busy>S.t)return null;if(p.trust<[.36,.42,.52][p.told])return null;if(p.told===2&&S.t<330)return null;return q};
 S.shut=id=>{const p=P(id);return p.gone==null&&p.trust<.36};
 // Listening to the end. Returns what you can carry away, if anything.
 S.listen=function(id){const p=P(id),q=S.next(id);p.heard++;if(!q){p.trust=Math.min(1,p.trust+(p.trust<.36?.13:.04));return null}
  p.told++;p.trust=Math.min(1,p.trust+.24);p.work=Math.min(1,p.work+.12);if(q.own){p.trust=1;p.stays=true;p.work=Math.max(p.work,.5);return null}return{kind:'story',who:id,carry:q.carry,line:q.line,fix:q.fix,first:q.first}};
 S.drop=function(c,plot){let k=plot;if(k==null||reserved(k%N,k/N|0))k=free[R()*free.length|0];
  if(c.kind==='remark'){S.say(c.id,k);return k}
  S.told.push({...c,t:S.t,plot:k});const p=S.plots[k];p.told=1;p.h=1;for(const s in S.zeal)S.zeal[s]=Math.max(0,S.zeal[s]-1.25);S.hush=11;S.progress+=.35;
  ev('told',`You bring down \u201C${c.carry}\u201D They build a wall round it, so nobody can change a word.`,{plot:k});word();return k};
 function word(){const s=S.ruler;if(!s)return;const z=stage(s);if(S.lastWord!==s+z){S.lastWord=s+z;ev('word',null,{word:sch(s).word[z],s})}}
 S.take=function(){const o=S.offer;if(!o)return null;S.offer=null;return{kind:'work',id:o.id,carry:W.works[o.id].carry.replace('{n}',o.n),fix:W.works[o.id].fix,n:o.n,years:year()-o.y}};
 S.unTake=function(c){S.offer={id:c.id,n:c.n,y:year()}};
 S.give=function(c,id){const p=P(id),w=W.works[c.id];if(p.gone!=null||p.asleep)return false;p.work=Math.min(1,p.work+.62);p.trust=Math.min(1,p.trust+.2);p.busy=S.t+55;p.job=c.id;S.works.push({id:c.id,who:id,t:S.t});S.told.push({kind:'work',who:id,line:w.by[id],fix:w.fix,t:S.t,work:c.id});ev('given',null,{who:id});return w.by[id]};
 let acc=0;
 // dt in office minutes. ctx: {down:bool, hold:plot|null, listening:id|null}
 S.tick=function(dt,ctx={}){if(S.over||!S.ruler)return;S.t=Math.min(DAY,S.t+dt);
  if(ctx.down)S.down+=dt;
  for(const p of S.people){if(p.gone!=null)continue;const near=ctx.listening===p.id;
   if(p.id==='tomasz'){const z=S.t>282&&S.t<330&&p.busy<S.t&&!p.told2;if(z&&!p.asleep)ev('asleep',null,{who:p.id});p.asleep=z&&!near}
   if(p.busy>S.t){p.work=Math.min(1,p.work+dt*.001)}else p.work=Math.max(0,p.work-dt*(.0014+.0016*S.built));
   p.trust=Math.max(0,p.trust-dt*(ctx.up?(near?0:.0009):.0046));
   if(!p.stays&&S.t>255&&!near&&p.busy<S.t&&p.trust<.36&&p.work<.22&&R()<dt*.02){p.gone=S.t;ev('star','A star goes out overhead. They never find out that it was '+W.people[p.id].name+'.',{who:p.id});ev('left',null,{who:p.id})}}
  acc+=dt*YEARS;let guard=0;while(acc>=10&&guard++<60){acc-=10;step(10,ctx)}
  while(S.layers.length<Math.floor(S.t/30))snap();
  if(S.t>=DAY){S.over=true;ev('end',null)}};
 function snap(){const col=[];for(let i=0;i<N;i++){const c={};for(let j=0;j<N;j++){const s=S.plots[i+j*N].s;if(s)c[s]=(c[s]||0)+1}const b=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];col.push(b?b[0]:null)}S.layers.push({t:(S.layers.length+1)*30,col,ruler:S.ruler,word:S.ruler?sch(S.ruler).word[stage(S.ruler)]:''})}
 function step(dy,ctx){
  if(S.hush>0){S.hush-=dy;return}
  const n=S.war?46:30,slow=ctx.down?.6:1;
  for(let q=0;q<n;q++){const k=free[R()*free.length|0],p=S.plots[k],m=neigh[k];if(!m.length)continue;const o=S.plots[m[R()*m.length|0]];
   if(!p.s){if(o.s&&R()<.55)set(k,o.s);continue}
   if(o.s&&o.s!==p.s&&!p.told){const a=1+(S.zeal[o.s]||0)*.3,b=1+(S.zeal[p.s]||0)*.3;if(R()<.34*slow*a/(a+b)*(S.war?1.5:1)){set(k,o.s);continue}}
   if(!p.told)p.h=Math.min(1,p.h+(.10+.12*R())*(S.war?.5:1)*(ctx.down?.8:1))}
  if(ctx.hold!=null){const s=S.plots[ctx.hold].s;if(s){const ci=ctx.hold%N,cj=ctx.hold/N|0;for(let q=0;q<9;q++){const k=free[R()*free.length|0];if(Math.hypot(k%N-ci,(k/N|0)-cj)<4.2&&!S.plots[k].told&&R()<.75)set(k,s)}S.zeal[s]=Math.max(0,S.zeal[s]-dy/520)}}
  const a=shares();
  for(const[s,q]of a){const z0=stage(s);S.zeal[s]=Math.min(3.99,(S.zeal[s]||0)+dy/1500*(.35+q)*(ctx.down?.12:1));const z1=stage(s);if(z1>z0&&s===S.ruler)ev('turn',sch(s).turns[z1-1],{s,z:z1})}
  for(const s in S.zeal)if(!S.shares[s])S.zeal[s]=Math.max(0,S.zeal[s]-dy/600);
  // nobody agrees for ever
  if(a[0]&&a[0][1]>.86&&R()<dy/900*(.4+(S.zeal[a[0][0]]||0)*.5)){const pool=W.remarks[S.remark].hear.concat(Object.keys(S.zeal)).filter(s=>s!==a[0][0]);const s=pool[R()*pool.length|0];if(s){const c=free[R()*free.length|0];for(const k of free)if(Math.hypot(k%N-c%N,(k/N|0)-(c/N|0))<3&&!S.plots[k].told)set(k,s);S.zeal[s]=Math.min(S.zeal[s]||0,.6);ev('heresy',`Some of them start to wonder if you meant ${sch(s).means}.`,{s})}}
  rule();word();
  if(!S.split&&S.built>.55){S.split=true;const[x,y]=W.remarks[S.remark].hear;ev('split',`Some say you meant ${sch(x).means}. Some say you meant ${sch(y).means}.`)}
  if(!S.cathedral&&S.built>.93&&S.t-(S.events.filter(e=>e.type==='say').pop()?.t||0)>25){S.cathedral=true;ev('cathedral',`They finish the cathedral to \u201C${W.remarks[S.remark].say.replace('.','')}\u201D. You\u2019d said it in passing.`)}
  // war: two big sides, close to even
  if(!S.war&&year()-(S.lastWar||0)>1100&&a.length>1&&a[0][1]>.33&&a[1][1]>.33&&S.built>.8&&R()<dy/420){S.war={a:a[0][0],b:a[1][0],y:year()};S.wars=(S.wars||0)+1;ev('war',S.wars===1?`War between ${sch(a[0][0]).name} and ${sch(a[1][0]).name}, over what you meant.`:`Another war about what you meant. ${Cap(sch(a[0][0]).name)} against ${sch(a[1][0]).name}.`,{a:a[0][0],b:a[1][0]})}
  else if(S.war){const x=S.shares[S.war.a]||0,y=S.shares[S.war.b]||0,yrs=year()-S.war.y;if(yrs>=60&&(Math.abs(x-y)>.26||yrs>420)){const w=x>y?S.war.a:S.war.b;const l=S.war.a===w?S.war.b:S.war.a;ev('peace',Math.abs(x-y)>.26?`${Cap(sch(w).name)} win. The war took ${yrs} years.`:`The war stops after ${yrs} years. Nobody can remember the question.`,{w,l,yrs});S.war=null;S.lastWar=year()}}
  // good work comes from more than one way of seeing it, and from knowing something true
  const live=a.filter(x=>x[1]>.12).length,wild=S.ruler==='free'||S.ruler==='ask'?1.5:S.ruler==='keep'?0:1;
  if(!S.offer&&S.workQ.length&&!S.war){S.progress+=dy/1500*(live>1?1:.45)*(stage(S.ruler)>=2?.4:1)*wild*(1+.15*S.told.length);if(S.progress>=1){S.progress=0;const id=S.workQ.shift();S.offer={id,n:count(W.works[id].fix),y:year()};ev('work','They make something nobody asked for, and leave it by the lift.',{id})}}
  if(S.ruler){S.letterBase=S.base();const h=S.letter().has,d=h.has('day'),w=h.has('place')||h.has('door');if(S.hadDay&&!d)ev('lost','The letter doesn\u2019t say which day any more.');if(S.hadPlace&&!w)ev('lost','The letter doesn\u2019t say where to go any more.');S.hadDay=d;S.hadPlace=w}}
 shares();return S};
G.SIM={YEARS,DAY,N,reserved,crowd,count,post,lastYear,free};
})(typeof window!=='undefined'?window:globalThis);
