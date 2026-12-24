// Who is in the van. Each person draws onto a 460 x 500 card with the middle of the head at (230,190).
(function(){
const {mix,P,line,brush,head,hand,arm}=Fig;
const base={w:80,jaw:52,chin:110,eyeA:24,eyeW:1,eyeH:1,eyeTilt:3,noseW:17,noseY:42,mouthA:15,mouthY:70,lipT:7,lipB:8,browT:9,lash:4.2,line:'#2a1522',age:0};
const S={
 ines:{...base,w:77,jaw:46,chin:104,skin:'#b9764a',shade:'#74382f',light:'#efb582',blush:'#d2573f',blushA:'rgba(214,84,58,.42)',lip:'#b04a44',iris:'#5a3018',brow:'#24131a',line:'#24121a',lash:6.4,eyeW:1.1,eyeH:1.12,eyeTilt:5,noseW:17,lipT:9,lipB:11,browT:9},
 ruth:{...base,w:76,jaw:48,chin:106,skin:'#efc2a3',shade:'#b46a62',light:'#ffe9d4',blush:'#e0705f',blushA:'rgba(226,98,84,.45)',lip:'#c4544f',iris:'#4f7f8f',brow:'#a79ea4',line:'#4a2734',lash:3.4,eyeH:.86,eyeW:.95,eyeTilt:-2,noseW:15.5,age:1,browT:6.5,lipT:5,lipB:6.5,bags:.4},
 tomas:{...base,w:78,jaw:56,chin:113,skin:'#dca57c',shade:'#8a4e49',light:'#fbd2a6',blush:'#cf6b52',blushA:'rgba(204,92,70,.35)',lip:'#b3665a',iris:'#5d6a3a',brow:'#38221f',line:'#2d1620',browT:12,noseW:18,noseY:45,mouthY:73,bags:.7,bag:'#7a4a68',lipT:5,eyeTilt:-1,age:.25},
 deng:{...base,w:82,jaw:58,chin:108,skin:'#e4b184',shade:'#a05f4a',light:'#ffdcae',blush:'#d97a55',blushA:'rgba(214,106,70,.35)',lip:'#b9685a',iris:'#2b1a18',brow:'#2a2226',line:'#2b1a20',eyeH:.74,eyeW:1.02,eyeTilt:2,noseW:19,noseY:39,browT:8.5,age:.8,lipT:5.5,bags:.35},
 bo:{...base,w:76,jaw:50,chin:108,skin:'#7a4a35',shade:'#3f1f25',light:'#b8795a',blush:'#a5442f',blushA:'rgba(160,60,40,.35)',lip:'#8c4640',iris:'#26140f',brow:'#170e14',line:'#170c14',noseW:20,lipT:9,lipB:11,browT:9},
 pia:{...base,w:75,jaw:45,chin:103,skin:'#f0c6aa',shade:'#bc7269',light:'#fff0de',blush:'#ea7a6b',blushA:'rgba(236,110,98,.5)',lip:'#cf5a5c',iris:'#3f6f5a',brow:'#8a4326',line:'#4a2028',lash:5.5,eyeH:1.1},
 noor:{...base,w:75,jaw:46,chin:104,skin:'#cf9468',shade:'#86483e',light:'#f4c598',blush:'#cf5b48',blushA:'rgba(207,85,66,.4)',lip:'#b1504a',iris:'#3a2115',brow:'#241318',lash:6.4,eyeW:1.1,eyeH:1.1,line:'#24121a',hideEars:true},
 sami:{...base,w:76,jaw:48,chin:107,skin:'#eebf9b',shade:'#b26a58',light:'#ffe6cb',blush:'#e2674e',blushA:'rgba(228,92,66,.5)',lip:'#c4645a',iris:'#3f6d86',brow:'#9a4a22',line:'#4a2222',browT:9.5,bags:.9,bag:'#97587a',eyeH:1.02},
 you:{...base,skin:'#cf9a74',shade:'#84483f',light:'#f3c79c',blush:'#cf5b48',blushA:'rgba(207,85,66,.3)',lip:'#a5574c',iris:'#6b3d1c',brow:'#2c1a1c',line:'#28141c',browT:10,bags:.5,bag:'#7a4a68',lash:4.6}
};

// ---- hair ----
const curls=(c,seed,n,rx,ry,cy,r,cols,a0=0,a1=6.283)=>{let q=seed;const R=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<n;i++){const a=a0+(a1-a0)*R(),k=.55+.45*Math.sqrt(R());P(c,c=>c.arc(Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k,r*(.7+.6*R()),0,7),cols[i%cols.length])}};
S.ines.back=(c)=>{P(c,c=>{c.ellipse(0,-22,134,128,0,0,7)},'#1d1220');curls(c,77,74,140,132,-20,24,['#1d1220','#1d1220','#2b1a2c'])};
S.ines.front=(c,p,s,k)=>{const dx=k.sy(0)*18;c.save();c.translate(dx,p.pitch*5);P(c,c=>{c.moveTo(-90,18);c.bezierCurveTo(-94,-60,-62,-60,-40,-78);c.bezierCurveTo(-10,-70,30,-88,48,-72);c.bezierCurveTo(74,-58,92,-50,90,16);c.bezierCurveTo(130,-50,96,-150,0,-150);c.bezierCurveTo(-100,-150,-130,-50,-90,18)},'#1d1220');
  curls(c,31,34,104,62,-92,20,['#1d1220','#271828','#33213a'],3.3,6.2);for(const [x,y,r] of[[-70,-96,13],[-34,-124,15],[14,-130,14],[58,-108,14],[88,-64,11],[-96,-50,11]])line(c,3,'rgba(150,120,190,.35)',c=>c.arc(x,y,r,3.6,5.6));c.restore()};
S.ines.ear=(c,x,y,sd)=>line(c,4,'#ffce4a',c=>c.arc(x+sd*3,y+17,15,0,7));

S.ruth.back=(c)=>P(c,c=>{c.moveTo(-96,-20);c.bezierCurveTo(-104,-160,104,-160,96,-20);c.bezierCurveTo(104,50,98,84,82,98);c.lineTo(-82,98);c.bezierCurveTo(-98,84,-104,50,-96,-20)},'#a9a2ae');
S.ruth.front=(c,p,s,k)=>{const d=k.sy(0)*16;P(c,c=>{c.moveTo(-86,92);c.bezierCurveTo(-106,50,-104,-10,-94,-50);c.bezierCurveTo(-74,-150,76,-152,95,-50);c.bezierCurveTo(105,-8,106,52,86,92);c.bezierCurveTo(80,60,86,10,72+d*.4,-22);c.bezierCurveTo(70,-60,58,-76,40+d,-86);c.bezierCurveTo(10+d,-50,-40+d,-34,-72+d*.4,-28);c.bezierCurveTo(-84,10,-80,60,-86,92)},'#dcd8dc');
  for(const [a,b,e,f] of[[-30,-128,-84,-40],[0,-132,-62,-44],[34,-126,-20,-56],[52,-118,86,-30],[66,-100,94,20],[-70,-96,-94,30]])line(c,3.2,'rgba(120,108,132,.5)',c=>{c.moveTo(a,b);c.quadraticCurveTo((a+e)/2+(e<a?-16:16),(b+f)/2-10,e+(e<0?1:-1)*0,f)});
  for(const [a,b,e,f] of[[-14,-130,-72,-40],[46,-124,80,-50]])line(c,4,'rgba(255,255,255,.65)',c=>{c.moveTo(a,b);c.quadraticCurveTo((a+e)/2+(e<a?-18:18),(b+f)/2-8,e,f)})};
S.ruth.glasses=(c,ex,Y,k)=>{for(const e of ex){P(c,c=>c.ellipse(e.x,Y(3),30*e.sx+1,27,0,0,7),'rgba(255,255,255,.13)');line(c,5.5,'#c8283c',c=>c.ellipse(e.x,Y(3),30*e.sx+1,27,0,0,7));line(c,2.6,'rgba(255,255,255,.75)',c=>c.ellipse(e.x,Y(3),22*e.sx,19,0,3.6,4.5))}
  line(c,5,'#c8283c',c=>{c.moveTo(ex[0].x+29*ex[0].sx,Y(-1));c.quadraticCurveTo((ex[0].x+ex[1].x)/2,Y(-9),ex[1].x-29*ex[1].sx,Y(-1))})};
S.ruth.ear=(c,x,y,sd)=>P(c,c=>c.arc(x,y,6,0,7),'#3fb7a4');

S.tomas.back=(c)=>P(c,c=>c.ellipse(0,-42,88,84,0,0,7),'#33201e');
const tomHair=(tidy)=>(c,p,s,k)=>{const d=k.sy(0)*16;c.save();c.translate(d,p.pitch*4);P(c,c=>{c.moveTo(-86,-4);c.bezierCurveTo(-100,-60,-88,-128,-20,-142);c.bezierCurveTo(50,-154,98,-110,88,-4);c.bezierCurveTo(80,-26,80,-50,70,-62);if(tidy){c.bezierCurveTo(40,-92,-10,-88,-66,-60)}else{c.lineTo(52,-46);c.lineTo(42,-72);c.lineTo(20,-44);c.lineTo(8,-74);c.lineTo(-18,-46);c.lineTo(-28,-72);c.lineTo(-52,-44);c.lineTo(-58,-66)}c.bezierCurveTo(-78,-46,-78,-24,-86,-4)},'#3b2521');
  const Q=tidy?[[-50,-118,-10,-94],[-20,-128,30,-98],[20,-130,60,-90]]:[[-70,-110,-98,-128],[-30,-136,-44,-160],[12,-140,24,-166],[54,-126,78,-142],[-20,-120,-30,-70],[14,-122,18,-66],[48,-112,50,-60]];for(const q of Q)brush(c,[[q[0],q[1]],[(q[0]+q[2])/2+5,(q[1]+q[3])/2],[q[2],q[3]]],14,2,Q.indexOf(q)%2?'#4d322a':'#3b2521');c.restore()};
S.tomas.front=tomHair(false);
S.tomas.beard=(c,k,s)=>{const x=k.sy(0);c.save();c.globalAlpha=s.shaved?.12:.62;P(c,c=>{c.moveTo(-84,30);c.bezierCurveTo(-60,50,-52+x*40,60,-34+x*80,56);c.quadraticCurveTo(x*88,k.Y(48),34+x*80,56);c.bezierCurveTo(52+x*40,60,60,50,86,30);c.lineTo(80,130);c.lineTo(-80,130)},'#6b4038');c.restore();P(c,c=>c.ellipse(x*86,k.Y(s.mouthY+2),26,15,0,0,7),mix(s.skin,s.shade,s.shaved?0:.12))};

S.deng.back=(c)=>P(c,c=>c.ellipse(0,-40,87,80,0,0,7),'#1f1a24');
S.deng.front=(c,p,s,k)=>{const d=k.sy(0)*16;c.save();c.translate(d,p.pitch*4);P(c,c=>{c.moveTo(-85,2);c.bezierCurveTo(-98,-70,-80,-132,-10,-136);c.bezierCurveTo(70,-142,96,-90,86,2);c.bezierCurveTo(82,-30,80,-48,70,-60);c.bezierCurveTo(50,-86,10,-74,-40,-98);c.bezierCurveTo(-60,-84,-74,-60,-76,-40)},'#221c27');
  P(c,c=>{c.moveTo(-85,2);c.bezierCurveTo(-92,-34,-88,-60,-80,-74);c.bezierCurveTo(-76,-50,-78,-20,-85,2)},'#8d8792');P(c,c=>{c.moveTo(86,2);c.bezierCurveTo(93,-34,90,-58,82,-72);c.bezierCurveTo(78,-50,80,-20,86,2)},'#8d8792');
  for(const q of[[-36,-98,20,-122],[-28,-94,50,-108],[-10,-86,68,-84]])line(c,3,'rgba(140,140,190,.4)',c=>{c.moveTo(q[0],q[1]);c.quadraticCurveTo((q[0]+q[2])/2,q[3]-6,q[2],q[3])});c.restore()};

S.bo.back=c=>P(c,c=>c.ellipse(0,-46,84,84,0,0,7),'#16101a');
S.bo.front=(c,p,s,k)=>{const d=k.sy(0)*14;P(c,c=>{c.moveTo(-81+d*.3,-24);c.bezierCurveTo(-90,-90,-70,-138,0,-140);c.bezierCurveTo(72,-138,90,-90,81+d*.3,-24);c.lineTo(72+d*.5,-60);c.quadraticCurveTo(d,-84,-72+d*.5,-60)},'#16101a')};
S.pia.back=c=>P(c,c=>{c.moveTo(-88,-30);c.bezierCurveTo(-104,-150,104,-150,88,-30);c.bezierCurveTo(118,60,110,120,92,170);c.lineTo(-92,170);c.bezierCurveTo(-110,120,-118,60,-88,-30)},'#b9512a');
S.pia.front=(c,p,s,k)=>{const d=k.sy(0)*16;P(c,c=>{c.moveTo(-84,40);c.bezierCurveTo(-104,-60,-70,-140,0,-142);c.bezierCurveTo(74,-140,104,-60,84,40);c.bezierCurveTo(82,-10,74,-40,60+d,-58);c.quadraticCurveTo(d,-42,-60+d,-54);c.bezierCurveTo(-76,-40,-82,-10,-84,40)},'#cf6a34');for(let i=-3;i<4;i++)line(c,2.6,'rgba(120,40,20,.4)',c=>{c.moveTo(i*9,-136);c.quadraticCurveTo(i*20,-100,i*19+d,-56)})};
S.noor.back=c=>P(c,c=>{c.moveTo(0,-150);c.bezierCurveTo(-120,-150,-112,20,-104,150);c.lineTo(104,150);c.bezierCurveTo(112,20,120,-150,0,-150)},'#2a8f86');
S.noor.front=(c,p,s,k)=>{const d=k.sy(0)*12;P(c,c=>{c.moveTo(0,-150);c.bezierCurveTo(-120,-150,-116,40,-60,150);c.lineTo(60,150);c.bezierCurveTo(116,40,120,-150,0,-150);c.moveTo(d,-84);c.bezierCurveTo(52+d,-84,72+d,-40,71,10);c.bezierCurveTo(68,70,40,112,d*1.4,112);c.bezierCurveTo(-40,112,-68,70,-71,10);c.bezierCurveTo(-72+d,-40,-52+d,-84,d,-84)},'#34a89c');for(const q of[[-60,-110,-92,10],[60,-110,92,10],[-40,120,-74,40]])line(c,3,'rgba(10,70,70,.4)',c=>{c.moveTo(q[0],q[1]);c.quadraticCurveTo(q[2],(q[1]+q[3])/2-20,q[2],q[3])})};
const freck=(c,k)=>{let q=9;const R=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<34;i++){const a=-38+76*R(),y=10+34*R();P(c,c=>c.arc(80*k.sy(a),k.Y(y),1.7+R(),0,7),'rgba(176,84,48,.55)')}};
S.sami.beard=freck;S.pia.beard=freck;
S.sami.back=c=>P(c,c=>c.ellipse(0,-44,86,84,0,0,7),'#8f3d1a');
S.sami.front=(c,p,s,k)=>{const d=k.sy(0)*16;c.save();c.translate(d,0);P(c,c=>{c.moveTo(-84,-6);c.bezierCurveTo(-100,-90,-60,-146,6,-144);c.bezierCurveTo(80,-142,98,-80,85,-6);c.bezierCurveTo(80,-40,72,-58,58,-66);c.lineTo(30,-46);c.lineTo(22,-68);c.lineTo(-14,-40);c.lineTo(-20,-66);c.lineTo(-54,-44);c.bezierCurveTo(-76,-50,-78,-30,-84,-6)},'#b8511f');for(const q of[[-50,-110,-40,-56],[-10,-126,-4,-54],[30,-122,36,-56]])brush(c,[[q[0],q[1]],[(q[0]+q[2])/2+8,(q[1]+q[3])/2],[q[2],q[3]]],10,2,'#d56e2e');c.restore()};
S.you.back=c=>P(c,c=>c.ellipse(0,-44,90,88,0,0,7),'#2a1b20');
S.you.front=(c)=>{P(c,c=>{c.moveTo(-94,-34);c.bezierCurveTo(-98,-150,98,-150,94,-34);c.quadraticCurveTo(0,-62,-94,-34)},'#2d4fd0');P(c,c=>{c.moveTo(-97,-26);c.quadraticCurveTo(0,-56,97,-26);c.lineTo(96,-54);c.quadraticCurveTo(0,-86,-96,-54)},'#3f68ee')};

