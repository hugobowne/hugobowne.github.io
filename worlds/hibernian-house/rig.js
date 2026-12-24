// Motion of the machine. Metres, seconds, tonnes. x = east, y = up, z = south (z = -n, n = metres north of the site's south-west corner).
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const G=9.81, DT=1/60;
export const quint=u=>{u=Math.min(1,Math.max(0,u));return u*u*u*(u*(6*u-15)+10)};
const seg=(t,a,b)=>quint((t-a)/(b-a));
const lerp=(a,b,u)=>a+(b-a)*u;

// ---- joints read off the plan while the building is standing ----
export const J={
  ankleL:V(31.4,4.5,-4.95), ankleR:V(31.4,4.5,-23.9),
  hip:V(20.65,4.5,-14.2),
  chest:V(7,0,-18.5),
  shL:V(2.75,21.5,-2.35), shR:V(4.65,21.5,-36.2),
  barLeg:10.75, lenLeg:10.6,
  barL:5.8, lenL:21.5-(4.5+2.9),
  barR:7.4, lenR:21.5-(4.5+3.7),
};
J.wrL=J.shL.clone().add(V(J.barL)); J.wrR=J.shR.clone().add(V(J.barR));
J.hipL=V(J.hip.x,J.hip.y,J.ankleL.z); J.hipR=V(J.hip.x,J.hip.y,J.ankleR.z);
// piece -> [pivot in the standing building, volume m3, centroid in the standing building]
export const PIECES={
  footL:[J.ankleL,958,V(26,2.25,-4.95)], footR:[J.ankleR,1045,V(26,2.25,-23.9)],
  shinL:[J.ankleL,1711,V(31.4,12.5,-4.95)], shinR:[J.ankleR,1866,V(31.4,12.5,-23.9)],
  thighL:[J.hipL,1695,V(20.65,12.5,-4.95)], thighR:[J.hipR,1750,V(21,12.5,-23.9)],
  pelvis:[J.hip,782,V(20.65,4.25,-14.2)],
  chest:[J.chest,11200,V(8.2,12.3,-17.9)],
  uarmL:[J.shL,545,V(2.75,14.5,-2.35)], farmL:[J.wrL,545,V(8.55,14.5,-2.35)],
  uarmR:[J.shR,1290,V(4.65,14.5,-36.2)], farmR:[J.wrR,1240,V(12.05,14.5,-36)],
  head:[V(12,25.4,-17),330,V(12,28.4,-17)],
  padL:[V(31.4,16.5,-14.2),740,V(31.4,16.5,-14.2)], padR:[V(25,16.5,-31.3),380,V(25,16.5,-31.3)],
};
export const T={rumble:5.4, arms:7, drop:9.4, plant:10.9, push:11.3, back:13.7, rise:14.6, release:17.05, stood:24, walk:26};
const PLANT_X=-2.6, STEP=10.5, LAT=7.7, HIP_Y=33.6, COP=1.5;

