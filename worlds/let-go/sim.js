// The rules. Nothing here draws. Used by the game and by the tests.
(function(){
const {PEOPLE,ORDER,THINGS}=window.Words,T={};THINGS.forEach(t=>T[t.id]=t);
const NIGHT=240,GIVE=10,HOLD=1.2,NIGHTS=42; // minutes to land; minutes to show somebody how; minutes per second of quiet; nights simulated
function create(rand){
  rand=rand||Math.random;
  const g={minutes:0,found:[],where:{},pointed:0,followed:0,lamp:{},gaveBy:{},night:0,log:[],events:0};
  THINGS.forEach(t=>g.where[t.id]='ground'); // ground: nobody has found it. Later: a person, 'new', 'sea' (thrown away) or 'floor' (put down)
  g.people={};ORDER.forEach(p=>g.people[p]={strain:0,off:0,skill:0,sinceOff:0,hits:0});
  g.badNights=0;g.hits={};g.miss={};THINGS.forEach(t=>{g.hits[t.id]=0;g.miss[t.id]=0});
  g.held=p=>THINGS.filter(t=>g.where[t.id]===p).map(t=>t.id);
  g.count=p=>g.held(p).length;
  g.left=()=>NIGHT-g.minutes;
  // Who Tansy would pick: whoever has let it down least, with a little extra for being good at this one thing. It cannot see who is tired.
  g.pick=id=>{const t=T[id];if(t.drop)return'sea';let best=null,b=-9;for(const p of ORDER){if(p===t.back&&t.secret)continue;const v=PEOPLE[p].told+.5*((t.fit&&t.fit[p])||0)-(p===t.back?.2:0);if(v>b){b=v;best=p}}return best};
  g.find=id=>{if(!g.found.includes(id))g.found.push(id)};
  g.give=(id,to,byLamp)=>{const pick=byLamp?g.pick(id):null;g.where[id]=to;if(to!=='sea')g.minutes=Math.min(NIGHT,g.minutes+(g.night?0:GIVE));
    if(pick){g.pointed++;const y=pick===to;if(y)g.followed++;g.lamp[id]=y}g.gaveBy[id]=true;return pick};
  g.chance=(p,id)=>{if(p==='new')return 1;const P=PEOPLE[p],s=g.people[p],n=g.count(p),over=Math.max(0,n-P.cap),mari=p==='marisol';
    return Math.max(.15,Math.min(.995,P.rel+.25*((T[id].fit&&T[id].fit[p])||0)+s.skill-(mari?.008:.07)*over-(mari?.01:.12)*s.strain))};
  // One night at sea. Returns what happened, if anything did that somebody would see.
  g.step=canStop=>{
    g.night++;const out=[];let slip=false;g.tonight=[];
    for(const t of THINGS){const w=g.where[t.id];let times=Math.floor(t.a)+(rand()<t.a%1?1:0);
      for(;times>0;times--){const who=PEOPLE[w]?w:null;if(who&&rand()<g.chance(w,t.id)){g.hits[t.id]++;g.tonight.push([t.id,1]);if(g.people[w]){g.people[w].hits++;g.people[w].skill=Math.min(p2(w),g.people[w].skill+(w==='kit'?.006:.0015))}}else{g.miss[t.id]++;g.tonight.push([t.id,0]);if(who)slip=true}}}
    if(slip)g.badNights++;
    for(const p of ORDER){const s=g.people[p],over=Math.max(0,g.count(p)-PEOPLE[p].cap);s.strain=Math.max(0,s.strain+(over?over*.09:-.06));
      if(!over&&rand()<1/6){s.off++;s.sinceOff=0}else s.sinceOff++}
    // Things slide towards whoever says yes, unless somebody is standing in the way.
    const guard=g.where.no,open=guard==='marisol'?.6:(guard==='new'?.7:(PEOPLE[guard]?.08:1));
    for(const p of ORDER){if(p==='marisol')continue;const h=g.held(p);if(!h.length)continue;const over=Math.max(0,h.length-PEOPLE[p].cap),r=(p==='caroline'?.13:.004+.03*over)*open;
      const spare=h.filter(id=>T[id].back!==p&&id!=='no');if(spare.length&&rand()<r){const id=spare[Math.floor(rand()*spare.length)];g.where[id]='marisol';out.push({kind:'pass',id,from:p})}}
    // Somebody who has carried too much for too long puts something down.
    for(const p of ORDER){const s=g.people[p];if(p==='marisol'||s.strain<1)continue;const h=g.held(p);if(!h.length)continue;const id=h[Math.floor(rand()*h.length)];s.strain=.35;
      g.where[id]='floor';out.push({kind:'down',id,from:p});}
    // Things nobody found come up by themselves, if they are the kind that show.
    for(const t of THINGS)if(g.where[t.id]==='ground'&&!t.secret&&!g.found.includes(t.id)&&rand()<.07){g.found.push(t.id);g.where[t.id]='floor';out.push({kind:'late',id:t.id})}
    // What lies on the floor is picked up by whoever says yes, if you do not get there first.
    for(const e of out)if(g.where[e.id]==='floor'&&!(canStop&&!e.stop&&!out.some(o=>o.stop))){if(rand()<.75*open){g.where[e.id]='marisol';e.to='marisol'}}else if(g.where[e.id]==='floor')e.stop=true;
    for(const e of out)g.log.push({night:g.night,...e});return out};
  const p2=w=>w==='kit'?.24:.06;
  // One small true thing from tonight, preferring something not told yet.
  g.told={};g.moment=()=>{const c=g.tonight.map(([id,ok])=>{const t=T[id],w=g.where[id];if(!t.night)return null;if(ok&&(w==='new'||w===t.back&&t.night[0].includes('{H}')))return null;return[id+ok,g.fill(t.night[ok?0:1],id,w)]}).filter(x=>x&&x[1]&&!g.told[x[0]]);if(!c.length){const n=g.count('new'),p=n>=10?['The new system does all of it on time.','Marisol says good evening to the new system. It logs it.','Dov sings to eleven people. The new system counts them.','It’s very quiet on board.','Kit says thank you to the new system, then looks round to see if anybody heard.'].filter(x=>!g.told[x]):[];if(!p.length)return null;g.told[p[0]]=1;return p[0]}const x=c[Math.floor(rand()*c.length)];g.told[x[0]]=1;return x[1]};
  g.tally=()=>{const r={people:ORDER.map(p=>[p,g.count(p)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]),neu:g.count('new')};r.held=r.people.reduce((a,x)=>a+x[1],0);r.none=THINGS.length-r.held-r.neu;return r};
  g.ending=()=>{const r=g.tally(),top=r.people[0]||[null,0];if(r.neu>=7&&r.neu>=top[1])return'new';if(top[1]>=7)return'person';if(r.none>=9)return'none';return'spread'};
  const times=n=>n===1?'once':n===2?'twice':n+' times';
  g.fill=(s,id,who)=>{const P=PEOPLE[who]||{};return s.replace(/\{(\w+)\}/g,(m,k)=>k==='H'?P.name:k==='He'?P.he[0].toUpperCase()+P.he.slice(1):k==='he'?P.he:k==='him'?P.him:k==='his'?P.his:k==='hits'?g.hits[id]:k==='miss'?times(g.miss[id]):m)};
  g.became=id=>{const t=T[id],w=g.where[id];if(w==='new')return t.neu;if(!PEOPLE[w])return g.miss[id]||!/\{miss\}/.test(t.none)?g.fill(t.none,id):null;
    if(t.id==='greet'&&(w==='dov'||w==='linh'))return t[w];if(w===t.back)return t.self;
    const n=g.hits[id]+g.miss[id];if(n>8&&g.hits[id]/n<.6)return PEOPLE[w].name+'’s taken on '+t.short+', but it’s been missed '+times(g.miss[id])+'.';return g.fill(t.other,id,w)};
  return g;
}
window.Sim={create,T,NIGHT,GIVE,HOLD,NIGHTS};
})();