// ---- bodies ----
const neck=(c,s,dx=0,w=34)=>{P(c,c=>{c.moveTo(-w,60);c.bezierCurveTo(-w,110,-w-6,130,-w-22,150);c.lineTo(w+22,150);c.bezierCurveTo(w+6,130,w,110,w,60)},mix(s.skin,s.shade,.45));P(c,c=>{c.moveTo(-w,86);c.quadraticCurveTo(dx,146,w,86);c.lineTo(w,60);c.lineTo(-w,60)},mix(s.skin,s.shade,.85))};
const torso=(c,w,top,col)=>P(c,c=>{c.moveTo(-40,top);c.bezierCurveTo(-70,top+16,-w+20,top+22,-w+4,top+58);c.bezierCurveTo(-w-10,top+120,-w-12,top+180,-w-12,330);c.lineTo(w+12,330);c.bezierCurveTo(w+12,top+180,w+10,top+120,w-4,top+58);c.bezierCurveTo(w-20,top+22,70,top+16,40,top);c.quadraticCurveTo(0,top+30,-40,top)},col);
function scribble(c,x,y,w,n,gap,col,seed=5){let q=seed;const R=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<n;i++)line(c,2.6,col,c=>{c.moveTo(x,y+i*gap);c.lineTo(x+w*(i===n-1?.5:.8+.2*R()),y+i*gap)})}
function letter(c,x,y,a,w=120,h=150,col='#fff7e8'){c.save();c.translate(x,y);c.rotate(a);P(c,c=>c.rect(-w/2+5,-h/2+6,w,h),'rgba(40,10,30,.28)');P(c,c=>c.rect(-w/2,-h/2,w,h),col);scribble(c,-w/2+14,-h/2+22,w-28,Math.floor((h-36)/14),14,'rgba(70,60,110,.45)');c.restore()}
function plane(c,x,y,a,k=1,col='#fff'){c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);P(c,c=>{c.moveTo(48,-4);c.lineTo(-40,-34);c.lineTo(-24,-6)},col);P(c,c=>{c.moveTo(48,-4);c.lineTo(-24,-6);c.lineTo(-30,20)},mix(col,'#5a4a90',.42));P(c,c=>{c.moveTo(48,-4);c.lineTo(-24,-6);c.lineTo(-44,8)},mix(col,'#5a4a90',.14));c.restore()}
function card(c,x,y,a,k=1){c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);P(c,c=>c.rect(-35,-25,72,54),'rgba(40,10,30,.25)');P(c,c=>c.rect(-38,-29,72,54),'#ffe9b0');P(c,c=>{c.moveTo(-2,14);c.bezierCurveTo(-34,-8,-18,-24,-2,-10);c.bezierCurveTo(14,-24,30,-8,-2,14)},'#e2405a');c.restore()}
function youEyes(c,x,y,w,h){c.save();c.beginPath();c.rect(x-w/2,y-h/2,w,h);c.clip();const ink='#2b1c30';c.translate(x,y);const k=w/150;c.scale(k,k);line(c,3,ink,c=>c.roundRect?c.roundRect(-66,-32,132,60,20):c.rect(-66,-32,132,60));for(const sd of[-1,1]){line(c,3,ink,c=>{c.moveTo(sd*14,2);c.quadraticCurveTo(sd*30,-14,sd*48,0);c.quadraticCurveTo(sd*30,13,sd*14,2)});P(c,c=>c.arc(sd*31,0,6.5,0,7),ink);P(c,c=>c.arc(sd*31-2,-2,2,0,7),'#fff');line(c,5,ink,c=>{c.moveTo(sd*12,-16);c.quadraticCurveTo(sd*30,-25,sd*50,-15)});for(let i=0;i<5;i++)line(c,1.2,ink,c=>{c.moveTo(sd*(16+i*7),10+i%2*3);c.lineTo(sd*(24+i*7),19)})}c.restore()}