// ---- the walk: footsteps -> balance point -> centre of mass (linear inverted pendulum, solved exactly) ----
const LOOP=[[30,14.4],[14,15],[-3,17.5],[-12.5,26],[-9,36],[6,37.5],[24,31],[44,27],[62,20],[69,8],[61,-3],[48,1],[40,10]];
export function makeWalk(seconds){
  const curve=new THREE.CatmullRomCurve3(LOOP.map(p=>V(p[0],0,-p[1])),true,'centripetal');
  const N=1600, pts=curve.getSpacedPoints(N), L=curve.getLength();
  const at=s=>{const u=((s/L)%1+1)%1*N,i=Math.floor(u),f=u-i;return pts[i].clone().lerp(pts[(i+1)%N],f)};
  let prev=0; const yawAt=s=>{const d=at(s+3).sub(at(s-3));let a=Math.atan2(d.z,-d.x);while(a-prev>Math.PI)a-=2*Math.PI;while(a-prev<-Math.PI)a+=2*Math.PI;return a};
  const t0=T.walk-6, n=Math.ceil((seconds-t0)/DT), w=Math.sqrt(G/46);
  const foot=(m,a,side)=>({x:m.x+COP*Math.cos(a)+side*LAT*Math.sin(a), z:m.z-COP*Math.sin(a)+side*LAT*Math.cos(a), a});
  const cop=f=>[f.x-COP*Math.cos(f.a), f.z+COP*Math.sin(f.a)];
  const F=[{x:J.ankleL.x,z:J.ankleL.z,a:0},{x:J.ankleR.x,z:J.ankleR.z,a:0}];  // 0 = left, 1 = right
  const mid=()=>{const a=cop(F[0]),b=cop(F[1]);return[(a[0]+b[0])/2,(a[1]+b[1])/2]};
  const px=new Float32Array(n),pz=new Float32Array(n), ft=new Float32Array(n*12); // per foot: x y z yaw pitch down?
  const events=[]; let i=0, p=mid(), s=0, side=1, k=0, lap=0;
  const put=(sw,o)=>{for(let q=0;q<2;q++){const f=(q===sw&&o)||{x:F[q].x,y:0,z:F[q].z,a:F[q].a,pi:0};ft.set([f.x,f.y,f.z,f.a,f.pi,(q===sw&&o)?0:1],i*12+q*6)}};
  const hold=(dur,to)=>{const m=Math.round(dur/DT),a=p;for(let j=0;j<m&&i<n;j++,i++){const u=quint((j+1)/m);px[i]=lerp(a[0],to[0],u);pz[i]=lerp(a[1],to[1],u);put(-1)}p=to};
  hold(6,p);
  const stomps=[]; for(const f of [.235,.262,.63]) stomps.push(f*L);
  let nextStomp=0, queue=[];
  while(i<n){
    let kind='walk';
    if(queue.length) kind=queue.shift();
    else if(s-lap*L>=stomps[nextStomp]){nextStomp++; if(nextStomp===stomps.length){nextStomp=0;lap++} queue=['stomp','stomp']; kind='square';}
    if(kind==='walk'){let d=0;const a0=yawAt(s);while(d<STEP){d+=.25;if(Math.abs(yawAt(s+d)-a0)>.40)break}s+=Math.max(d,2.5);prev=yawAt(s)}
    const a=yawAt(s), to=foot(at(s),a,side===0?1:-1), from={...F[side]};
    const st=kind==='stomp', td=k===0?2.4:st?1.7:1.0, ts=st?3.3:2.15, tf=st?1.5:.86, h=.5*G*.96*tf*tf;
    hold(td,cop(F[1-side]));
    const m=Math.round(ts/DT);
    for(let j=1;j<=m&&i<n;j++,i++){const t=j*DT,u=quint((t-.08)/(ts*.94-.08)),up=ts-tf;
      const y=t<up?h*quint(t/up*1.0):Math.max(0,h-.5*G*.96*(t-up)**2);
      px[i]=p[0];pz[i]=p[1];
      put(side,{x:lerp(from.x,to.x,u),y,z:lerp(from.z,to.z,u),a:lerp(from.a,to.a,u),pi:-.16*Math.sin(Math.PI*Math.min(1,t/ts))*(st?1.2:1)});}
    F[side]=to; events.push({t:t0+i*DT,side,x:to.x,z:to.z,a:to.a,v:G*.96*tf,stomp:st});
    side=1-side;k++;
  }
  // capture point backwards in time, then centre of mass forwards: the only solution that never falls over
  const cx=new Float32Array(n),cz=new Float32Array(n),e=Math.exp(-w*DT);
  const xi=new Float64Array(n),zi=new Float64Array(n);xi[n-1]=px[n-1];zi[n-1]=pz[n-1];
  for(let q=n-2;q>=0;q--){xi[q]=px[q]+(xi[q+1]-px[q])*e;zi[q]=pz[q]+(zi[q+1]-pz[q])*e}
  cx[0]=px[0];cz[0]=pz[0];
  for(let q=1;q<n;q++){cx[q]=xi[q]+(cx[q-1]-xi[q])*e;cz[q]=zi[q]+(cz[q-1]-zi[q])*e}
  // soft parts: body yaw, knee compression, lean, arms as damped pendulums under real gravity
  const soft=new Float32Array(n*6); let yaw=0,yv=0,y=0,vy=0,le=0,lv=0,ro=0,rv=0,ev=0; const th=[0,0],tv=[0,0];
  for(let q=0;q<n;q++){const o=q*12,ty=(ft[o+3]+ft[o+9])/2;
    yv+=(6*(ty-yaw)-4.9*yv)*DT;yaw+=yv*DT;
    while(ev<events.length&&events[ev].t<=t0+q*DT){const E=events[ev++];vy-=E.stomp?2.6:1.25;rv+=(E.side?1:-1)*(E.stomp?.05:.025);lv+=E.stomp?.05:.02}
    const q1=Math.max(1,Math.min(n-2,q)),ax=(cx[q1+1]-2*cx[q1]+cx[q1-1])/DT/DT,az=(cz[q1+1]-2*cz[q1]+cz[q1-1])/DT/DT;
    const af=-ax*Math.cos(yaw)+az*Math.sin(yaw), as=ax*Math.sin(yaw)+az*Math.cos(yaw); // forward, leftward
    vy+=(-11*y-2.4*vy)*DT;y+=vy*DT;
    lv+=(6*(.035+.5*af/G-le)-2.6*lv)*DT;le+=lv*DT;
    rv+=(6*(.45*as/G-ro)-2.6*rv)*DT;ro+=rv*DT;
    for(let g=0;g<2;g++){const fx=ft[o+g*6],fz=ft[o+g*6+2],rel=-(fx-cx[q])*Math.cos(yaw)+(fz-cz[q])*Math.sin(yaw);
      const cmd=-.030*rel*(t0+q*DT>T.walk?1:0);
      tv[g]+=(-(G/24)*Math.sin(th[g])-af/24+1.6*(cmd-th[g])-1.1*tv[g])*DT;th[g]+=tv[g]*DT}
    soft.set([yaw,y,le,ro,th[0],th[1]],q*6)}
  return {t0,n,px,pz,cx,cz,ft,soft,events,L};
}

