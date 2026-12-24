// The people in the van, painted with 2D paths. Head units: eye line at y=0, crown near -118, chin near +112.
// Features sit on an ellipsoid, so a head really turns when yaw and pitch change.
(function(){
const D2R=Math.PI/180;
const mix=(a,b,t)=>{const A=hex(a),B=hex(b);return `rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')})`};
function hex(c){if(c[0]==='#'){if(c.length===4)c='#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255]}return c.match(/[\d.]+/g).slice(0,3).map(Number)}
const P=(c,f,fill)=>{c.beginPath();f(c);if(fill){c.fillStyle=fill;c.fill()}};
const line=(c,w,col,f)=>{c.beginPath();f(c);c.lineWidth=w;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';c.stroke()};
// tapered brush stroke through points
function brush(c,pts,w0,w1,col){const L=[],R=[],n=pts.length;for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;const w=(w0+(w1-w0)*i/(n-1))/2;L.push([pts[i][0]-dy/l*w,pts[i][1]+dx/l*w]);R.unshift([pts[i][0]+dy/l*w,pts[i][1]-dx/l*w])}
  const A=L.concat(R);c.beginPath();c.moveTo((A[0][0]+A[A.length-1][0])/2,(A[0][1]+A[A.length-1][1])/2);for(let i=0;i<A.length;i++){const q=A[(i+1)%A.length];c.quadraticCurveTo(A[i][0],A[i][1],(A[i][0]+q[0])/2,(A[i][1]+q[1])/2)}c.fillStyle=col;c.fill()}

function facePath(c,s,yaw){const w=s.w,j=s.jaw,ch=s.chin,k=yaw/35;const jx=k*15,cx=k*24;
  c.moveTo(-w+2,-40);
  c.bezierCurveTo(-w-3,-4,-w+2,22,-w+7+jx*.4,42);
  c.bezierCurveTo(-j-6+jx,72,-j*.72+jx,ch-14,-24+cx,ch-2);
  c.quadraticCurveTo(cx,ch+6,24+cx,ch-2);
  c.bezierCurveTo(j*.72+jx,ch-14,j+6+jx,72,w-7+jx*.4,42);
  c.bezierCurveTo(w-2,22,w+3,-4,w-2,-40);
  c.bezierCurveTo(w-2,-98,46,-116,0,-116);c.bezierCurveTo(-46,-116,-w+2,-98,-w+2,-40);c.closePath()}

function eye(c,s,x,y,sx,side,p){
  const open=Math.max(0,p.open),W=19*s.eyeW,H=(11*s.eyeH)*open;c.save();c.translate(x,y);c.scale(sx,1);
  const tilt=s.eyeTilt*side;                       // outer corner lift
  const inX=-side*W,outX=side*W,inY=3,outY=-tilt;
  // socket shade
  P(c,c=>c.ellipse(0,-3,W*1.35,17,0,0,7),mix(s.skin,s.shade,.5));
  if(s.bags||p.tired){const t=Math.max(s.bags||0,p.tired||0);P(c,c=>{c.moveTo(-W*.95,6);c.quadraticCurveTo(0,24+t*4,W*.95,6);c.quadraticCurveTo(0,15,-W*.95,6)},mix(s.skin,s.bag||s.shade,.45+.5*t))}
  if(open>.12){
    const almond=c=>{c.moveTo(inX,inY);c.bezierCurveTo(inX*.45,-H*1.15,outX*.55,-H*1.2+outY,outX,outY);c.bezierCurveTo(outX*.55,H*.85,inX*.4,H*.95,inX,inY)};
    c.save();c.beginPath();almond(c);c.closePath();c.fillStyle=p.wet?'#f1e3df':'#f3ece2';c.fill();c.clip();
    const gx=p.gx*8,gy=p.gy*6-1;P(c,c=>c.arc(gx,gy,10.2,0,7),s.iris);P(c,c=>c.arc(gx,gy,10.2,0,7),null);line(c,1.6,mix(s.iris,'#000000',.55),c=>c.arc(gx,gy,9.6,0,7));
    P(c,c=>c.arc(gx,gy,5,0,7),'#0d0a0e');P(c,c=>c.arc(gx-3.6,gy-4,2.6,0,7),'#fff');if(p.wet)P(c,c=>c.arc(gx+3,gy+4,1.9,0,7),'rgba(255,255,255,.8)');
    P(c,c=>{c.moveTo(-W*1.2,-20);c.lineTo(W*1.2,-20);c.lineTo(W*1.1,-H*.45);c.quadraticCurveTo(0,-H*.95,-W*1.1,-H*.45)},'rgba(40,20,40,.28)');
    c.restore();
    brush(c,[[inX,inY],[inX*.45,-H*.78],[outX*.35,-H*.92+outY*.6],[outX*1.08,outY-1]],2.4,s.lash,s.line);
    if(s.lash>5)brush(c,[[outX*.8,outY-3],[outX*1.32,outY-7]],4,.8,s.line);
    line(c,1.4,mix(s.skin,s.line,.35),c=>{c.moveTo(inX*.6,H*.62+1);c.quadraticCurveTo(0,H*.86,outX*.8,H*.25+outY*.5)});
    line(c,2,mix(s.shade,s.line,.3),c=>{c.moveTo(inX*.8,-H*.7-3);c.quadraticCurveTo(outX*.1,-H*1.1-8,outX*1.05,-H*.3-7+outY)});
    if(p.wet)line(c,2.2,'rgba(255,255,255,.75)',c=>{c.moveTo(inX*.6,H*.6);c.quadraticCurveTo(0,H*.8,outX*.6,H*.35)});
  }else{ // closed: a lid with weight
    P(c,c=>{c.moveTo(inX,2);c.quadraticCurveTo(0,-15,outX,outY);c.quadraticCurveTo(0,13,inX,2)},mix(s.skin,s.shade,.35));
    brush(c,[[inX,2],[inX*.4,8],[outX*.4,8+outY*.3],[outX*1.08,outY+1]],2.2,s.lash+.6,s.line);
    line(c,1.6,mix(s.shade,s.line,.25),c=>{c.moveTo(inX*.8,-7);c.quadraticCurveTo(0,-15,outX,-7+outY)});
  }
  c.restore()}

function head(c,s,p){
  p=Object.assign({yaw:0,pitch:0,roll:0,open:1,gx:0,gy:0,smile:.1,talk:0,brow:0,worry:0,wet:0,tear:0,tired:0},p);
  const y=p.yaw,sy=a=>Math.sin((a+y)*D2R),cy=a=>Math.cos((a+y)*D2R),py=p.pitch;   // pitch: + looks down
  const Y=(v,r=1)=>v+py*r*20;
  c.save();c.rotate(p.roll);
  s.back&&s.back(c,p,s);
  // ears
  for(const sd of[-1,1]){const vis=sd*y>18?0:1;if(vis&&!s.hideEars){const ex=sd*(s.w+1)-y*.18;c.save();c.translate(ex,Y(12,-.4));c.rotate(sd*.12);P(c,c=>c.ellipse(0,0,13,25,0,0,7),mix(s.skin,s.shade,.35));P(c,c=>c.ellipse(sd*2,0,7,16,0,0,7),mix(s.skin,s.blush,.55));c.restore();
    s.ear&&s.ear(c,ex,Y(12,-.4)+24,sd)}}
  // face
  P(c,c=>facePath(c,s,y),s.skin);
  c.save();c.beginPath();facePath(c,s,y);c.clip();
  // planes of the face, big soft shapes
  P(c,c=>{c.moveTo(-90,-120);c.lineTo(-58+y*.6,-120);c.bezierCurveTo(-62+y*.7,-30,-66+y*.7,10,-50+y*.8,48);c.bezierCurveTo(-44+y*.8,80,-30+y*.8,100,-10+y*.7,120);c.lineTo(-90,130)},mix(s.skin,s.shade,.42));
  P(c,c=>{c.moveTo(90,-120);c.lineTo(66+y*.6,-120);c.bezierCurveTo(68+y*.7,-30,72+y*.7,10,60+y*.8,48);c.bezierCurveTo(50+y*.8,84,38+y*.8,100,20+y*.7,120);c.lineTo(90,130)},mix(s.skin,s.shade,.24));
  for(const sd of[-1,1]){const g=c.createRadialGradient(78*sy(sd*36),Y(36),2,78*sy(sd*36),Y(36),30);g.addColorStop(0,s.blushA);g.addColorStop(1,s.blushA.replace(/[\d.]+\)$/,'0)'));P(c,c=>c.rect(-100,-60,200,190),g)}
  {const X=80*sy(0),g=c.createRadialGradient(X,Y(-58),4,X,Y(-58),44);const L=hex(s.light);g.addColorStop(0,`rgba(${L},.5)`);g.addColorStop(1,`rgba(${L},0)`);P(c,c=>c.rect(X-60,-120,120,110),g)}
  {const X=82*sy(0),y0=Y(s.chin-15),L=hex(s.light),g=c.createRadialGradient(X,y0,2,X,y0,20);g.addColorStop(0,`rgba(${L},.42)`);g.addColorStop(1,`rgba(${L},0)`);P(c,c=>c.rect(X-30,y0-24,60,60),g)}
  s.beard&&s.beard(c,{sy,cy,Y,y,p},s);
  // smile / age folds
  const sm=p.smile;const fold=(s.age||0)*.55+Math.max(0,sm)*.6;
  if(fold>.08)for(const sd of[-1,1]){const x0=86*sy(sd*13),x1=80*sy(sd*27);line(c,2.2+fold*1.6,mix(s.skin,s.shade,Math.min(1,.45+fold*.5)),c=>{c.moveTo(x0+sd*4,Y(38));c.quadraticCurveTo(x1+sd*2,Y(48),x1-sd*1,Y(70-sm*6))})}
  if(s.age>.5){for(let i=0;i<3;i++)line(c,1.8,mix(s.skin,s.shade,.5),c=>{c.moveTo(80*sy(-20+i*3),Y(-52-i*11));c.quadraticCurveTo(80*sy(0),Y(-57-i*11-p.brow*4),80*sy(20-i*3),Y(-52-i*11))});
    for(const sd of[-1,1])for(let i=-1;i<2;i++)line(c,1.6,mix(s.skin,s.shade,.6),c=>{const x=79*sy(sd*47);c.moveTo(x,Y(2+i*5));c.lineTo(x+sd*9*Math.max(.2,cy(sd*47)),Y(1+i*10))})}
  c.restore();
  // eyes
  const ex=[-1,1].map(sd=>({x:80*sy(sd*s.eyeA),sx:Math.max(.25,cy(sd*s.eyeA)/Math.cos(s.eyeA*D2R)),sd}));
  for(const e of ex)eye(c,s,e.x,Y(0),e.sx,e.sd,p);
  // brows
  for(const e of ex){const b=-26-p.brow*8,W=25*e.sx,inn=p.worry*9;brush(c,[[e.x-e.sd*W*.95,Y(b+3-inn)],[e.x-e.sd*W*.3,Y(b-3-inn*.6)],[e.x+e.sd*W*.45,Y(b-6+p.worry*2)],[e.x+e.sd*W*1.15,Y(b+4+p.worry*4)]],s.browT,s.browT*.35,s.brow)}
  // nose
  const nx=80*sy(0),tx=104*sy(0),nw=s.noseW,ny=s.noseY,dir=y>0?1:-1;
  P(c,c=>{c.moveTo(nx-dir*8,Y(-14));c.bezierCurveTo(nx-dir*10,Y(8),tx-dir*nw*1.1,Y(ny-20),tx-dir*nw*1.02,Y(ny));c.quadraticCurveTo(tx-dir*4,Y(ny+9),tx+dir*2,Y(ny+2));c.bezierCurveTo(tx-dir*4,Y(ny-14),nx-dir*1,Y(6),nx-dir*2,Y(-14))},mix(s.skin,s.shade,.62));
  P(c,c=>{c.moveTo(tx-nw,Y(ny));c.bezierCurveTo(tx-nw*.8,Y(ny+9),tx-5,Y(ny+4),tx,Y(ny+9));c.bezierCurveTo(tx+5,Y(ny+4),tx+nw*.8,Y(ny+9),tx+nw,Y(ny));c.quadraticCurveTo(tx+nw*.5,Y(ny+3),tx,Y(ny+1));c.quadraticCurveTo(tx-nw*.5,Y(ny+3),tx-nw,Y(ny))},mix(s.shade,s.line,.25));
  for(const sd of[-1,1])P(c,c=>c.ellipse(tx+sd*nw*.48,Y(ny+2.6),4.4,2.3,sd*-.25,0,7),mix(s.shade,s.line,.75));
  P(c,c=>c.ellipse(tx+dir*2,Y(ny-9),4.2,5,.4,0,7),mix(s.skin,s.light,.6));
  line(c,3.4,mix(s.skin,s.light,.36),c=>{c.moveTo(nx+dir*2,Y(-8));c.quadraticCurveTo(nx+dir*3,Y(8),tx+dir*1,Y(ny-18))});
  // mouth
  const mx=88*sy(0),ml=82*sy(-s.mouthA*(1+sm*.12)),mr=82*sy(s.mouthA*(1+sm*.12)),my=s.mouthY,op=p.talk*15+(p.laugh?12:0),cr=-sm*9;
  P(c,c=>{c.moveTo(ml,Y(my+cr));c.quadraticCurveTo((ml+mx)/2,Y(my-s.lipT*1.15),mx-4,Y(my-s.lipT));c.quadraticCurveTo(mx,Y(my-s.lipT+3),mx+4,Y(my-s.lipT));c.quadraticCurveTo((mr+mx)/2,Y(my-s.lipT*1.15),mr,Y(my+cr));c.quadraticCurveTo(mx,Y(my+sm*7),ml,Y(my+cr))},mix(s.lip,s.line,.22));
  if(op>1){P(c,c=>{c.moveTo(ml+3,Y(my+cr));c.quadraticCurveTo(mx,Y(my+sm*7-1),mr-3,Y(my+cr));c.quadraticCurveTo(mx,Y(my+sm*8+op*1.9),ml+3,Y(my+cr))},'#3c1220');
    P(c,c=>{c.moveTo(ml+8,Y(my+cr+2));c.quadraticCurveTo(mx,Y(my+sm*7),mr-8,Y(my+cr+2));c.quadraticCurveTo(mx,Y(my+sm*7+7),ml+8,Y(my+cr+2))},'#f4ebe0')}
  P(c,c=>{c.moveTo(ml+3,Y(my+cr+op*.35));c.quadraticCurveTo(mx,Y(my+sm*7+op*1.1),mr-3,Y(my+cr+op*.35));c.quadraticCurveTo(mx,Y(my+sm*9+op*1.3+s.lipB*1.9),ml+3,Y(my+cr+op*.35))},s.lip);
  P(c,c=>c.ellipse(mx-3,Y(my+sm*8+op*1.1+s.lipB*.62),9,2.4,0,0,7),mix(s.lip,s.light,.45));
  line(c,2.4,mix(s.lip,s.line,.7),c=>{c.moveTo(ml,Y(my+cr));c.quadraticCurveTo(mx,Y(my+sm*7),mr,Y(my+cr))});
  if(op<2)P(c,c=>c.ellipse(mx,Y(my+sm*8+s.lipB*1.15+7),12,2.8,0,0,7),mix(s.skin,s.shade,.5));
  // tears
  if(p.tear>0)for(const e of ex){const x=e.x+e.sd*5,t=p.tear;line(c,4.2,'rgba(255,255,255,.55)',c=>{c.moveTo(x,Y(10));c.quadraticCurveTo(x+e.sd*5,Y(28),x+e.sd*4,Y(12+44*t))});P(c,c=>c.ellipse(x+e.sd*4,Y(14+44*t),4.6,6.2,0,0,7),'rgba(255,255,255,.9)')}
  s.glasses&&s.glasses(c,ex,Y,{sy,y},s);
  s.front&&s.front(c,p,s,{Y,sy,y});
  c.restore()}

// ---- hands and arms ----
function arm(c,a,b,d,w0,w1,col,sh){const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];brush(c,[a,mid,b,[(b[0]*.5+d[0]*.5),(b[1]*.5+d[1]*.5)],d],w0,w1,col);if(sh)brush(c,[[a[0]+w0*.22,a[1]+6],[b[0]+w0*.2,b[1]+4],[d[0]+3,d[1]+w1*.28]],w0*.34,w1*.3,sh)}
// a hand holding something: palm, four fingers over the edge, thumb. ang points along the fingers.
function hand(c,x,y,ang,flip,s,o={}){
  if(o.sleeve){const side=Math.cos(ang)>0?-1:1,k=o.k||1,wx=x-Math.cos(ang)*24*k,wy=y-Math.sin(ang)*24*k,el=o.el||[side*132,Math.max(y+64,346)];const dx=wx-el[0],dy=wy-el[1],m=[(wx+el[0])/2+side*10,(wy+el[1])/2+4],dk=mix(o.sleeve,'#1a0a30',.3);
    brush(c,[el,m,[wx+dx*.0,wy+dy*.0]],78,50*k,o.sleeve);brush(c,[[el[0],el[1]+18],[m[0],m[1]+17],[wx,wy+13]],34,16*k,mix(o.sleeve,'#1a0a30',.2));
    const nx=-Math.sin(ang)*19*k,ny=Math.cos(ang)*19*k;line(c,12,dk,c=>{c.moveTo(wx+nx,wy+ny);c.lineTo(wx-nx,wy-ny)})}
  c.save();c.translate(x,y);c.rotate(ang);c.scale(o.k||1,(o.k||1)*flip);
  const sk=o.glove||s.skin,sd=o.glove?mix(o.glove,'#000000',.35):mix(s.skin,s.shade,.8);
  P(c,c=>{c.moveTo(-34,-17);c.bezierCurveTo(-14,-25,8,-23,17,-18);c.lineTo(19,17);c.bezierCurveTo(4,24,-16,21,-34,15)},sk);
  const cur=o.curl==null?.35:o.curl;const F=[[-14,30,.94],[-4.6,36,1],[5,34,.98],[14,26,.86]];
  for(const [fy,len] of F){const kx=17+len*.5,ex=17+len*(1-cur*.55),ey=fy+cur*len*.3;line(c,11.6,sd,c=>{c.moveTo(12,fy+1.6);c.quadraticCurveTo(kx+3,fy+1.6,ex,ey+1.6)});line(c,10,sk,c=>{c.moveTo(12,fy);c.quadraticCurveTo(kx+3,fy-.6,ex,ey)});if(!o.glove){P(c,c=>c.ellipse(ex+1,ey-.4,3.6,3.1,0,0,7),mix(s.skin,s.light,.55));if(o.red){P(c,c=>c.ellipse(kx-6,fy,5,4.4,0,0,7),o.red);}}}
  line(c,13.5,sd,c=>{c.moveTo(-14,-14);c.quadraticCurveTo(0,-31,17,-30)});line(c,11.8,sk,c=>{c.moveTo(-14,-15);c.quadraticCurveTo(0,-32,16,-31)});
  c.restore()}

window.Fig={mix,P,line,brush,head,hand,arm,hex};
})();