const wob=(t,f,a,ph=0)=>Math.sin(t*f+ph)*a;
const blink=(t,seed)=>{const u=(t+seed*1.7)%(3.6+seed%2);return u<.16?.05:1};

// t is time in seconds, v the person's state, a = {look:0..1 how much they look at the driver, jolt, talk}
const Cast={
 ines:{card:'#f5bd1f',draw(c,v,t,a){const hand=(c,x,y,g,f,s,o={})=>Fig.hand(c,x,y,g,f,s,{sleeve:'#f5b91c',...o});const s=S.ines,hot=[];const grid=v==='grid',show=v==='show',seen=a.look;
   neck(c,s);torso(c,146,122,'#f5b91c');
   P(c,c=>{c.moveTo(-8,150);c.lineTo(12,150);c.lineTo(16,340);c.lineTo(-10,340)},'#d8890f');line(c,5,'#c9780d',c=>{c.moveTo(-104,206);c.quadraticCurveTo(-92,270,-98,330)});line(c,5,'#c9780d',c=>{c.moveTo(104,206);c.quadraticCurveTo(92,270,98,330)});
   P(c,c=>{c.moveTo(-54,116);c.bezierCurveTo(-90,140,-60,176,-8,184);c.bezierCurveTo(-20,160,-36,140,-40,118)},'#ffd85c');P(c,c=>{c.moveTo(54,116);c.bezierCurveTo(90,140,60,176,10,184);c.bezierCurveTo(22,160,36,140,40,118)},'#ffd04a');
   const lookUp=show?1:grid?seen*.7:seen;const nod=(1-lookUp);
   head(c,s,{yaw:nod*-13+wob(t,.7,2),pitch:nod*.72-.05,roll:wob(t,.5,.02)+(show?.05:0),open:(grid?.72:1)*blink(t,1)*(1-nod*.35),gx:nod*-.5,gy:nod*.9,smile:show?.95:grid?-.25:.25+lookUp*.35,brow:lookUp*.5,worry:grid?.5:0,talk:a.talk,tired:grid?.8:0});
   // the pad
   const px=-18,py=246+(show?-26:0);
   if(show){c.save();c.translate(0,py-4);c.rotate(-.04+wob(t,1,.012));P(c,c=>c.rect(-117,-72,240,170),'rgba(50,15,30,.3)');P(c,c=>c.rect(-122,-80,240,170),'#fffaf0');youEyes(c,-2,2,214,130);c.restore();hand(c,-126,py+22,-.3,1,s,{curl:.9});hand(c,122,py+22,Math.PI+.3,-1,s,{curl:.9})}
   else if(grid){c.save();c.translate(px+10,py+16);c.rotate(-.05);P(c,c=>c.rect(-110,-72,230,190),'#fffaf0');for(let i=0;i<8;i++){const x=-100+i%4*54,y=-62+(i>>2)*66,done=i<3+(a.day>4?4:0);line(c,2.4,'#5a4a70',c=>c.rect(x,y,46,56));if(done){P(c,c=>c.rect(x+3,y+3,40,50),['#8fb8d8','#e8a08a','#b8c88a'][i%3]);P(c,c=>c.arc(x+23,y+26,11,0,7),'#fff3')}else scribble(c,x+12,y+30,22,1,8,'#b8aecb')}c.restore();const j=wob(t,7,5)*(1-lookUp);hand(c,60+j,py+58,2.7,-1,s,{curl:.8});brush(c,[[36+j,py+38],[-4+j,py+2]],8,4,'#2d6cdf')}
   else{const hide=lookUp;c.save();c.translate(px+6,py+20+hide*18);c.rotate(-.1+hide*.16);P(c,c=>{c.moveTo(-104,-64);c.lineTo(104,-52);c.lineTo(112,110);c.lineTo(-116,110)},'#cf4b2f');P(c,c=>{c.moveTo(-98,-68);c.lineTo(100,-57);c.lineTo(107,110);c.lineTo(-110,110)},'#fffaf0');
     c.globalAlpha=.8;for(let i=0;i<9;i++)line(c,2,'#6b5a82',c=>{c.moveTo(-52+i*10,-24+i%3*7);c.quadraticCurveTo(-40+i*10,-6,-58+i*12,14+i%2*9)});line(c,3,'#3a2a4a',c=>{c.moveTo(-56,-4);c.quadraticCurveTo(-30,-30,0,-6);c.quadraticCurveTo(-30,14,-56,-4)});P(c,c=>c.arc(-28,-6,8,0,7),'#3a2a4a');c.globalAlpha=1;c.restore();
     const j=(1-hide)*wob(t,9,8),j2=(1-hide)*wob(t,5.3,5);
     if(hide<.6){brush(c,[[62+j,py+34+j2],[14+j,py-2+j2]],8,3.4,'#2a2a34');hand(c,86+j,py+52+j2,Math.PI+.62,-1,s,{curl:.85})}else{hand(c,44,py+34,Math.PI+.12,-1,s,{curl:.25});hand(c,-62,py+50,-.1,1,s,{curl:.25})}
     hot.push({id:'drawing',x:-20,y:py+10})}
   return hot}},
 ruth:{draw(c,v,t,a){const hand=(c,x,y,g,f,s,o={})=>Fig.hand(c,x,y,g,f,s,{sleeve:'#e4553f',...o});const s=S.ruth,hot=[];const cry=v==='cry'||v==='double',laugh=v==='laugh',idle=v==='idle',look=a.look;
   neck(c,s,0,31);torso(c,142,124,'#e4553f');
   P(c,c=>{c.moveTo(-46,126);c.bezierCurveTo(-80,146,-40,250,-6,330);c.lineTo(10,330);c.bezierCurveTo(44,250,80,146,46,126);c.quadraticCurveTo(0,176,-46,126)},'#a92f38');
   P(c,c=>{c.moveTo(-62,112);c.bezierCurveTo(-76,150,-20,176,6,174);c.bezierCurveTo(44,172,76,146,62,110);c.bezierCurveTo(30,140,-30,140,-62,112)},'#1f9c93');P(c,c=>{c.moveTo(-14,164);c.lineTo(26,166);c.lineTo(40,262);c.lineTo(2,268)},'#23aea2');for(let i=0;i<4;i++)line(c,3,'#0f6f70',c=>{c.moveTo(6+i*9,250);c.lineTo(8+i*9,266)});
   const idleLook=idle?Math.sin(t*.35)>.2?1:0:0;
   head(c,s,{yaw:idle?(look>.5?0:24):-7+wob(t,.5,3),pitch:idle?.1:cry?.42*(1-look*.7):laugh?.3*(1-look):.6*(1-look),roll:cry?-.07:laugh?.05:wob(t,.4,.015),open:(cry?.62:idle?.82:.9)*blink(t,2),gx:idle&&look<.5?.8:0,gy:idle?0:(1-look)*.8,smile:laugh?1:cry?-.55:idle?-.2:.05,laugh:laugh?.9+wob(t,5,.2):0,worry:cry?1:idle?.45:.1,brow:laugh?.6:0,wet:cry,tear:cry?.3+((t*.33)%1)*.7:0,talk:a.talk});
   if(idle){ // hands with nothing in them, on her bag
     P(c,c=>{c.moveTo(-120,262);c.quadraticCurveTo(0,238,120,262);c.lineTo(128,340);c.lineTo(-128,340)},'#5b2947');line(c,9,'#7a3a5c',c=>{c.moveTo(-60,256);c.quadraticCurveTo(0,190,60,256)});P(c,c=>c.arc(0,262,9,0,7),'#f0c04a');
     hand(c,-46,252,.12,1,s,{curl:.15});hand(c,46,254,Math.PI-.12,-1,s,{curl:.15});hot.push({id:'idle',x:0,y:238})}
   else{const n=v==='double'?7:2;for(let i=n;i>0;i--)letter(c,-34-i*5,262+i*(n>3?-9:4)+(n>3?30:0),-.1-i*.035+(i%2?.05:0),150,170,i%2?'#f3e6d2':'#fbf0de');
     letter(c,-26,262,-.07+wob(t,.8,.01),152,176);hand(c,-100,296,-.5,1,s,{curl:.75});
     if(laugh){card(c,84,226,.16+wob(t,2,.02),1.35);hand(c,122,266,Math.PI+.7,-1,s,{curl:.8})}
     else{if(cry){const y=150+wob(t,.9,5);P(c,c=>{c.moveTo(48,y-50);c.lineTo(88,y-44);c.lineTo(92,y+4);c.lineTo(58,y+12);c.lineTo(40,y-14)},'#fff');hand(c,86,y+14,-2.0,1,s,{curl:.7,k:.95});hot.push({id:'cry',x:20,y:40})}
       else hand(c,64,294,Math.PI+.42,-1,s,{curl:.7});
       card(c,112,292,.18,1);hot.push({id:'card',x:112,y:290})}}
   return hot}},
 tomas:{draw(c,v,t,a){const hand=(c,x,y,g,f,s,o={})=>Fig.hand(c,x,y,g,f,s,{sleeve:'#2f6e58',...o});const housed=v==='housed'||v==='housed2';const s={...S.tomas,shaved:housed,bags:housed?.2:.8,front:tomHair(housed)},hot=[];const asleep=v==='asleep'||v==='ill',look=a.look;
   if(!housed){ // blanket roll and bag behind his shoulder
     c.save();c.translate(108,196);c.rotate(.35);P(c,c=>c.ellipse(0,0,86,42,0,0,7),'#e8631c');for(let i=-2;i<3;i++)line(c,5,i%2?'#ffb347':'#b83a14',c=>c.ellipse(i*24,0,7,41,0,-1.6,1.6));P(c,c=>c.ellipse(-70,0,16,36,0,0,7),'#c24a14');line(c,4,'#ff9b45',c=>{for(let r=0;r<13;r+=.4)c.lineTo(-70+Math.cos(r)*r*1.0,Math.sin(r)*r*2.3)});c.restore();hot.push({id:'blanket',x:140,y:190})}
   neck(c,s,0,38);torso(c,152,124,'#2f6e58');
   P(c,c=>{c.moveTo(-10,150);c.lineTo(12,150);c.lineTo(14,340);c.lineTo(-12,340)},'#1d4c41');line(c,4,'#d9b25c',c=>{c.moveTo(1,186);c.lineTo(1,340)});line(c,4,'#204f43',c=>{c.moveTo(-104,210);c.quadraticCurveTo(-90,280,-96,330)});
   for(const sd of[-1,1]){P(c,c=>{c.moveTo(sd*30,116);c.bezierCurveTo(sd*110,112,sd*112,170,sd*26,208);c.bezierCurveTo(sd*6,186,sd*4,160,sd*30,116)},'#f1ddb8');let q=11;for(let i=0;i<9;i++){q=(q*37)%101;P(c,c=>c.arc(sd*(26+q*.62),136+(i*29%60),9,0,7),i%2?'#fbeccd':'#dcc197')}}
   if(!housed){P(c,c=>c.rect(-118,238,62,60),'#27604d');line(c,3,'#1d4c41',c=>c.rect(-118,238,62,60));if(!asleep||true){c.save();c.translate(-88,238);c.rotate(-.12);P(c,c=>c.roundRect?c.roundRect(-4,-52,8,64,3):c.rect(-4,-52,8,64),'#4fc3e8');P(c,c=>c.rect(-6,-54,12,20),'#eaf9ff');c.restore();P(c,c=>c.rect(-118,240,62,20),'#2f6e58')}}
   head(c,s,asleep?{yaw:20,pitch:.36,roll:.3+wob(t,.9,.012)+a.jolt*.12,open:0,smile:-.15,talk:.12+wob(t,.9,.08),tired:1,brow:-.3}
     :housed?{yaw:v==='housed2'?look*-2-2:-30+look*8,pitch:.05,roll:0,open:.9*blink(t,3),gx:v==='housed2'?0:-.8,smile:-.05,brow:-.2,talk:a.talk}
     :{yaw:8+wob(t,.4,4)-look*8,pitch:.3*(1-look),roll:.06,open:.55*blink(t,3)*(1-.5*Math.max(0,Math.sin(t*.8))),gy:.4*(1-look),smile:look*.3,tired:1,talk:a.talk});
   if(asleep)hot.push({id:'asleep',x:16,y:0});
   if(housed){const kx=36,ky=262+wob(t,2,3);hand(c,86,276,Math.PI+.3,-1,s,{curl:.8});line(c,4,'#ffd45c',c=>c.arc(kx+8,ky,13,0,7));P(c,c=>{c.rect(kx-10,ky+12,9,46)},'#ffd45c');P(c,c=>c.rect(kx-10,ky+42,19,6),'#ffd45c');P(c,c=>c.arc(kx-5,ky+12,11,0,7),'#ffd45c');P(c,c=>{c.rect(kx+16,ky+8,26,38)},'#e2405a')}
   else{P(c,c=>c.ellipse(-20,322,60,40,0,0,7),'#3a7d66');hand(c,-52,300,.2,1,s,{curl:.5});hand(c,36,304,Math.PI-.2,-1,s,{curl:.5})}
   if(v==='ill'){c.save();c.globalAlpha=.9;P(c,c=>{c.moveTo(-160,190);c.bezierCurveTo(-60,150,60,220,160,180);c.lineTo(166,340);c.lineTo(-166,340)},'#e8631c');for(let i=0;i<5;i++)line(c,6,i%2?'#ffb347':'#b83a14',c=>{c.moveTo(-162,216+i*28);c.bezierCurveTo(-60,176+i*28,60,246+i*28,162,206+i*28)});c.restore()}
   return hot}},
 deng:{draw(c,v,t,a){const hand=(c,x,y,g,f,s,o={})=>Fig.hand(c,x,y,g,f,s,{sleeve:'#26397a',...o});const s=S.deng,hot=[];const team=v==='team',look=a.look;
   neck(c,s,0,38);torso(c,154,124,'#26397a');P(c,c=>{c.moveTo(-40,126);c.lineTo(0,250);c.lineTo(40,126);c.quadraticCurveTo(0,164,-40,126)},'#f4efe6');P(c,c=>{c.moveTo(-14,158);c.lineTo(14,158);c.lineTo(20,300);c.lineTo(0,330);c.lineTo(-18,300)},'#e39a1c');P(c,c=>{c.moveTo(-15,150);c.lineTo(15,150);c.lineTo(10,176);c.lineTo(-10,176)},'#c47c10');for(let i=0;i<4;i++)line(c,4,'#ffc04a',c=>{c.moveTo(-17,196+i*26);c.lineTo(16,186+i*26)});
   for(const sd of[-1,1]){P(c,c=>{c.moveTo(sd*40,118);c.lineTo(sd*72,142);c.lineTo(sd*60,196);c.lineTo(sd*84,206);c.lineTo(sd*6,340);c.lineTo(sd*2,268)},'#1c2b60')}
   const laugh=team?Math.max(0,Math.sin(t*1.1)):0;
   head(c,s,team?{yaw:20*Math.sin(t*.7)*(1-look),pitch:0,roll:wob(t,1.1,.04),open:.95*blink(t,4),smile:.95,laugh:laugh*.8,brow:.7,talk:a.talk}
     :{yaw:wob(t,.45,5)-4*(1-look),pitch:.62*(1-look),roll:wob(t,.3,.02),open:.92*blink(t,4),gy:(1-look)*.8,smile:look*.75-.12,brow:look*.4,worry:(1-look)*.5,talk:a.talk});
   if(team){hand(c,-104,262+wob(t,3,10),-1.1,1,s,{curl:.1});plane(c,-96,190+wob(t,3,10),-.5,1.1,'#ffe07a')}
   else{ // the briefcase, open, with nothing in it but folded paper
     P(c,c=>{c.moveTo(-138,212);c.lineTo(138,212);c.lineTo(150,262);c.lineTo(-150,262)},'#7a3f22');P(c,c=>{c.moveTo(-124,222);c.lineTo(124,222);c.lineTo(134,262);c.lineTo(-134,262)},'#f1d9b0');P(c,c=>c.rect(-154,262,308,80),'#8f4c28');line(c,3,'#5e2e18',c=>{c.moveTo(-154,264);c.lineTo(154,264)});P(c,c=>c.rect(-100,256,26,18),'#f2c14a');P(c,c=>c.rect(74,256,26,18),'#f2c14a');
     hot.push({id:'empty',x:-92,y:240});
     const f=(Math.sin(t*1.6)+1)/2;plane(c,58,214+wob(t,1.6,3),-.18-f*.1,1.2);plane(c,118,238,.3,.8,'#cfe4ff');hand(c,18,232,-.1,1,s,{curl:.7,k:.95,el:[-40,390]});hand(c,106,206+f*4,Math.PI-.3,-1,s,{curl:.5+f*.4,k:.95});hot.push({id:'planes',x:84,y:206})}
   return hot}},
 bo:{draw(c,v,t,a){const hand=(c,x,y,g,f,s,o={})=>Fig.hand(c,x,y,g,f,s,{sleeve:'#9a7fe0',...o});const s=S.bo;neck(c,s);torso(c,144,122,'#9a7fe0');P(c,c=>{c.moveTo(-50,120);c.quadraticCurveTo(0,176,50,120);c.lineTo(40,146);c.quadraticCurveTo(0,190,-40,146)},'#c2aef5');for(let i=0;i<5;i++)line(c,3,'#8168c8',c=>{c.moveTo(-110+i*55,210);c.lineTo(-112+i*56,330)});head(c,s,{yaw:-24+a.look*16+wob(t,.6,3),pitch:.4*(1-a.look),open:blink(t,5),gx:-.4,gy:.4,smile:.35,talk:a.talk});letter(c,-60,280,-.12,140,160);hand(c,20,300,Math.PI+.2,-1,s,{curl:.7});return[]}},
 pia:{draw(c,v,t,a){const hand=(c,x,y,g,f,s,o={})=>Fig.hand(c,x,y,g,f,s,{sleeve:'#f2f0e6',...o});const s=S.pia;neck(c,s);torso(c,130,124,'#f2f0e6');for(const y of[214,268])P(c,c=>{c.moveTo(-136,y);c.quadraticCurveTo(0,y+10,136,y);c.lineTo(139,y+28);c.quadraticCurveTo(0,y+38,-139,y+28)},'#e2405a');head(c,s,{yaw:22+wob(t,.8,4),pitch:0,open:blink(t,6),smile:.9,laugh:Math.max(0,Math.sin(t*1.1-.4)),brow:.4});return[]}},
 noor:{draw(c,v,t,a){const hand=(c,x,y,g,f,s,o={})=>Fig.hand(c,x,y,g,f,s,{sleeve:'#d9672f',...o});const s=S.noor;torso(c,136,130,'#d9672f');head(c,s,{yaw:-18+wob(t,.7,5),open:blink(t,7),smile:.7,laugh:Math.max(0,Math.sin(t*1.1-.8))*.7});plane(c,-20,262,-.2,1.2,'#cfe4ff');hand(c,40,280,Math.PI+.2,-1,s,{curl:.6});return[]}},
 sami:{draw(c,v,t,a){const s=S.sami;head(c,s,{yaw:a.yaw||0,pitch:a.pitch||0,open:(a.open==null?1:a.open)*blink(t,2),gx:a.gx||0,gy:a.gy||0,smile:a.smile||0,brow:a.brow||0,tired:1,worry:.3});return[]}},
 you:{draw(c,v,t,a){head(c,S.you,{yaw:a.yaw||0,pitch:a.pitch||0,open:(a.open==null?1:a.open)*blink(t,3),gx:a.gx||0,gy:a.gy||0,brow:a.brow||0});return[]}}
};
window.Cast=Cast;window.CastSpec=S;window.Props={plane,card,letter,youEyes,scribble};
})();