const _m=new THREE.Matrix4();
function limb(e1,e2raw,d,bar,len){ // geared two-pin joint: both halves always turn by the same amount
  const e2=e2raw.clone().addScaledVector(e1,-e2raw.dot(e1)).normalize();
  const cb=Math.min(1,Math.max(-.2,(d-bar)/(2*len))),sb=Math.sqrt(1-cb*cb);
  return {e2,w:e2.clone().cross(e1),a:e1.clone().multiplyScalar(cb).addScaledVector(e2,sb),b:e1.clone().multiplyScalar(cb).addScaledVector(e2,-sb),cb};
}
const quatY=(y,w)=>new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(y.clone().cross(w),y,w));

export class Rig{
  constructor(walk){this.walk=walk;this.b={};for(const k in PIECES)this.b[k]={p:PIECES[k][0].clone(),q:new THREE.Quaternion()};this.j={};this.cxF=-1.3;this.solveBalance();this.c0=this.pose(T.back-.01).com().x}
  solveBalance(){for(let i=0;i<6;i++){this.raw(T.walk);const c=this.com();this.cxF-=(c.x-this.b.pelvis.p.x)*1.35}}
  com(){let m=0;const c=V();for(const k in PIECES){const[P,v,g]=PIECES[k],b=this.b[k];c.addScaledVector(g.clone().sub(P).applyQuaternion(b.q).add(b.p),v);m+=v}return c.multiplyScalar(1/m)}
  sample(t){const w=this.walk,f=Math.max(0,Math.min(w.n-1.001,(t-w.t0)/DT)),i=Math.floor(f),u=f-i,g=(A,s,k)=>lerp(A[i*s+k],A[(i+1)*s+k],u);
    return{cx:g(w.cx,1,0),cz:g(w.cz,1,0),px:g(w.px,1,0),pz:g(w.pz,1,0),ft:[0,1,2,3,4,5,6,7,8,9,10,11].map(k=>g(w.ft,12,k)),so:[0,1,2,3,4,5].map(k=>g(w.soft,6,k))}}
  // while it stands up, the hips go wherever they must for the centre of mass to follow a balanced path
  pose(t){
    if(this.c0===undefined||t<=T.back||t>=T.walk)return this.raw(t);
    const S=this.sample(t),k=seg(t,T.stood+.4,T.walk),want=lerp(this.c0,S.cx,seg(t,T.back,T.stood));
    let lo=0,hi=1.75; // angle of the hips over the ankles; more angle = further back
    for(let i=0;i<22;i++){const m=(lo+hi)/2;this.raw(t,m);if(this.com().x<want)lo=m;else hi=m}
    const e=(lo+hi)/2;if(k>0){const f=Math.atan2(HIP_Y-4.5,J.ankleL.x-S.cx);return this.raw(t,lerp(e,f,k))}
    return this.raw(t,e);
  }
  raw(t,ang=-1){
    const B=this.b,j=this.j,S=this.sample(t),so=S.so,grown=seg(t,T.stood-1,T.walk);
    // feet
    const ank=[];
    for(let q=0;q<2;q++){const o=q*6,f=S.ft,b=B[q?'footR':'footL'];b.p.set(f[o],4.5+f[o+1],f[o+2]);b.q.setFromEuler(new THREE.Euler(0,f[o+3],-f[o+4],'YXZ'));ank.push(b.p)}
    // pelvis: opened by the knees, then carried by the solved centre of mass
    const r=seg(t,T.rise,T.stood),H=B.pelvis.p,hx=S.cx;
    if(t<=T.back)H.copy(J.hip);
    else if(ang<0)H.set(hx,HIP_Y,J.hip.z);
    else{const D=lerp(J.barLeg,Math.hypot(HIP_Y-4.5,J.ankleL.x-hx),r);H.set(J.ankleL.x-D*Math.cos(ang),4.5+D*Math.sin(ang),J.hip.z)}
    H.z+=S.cz-this.walk.cz[0]; H.y+=so[1];
    const yq=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),so[0]);
    B.pelvis.q.copy(yq).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(so[3]*.35*grown,0,so[2]*.4*grown)));
    // legs
    const back=V(1,0,0).applyQuaternion(yq);
    j.knees=[];
    for(let q=0;q<2;q++){const s=q?'R':'L',h=(q?J.hipR:J.hipL).clone().sub(J.hip).applyQuaternion(B.pelvis.q).add(H),A=ank[q];
      const e1=h.clone().sub(A),D=e1.length();e1.divideScalar(D);
      const pole=V(0,1,0).multiplyScalar(1-r).addScaledVector(back,r+.001);
      const k=limb(e1,pole,D,J.barLeg,J.lenLeg);
      B['shin'+s].p.copy(A);B['shin'+s].q.copy(quatY(k.a,k.w));
      const ty=k.b.clone().negate();B['thigh'+s].p.copy(h);B['thigh'+s].q.copy(quatY(ty,k.w));
      j.knees.push({a:A.clone().addScaledVector(k.a,J.lenLeg),b:h.clone().addScaledVector(ty,J.lenLeg),w:k.w,D,ank:A.clone(),hip:h})}
    // chest slides up and back along the lift shaft
    const rel=V(lerp(lerp(J.chest.x-J.hip.x,-6,seg(t,T.back+.5,T.back+7.5)),this.cxF,seg(t,18.4,23.6)),lerp(-4.5,6,seg(t,T.push,T.push+3.1)),lerp(J.chest.z-J.hip.z,0,seg(t,17,23)));
    // before the rise the chest is held up by the arms, not by the pelvis
    const lean=.58*seg(t,T.back,T.back+3.2)*(1-seg(t,18.6,23.8));
    const cq=B.chest.q.copy(yq).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(so[3]*grown,0,lean+so[2]*grown)));
    B.chest.p.copy(rel).applyQuaternion(B.pelvis.q).add(H);
    const cw=(v)=>v.clone().sub(J.chest).applyQuaternion(cq).add(B.chest.p);
    this.straight=seg(t,T.back,18.5);
    // head and shoulder blocks travel on the chest
    const hd=seg(t,21.4,24.4),lift=seg(t,21,22.6);
    B.head.p.copy(cw(V(lerp(12,5.6,hd),25.4+1.2*lift,lerp(-17,-18.5,hd))));
    const look=t>T.walk?(this.sample(t+1.6).so[0]-so[0])*.6:0;
    B.head.q.copy(cq).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),Math.max(-.6,Math.min(.6,look))));
    for(const s of['L','R']){const u1=seg(t,17.8,22),u2=seg(t,21,24.8),k='pad'+s,P=PIECES[k][0];
      const up=V(s==='L'?22:18,31,s==='L'?-8:-31),end=V(s==='L'?9:9,28.6,s==='L'?-1.6:-35.2);
      const a=P.clone(),fin=cw(a.lerp(up,u1).lerp(end,u2));
      if(t<17.8){B[k].p.copy(P);B[k].q.identity()}else{const g=seg(t,17.8,21.5);B[k].p.copy(P).lerp(fin,g);B[k].q.identity().slerp(cq,g)}}
    // arms
    const sh=seg(t,18.4,23);j.elb=[];
    for(let q=0;q<2;q++){const s=q?'R':'L',o=q?-1:1,S0=q?J.shR:J.shL,bar=q?J.barR:J.barL,len=q?J.lenR:J.lenL;
      const P=cw(S0.clone().add(V(2.6*sh,0,(q?-1.7:.9)*sh)));
      const th=seg(t,T.arms,T.drop)*Math.PI/2;
      let Wr,pole;
      const c=Math.cos(th),n=Math.sin(th);
      const pl=V(PLANT_X,5.1,S0.z);
      if(t<T.release){
        const free=P.clone().add(V(bar*c,-bar*n,0));
        const ux=seg(t,T.drop-.3,T.plant-.35),tt=Math.max(0,t-T.drop),dy=.5*G*.92*tt*tt,y0=free.y;
        Wr=t<T.drop-.3?free:V(lerp(free.x,pl.x,ux),t>=T.plant?pl.y:Math.max(pl.y,y0-dy*((y0-pl.y)/(.5*G*.92*(T.plant-T.drop)**2))),free.z);
        pole=V(-n,-c+.35*seg(t,T.drop,T.plant),0);
      }else{
        const u=seg(t,T.release,T.release+5.2),from=pl.clone().sub(P),swing=so[4+q];
        const rest=V(-Math.sin(swing)*31,-Math.cos(swing)*31,o*4.4).applyQuaternion(yq);
        const L0=Math.min(from.length(),bar+2*len-.02),L1=Math.min(rest.length(),bar+2*len-.8);
        // the shorter way round, bent up a little so the fist clears the ground
        const dir=from.normalize().lerp(rest.normalize(),u).normalize();
        Wr=P.clone().addScaledVector(dir,lerp(L0,L1,u)-5*Math.sin(Math.PI*u));
        const an=u*1.1;pole=V(-Math.cos(an),.35*(1-u),o*Math.sin(an)).applyQuaternion(yq);
      }
      const e1=Wr.clone().sub(P);let D=e1.length();e1.divideScalar(D);this.reach=this.reach||[];this.reach[q]=D/(bar+2*len);
      D=Math.min(D,bar+2*len-.02);Wr=P.clone().addScaledVector(e1,D);
      const k=limb(e1,pole,D,bar,len),uy=k.a.clone().negate();
      B['uarm'+s].p.copy(P);B['uarm'+s].q.copy(quatY(uy,k.w));
      B['farm'+s].p.copy(Wr);B['farm'+s].q.copy(quatY(k.b,k.w));
      j.elb.push({a:P.clone().addScaledVector(k.a,len),b:Wr.clone().addScaledVector(k.b,-len),w:k.w,sh:P,wr:Wr})}
    return this;
  }
}
