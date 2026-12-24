// The inside of the van, painted: dashboard, wheel and hands, mirror frame, back seats, the view from the back seat.
(function(){
const {P,line,brush,hand,mix,head}=Fig;
const rr=(c,x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
function fit(cv,x,y,w,h,k){cv.width=Math.max(1,Math.round(w*k));cv.height=Math.max(1,Math.round(h*k));cv.style.width=w+'px';cv.style.height=h+'px';cv.style.left=x+'px';cv.style.top=y+'px';const c=cv.getContext('2d');c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h);return c}
// where everything sits for this screen
function layout(W,H,big){const short=H<500,tall=H>W,L={W,H,short,tall};
 if(short){L.mh=big?150:134;L.mw=Math.min(W*.5,L.mh*2.3);L.mx=(W-L.mw)/2;L.my=12;L.pw=Math.min(W*.6,520);L.ph=86;L.pw=Math.min(W*.56,480);L.ph=92;L.px=14;L.py=H-L.ph-10;L.D=Math.min(W*.42,370);L.dash=H-124;L.font=18}
 else{L.mw=tall?Math.min(W-18,720):Math.min(W*.6,820);L.mh=tall?Math.min(L.mw*(big?.60:.49),H*.27):H*(big?.36:.31);L.mw=Math.min(L.mw,L.mh*2.3);L.mx=(W-L.mw)/2;L.my=tall?62:20;L.pw=Math.min(W-28,560);L.ph=tall?(W<360?134:126):112;L.px=(W-L.pw)/2;L.D=Math.min(W*1.06,tall?620:560);L.wy=Math.min(150,H*.17);L.py=H-L.wy-L.ph-(tall?8:6);L.dash=L.py-26;L.font=W<360?18:tall&&W<700?20:22}
 L.wc=short?H-104+L.D*.47:H-L.wy+L.D*.47;L.wx=short?L.px+L.pw+(W-L.px-L.pw)/2:W/2;return L}

function mirrorFrame(c,L){const {mx,my,mw,mh}=L,r=Math.min(38,mh*.24);
 line(c,18,'#0e1338',c=>{c.moveTo(L.W/2,-10);c.lineTo(L.W/2,my)});
 P(c,c=>{rr(c,mx-9,my-9,mw+18,mh+20,r+9);rr(c,mx,my,mw,mh,r)},null);c.fillStyle='#0c1030';c.fill('evenodd');
 line(c,2,'rgba(150,170,255,.55)',c=>{c.moveTo(mx+r,my-8);c.lineTo(mx+mw-r,my-8)});line(c,1.5,'rgba(255,255,255,.18)',c=>rr(c,mx+.5,my+.5,mw-1,mh-1,r))}
function pillars(c,L){const {W,H,dash}=L;const top=L.short?10:L.tall?L.my+26:26,w=L.short?26:L.tall?15:W*.05;
 P(c,c=>{c.rect(0,0,W,top-14);},'#121747');P(c,c=>{c.moveTo(0,top-14);c.lineTo(W,top-14);c.lineTo(W,top);c.quadraticCurveTo(W/2,top-13,0,top)},'#1d2566');
 for(const s of[0,1]){c.save();if(s){c.translate(W,0);c.scale(-1,1)}P(c,c=>{c.moveTo(-1,0);c.lineTo(w*1.25,top-8);c.quadraticCurveTo(w*.7,(top+dash)/2,w*.35,dash+30);c.lineTo(-1,dash+30)},'#1a2160');P(c,c=>{c.moveTo(w*1.25,top-8);c.quadraticCurveTo(w*.7,(top+dash)/2,w*.35,dash+30);c.lineTo(w*.35-4,dash+30);c.quadraticCurveTo(w*.5,(top+dash)/2,w*.95,top-8)},'#3a48a8');c.restore()}}
function dash(cv,L,k,opt={}){const c=fit(cv,0,0,L.W,L.H,k);const {W,H,dash:d}=L;pillars(c,L);
 // the shelf under the windscreen
 P(c,c=>{c.moveTo(0,d+16);c.quadraticCurveTo(W/2,d-14,W,d+16);c.lineTo(W,H);c.lineTo(0,H)},'#1a2160');P(c,c=>{c.moveTo(0,d+16);c.quadraticCurveTo(W/2,d-14,W,d+16);c.lineTo(W,d+25);c.quadraticCurveTo(W/2,d-4,0,d+25)},'#4454c4');
 const g=c.createLinearGradient(0,d,0,H);g.addColorStop(0,'rgba(60,70,170,.0)');g.addColorStop(1,'rgba(6,8,36,.72)');P(c,c=>c.rect(0,d+18,W,H),g);
 if(!L.short){const y=L.py+L.ph+15;line(c,5,'#ff6a55',c=>{c.moveTo(0,y+10);c.quadraticCurveTo(W/2,y-3,W,y+10)});
  for(const s of[0,1]){const vx=s?W-34:34,sp=(W-L.pw)/2;if(sp>90){const q=sp/2;for(let i=0;i<5;i++)line(c,7,'#0d1238',c=>{const x=s?W-q:q;c.moveTo(x-34,L.py+20+i*17);c.lineTo(x+34,L.py+20+i*17)})}}}
 // Ida's screen
 P(c,c=>rr(c,L.px-7,L.py-7,L.pw+14,L.ph+14,20),'#0a0e30');P(c,c=>rr(c,L.px,L.py,L.pw,L.ph,14),'#121a58');line(c,2,'#5a6ae0',c=>rr(c,L.px,L.py,L.pw,L.ph,14));
 mirrorFrame(c,L);}
function grip(c,x,y,a,flip,o){ // one hand closed round the rim
 c.save();c.translate(x,y);c.rotate(a);c.scale(flip*o.k,o.k);const s=CastSpec.you,sk=o.glove||s.skin,sh=o.glove?mix(o.glove,'#10062a',.4):mix(s.skin,s.shade,.8),lt=o.glove?mix(o.glove,'#ffffff',.25):s.light;
 if(!o.bareArm){brush(c,[[-150,150],[-95,86],[-48,34]],92,64,'#e8902a');brush(c,[[-150,176],[-92,108],[-46,52]],46,24,'#b3601c');line(c,17,mix('#e8902a','#1a0a30',.35),c=>{c.moveTo(-66,8);c.lineTo(-24,56)})}
 // a closed fist on the rim: the fingers go over and away, so we mostly see the back of the hand
 for(let i=0;i<4;i++){const fx=-36+i*21,fy=-16-[0,7,8,2][i];line(c,23,sh,c=>{c.moveTo(fx+2,fy+4);c.lineTo(fx+5,fy-7)});line(c,19,mix(sk,sh,.22),c=>{c.moveTo(fx,fy+4);c.lineTo(fx+3,fy-7)})}
 P(c,c=>{c.moveTo(-62,26);c.bezierCurveTo(-64,0,-60,-20,-40,-25);c.bezierCurveTo(-14,-34,18,-35,36,-22);c.bezierCurveTo(54,-6,44,34,16,50);c.bezierCurveTo(-6,60,-38,54,-62,26)},sk);
 P(c,c=>{c.moveTo(-62,26);c.bezierCurveTo(-38,54,-6,60,16,50);c.bezierCurveTo(34,40,46,20,45,2);c.bezierCurveTo(32,28,-14,38,-62,26)},mix(sk,sh,.45));
 for(let i=0;i<4;i++){const fx=-37+i*21,fy=-19-[0,6,7,1][i];if(!o.glove){const g=c.createRadialGradient(fx,fy+3,1,fx,fy+3,15);g.addColorStop(0,'rgba(232,48,48,.85)');g.addColorStop(1,'rgba(232,48,48,0)');P(c,c=>c.arc(fx,fy+3,15,0,7),g)}line(c,3,mix(sk,lt,.6),c=>{c.moveTo(fx-6,fy+3);c.quadraticCurveTo(fx,fy-3,fx+6,fy+3)});line(c,2.6,mix(sk,sh,.45),c=>{c.moveTo(fx+10,fy+8);c.quadraticCurveTo(fx+4,fy+20,-20+i*8,24)})}
 // the thumb lies along the inside of the rim
 line(c,25,sh,c=>{c.moveTo(16,30);c.quadraticCurveTo(50,30,74,20)});line(c,21,sk,c=>{c.moveTo(16,28);c.quadraticCurveTo(49,27,72,17)});if(!o.glove)P(c,c=>c.ellipse(74,14,8,5.5,-.3,0,7),mix(s.light,'#f0a09a',.45));
 if(o.glove){P(c,c=>rr(c,-26,4,44,22,10),mix(o.glove,'#10062a',.42));P(c,c=>c.arc(-14,15,4.4,0,7),'#ff5a3a');line(c,3.5,'#ffb35c',c=>{c.moveTo(-3,15);c.lineTo(9,15)})}
 c.restore()}
function wheel(cv,L,k,o){const D=L.D,pad=D*.22,S=D+pad*2;const c=fit(cv,L.wx-S/2,L.wc-S/2,S,S,k);c.translate(S/2,S/2);const R=D*.46;
 P(c,c=>{c.arc(0,0,R*.36,0,7)},'#141b52');for(const a of[-2.55,-.59,1.57]){line(c,R*.17,'#1d2668',c=>{c.moveTo(0,0);c.lineTo(Math.cos(a)*R,Math.sin(a)*R)})}P(c,c=>{c.arc(0,0,R*.3,0,7)},'#232d7a');
 line(c,R*.17,'#0b0f34',c=>c.arc(0,0,R,0,7));line(c,R*.13,'#232c74',c=>c.arc(0,0,R,0,7));line(c,R*.035,'#6476e6',c=>c.arc(0,0,R+R*.035,3.5,5.9));for(const a of[-2.5,-.64])line(c,R*.132,'#ff6a55',c=>c.arc(0,0,R,a-.13,a+.13));
 const A=40*Math.PI/180,kk=D/560;for(const s of[-1,1]){const x=s*Math.sin(A)*R,y=-Math.cos(A)*R;if(o.noHands)continue;grip(c,x,y,s*A*.75,-s,{k:kk*1.02,glove:o.gloves?'#2f8f86':null})}
 return S}

// the back of the van as the mirror sees it, 1800 x 480, with holes where the windows are
function backSeats(){const cv=document.createElement('canvas');cv.width=1800;cv.height=480;const c=cv.getContext('2d');
 P(c,c=>c.rect(0,0,1800,480),'#2a3390');P(c,c=>c.rect(0,0,1800,34),'#38439f');for(let i=0;i<9;i++)line(c,3,'#222b7c',c=>{c.moveTo(i*225,0);c.lineTo(i*225,34)});line(c,5,'#ffb35c',c=>{c.moveTo(0,37);c.lineTo(1800,37)});
 c.globalCompositeOperation='destination-out';for(const [x,w] of[[24,300],[396,470],[930,470],[1476,300]])P(c,c=>rr(c,x,60,w,200,34),'#000');c.globalCompositeOperation='source-over';
 for(const [x,w] of[[24,300],[396,470],[930,470],[1476,300]]){line(c,9,'#141b5c',c=>rr(c,x,60,w,200,34));line(c,3,'rgba(160,180,255,.45)',c=>rr(c,x+6,66,w-12,188,28))}
 for(const x of[80,205,1595,1720]){line(c,6,'#e6e9ff',c=>{c.moveTo(x,34);c.lineTo(x,64)});line(c,8,'#ff6a55',c=>c.arc(x,84,17,0,7))}
 for(const x of[250,660,1090,1500]){P(c,c=>rr(c,x-196,226,392,320,48),'#cf4a55');P(c,c=>rr(c,x-196,226,392,46,36),'#ea6a62');P(c,c=>rr(c,x-84,146,168,100,34),'#cf4a55');P(c,c=>rr(c,x-84,146,168,34,26),'#ea6a62');for(const s of[-1,1])line(c,4,'#a23348',c=>{c.moveTo(x+s*88,276);c.lineTo(x+s*96,480)});let q=7;for(let i=0;i<34;i++){q=(q*47)%199;const a=(i*61)%340-170,b=290+(q%180);line(c,4,i%3?'#ffb35c':'#4a5ad0',c=>{c.moveTo(x+a,b);c.lineTo(x+a+11,b+6)})}}
 return cv}

// the view from a seat in the back: roof, mirror, dashboard and the driver from behind
function backView(cv,L,k,o){const c=fit(cv,0,0,L.W,L.H,k);const {W,H}=L;const d=o.d;pillars(c,{...L,dash:d,my:L.my});
 P(c,c=>{c.moveTo(0,d+8);c.quadraticCurveTo(W/2,d-10,W,d+8);c.lineTo(W,H);c.lineTo(0,H)},'#161d58');P(c,c=>{c.moveTo(0,d+8);c.quadraticCurveTo(W/2,d-10,W,d+8);c.lineTo(W,d+14);c.quadraticCurveTo(W/2,d-3,0,d+14)},'#4454c4');
 const g=c.createLinearGradient(0,d,0,H);g.addColorStop(0,'rgba(10,12,50,0)');g.addColorStop(.6,'rgba(6,8,36,.8)');P(c,c=>c.rect(0,d+10,W,H),g);
 // front passenger seat, empty
 const sx=W*.5-o.u*1.95,u=o.u;P(c,c=>rr(c,sx-u*.72,d+u*.42,u*1.44,H,u*.26),'#a93a4c');P(c,c=>rr(c,sx-u*.72,d+u*.42,u*1.44,u*.2,u*.12),'#d9605e');P(c,c=>rr(c,sx-u*.34,d+u*.02,u*.68,u*.5,u*.16),'#b8424f');P(c,c=>rr(c,sx-u*.34,d+u*.02,u*.68,u*.16,u*.1),'#e0675f');
 mirrorFrame(c,L);
 P(c,c=>rr(c,L.px-7,L.py-7,L.pw+14,L.ph+14,20),'#0a0e30');P(c,c=>rr(c,L.px,L.py,L.pw,L.ph,14),'#121a58');line(c,2,'#5a6ae0',c=>rr(c,L.px,L.py,L.pw,L.ph,14))}
// what the person in this seat had on their knees
function lap(c,k,x,y,u){c.save();c.translate(x,y);c.rotate(-.1);c.scale(u/230,u/230);
  if(k==='pad'){P(c,c=>c.rect(-128,-100,250,330),'#cf4b2f');P(c,c=>c.rect(-120,-106,250,330),'#fffaf0');Props.youEyes(c,4,-30,226,140)}
  if(k==='letters'){Props.letter(c,20,90,.14,190,330,'#f3e6d2');Props.letter(c,0,80,-.03,190,330)}
  if(k==='plane'){Props.plane(c,-10,-10,-.25,2.1);Props.plane(c,76,70,.2,1.4,'#cfe4ff')}
  c.restore()}
// the driver from behind. who: you | sami | nobody
function driver(c,u,who,o){ // origin: base of skull; u = head height
 const s=u/230;c.save();c.scale(s,s);
 const you=who==='you',sk=you?CastSpec.you:CastSpec.sami,coat=you?'#e8902a':'#4f9f8f',dk=mix(coat,'#1a0a30',.35);
 // wheel beyond, on the right shoulder side
 c.save();c.translate(150,96);c.rotate(o.w||0);c.scale(1,.94);line(c,24,'#0b0f34',c=>c.arc(0,0,128,0,7));line(c,17,'#2a3488',c=>c.arc(0,0,128,0,7));for(const a of[-2.6,-.54])line(c,18,'#ff6a55',c=>c.arc(0,0,128,a-.12,a+.12));line(c,16,'#1d2668',c=>{c.moveTo(-120,20);c.lineTo(120,20)});
 if(who!=='nobody')grip(c,88,-94,.75,-1,{k:.9,bareArm:1,glove:o.gloves?'#2f8f86':null});c.restore();
 if(who!=='nobody'){const a=o.w||0,hx=150+(98*Math.cos(a)+50*Math.sin(a)),hy=96+.94*(98*Math.sin(a)-50*Math.cos(a));brush(c,[[126,262],[222,214],[262,140],[hx+6,hy+4]],112,58,coat);brush(c,[[150,300],[236,236],[276,150],[hx+18,hy+8]],44,20,mix(coat,'#1a0a30',.24));line(c,15,dk,c=>{c.moveTo(hx-22,hy-14);c.lineTo(hx+32,hy+10)});
  // neck, shoulders
  P(c,c=>{c.moveTo(-40,40);c.lineTo(-44,120);c.lineTo(44,120);c.lineTo(40,40)},mix(sk.skin,sk.shade,.55));P(c,c=>{c.moveTo(-52,100);c.bezierCurveTo(-90,116,-170,130,-186,210);c.lineTo(-196,520);c.lineTo(196,520);c.lineTo(186,210);c.bezierCurveTo(170,130,90,116,52,100);c.quadraticCurveTo(0,126,-52,100)},coat);P(c,c=>{c.moveTo(-56,92);c.quadraticCurveTo(0,124,56,92);c.lineTo(60,126);c.quadraticCurveTo(0,156,-60,126)},mix(coat,'#ffffff',.22));line(c,5,dk,c=>{c.moveTo(-120,190);c.quadraticCurveTo(0,214,120,190)});
  // head from behind
  for(const q of[-1,1]){P(c,c=>c.ellipse(q*82,-6,12,24,q*.12,0,7),mix(sk.skin,sk.shade,.3));}
  P(c,c=>{c.moveTo(-78,-60);c.bezierCurveTo(-86,20,-62,66,-38,80);c.lineTo(38,80);c.bezierCurveTo(62,66,86,20,78,-60)},mix(sk.skin,sk.shade,.42));
  const hc=you?'#2a1b20':'#a8481c';P(c,c=>{c.moveTo(-84,-40);c.bezierCurveTo(-92,-160,92,-160,84,-40);c.bezierCurveTo(84,20,66,50,44,58);c.lineTo(30,44);c.lineTo(18,62);c.lineTo(2,46);c.lineTo(-14,62);c.lineTo(-28,44);c.lineTo(-44,58);c.bezierCurveTo(-66,50,-84,20,-84,-40)},hc);for(let i=-3;i<4;i++)line(c,3,mix(hc,'#ffb070',.35),c=>{c.moveTo(i*14,-110);c.quadraticCurveTo(i*24,-30,i*15,34)});
  if(you){P(c,c=>{c.moveTo(-92,-22);c.bezierCurveTo(-98,-158,98,-158,92,-22);c.quadraticCurveTo(0,6,-92,-22)},'#2d4fd0');P(c,c=>{c.moveTo(-95,-46);c.quadraticCurveTo(0,-16,95,-46);c.lineTo(94,-10);c.quadraticCurveTo(0,20,-94,-10)},'#3f68ee');for(let i=-6;i<7;i++)line(c,2.6,'#2446bd',c=>{c.moveTo(i*14,-33+(6-Math.abs(i))*1.6);c.lineTo(i*14,2+(6-Math.abs(i))*1.9)})}
 }
 // the driver's seat, in front of the back
 P(c,c=>rr(c,-150,170,300,420,60),'#cf4a55');P(c,c=>rr(c,-150,170,300,48,40),'#ea6a62');if(who==='nobody'){P(c,c=>rr(c,-82,60,164,130,40),'#cf4a55');P(c,c=>rr(c,-82,60,164,38,30),'#ea6a62')}
 c.restore()}

// someone standing at a stop: 256 x 512 card, feet at the bottom, 1.7 m is 363 px
function standing(cv,who,o){const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,256,512);c.translate(128,508);const s=CastSpec[who];const coat={ines:'#f5b91c',ruth:'#e4553f',tomas:'#2f6e58',deng:'#26397a',bo:'#9a7fe0',pia:'#f2f0e6',noor:'#d9672f'}[who],leg={ines:'#274a8a',ruth:'#5b2947',tomas:'#3b3550',deng:'#1c2b60',bo:'#2c2450',pia:'#2a4a7a',noor:'#4a2a5a'}[who];const run=o.run||0,ph=o.t*11;
 const bob=run?Math.abs(Math.sin(ph))*9:0;c.translate(0,-bob);
 if(o.sit){c.translate(0,34);line(c,30,leg,c=>{c.moveTo(-14,-150);c.lineTo(-30,-142);c.lineTo(-30,-44)});line(c,30,leg,c=>{c.moveTo(14,-150);c.lineTo(34,-142);c.lineTo(34,-44)});for(const x of[-30,34])P(c,c=>c.ellipse(x,-38,20,9,0,0,7),'#1a1230');c.translate(0,52)}
 else for(const q of[-1,1]){const a=run?Math.sin(ph+q*1.57)*.75:q*.05;const kx=Math.sin(a)*78+q*13,ky=-176+Math.cos(a)*80;const b=run?a-.5-.5*Math.cos(ph+q*1.57):q*.03;const fx=kx+Math.sin(b)*84,fy=ky+Math.cos(b)*84;line(c,30,leg,c=>{c.moveTo(q*13,-176);c.lineTo(kx,ky);c.lineTo(fx,fy)});P(c,c=>c.ellipse(fx+(run?6:q*3),fy+4,18,8,0,0,7),'#1a1230')}
 P(c,c=>{c.moveTo(-22,-304);c.bezierCurveTo(-52,-298,-56,-270,-55,-230);c.lineTo(-52,-138);c.quadraticCurveTo(0,-128,52,-138);c.lineTo(55,-230);c.bezierCurveTo(56,-270,52,-298,22,-304)},coat);
 for(const q of[-1,1]){const a=run?Math.sin(ph-q*1.57)*.9:q*.12;const up=o.wave&&q>0;const ex=q*50+(up?20:Math.sin(a)*46),ey=up?-268:-282+Math.cos(a)*56,hx=up?ex+10+Math.sin(o.t*9)*9:ex+(run?q*-6+Math.sin(a)*20:q*2),hy=up?ey-58:ey+(run?18:54);line(c,24,mix(coat,'#1a0a30',.16),c=>{c.moveTo(q*44,-284);c.lineTo(ex,ey);c.lineTo(hx,hy)});P(c,c=>c.arc(hx,hy+(up?-10:10),10,0,7),s.skin)}
 if(who==='tomas'){if(o.sit){P(c,c=>{c.moveTo(-60,-290);c.quadraticCurveTo(0,-320,60,-290);c.lineTo(74,-120);c.lineTo(-74,-120)},'#e8631c');for(let i=0;i<5;i++)line(c,5,i%2?'#ffb347':'#b83a14',c=>{c.moveTo(-64-i*2,-268+i*32);c.quadraticCurveTo(0,-282+i*32,64+i*2,-268+i*32)})}else{P(c,c=>c.ellipse(50,-262,40,20,.5,0,7),'#e8631c')}}
 if(who==='deng')P(c,c=>rr(c,-86,-196,54,42,5),'#8f4c28');if(who==='ruth')P(c,c=>rr(c,44,-206,42,40,8),'#5b2947');if(who==='ines'&&!run)P(c,c=>rr(c,30,-220,44,58,3),'#cf4b2f');
 c.translate(0,-342);c.scale(.232,.232);line(c,60,mix(s.skin,s.shade,.5),c=>{c.moveTo(0,90);c.lineTo(0,150)});head(c,s,{yaw:o.yaw||0,pitch:o.sit?.35:0,roll:o.sit?.12:0,open:o.sit?.4:1,smile:o.smile==null?.2:o.smile});}
window.Van={layout,dash,wheel,backSeats,backView,driver,lap,standing,fit,rr};
})();
