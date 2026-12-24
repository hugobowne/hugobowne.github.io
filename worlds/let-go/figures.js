// The crew, drawn by hand in code. One drawing serves both the small figure on deck and the big portrait.
// Units: the point between the eyes is (0,0), the chin is near y=72, the feet are at y=700.
(function(){
const TAU=Math.PI*2;
function curve(c,p,closed){ // smooth line through points; a point with a third value 1 is a sharp corner
  const n=p.length,g=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];
  c.moveTo(p[0][0],p[0][1]);
  for(let i=0;i<(closed?n:n-1);i++){
    const a=g(i-1),b=g(i),d=g(i+1),e=g(i+2),k=1/6;
    const b1=b[2]?[b[0]+(d[0]-b[0])/3,b[1]+(d[1]-b[1])/3]:[b[0]+(d[0]-a[0])*k,b[1]+(d[1]-a[1])*k];
    const b2=d[2]?[d[0]-(d[0]-b[0])/3,d[1]-(d[1]-b[1])/3]:[d[0]-(e[0]-b[0])*k,d[1]-(e[1]-b[1])*k];
    c.bezierCurveTo(b1[0],b1[1],b2[0],b2[1],d[0],d[1]);
  }
}
function shape(c,p,fill){c.beginPath();curve(c,p,true);c.closePath();c.fillStyle=fill;c.fill()}
function line(c,p,col,w){c.beginPath();curve(c,p,false);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()}
function dot(c,x,y,rx,ry,fill,rot){c.beginPath();c.ellipse(x,y,rx,ry===undefined?rx:ry,rot||0,0,TAU);c.fillStyle=fill;c.fill()}
const mirror=p=>p.map(q=>[-q[0],q[1],q[2]]);
// deterministic little random, for curls and leaves
function rnd(s){return()=>{s=(s*16807)%2147483647;return s/2147483647}}

// ---------- the stem ----------
let sprigs=null;
function sprig(seed){
  const cv=document.createElement('canvas');cv.width=240;cv.height=460;const c=cv.getContext('2d');c.translate(120,455);const r=rnd(seed*991+7);
  const top=[[0,0],[-6,-90],[4,-190],[0,-290]];
  for(let i=0;i<9;i++){ // feathery leaves
    const y=-45-i*25,s=i%2?1:-1,L=(66-i*3)*(.85+r()*.3),x0=-3+Math.sin(y/40)*3;
    const col=['#1f6a4e','#2c8560','#17573f'][i%3];
    line(c,[[x0,y],[x0+s*L*.5,y-16],[x0+s*L,y-38]],col,4);
    for(let k=1;k<7;k++){const t=k/7,px=x0+s*L*t,py=y-38*t*t-4*t,l=21*(1-t*.6);
      line(c,[[px,py],[px+s*l*.4,py-l]],col,4.4);line(c,[[px,py],[px+s*l*.95,py+l*.35]],col,4.4)}
  }
  line(c,top,'#17573f',9);line(c,top.map(p=>[p[0]-2,p[1]]),'#3a9a70',3.4);
  const heads=[];for(let i=0;i<15;i++){const a=i/15*TAU*2.4,d=Math.sqrt(i/15)*68;heads.push([Math.cos(a)*d*1.12,-352+Math.sin(a)*d*.6,17+r()*4.5])}
  for(const h of heads)line(c,[[0,-270],[h[0]*.45,-300],[h[0],h[1]+6]],'#2c8560',4);
  heads.sort((a,b)=>a[1]-b[1]);
  for(const h of heads){const[x,y,q]=h;
    dot(c,x+1.5,y+5,q,q*.86,'#9c5a07');dot(c,x,y,q,q*.88,'#f7b50a');dot(c,x-1,y-2,q*.84,q*.7,'#ffd21f');
    for(let k=0;k<12;k++){const a=k*2.4,d=Math.sqrt(k/12)*q*.66;dot(c,x-1+Math.cos(a)*d,y-2+Math.sin(a)*d*.8,1.7,1.5,k%2?'#fff08a':'#e59a05')}}
  return cv;
}
function getSprigs(){return sprigs||(sprigs=[1,2,3,4,5].map(sprig))}
function drawSprig(c,i,x,y,rot,s){const im=getSprigs()[i%5];c.save();c.translate(x,y);c.rotate(rot);c.scale(i%2?s:-s,s);c.drawImage(im,-120,-455);c.restore()}
// Where each stem sits in a full pair of arms. The first few leave the face clear; by nine it has gone.
const SLOT=[[-62,-.28,.62],[64,.3,.6],[-22,-.1,.5],[30,.16,.52],[-92,-.42,.68],[94,.42,.68],[-42,-.2,.78],[46,.2,.78],[2,.02,.86],[-70,-.34,.9],[72,.34,.9],[-20,-.08,.98],[26,.1,.97],[-104,-.48,.82],[104,.48,.82],[0,0,1.06],[-50,-.2,1.05],[52,.2,1.05],[-86,-.46,.98],[86,.46,.98]];

// ---------- a face ----------
// f: shape numbers. s: what the face is doing now.
function face(c,f,s){
  const [lit,sh,deep]=f.skin,t=f.turn||-7;
  // neck
  const nw=f.neck||30;
  shape(c,[[-nw,40],[-nw,f.chin+14],[-nw-14,f.chin+48],[0,f.chin+72],[nw+14,f.chin+48],[nw,f.chin+14],[nw,40]],lit);
  shape(c,[[-nw+2,f.chin-14],[-nw+10,f.chin+20],[4,f.chin+36],[nw+14,f.chin+52],[nw+1,f.chin+14],[nw,30]],sh);
  // ears
  for(const q of [-1,1]){const x=q*(f.w-1)+(q<0?-(f.ear||0):(f.ear||0)),y=6;const m=q<0?lit:sh;
    shape(c,[[x,y-19],[x+q*11,y-21],[x+q*14,y-4],[x+q*7,y+16],[x-q*2,y+19]],m);line(c,[[x+q*7,y-13],[x+q*9,y-3],[x+q*3,y+8]],q<0?sh:deep,2.4)}
  // head
  const w=f.w,j=f.jaw,ch=f.chin,cw=f.chinW,tp=f.top;
  const head=[[0,tp],[w*.7,tp+14],[w,-26],[w-1,12],[(w+j)/2+1,36],[j,ch-20],[cw,ch-2],[0,ch+1],[-cw,ch-2],[-j,ch-20],[-(w+j)/2-1,36],[-w+1,12],[-w,-26],[-w*.7,tp+14]];
  shape(c,head,lit);
  c.save();c.beginPath();curve(c,head,true);c.clip();
  const n=f.nose,ny=n.y; // the edge between light and shade runs down the profile
  shape(c,[[20,tp-10,1],[17,-44],[11+t*.3,-26],[t+5,-13],[t-1,-2],[t-n.bump-2,ny-14],[t-n.out,ny-1],[t-2,ny+7],[t+2,ny+12],[t-1,ny+18],[t+2,ny+26],[t+5,ny+34],[t+7,ch-10],[t+6,ch+12,1],[90,ch+12,1],[90,tp-10,1]],sh);
  if(f.tri!==0)shape(c,[[12,13,1],[31,12],[24,30],[13,ny+6]],lit);
  dot(c,-w*.62,ny-2,17,11,f.blush||'rgba(230,80,70,.17)');dot(c,w*.58,ny-1,14,10,f.blush||'rgba(230,80,70,.13)');
  if(f.under)f.under(c,s);
  c.restore();
  // eyes
  const ex=f.eye.dx,ew=f.eye.w,ey=f.eye.y||0,open=Math.max(0,(f.eye.h||9)*(1-(s.blink||0))*(1-.42*(s.tired||0))*(1+.22*(s.wide||0)));
  for(const q of [-1,1]){const x=q*ex+t*.75,W=ew*(q>0?.93:1),lift=(f.eye.tilt||0)*q;
    if(s.tired>.15||f.bags){const a=Math.min(1,(s.tired||0)+(f.bags||0));c.globalAlpha=a*.75;line(c,[[x-W*.75,ey+11],[x,ey+17],[x+W*.8,ey+10]],q<0?sh:deep,4);c.globalAlpha=1}
    if(open>1.4){
      const eye=[[x-W,ey+1+(q<0?-lift:0),1],[x-W*.45,ey-open*.85],[x+W*.4,ey-open*.85],[x+W,ey+1+(q>0?-lift:0),1],[x+W*.4,ey+open*.62],[x-W*.4,ey+open*.64]];
      shape(c,eye,q<0?'#fff6ec':'#e6d5cf');c.save();c.beginPath();curve(c,eye,true);c.clip();
      const gx=x+(s.gx||0)*W*.42,gy=ey-1+(s.gy||0)*3.4;dot(c,gx,gy,8.2,8.8,f.eye.col);dot(c,gx,gy,4.2,4.6,'#160f18');dot(c,gx-2.8,gy-3,2,2.2,'#fff');
      c.restore();
      line(c,[[x-W-1,ey+1-(q<0?lift:0)],[x-W*.45,ey-open*.88],[x+W*.4,ey-open*.88],[x+W+1,ey+1-(q>0?lift:0)]],f.lash||'#1d1218',f.lashW||4);
    }else line(c,[[x-W,ey+1],[x,ey+5],[x+W,ey+1]],f.lash||'#1d1218',f.lashW||4);
    line(c,[[x-W*.8,ey-12],[x,ey-15.5],[x+W*.8,ey-11]],q<0?sh:deep,2.4);
    // brows
    const b=f.brow,by=ey-(b.y||25)-5*(s.brow||0)-(q<0?(b.cock||0):0),wor=5*((s.worry||0)+(b.worry||0)),inn=q<0?x+W*.95:x-W*.95,out=q<0?x-W*1.25:x+W*1.25;
    shape(c,[[out,by+4+wor*.8],[x,by-b.t*.65-(b.arch||0)],[inn,by-b.t*.35-wor,1],[inn-q*1,by+b.t*.75-wor,1],[x,by+b.t*.4-(b.arch||0)*.7]],q<0?b.col:(b.col2||b.col));
  }
  // nose
  shape(c,[[t-n.out+1,ny-2],[t-n.out-3,ny+2],[t-n.out+4,ny+6],[t+1,ny+7],[t+n.w,ny+5],[t+n.w+1,ny-3],[t+4,ny]],sh);
  line(c,[[t-n.out+3,ny+5],[t-1,ny+8],[t+n.w-1,ny+4.5]],deep,3);dot(c,t+n.w*.45,ny+5,3.4,2,deep);
  line(c,[[t-n.out-4,ny-5],[t-n.out-6.5,ny],[t-n.out-2,ny+4]],sh,2.2);
  // mouth
  const my=ny+(f.mouth.y||21),mw=f.mouth.w,sm=s.smile===undefined?f.mouth.smile:s.smile,op=Math.max(s.talk||0,(s.smile===undefined?1:Math.max(0,s.smile))*(f.mouth.teeth||0)),mx=t+2,sk=f.mouth.skew||0;
  const L=[mx-mw,my-sm*5-sk],R=[mx+mw*.92,my-sm*4.4];
  if(op>.06){shape(c,[[L[0]+2,L[1],1],[mx-3,my-1.5],[R[0]-2,R[1],1],[mx+mw*.45,my+4+op*11],[mx-mw*.45,my+4+op*11]],'#5b1420');
    if(sm>.1)shape(c,[[L[0]+7,L[1]+1.6,1],[mx,my+.5],[R[0]-7,R[1]+1.6,1],[mx,my+5]],'#fff3ea');
    line(c,[[mx-mw*.5,my+7+op*11],[mx,my+10+op*11],[mx+mw*.5,my+7+op*11]],f.mouth.col,5)}
  else{shape(c,[[L[0]+3,L[1]+1,1],[mx-6,my-5.5],[mx-1,my-3.6],[mx+5,my-5.5],[R[0]-3,R[1]+1,1],[mx,my+2+sm*2]],f.mouth.col);
    shape(c,[[mx-mw*.62,my+2+sm*.6],[mx,my+3+sm*2.4],[mx+mw*.6,my+2+sm*.6],[mx+mw*.3,my+9+sm*2.4],[mx-mw*.3,my+9+sm*2.4]],f.mouth.low||f.mouth.col)}
  if(op<=.06)line(c,[L,[mx-mw*.35,my+sm*2.4],[mx+mw*.3,my+sm*2.4],R],deep,3);
  if(sm>.35||f.folds){c.globalAlpha=Math.min(1,.45+(f.folds||0));line(c,[[L[0]-5,my-19],[L[0]-10,my-9],[L[0]-7,my+1]],sh,3);line(c,[[R[0]+5,my-19],[R[0]+10,my-9],[R[0]+7,my+1]],deep,2.6);c.globalAlpha=1}
}
function hand(c,x,y,dir,f){ // back of a hand laid across the bunch
  const[lit,sh,deep]=f.skin;c.save();c.translate(x,y);c.scale(dir,1);
  shape(c,[[-20,-13],[8,-17],[24,-10],[25,9],[6,17],[-20,14]],lit);
  for(let i=0;i<4;i++){const y0=-10+i*7.6;line(c,[[16,y0],[31-i*1.6,y0+1],[42-i*3.4,y0+5]],i>1?sh:lit,8.6);line(c,[[18,y0+4],[30-i*1.6,y0+5],[40-i*3.4,y0+8.6]],i>1?deep:sh,1.7)}
  line(c,[[-4,-13],[10,-23],[25,-24]],lit,10);c.restore();
}
function arm(c,p,cloth,w){line(c,p.map(q=>[q[0]+3,q[1]+3]),cloth[1],w+2);line(c,p.map(q=>[q[0]-w*.1,q[1]-w*.1]),cloth[0],w*.76)}

function legs(c,col,shoe,skirt){
  shape(c,[[-62,318,1],[62,318,1],[66,450],[54,668,1],[14,668,1],[2,440],[-14,668,1],[-54,668,1],[-66,450]],col[0]);
  shape(c,[[24,318,1],[62,318,1],[66,450],[54,668,1],[32,668,1],[36,460]],col[1]);shape(c,[[2,430],[-6,540],[-14,668,1],[-26,668,1],[-16,500]],col[1]);
  for(const q of[-1,1])shape(c,[[q*12,664,1],[q*54,664,1],[q*66,692],[q*62,702,1],[q*12,702,1]],shoe);
}
function torso(c,cloth,sx,wx){
  const p=[[-34,92],[-sx+20,108],[-sx-1,142],[-wx-2,250],[-wx,338,1],[wx,338,1],[wx+2,250],[sx+1,142],[sx-20,108],[34,92]];
  shape(c,p,cloth[0]);c.save();c.beginPath();curve(c,p,true);c.clip();shape(c,[[30,80,1],[22,170],[34,250],[26,345,1],[140,345,1],[140,80,1]],cloth[1]);c.restore();
}

// ---------- the eight ----------
const CREW={
marisol:{sx:92,wx:70,cloth:['#28407c','#1a2a58'],armW:44,skin:['#d98f66','#b0613f','#76371f'],
  f:{w:55,jaw:45,chin:69,chinW:19,top:-66,neck:27,turn:-6,nose:{y:22,out:10,w:11,bump:0},eye:{dx:24,w:14.5,h:10.5,col:'#4a2414',tilt:1.5},brow:{t:6.5,arch:5,y:25,col:'#2a1518'},mouth:{w:27,smile:.95,teeth:.55,col:'#b8323c',low:'#d4505a'},lashW:4.6,folds:.25},
  back(c){const r=rnd(77);for(let i=0;i<46;i++){const a=i/46*TAU,d=26+r()*30;dot(c,Math.cos(a)*d*1.25+4,-92+Math.sin(a)*d*.82,20+r()*7,18+r()*6,i%3?'#2a1518':'#3f2126')}
    shape(c,[[-60,-30],[-50,-78],[0,-92],[52,-78],[62,-30],[60,30],[50,46],[52,-6],[-50,-6],[-52,46],[-62,28]],'#2a1518')},
  front(c){shape(c,[[-57,-8],[-56,-40],[-34,-70],[6,-76],[42,-66],[58,-36],[57,-6],[48,-28],[30,-46],[-4,-50],[-30,-40],[-48,-24]],'#2a1518');
    const r=rnd(9);for(let i=0;i<24;i++){const a=-Math.PI+i/23*Math.PI;dot(c,Math.cos(a)*50,-44+Math.sin(a)*30,8+r()*4,7+r()*4,i%2?'#3f2126':'#2a1518')}
    for(let i=0;i<9;i++)line(c,[[-34+i*9,-108+(i%3)*9],[-28+i*9,-119+(i%3)*8],[-20+i*9,-111+(i%3)*9]],'#6b3a3a',3.4);
    line(c,[[28,-74],[84,-128]],'#e8573f',7);line(c,[[80,-124],[90,-134]],'#f1d9b8',7);
    dot(c,-57,34,7,10,'#ee6a5b');dot(c,-57,34,3,5.6,'#2a1518');dot(c,58,34,6,9,'#c23e3a')},
  body(c){shape(c,[[-34,90,1],[0,150,1],[34,90,1],[20,190],[0,206],[-20,190]],'#f4ece6');line(c,[[-38,94],[-22,150],[-4,212]],'#101c40',5);line(c,[[38,94],[24,150],[4,212]],'#101c40',5);
    shape(c,[[-36,84],[0,112],[36,84],[42,102],[8,132],[30,170],[6,164],[-4,134],[-42,104]],'#e8452f');shape(c,[[4,112],[36,86],[42,102],[10,130],[30,170],[12,162]],'#b52c20');
    c.fillStyle='#f4ece6';c.fillRect(-74,176,38,15);c.fillStyle='#28407c';c.fillRect(-69,181,26,4);c.fillStyle='#14161f';c.fillRect(44,150,22,46);c.fillRect(58,122,5,30);dot(c,55,166,6,6,'#3c4258')},
  legs:c=>legs(c,['#22366a','#182650'],'#15131c')},
dov:{sx:90,wx:66,cloth:['#a3182f','#6c0d22'],armW:46,skin:['#eebb9c','#c98670','#8a4a45'],
  f:{w:49,jaw:40,chin:84,chinW:20,top:-72,neck:25,turn:-8,ear:3,nose:{y:33,out:22,w:15,bump:7},eye:{dx:22,w:12.5,h:7.4,col:'#3f6d83'},brow:{t:15,arch:3,y:24,col:'#8d8a96',col2:'#6e6a78'},mouth:{w:19,smile:.05,col:'#a8504e',low:'#c46f69',y:23},bags:.55,folds:.6,
    under(c){line(c,[[-34,-46],[-8,-50],[16,-45]],'#c98670',2.6);line(c,[[-30,-56],[-6,-59],[18,-54]],'#c98670',2.4)}},
  back(c){shape(c,[[-54,-10],[-58,-46],[-30,-84],[30,-86],[56,-50],[54,20],[44,10],[-44,10]],'#a9a6b2')},
  front(c){shape(c,[[-51,-4],[-56,-40],[-46,-78],[-14,-106],[30,-106],[58,-82],[60,-50],[53,-4],[46,-30],[34,-52],[4,-58],[-26,-50],[-44,-34]],'#d8d5dd');
    shape(c,[[14,-106],[44,-100],[60,-72],[58,-36],[53,-4],[46,-30],[34,-52],[24,-56],[34,-80]],'#a9a6b2');
    for(let i=0;i<5;i++)line(c,[[-42+i*4,-44-i*6],[-24+i*9,-78-i*3],[16+i*9,-94+i*4]],i%2?'#f4f2f6':'#b9b6c2',3.4)},
  body(c){shape(c,[[-28,86,1],[28,86,1],[30,170],[16,330,1],[-16,330,1],[-30,170]],'#f7d6d9');for(let i=0;i<6;i++)for(const q of[-1,1])line(c,[[q*3,132+i*22],[q*14,126+i*22],[q*21,138+i*22]],'#dc9aa6',6);
    shape(c,[[-34,86,1],[-62,120],[-52,152],[-60,160],[-16,320,1],[-14,300,1],[-30,180]],'#1d1220');shape(c,[[34,86,1],[62,120],[52,152],[60,160],[16,320,1],[14,300,1],[30,180]],'#120a16');
    shape(c,[[0,112],[-28,98],[-32,124],[0,118],[32,124],[28,98]],'#1d1220');dot(c,0,113,7,8,'#372539');
    shape(c,[[-66,176],[-52,166],[-44,182],[-58,190]],'#ff7f9b');shape(c,[[-68,172],[-56,162],[-52,174]],'#ffb3bf')},
  legs:c=>legs(c,['#241a2c','#17101e'],'#0c0a10')},
bea:{sx:104,wx:84,cloth:['#ff6a2b','#c9431a'],armW:58,skin:['#8a5136','#5d3024','#351712'],
  f:{w:49,jaw:41,chin:72,chinW:16,top:-64,neck:25,turn:-7,nose:{y:22,out:11,w:14,bump:-2},eye:{dx:23,w:15,h:8.6,col:'#2a130c',tilt:3},brow:{t:7,arch:3,y:20,cock:9,col:'#1b0e0d'},mouth:{w:19,smile:.1,skew:4,col:'#8d3440',low:'#b25158',y:20},lashW:5,blush:'rgba(220,70,60,.16)'},
  back(){},
  front(c){shape(c,[[-49,-16],[-52,-44],[-34,-74],[2,-84],[36,-74],[52,-44],[49,-14],[45,-34],[30,-49],[0,-53],[-30,-48],[-45,-34]],'#f6dfe6');
    shape(c,[[14,-82],[40,-72],[52,-44],[49,-14],[45,-34],[30,-49],[20,-51]],'#d9aebf');const r=rnd(5);for(let i=0;i<48;i++){const x=-42+r()*84,y=-76+r()*24+Math.abs(x)*.22;dot(c,x,y,2.6,2.3,i%2?'#fff5f7':'#c998ad')}
    shape(c,[[-50,-22],[-51,-2],[-46,2],[-45,-30]],'#4b261b');shape(c,[[50,-22],[51,-2],[46,2],[45,-30]],'#341712');line(c,[[-49,-28],[-44,-36]],'#4b261b',3);
    dot(c,-22,24,2.6,2.6,'#e9edf5');dot(c,-52,26,3.4,3.4,'#e9edf5');dot(c,-53,15,2.6,2.6,'#e9edf5')},
  body(c){shape(c,[[-50,74],[-30,96],[0,112],[30,96],[50,74],[64,104],[36,142],[0,154],[-36,142],[-64,104]],'#1e3a4a');shape(c,[[0,112],[30,96],[50,74],[64,104],[36,142],[4,154]],'#12262f');
    line(c,[[0,150],[0,336]],'#8f2b10',4);for(const y of[212,286]){c.fillStyle='#e7edf2';c.fillRect(-86,y,112,20);c.fillStyle='#a7b4c4';c.fillRect(26,y,60,20)}
    line(c,[[-50,80],[-58,116],[-34,142]],'#23202c',8);line(c,[[50,80],[58,116],[34,142]],'#23202c',8);dot(c,-38,142,20,24,'#37b7ae',.3);dot(c,-36,142,11,14,'#1f716c',.3);dot(c,38,142,20,24,'#22807a',-.3);dot(c,36,142,11,14,'#134f4b',-.3)},
  legs:c=>{legs(c,['#2d4254','#1d2c3b'],'#1a1620')}},
tomasz:{sx:80,wx:60,cloth:['#1f6a55','#124538'],armW:42,skin:['#f6cdb6','#d9957f','#9d544c'],
  f:{w:45,jaw:36,chin:74,chinW:14,top:-72,neck:20,turn:-7,ear:3,nose:{y:27,out:14,w:10,bump:2},eye:{dx:21,w:11.5,h:8.6,col:'#5b7a4c'},brow:{t:6,arch:1,y:31,worry:.9,col:'#b4582b',col2:'#8c3f20'},mouth:{w:14,smile:.0,col:'#c66a62',low:'#d98a7e',y:25},blush:'rgba(240,70,70,.22)'},
  back(c){shape(c,[[-49,-6],[-52,-50],[-24,-84],[24,-86],[50,-52],[49,4],[40,0],[-40,0]],'#8c3f20')},
  front(c,s){shape(c,[[-46,-10],[-51,-46],[-34,-80],[4,-92],[36,-84],[52,-50],[47,-8],[42,-36],[36,-50],[8,-44],[-8,-60],[-24,-46],[-40,-38]],'#c9652f');shape(c,[[10,-92],[36,-84],[52,-50],[47,-8],[42,-36],[36,-50],[20,-46],[26,-70]],'#97441f');
    line(c,[[-10,-62],[2,-78],[24,-82]],'#e58a4e',4);line(c,[[-22,-50],[-24,-70],[-6,-84]],'#e58a4e',4);
    shape(c,[[-32,45],[-20,34],[-5,37],[10,34],[24,45],[14,46],[-5,44],[-22,48]],'#c9652f');shape(c,[[-3,37],[10,34],[24,45],[14,46],[-2,44]],'#97441f');
    for(const q of[-1,1]){const x=q*21-5;c.beginPath();c.ellipse(x,1,18.5,18,0,0,TAU);c.fillStyle='rgba(220,240,255,.16)';c.fill();c.strokeStyle='#2b2233';c.lineWidth=4;c.stroke();line(c,[[x-10,-7],[x-4,-12]],'rgba(255,255,255,.85)',3.4)}line(c,[[-9,-1],[-5,-4],[-1,-1]],'#2b2233',4);line(c,[[-44,-2],[-50,0]],'#2b2233',4)},
  body(c){shape(c,[[-30,86,1],[0,176,1],[30,86,1],[24,220],[0,250],[-24,220]],'#eaf0f6');shape(c,[[0,120],[20,98],[30,86,1],[24,220],[4,246]],'#bccadb');shape(c,[[-7,116,1],[7,116,1],[11,210],[0,238],[-11,210]],'#7c2d5e');shape(c,[[-9,104],[9,104],[6,120],[-6,120]],'#9b3f77');
    shape(c,[[-30,84,1],[-6,110,1],[-20,136,1],[-38,98,1]],'#fff');shape(c,[[30,84,1],[6,110,1],[20,136,1],[38,98,1]],'#d6e0ec');line(c,[[-34,96],[-24,190],[0,262],[0,336]],'#0d352b',5);line(c,[[34,96],[24,190],[0,262]],'#0d352b',5);for(let i=0;i<3;i++)dot(c,8,276+i*22,4.4,4.4,'#d9b7a0');
    for(let i=0;i<4;i++)line(c,[[-58+i*2,140+i*46],[-44,150+i*46],[-30,146+i*46]],'#2e8a70',3);for(let i=0;i<3;i++)line(c,[[-60+i*5,176],[-60+i*5,196]],['#d5453b','#3b63b8','#16141c'][i],4.4)},
  legs:c=>legs(c,['#5a5166','#40384b'],'#33222a')},
linh:{sx:76,wx:62,cloth:['#2f74b5','#1c4c86'],armW:44,skin:['#eebf95','#cb8a66','#8c4f3e'],
  f:{w:50,jaw:43,chin:66,chinW:22,top:-62,neck:24,turn:-6,nose:{y:20,out:9,w:12,bump:-3},eye:{dx:23,w:13,h:6.2,col:'#20130f',tilt:2},brow:{t:5,arch:2,y:20,col:'#5d5964'},mouth:{w:20,smile:-.35,col:'#a9524c',low:'#c1756a',y:20},lashW:4.6,bags:.45,folds:.5,
    under(c){line(c,[[-46,4],[-39,8]],'#cb8a66',2.4);line(c,[[-46,10],[-38,12]],'#cb8a66',2.4);dot(c,-31,34,13,5,'rgba(50,40,60,.42)',-.5);dot(c,-24,40,7,3,'rgba(50,40,60,.35)',-.4)}},
  back(c){shape(c,[[-60,30],[-62,-30],[-38,-76],[0,-86],[40,-76],[63,-30],[62,32],[48,44],[-46,44]],'#6d6876')},
  front(c){shape(c,[[-52,-14],[-50,-52],[-26,-76],[6,-82],[38,-72],[54,-42],[53,-12],[40,-22],[20,-21],[0,-23],[-22,-21],[-40,-20]],'#aaa5b3');shape(c,[[12,-82],[38,-72],[54,-42],[53,-12],[40,-22],[22,-21],[28,-50]],'#7a7585');
    shape(c,[[-50,-40],[-63,-10],[-61,32],[-47,42],[-45,6],[-48,-16]],'#aaa5b3');shape(c,[[52,-40],[64,-10],[62,32],[49,42],[47,6],[50,-16]],'#6d6876');
    for(let i=0;i<6;i++)line(c,[[-38+i*12,-24],[-34+i*9,-48],[-14+i*5,-72]],i%2?'#d5d1db':'#8b8696',3)},
  body(c){shape(c,[[-28,88,1],[0,132,1],[28,88,1],[40,112],[0,160],[-40,112]],'#e9ddd5');shape(c,[[-28,84,1],[-2,132,1],[-30,152,1],[-46,104,1]],'#3f8acb');shape(c,[[28,84,1],[2,132,1],[30,152,1],[46,104,1]],'#235b9b');line(c,[[0,146],[0,336]],'#143863',4);
    line(c,[[-44,206],[-20,206]],'#143863',4);c.fillStyle='#e7edf2';c.fillRect(-46,186,14,26);line(c,[[-28,214],[-28,172]],'#b9c0cc',5);dot(c,-28,170,7,7,'#b9c0cc');
    line(c,[[-44,82],[-52,112],[-34,132]],'#23202c',9);line(c,[[44,82],[52,112],[34,132]],'#23202c',9);dot(c,-42,130,18,23,'#e8452f',.35);dot(c,-39,131,10,15,'#7a1c14',.35);dot(c,42,130,18,23,'#b52c20',-.35);dot(c,39,131,10,15,'#58120e',-.35)},
  legs:c=>legs(c,['#2f74b5','#1c4c86'],'#2b2028')},
caroline:{sx:86,wx:60,cloth:['#6b2a5b','#451a3e'],armW:42,skin:['#f3cdbb','#d39a8e','#965858'],
  f:{w:44,jaw:34,chin:77,chinW:12,top:-70,neck:20,turn:-7,nose:{y:27,out:13,w:9,bump:1},eye:{dx:21,w:13,h:7.6,col:'#6f8aa0',tilt:2.5},brow:{t:4.6,arch:9,y:29,col:'#8c7a78'},mouth:{w:15,smile:-.05,skew:2,col:'#a51f3c',low:'#c43a54',y:22},lashW:5,folds:.2},
  back(c){shape(c,[[-56,46,1],[-60,-20],[-44,-74],[0,-92],[46,-76],[64,-18],[66,62,1],[40,66],[-34,50]],'#b7abb6')},
  front(c){shape(c,[[-16,-88],[-46,-66],[-60,-14],[-56,48,1],[-36,44,1],[-40,0],[-32,-36],[-14,-56]],'#efe7ee');shape(c,[[-18,-88],[20,-92],[50,-68],[66,-14],[68,64,1],[40,62,1],[45,10],[40,-26],[16,-48],[-14,-58]],'#cfc4d0');
    shape(c,[[24,-90],[50,-68],[66,-14],[68,64,1],[54,62,1],[56,0],[46,-46]],'#a596a6');line(c,[[-22,-80],[-46,-40],[-48,36]],'#fffafd',4);line(c,[[-6,-74],[28,-58],[50,-14],[52,50]],'#f3ecf3',3.6);},
  body(c){shape(c,[[-26,84,1],[0,190,1],[26,84,1],[20,210],[0,226],[-20,210]],'#f2e9ea');shape(c,[[-30,70,1],[-52,96],[-58,160],[-6,250,1],[-2,220,1],[-26,140]],'#86396f');shape(c,[[30,70,1],[52,96],[58,160],[6,250,1],[2,220,1],[26,140]],'#5a2350');line(c,[[0,240],[2,336]],'#32102d',4);dot(c,12,274,6,6,'#32102d');dot(c,12,308,6,6,'#32102d');for(let i=0;i<9;i++)dot(c,-20+i*5,112+Math.sin(i/8*Math.PI)*16,3.8,3.8,'#fff')},
  legs:c=>{legs(c,['#2c2733','#1c1822'],'#1b1019');shape(c,[[-62,316,1],[62,316,1],[74,520],[70,560,1],[8,560,1],[0,380],[-8,560,1],[-70,560,1],[-74,520]],'#6b2a5b');shape(c,[[24,316,1],[62,316,1],[74,520],[70,560,1],[40,560,1],[40,420]],'#451a3e')}},
yusuf:{sx:112,wx:96,cloth:['#f2ece8','#c3b8c6'],armW:54,skin:['#c98a5e','#99583b','#5f2f22'],bare:true,
  f:{w:57,jaw:51,chin:74,chinW:27,top:-68,neck:38,turn:-6,ear:2,nose:{y:25,out:15,w:16,bump:3},eye:{dx:24,w:13,h:8,col:'#331a0f'},brow:{t:11,arch:3,y:25,col:'#201318'},mouth:{w:24,smile:.8,teeth:.4,col:'#9c4a44',low:'#b8665c',y:24},folds:.4,
    under(c){shape(c,[[-62,0],[-52,14],[-44,34],[-30,38],[-14,36],[-4,38],[10,36],[24,38],[42,34],[52,14],[62,0],[66,60],[30,92],[-30,92],[-66,60]],'#2b1a20');shape(c,[[8,37],[24,38],[42,34],[52,14],[62,0],[66,60],[30,92],[6,92]],'#1a0e13');
      shape(c,[[-22,46],[-4,43],[16,46],[12,64],[-4,68],[-16,64]],'#c98a5e');for(let i=0;i<10;i++)line(c,[[-20+i*4,72],[-18+i*3.6,82]],'#8b8088',2.6);dot(c,-24,-46,20,7,'rgba(255,240,220,.35)',-.3)}},
  back(){},front(c){line(c,[[-55,-12],[-57,6]],'#2b1a20',5);line(c,[[56,-12],[57,6]],'#1a0e13',5)},
  body(c){line(c,[[-36,92],[-14,122],[-10,200]],'#a99cae',4);for(let i=0;i<3;i++){dot(c,-24,150+i*28,4.6,4.6,'#8a7c90')}
    shape(c,[[-66,206,1],[66,206,1],[90,240],[96,340,1],[-96,340,1],[-90,240]],'#2f5f8e');c.save();c.beginPath();curve(c,[[-66,206,1],[66,206,1],[90,240],[96,340,1],[-96,340,1],[-90,240]],true);c.clip();for(let i=0;i<9;i++){c.fillStyle='#e9eef4';c.fillRect(-92+i*22,200,7,150)}c.fillStyle='rgba(30,20,60,.28)';c.fillRect(28,200,90,150);c.restore();line(c,[[-66,206],[-44,96]],'#2f5f8e',9);line(c,[[66,206],[44,96]],'#1f4468',9);
    shape(c,[[52,92],[92,104],[98,196],[70,204],[58,130]],'#f07a6a');shape(c,[[78,100],[92,104],[98,196],[84,200]],'#c9503f')},
  legs:c=>{legs(c,['#4d4a5c','#353242'],'#e9e4ea');shape(c,[[-84,316,1],[84,316,1],[78,470,1],[-78,470,1]],'#2f5f8e');for(let i=0;i<8;i++){c.fillStyle='#e9eef4';c.fillRect(-78+i*22,318,7,150)}}},
kit:{sx:86,wx:80,cloth:['#2aa39a','#17706c'],armW:56,skin:['#f8d3bf','#de9f8b','#a65f55'],
  f:{w:44,jaw:35,chin:69,chinW:13,top:-64,neck:17,turn:-6,ear:8,nose:{y:21,out:9,w:9,bump:-2},eye:{dx:21,w:13.5,h:11.5,col:'#3c7a86'},brow:{t:6,arch:3,y:29,worry:.8,col:'#6b3a26'},mouth:{w:17,smile:.3,skew:-3,teeth:.22,col:'#d0665f',low:'#e28b80',y:20},blush:'rgba(245,80,70,.3)',
    under(c){const r=rnd(31);for(let i=0;i<34;i++){const x=-34+r()*66,y=7+r()*19;if(Math.abs(x+6)<4)continue;dot(c,x,y,1.7,1.5,x<0?'#c9785a':'#a4543f')}}},
  back(c){shape(c,[[-48,8],[-54,-40],[-26,-78],[26,-80],[54,-42],[48,10]],'#56291c')},
  front(c){shape(c,[[-47,2],[-57,-30],[-50,-66],[-22,-92],[20,-94],[50,-72],[58,-34],[48,2],[43,-20],[34,-10,1],[24,-30],[10,-12,1],[-4,-30],[-18,-8,1],[-26,-30],[-38,-14,1]],'#8a4429');
    shape(c,[[16,-94],[50,-72],[58,-34],[48,2],[43,-20],[34,-10,1],[24,-30],[32,-60]],'#5f2b1b');for(const p of [[[-34,-24],[-40,-54],[-18,-80]],[[-16,-20],[-18,-52],[4,-80]],[[10,-22],[10,-52],[26,-78]],[[-46,-20],[-52,-44],[-40,-66]]])line(c,p,'#b9683f',4);line(c,[[2,-90],[-4,-106],[8,-112]],'#8a4429',6)},
  body(c){shape(c,[[-52,80],[-24,98],[0,140,1],[24,98],[52,80],[46,120],[0,156],[-46,120]],'#17706c');shape(c,[[-24,96],[0,112],[24,96],[14,130],[0,142],[-14,130]],'#f1efe9');line(c,[[0,150],[0,336]],'#0d4a48',5);
    c.fillStyle='#e7edf2';c.fillRect(-80,232,104,16);c.fillStyle='#a7b4c4';c.fillRect(24,232,58,16);line(c,[[-26,98],[-10,180],[-8,204]],'#e8452f',4.4);line(c,[[26,98],[2,180],[-6,204]],'#b52c20',4.4);c.fillStyle='#fff';c.fillRect(-27,204,38,46);c.fillStyle='#e8452f';c.fillRect(-27,204,38,11);dot(c,-8,228,8,9,'#de9f8b')},
  legs:c=>legs(c,['#39405c','#272c43'],'#eee9ee')}
};
function clothArms(c,p,s,front){ // folded round a bunch, or hanging
  const w=p.armW,sx=p.sx,cr=s.cradle===undefined?1:s.cradle,mix=(a,b)=>a+(b-a)*cr;
  const L=[[-sx+13,136],[-sx-3,176],[-sx-13,238],[mix(-sx-4,22),mix(338,266)]],R=[[sx-13,136],[sx+3,174],[sx+13,234],[mix(sx+4,-20),mix(338,238)]];
  const sl=(P)=>{if(p.bare){line(c,P,p.skin[1],w*.82);line(c,P.map(q=>[q[0]-3,q[1]-3]),p.skin[0],w*.62);const m=[P[0],[P[1][0],P[1][1]],[P[1][0]*.6+P[2][0]*.4,P[1][1]*.6+P[2][1]*.4]];arm(c,m,p.cloth,w)}else arm(c,P,p.cloth,w)};
  sl(R);hand(c,R[3][0]-(cr>.5?20:0),R[3][1]+(cr>.5?0:12),cr>.5?-1:1,p);sl(L);hand(c,L[3][0]+(cr>.5?20:0),L[3][1]+(cr>.5?0:12),cr>.5?1:-1,p);
}
function draw(c,id,s){
  s=s||{};const p=CREW[id];if(id==='new')return drawNew(c,s);
  const n=s.n||0;p.f.skin=p.skin;
  c.save();c.lineCap='round';
  if(!s.bust)p.legs(c);
  const bob=(s.breath||0)*2.4;c.translate((s.lean||0)*10,bob);c.rotate((s.lean||0)*.05);
  c.save();c.translate(0,4);c.rotate(s.tilt||0);p.back(c);c.restore();
  torso(c,p.cloth,p.sx,p.wx);
  if(n<9||!s.bust||1){c.save();c.rotate(s.tilt||0);face(c,p.f,s);p.front(c,s);c.restore()}
  p.body(c);
  const cradle=n>0||s.reach?1:0;
  const order=[];for(let i=0;i<Math.min(n,SLOT.length);i++)order.push(i);
  order.sort((a,b)=>SLOT[b][2]-SLOT[a][2]);
  for(const i of order){const q=SLOT[i],g=(s.last===i&&s.pop!==undefined)?s.pop:1;drawSprig(c,i,q[0]*.42,300,q[1]+(s.sway||0)*.02*(i%3-1),q[2]*(.7+.3*g))}
  clothArms(c,p,{cradle},true);
  c.restore();
}
function drawNew(c,s){ // the replacement: a clean white post with one white light, and a rack
  const n=s.n||0;const g=c.createLinearGradient(-80,0,80,0);g.addColorStop(0,'#ffffff');g.addColorStop(.55,'#eceaf4');g.addColorStop(1,'#aeb0cc');
  c.fillStyle='#8f92b4';c.beginPath();c.ellipse(0,690,104,20,0,0,TAU);c.fill();
  c.beginPath();c.roundRect(-82,-70,164,764,82);c.fillStyle=g;c.fill();
  c.beginPath();c.roundRect(-58,-44,116,96,48);c.fillStyle='#171a33';c.fill();
  dot(c,0,4,18,18,'#7fa0ff');dot(c,0,4,12,12,'#fff');dot(c,0,4,30,30,'rgba(160,190,255,.25)');
  c.fillStyle='#b9bcd6';c.fillRect(-82,96,164,3);
  for(let i=0;i<Math.min(n,20);i++){const x=-54+(i%4)*36,y=300+Math.floor(i/4)*82;drawSprig(c,1,x,y,0,.42);c.fillStyle='#d5d6e8';c.fillRect(x-14,y-22,28,24);c.fillStyle='#8f92b4';c.fillRect(x-14,y-22,28,3)}
}
let grain=null;
function grainTile(){if(grain)return grain;grain=document.createElement('canvas');grain.width=grain.height=220;const c=grain.getContext('2d'),r=rnd(4242);
  for(let i=0;i<5200;i++){c.fillStyle=r()<.5?'rgba(30,10,50,'+(.05+r()*.13)+')':'rgba(255,240,225,'+(.03+r()*.07)+')';const q=.5+r()*1.3;c.fillRect(r()*220,r()*220,q,q)}return grain}
const works={};
// Draw a person with paint grain, lamp light from the left and the colour of the sky from the right.
function paint(ctx,id,s,x,y,k,light){
  const cw=ctx.canvas.width,ch=ctx.canvas.height;const key=cw>600?'big':cw+'x'+ch,work=works[key]||(works[key]=document.createElement('canvas'));if(work.width!==cw||work.height!==ch){work.width=cw;work.height=ch}
  const c=work.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,cw,ch);c.setTransform(k,0,0,k,x,y);draw(c,id,s);
  c.setTransform(1,0,0,1,x,y);c.globalCompositeOperation='source-atop';const L=light||{},w=190*k;
  let g=c.createLinearGradient(-w*.2,0,w,0);g.addColorStop(0,'rgba(70,40,130,0)');g.addColorStop(1,L.shade||'rgba(70,40,130,.42)');c.fillStyle=g;c.fillRect(-w*2,-w*2,w*4,w*8);
  g=c.createRadialGradient(-w*.7,-w*.6,0,-w*.7,-w*.6,w*1.5);g.addColorStop(0,L.lamp||'rgba(255,220,150,.26)');g.addColorStop(1,'rgba(255,220,150,0)');c.fillStyle=g;c.fillRect(-w*2,-w*2,w*4,w*8);
  g=c.createLinearGradient(0,120*k,0,345*k);g.addColorStop(0,'rgba(45,20,90,0)');g.addColorStop(1,L.low||'rgba(45,20,90,.38)');c.fillStyle=g;c.fillRect(-w*2,120*k,w*4,w*8);
  if(L.quiet){c.fillStyle='rgba(38,24,86,'+(.62*L.quiet)+')';c.fillRect(-w*2,-w*2,w*4,w*8)}
  c.fillStyle=c.createPattern(grainTile(),'repeat');c.fillRect(-w*2,-w*2,w*4,w*8);c.globalCompositeOperation='source-over';
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(work,0,0);
}
window.Figures={draw,paint,drawSprig,getSprigs,CREW,SLOT,curve,shape,line,dot};
})();
