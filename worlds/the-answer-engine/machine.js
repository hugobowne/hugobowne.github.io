/* The mechanism. World units are metres, y points down. No drawing happens in here.
   Balls, dominoes, pendulums, the spring scale, the pan and the marbles are free bodies:
   the answer is whatever the scale reads when everything has stopped moving. */
(function(root){
const pl=root.planck, V=(x,y)=>new pl.Vec2(x,y);
const DT=1/120, R=.3, G=14, MAXLEN=14;
const FRONT=1, BACK=2;
const STEP=.16;                       // metres the scale sinks for each matching letter
const BM=Math.PI*R*R;                 // mass of a letter ball
const FY=[3,10.5,15.5,21.5,29.5,34.5,39.5,50,57.2];   // floor slabs, top to bottom

// ramps and walls: [x1,y1,x2,y2,name]. The first four numbers are the surface you roll on.
const RAMPS=[
 [15.4,-1.9,4.75,1.2,'chute'],[4.75,1.2,3.75,1.95,'chute'],
 [15.6,11.55,8.0,12.75,'att'],[6.8,12.94,4.95,13.23,'att'],[3.75,13.42,1.95,13.7,'att'],
 [.4,16.5,1.2,16.95,'shaft'],[1.95,17.75,1.15,18.2,'shaft'],[.4,19.0,1.2,19.45,'shaft'],[1.95,20.2,1.15,20.65,'shaft'],
 [.4,22.5,5.35,23.4,'layer'],[6.4,24.1,1.45,25.0,'layer'],[.4,25.7,5.35,26.6,'layer'],[6.4,27.3,1.45,28.2,'layer'],
 [.4,31.2,1.3,33.0,'slide'],[1.3,33.0,2.7,34.33,'slide'],
 [.4,36.3,14.1,38.1,'rail'],
];
// solid slabs: [x1,x2,y]
const SLABS=[[.2,2.6,3],[3.75,15.8,3],[.2,14.4,10.5],[.2,.45,15.5],[1.95,3.2,15.5],[5.0,6.1,15.5],[8.4,14.1,15.5],
 [.2,.45,21.5],[1.95,14.1,21.5],[.2,.45,29.5],[1.6,6.55,29.5],[7.65,14.1,29.5],
 [.2,15.8,34.5],[.2,14.2,39.5],[.2,7.2,50],[8.8,15.8,50],[.2,15.8,57.2]];
// upright walls: [x,y1,y2]
const WALLS=[[2.55,-.4,3],[3.8,2.05,3],[2.75,3,8.2],[1.95,15.5,21.5],[5.35,15.5,21.5],[14.1,15.5,34.5],[6.5,21.5,29.5],[10.6,15.5,21.5]];
const PIPE=[[7.1,28.9],[7.1,30.5],[1.5,33.6],[1.5,35.6]];
const TOWER={x:14.85,y0:34.3,bell:16.7};
const WHEEL={x:5.7,y:6.4,r:2.78,n:6};
const BARS=[]; for(let i=0;i<6;i++)BARS.push({x:8.12+i*1.1,y:8.72+i*.21,a:.12,hw:.52});
const EXPERTS=[12.05,11.31,10.57,9.83,9.09]; const EXP={top:22.3,y:26.6,r:.36};
const PEGS=[]; for(let r=0;r<8;r++){const n=r%2?12:13;for(let i=0;i<n;i++)PEGS.push([8+(i-(n-1)/2)*.62,42.95+r*.42])}
const BINS={n:7,x0:4.1,w:1.114,top:46.5,bot:47.9};
const PAN={x:8,y:52.75,hw:1.4,h:1.8,travel:2.75};
const GATES=[4.6,7.6,10.6];
const T=228;                          // ticks between letters: one spoke of the wheel

function rng(s){return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

function build(word,letter,opt){
 opt=opt||{};
 const temp=opt.temp||0, rand=rng((opt.seed||1)*7919+word.length*31+7);
 word=word.toLowerCase(); letter=letter.toLowerCase();
 const w=new pl.World({gravity:V(0,G),allowSleep:true});
 const M={word,letter,temp,tick:0,events:[],stage:'prompt',stageTick:0,world:w,hits:0,rolled:0,nudges:0,balls:[],flaps:[],doms:[],bobs:[],marbles:[],bins:[],done:false,sorted:0,misread:[],spokes:null};
 const ev=(k,d)=>M.events.push(Object.assign({k,t:M.tick},d||{}));
 const stage=(s,d)=>{if(M.stage!==s){M.stage=s;M.stageTick=M.tick;ev('stage',Object.assign({s},d||{}))}};
 const ground=w.createBody();
 const fx=(b,shape,o)=>b.createFixture(Object.assign({shape,density:1,friction:.5,restitution:.12,filterCategoryBits:FRONT,filterMaskBits:FRONT},o||{}));
 const slabbox=(x1,y1,x2,y2,t,o)=>{ // box whose top surface runs x1,y1 to x2,y2
  let dx=x2-x1,dy=y2-y1;const L=Math.sqrt(dx*dx+dy*dy);let nx=-dy/L,ny=dx/L;if(ny<0){nx=-nx;ny=-ny}
  fx(ground,new pl.Polygon([V(x1,y1),V(x2,y2),V(x2+nx*t,y2+ny*t),V(x1+nx*t,y1+ny*t)]),o)};
 RAMPS.forEach(r=>slabbox(r[0],r[1],r[2],r[3],.14,{friction:1}));
 SLABS.forEach(s=>fx(ground,new pl.Box((s[1]-s[0])/2,.15,V((s[0]+s[1])/2,s[2]))));
 WALLS.forEach(a=>fx(ground,new pl.Box(.08,(a[2]-a[1])/2,V(a[0],(a[1]+a[2])/2)),{friction:0}));
 [[.2,-4,57.4],[15.8,-4,57.4]].forEach(a=>fx(ground,new pl.Box(.2,(a[2]-a[1])/2,V(a[0]<1?a[0]+.0:a[0]+.0,(a[1]+a[2])/2)),{friction:.1}));
 // chutes under the two trapdoors
 slabbox(6.1,13.9,6.1001,15.5,.08);slabbox(8.45,13.6,8.4501,15.5,.08);slabbox(3.15,14.1,3.1501,15.5,.08);slabbox(5.05,13.9,5.0501,15.5,.08);
 // pipe, on its own layer behind the domino room
 const pw=.42, off=(p,s)=>{const o=[];for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[Math.min(p.length-1,i+1)];
   const n=(u,v)=>{const dx=v[0]-u[0],dy=v[1]-u[1],l=Math.sqrt(dx*dx+dy*dy);return l?[-dy/l,dx/l]:null};
   const n1=n(a,b)||n(b,c),n2=n(b,c)||n1;let mx=n1[0]+n2[0],my=n1[1]+n2[1];const l=Math.sqrt(mx*mx+my*my);mx/=l;my/=l;const k=1/(mx*n1[0]+my*n1[1]);
   o.push([b[0]+mx*pw*s*k,b[1]+my*pw*s*k])}return o};
 M.pipeA=off(PIPE,1);M.pipeB=off(PIPE,-1);
 [M.pipeA,M.pipeB].forEach(p=>{for(let i=1;i<p.length;i++)fx(ground,new pl.Edge(V(p[i-1][0],p[i-1][1]),V(p[i][0],p[i][1])),{filterCategoryBits:BACK,filterMaskBits:BACK,friction:.05})});

 const ball=(x,y,r,o,kind)=>{const b=w.createBody({type:'dynamic',position:V(x,y),linearDamping:.12,angularDamping:.25,bullet:true});fx(b,new pl.Circle(r),o);b.kind=kind;b.r=r;return b};
 // ---- moving parts driven at a set speed
 const kin=(x,y,shapes,o)=>{const b=w.createBody({type:'kinematic',position:V(x,y)});shapes.forEach(s=>fx(b,s,o));return b};
 const slide=(b,tx,ty,v)=>{const p=b.getPosition(),dx=tx-p.x,dy=ty-p.y,d=Math.sqrt(dx*dx+dy*dy);if(d<1e-6){b.setLinearVelocity(V(0,0));return true}const s=Math.min(v,d/DT);b.setLinearVelocity(V(dx/d*s,dy/d*s));return d<1e-4};
 const swing=(b,a,v)=>{const d=a-b.getAngle();if(Math.abs(d)<1e-6){b.setAngularVelocity(0);return true}const s=Math.min(v,Math.abs(d)/DT);b.setAngularVelocity(d<0?-s:s);return false};

 // ---- 1. prompt and tokeniser
 const n=word.length, sl=Math.sqrt(11.45*11.45+2.35*2.35), ux=11.45/sl, uy=-2.35/sl; // up the chute
 const gx=3.9, surf=x=>x>4.75?-1.9+(15.4-x)*3.1/10.65:1.2+(4.75-x)*.75;
 const chars=word.split('').concat('?');
 chars.forEach((ch,i)=>{const x=gx+R+.02+(i?.52:0)+Math.max(0,i-1)*.6,y=surf(x);
  const b=ball(x,y-R*1.12,R,{friction:.08},'letter');b.ch=ch;b.i=i;b.match=ch===letter;b.state='queue';M.balls.push(b)});
 M.lid=[[3.93,.97],[4.34,.66],[4.7,surf(4.76)-.7],[15.4,surf(15.4)-.7]];for(let i=1;i<4;i++)fx(ground,new pl.Edge(V(...M.lid[i-1]),V(...M.lid[i])),{friction:0});
 const gate=M.gate=kin(gx-.05,surf(gx)-.45,[new pl.Box(.05,.42)]);
 const gateY=surf(gx)-.45;
 let cx=gx+.6, cyDown=surf(cx)-R-.62, cyUp=cyDown-1.0;
 const cleaver=M.cleaver=kin(cx,cyUp,[new pl.Polygon([V(-.045,-.7),V(.045,-.7),V(.045,.42),V(0,.6),V(-.045,.42)])],{friction:0});
 // ---- 2. wheel
 const sh=[new pl.Circle(.5)];
 for(let i=0;i<WHEEL.n;i++){const a=i*2*Math.PI/WHEEL.n,c=Math.cos(a),s=Math.sin(a),r=WHEEL.r;
  sh.push(new pl.Box((r-.3)/2,.06,V(c*(r+.3)/2,s*(r+.3)/2),a));
  sh.push(new pl.Box(.05,.17,V(c*(r-.05)-s*.17,s*(r-.05)+c*.17),a))}
 const wheel=M.wheel=kin(WHEEL.x,WHEEL.y,sh,{friction:.5});wheel.setAngularVelocity(2*Math.PI/WHEEL.n/(T*DT));
 // ---- positional bars
 M.bars=BARS.map((q,i)=>{const b=w.createBody({position:V(q.x,q.y),angle:q.a});fx(b,new pl.Box(q.hw,.07),{restitution:.35,friction:.3});b.kind='bar';b.i=i;b.hw=q.hw;return b});
 // ---- 3. attention trapdoors, hinged upstream
 const flap=(hx,hy,len,ang,open,name)=>{const b=kin(hx,hy,[new pl.Box(len/2,.05,V(-len/2,.05))]);b.setAngle(ang);const f={b,len,shut:ang,open,want:ang,v:14,name,closeAt:0};M.flaps.push(f);return f};
 const fa=flap(8.0,12.75,1.17,-Math.atan2(.19,1.2),-1.45,'match'), fb=flap(4.95,13.23,1.17,-Math.atan2(.19,1.2),-1.45,'other');
 // ---- 4. the weights: a bucket on a real spring
 const bk=M.bucket=w.createBody({type:'dynamic',position:V(7.3,17.4),fixedRotation:true,allowSleep:false});
 const bs=[new pl.Box(1.5,.06,V(0,.95)),new pl.Box(.06,.95,V(-1.5,0)),new pl.Box(.06,.95,V(1.5,0))];
 bs.forEach(s=>fx(bk,s,{density:2/((1.5*.06+2*.06*.95)*4),friction:.2}));
 w.createJoint(new pl.PrismaticJoint({enableLimit:true,lowerTranslation:-.6,upperTranslation:3},ground,bk,V(7.3,17.4),V(0,1)));
 const bkm=bk.getMass(), K=BM*G/STEP;
 M.read=()=>(bk.getPosition().y-17.4)/STEP;
 // ---- 6. dominoes: every thought is bigger than the last
 {let x=3.45,h=.72;for(let i=0;i<16;i++){const t=.1+h*.055,b=w.createBody({type:'dynamic',position:V(x,34.35-h/2)});fx(b,new pl.Box(t/2,h/2),{density:.55,friction:.35,restitution:.02});b.h=h;b.t=t;b.i=i;b.kind='dom';b.fell=false;M.doms.push(b);x+=h*.43;h*=1.083}}
 // ---- 7. tool call: big button, spring, puck, bell
 M.button=w.createBody({position:V(13.72,33.75)});fx(M.button,new pl.Box(.3,.6));M.button.kind='button';
 M.spring=kin(TOWER.x,34.2,[new pl.Box(.5,.15)],{friction:0});
 M.puck=w.createBody({type:'dynamic',position:V(TOWER.x,33.7),fixedRotation:true,bullet:true});fx(M.puck,new pl.Box(.5,.34),{friction:0,density:1.2,restitution:.1});M.puck.kind='puck';
 M.bell=w.createBody({position:V(TOWER.x,TOWER.bell)});fx(M.bell,new pl.Box(.5,.12),{restitution:.2});M.bell.kind='bell';
 // ---- 8. experts
 const q=[];for(let i=0;i<=10;i++){const a=i/10*Math.PI/2;q.push([13.95-1.6*Math.sin(a)*1.0,23.4+ (1-Math.cos(a))*0+3.57*Math.sin(a)*0])}
 M.curve=[];for(let i=0;i<=12;i++){const a=i/12*Math.PI/2;M.curve.push([13.98-1.5*(1-Math.cos(a)),24.2+2.76*Math.sin(a)])}
 for(let i=1;i<M.curve.length;i++)fx(ground,new pl.Edge(V(M.curve[i-1][0],M.curve[i-1][1]),V(M.curve[i][0],M.curve[i][1])),{friction:.1});
 M.rack=[13.0,14.0,23.35];
 M.shelf=kin(13.55,23.45,[new pl.Box(.48,.07)]);
 M.router=ball(13.55,23.0,.36,{friction:.1,restitution:.9,density:1},'router');M.router.setSleepingAllowed(false);
 EXPERTS.forEach((x,i)=>{const b=w.createBody({type:'dynamic',position:V(x,EXP.y),linearDamping:.02,angularDamping:.02});fx(b,new pl.Circle(EXP.r),{restitution:.95,friction:0});b.kind='bob';b.i=i;w.createJoint(new pl.RevoluteJoint({},ground,b,V(x,EXP.top)));M.bobs.push(b)});
 fx(ground,new pl.Box(.34,.06,V(7.98,26.97)));fx(ground,new pl.Box(.04,.06,V(7.68,26.88)));
 M.answer=ball(7.98,26.6,R,{friction:.3,restitution:.1},'answer');M.answer.state='wait';
 slabbox(8.4,28.4,7.6,29.3,.1);
 // ---- 9. guardrails
 M.gates=GATES.map((x,i)=>{const y=36.3+(x-.4)*1.8/13.7;const b=kin(x,y-.75,[new pl.Box(.07,.72)]);b.y0=y-.75;b.open=false;b.i=i;return b});
 // ---- 10. sampling
 M.lever=w.createBody({position:V(14.85,42.4)});fx(M.lever,new pl.Box(.55,.1));M.lever.kind='lever';
 M.hopper=[[5.0,40.0,7.35,42.0],[11.0,40.0,8.65,42.0]];M.hopper.forEach(h=>slabbox(h[0],h[1],h[2],h[3],.1));
 M.plug=kin(8,42.1,[new pl.Box(.78,.07)]);
 {let k=0;for(let r=0;r<6&&k<46;r++){const m=4+r*2;for(let i=0;i<m&&k<46;i++,k++){const b=ball(8+(i-(m-1)/2)*.29+(r%2?.02:-.015),41.8-r*.28,.13,{friction:.15,restitution:.35,density:1},'marble');b.setLinearDamping(.05);b.i=k;M.marbles.push(b)}}}
 PEGS.forEach(p=>fx(ground,new pl.Circle(V(p[0],p[1]),.065),{restitution:.4,friction:.1}));
 fx(ground,new pl.Box(.08,2.45,V(4.02,45.5)));fx(ground,new pl.Box(.08,2.45,V(11.98,45.5)));
 for(let i=1;i<BINS.n;i++)fx(ground,new pl.Box(.04,.7,V(BINS.x0+i*BINS.w,47.2)));
 for(let i=0;i<BINS.n;i++)for(const s of[-1,1]){const hx=BINS.x0+(i+(s>0?0:1))*BINS.w;const L=BINS.w/2-.01;const b=kin(hx,BINS.bot,[new pl.Box(L/2,.035,V(s*L/2,.035))]);M.bins.push({b,s,L})}
 M.funnel=[[4.0,48.62,7.3,49.78],[12.0,48.62,8.7,49.78]];M.funnel.forEach(h=>slabbox(h[0],h[1],h[2],h[3],.1));
 // ---- 11. output: the pan sinks, the shutter it is tied to goes up
 const pan=M.pan=w.createBody({type:'dynamic',position:V(PAN.x,PAN.y),fixedRotation:true});
 [new pl.Box(PAN.hw,.06,V(0,0)),new pl.Box(.06,PAN.h/2,V(-PAN.hw,-PAN.h/2)),new pl.Box(.06,PAN.h/2,V(PAN.hw,-PAN.h/2))].forEach(s=>fx(pan,s,{density:1}));
 w.createJoint(new pl.PrismaticJoint({enableLimit:true,lowerTranslation:0,upperTranslation:PAN.travel},ground,pan,V(PAN.x,PAN.y),V(0,1)));
 const panm=pan.getMass(), shutterM=1.15;
 M.open=()=>(pan.getPosition().y-PAN.y)/PAN.travel;

 // ---- collisions make the noise and the score
 const pair=(a,b,k)=>a.kind===k?b:b.kind===k?a:null;
 const start={};
 w.on('begin-contact',c=>{const a=c.getFixtureA().getBody(),b=c.getFixtureB().getBody();if(!M.live)return;if(!M.done)M.hits++;
  const other=pair(a,b,'bar');if(other&&other.kind==='letter')ev('note',{i:(a.kind==='bar'?a:b).i,x:other.getPosition().x,y:other.getPosition().y});
  if(pair(a,b,'button')&&pair(a,b,'dom'))start.button=start.button||M.tick;
  if(pair(a,b,'bell')&&pair(a,b,'puck'))start.bell=start.bell||M.tick;
  if(pair(a,b,'lever')&&pair(a,b,'answer'))start.lever=start.lever||M.tick;
  if(a.kind==='bob'&&b.kind==='bob'&&start.bell)ev('knock',{i:Math.max(a.i,b.i)});
 });
 w.on('post-solve',(c,im)=>{if(!M.live)return;const v=im.normalImpulses[0]||0;if(v>.12){const a=c.getFixtureA().getBody(),b=c.getFixtureB().getBody();const m=c.getWorldManifold(null);const p=m&&m.points[0];
   const k=a.kind==='marble'||b.kind==='marble'?'marble':a.kind==='dom'||b.kind==='dom'?'dom':'ball';M.events.push({k:'clack',t:M.tick,v,m:k,x:p?p.x:0,y:p?p.y:0})}});

 const later=[];const after=(t,f)=>later.push([M.tick+t,f]);
 let next=0,cyc=-1;
 M.live=false;M.go=()=>{if(!M.live){wheel.setAngle(opt.phase!=null?opt.phase:PH);M.live=true;cyc=0;stage('tokens')}};
 const eos=M.balls[n];
 // where each ball was, to spot a jam
 const watch=[];const guard=(b,on)=>watch.push({b,on,x:0,y:0,t:0});

 M.step=()=>{
  M.tick++;const t=M.tick;
  for(let i=0;i<later.length;i++)if(later[i][0]<=t){const f=later[i][1];later.splice(i--,1);f()}
  // tokeniser cycle
  if(cyc>=0&&next<=n){const c=cyc%T,b=M.balls[next],p=b.getPosition();
   if(c===0){M.ready=p.x<gx+.42;if(M.ready)ev('chop',{i:next});else{M.waits=(M.waits||0)+1;cyc-=1;}}
   if(c===0&&!M.ready){slide(cleaver,cx,cyUp,4);slide(gate,gx-.05,gateY,8);cyc++}else{
   const a=M.ready;
   slide(cleaver,cx,a&&c<112?cyDown:cyUp,a&&c<40?BV:5);
   slide(gate,gx-.05,a&&c>=30&&c<108?gateY-1.0:gateY,8);
   if(a&&b.state==='queue'&&p.x<gx+.05){b.state='go';b.born=t;ev('token',{i:next,ch:b.ch})}
   if(c===T-1&&b.state==='go')next++;
   cyc++}}
  else{slide(cleaver,cx,cyUp,9);slide(gate,gx-.05,gateY,8)}
  // letters
  for(const b of M.balls){const p=b.getPosition();
   if(b.state==='go'){
    if(p.y>4&&!b.up){b.up=true;if(b.i===0)stage('embed')}
    if(p.y>8&&p.x>8.4&&!b.tune){b.tune=true;ev('embedded',{i:b.i})}
    if(p.y>11&&!b.att){b.att=true;if(b.i===0)stage('attention')}
    if(b.att&&!b.seen&&p.x<8.55){b.seen=true;let m=b.match;
      if(b!==eos&&temp>0&&rand()<temp){m=!m;M.misread.push(b.i)}
      b.verdict=b===eos?'end':m?'match':'other';ev('look',{i:b.i,v:b.verdict});
      if(b.verdict==='match'){fa.want=fa.open;fa.ball=b;fa.closeAt=t+140}}
    if(b.verdict==='other'&&!b.f&&p.x<5.4){b.f=true;fb.want=fb.open;fb.ball=b;fb.closeAt=t+140}
    if(p.y>15.7&&b!==eos){b.state='sorted';M.sorted++;ev('sorted',{i:b.i,v:p.x>5.35?'match':'other'})}
    if(b===eos){if(p.x<3.6&&p.y>12&&!b.leave){b.leave=true;stage('eos')}
     if(p.y>21.7){b.state='chain';stage('layers')}}
   }else if(b.state==='chain'){const L=Math.min(3,Math.floor((p.y-21.9)/1.6));if(L>(b.L==null?-1:b.L)&&p.y<29){b.L=L;ev('layer',{i:L})}
    if(p.y>30&&!b.th){b.th=true;stage('thought')}}
  }
  for(const f of M.flaps){if(f.closeAt&&(t>=f.closeAt||f.ball.getPosition().y>14.1)){f.want=f.shut;f.closeAt=0}swing(f.b,f.want,f.want===f.shut?9:f.v)}
  // spring under the weights
  {const y=bk.getPosition().y-17.4,v=bk.getLinearVelocity().y;bk.applyForceToCenter(V(0,-bkm*G-K*y-(2.6+M.sorted*.12)*v),true)}
  // dominoes
  for(const d of M.doms)if(!d.fell&&Math.abs(d.getAngle())>.25){d.fell=true;ev('think',{i:d.i,x:d.getPosition().x,h:d.h})}
  // tool call
  if(start.button&&!M.fired){M.fired=true;stage('tool');after(42,()=>{M.puckUp=true;ev('launch');M.spring.setLinearVelocity(V(0,-23.8))});after(48,()=>{M.springDone=true})}
  if(M.springDone)slide(M.spring,TOWER.x,34.2,2);
  if(start.bell&&!M.rang){M.rang=true;ev('bell');after(50,()=>{stage('experts');M.shelfOpen=true})}
  if(M.shelfOpen)slide(M.shelf,14.75,23.45,7);
  // answer ball
  {const b=M.answer,p=b.getPosition();
   if(b.state==='wait'&&p.x<7.55){b.state='pipe0';ev('pick');after(90,()=>M.bobs.forEach(q=>q.setLinearDamping(.9)))}
   if(b.state==='pipe0'&&p.y>29.0){b.state='pipe';b.getFixtureList().setFilterData({categoryBits:BACK,maskBits:BACK,groupIndex:0});b.setLinearDamping(1.1);stage('pipe')}
   if(b.state==='pipe'&&p.y>35.3){b.state='rail';b.getFixtureList().setFilterData({categoryBits:FRONT,maskBits:FRONT,groupIndex:0});b.setLinearDamping(.4);stage('guard')}
   if(b.state==='rail'){for(const g of M.gates)if(!g.open&&!g.wait&&p.x>g.getPosition().x-.5&&p.y<38.5){g.wait=true;ev('check',{i:g.i});after(110,()=>{g.open=true;ev('pass',{i:g.i})})}
    if(p.y>39.8){b.state='drop'}}
   if(start.lever&&!M.sampling){M.sampling=true;stage('sample');after(20,()=>{M.plugOpen=true})}
  }
  for(const g of M.gates)slide(g,g.getPosition().x,g.open?g.y0-1.45:g.y0,5);
  if(M.plugOpen)slide(M.plug,9.75,42.1,5);
  // sampling
  if(M.plugOpen&&!M.binsOpen){let still=0;for(const m of M.marbles){const p=m.getPosition();
    if(p.y>42.6&&p.y<46.2&&t%60===0&&m.getLinearVelocity().length()<.15){m.setAwake(true);m.applyLinearImpulse(V((rand()-.5)*m.getMass()*3,-m.getMass()*1.2),p,true);M.settle=0}if(p.y>46.3&&m.getLinearVelocity().length()<.5)still++}
   if(still>=M.marbles.length){M.settle=(M.settle||0)+1}else M.settle=0;
   if(M.settle===70||t-M.stageTick>120*14){M.counts=Array(BINS.n).fill(0);for(const m of M.marbles){const p=m.getPosition();const i=Math.floor((p.x-BINS.x0)/BINS.w);if(p.y>45.5&&i>=0&&i<BINS.n)M.counts[i]++}
     M.binsOpen=true;ev('sampled');for(const m of M.marbles)m.setAwake(true);after(60,()=>stage('output'))}}
  for(const f of M.bins)swing(f.b,M.binsOpen?f.s*1.5:0,9);
  // output pan with the shutter's weight on the other end of the rope
  {const v=pan.getLinearVelocity().y;pan.applyForceToCenter(V(0,-(panm+shutterM)*G-1.6*v),M.binsOpen)}
  if(M.binsOpen&&!M.done&&M.open()>.985){M.doneT=(M.doneT||0)+1;if(M.doneT===30){M.done=true;M.result=Math.round(M.read());stage('done',{n:M.result});ev('ding')}}
  // the engineer on call: a nudge if something that should be moving is not
  for(const c of watch)if(!c.off){if(c.on()){const p=c.b.getPosition();const dx=p.x-c.x,dy=p.y-c.y;if(dx*dx+dy*dy>.0225){c.x=p.x;c.y=p.y;c.t=t}
    else if(t-c.t>420){c.t=t;M.nudges++;c.b.setAwake(true);c.b.applyLinearImpulse(V((rand()-.5)*c.b.getMass()*4,-c.b.getMass()*3),p,true);ev('nudge',{x:p.x,y:p.y})}}else{c.t=t}}
  w.step(DT,8,4);
  if(M.live&&!M.done){let s=0;for(const b of M.balls)if(b.isAwake()&&b.state!=='queue')s+=b.getLinearVelocity().length();s+=M.answer.isAwake()?M.answer.getLinearVelocity().length():0;if(M.plugOpen)for(const m of M.marbles)if(m.isAwake())s+=m.getLinearVelocity().length();M.rolled+=s*DT}
 };
 M.balls.forEach(b=>guard(b,()=>b.state==='go'||(b.state==='chain'&&!M.fired&&!b.th)));
 guard(M.answer,()=>['pipe0','pipe'].includes(M.answer.state)||(M.answer.state==='rail'&&!M.gates.some(g=>g.wait&&!g.open)));
 guard(M.router,()=>M.shelfOpen&&M.answer.state==='wait');
 for(let i=0;i<300;i++){M.step();M.tick--}M.events.length=0;
 if(n){const a=M.balls[0].getPosition(),b=M.balls[1].getPosition();cx=(a.x+b.x)/2+.035;cyDown=(a.y+b.y)/2-.56;cyUp=cyDown-1;cleaver.setPosition(V(cx,cyUp))}M.balls.forEach(b=>b.a0=b.getAngle());
 return M}
let PH=.0,BV=2.2;
root.Machine={build,DT,R,MAXLEN,FY,RAMPS,SLABS,WALLS,PIPE,TOWER,WHEEL,BARS,EXPERTS,EXP,PEGS,BINS,PAN,GATES,STEP,setPhase:p=>PH=p,setBV:v=>BV=v};
})(typeof window!=='undefined'?window:globalThis);
