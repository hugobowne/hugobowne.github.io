// Builds the antelope once, in several poses, as plain arrays. The GPU blends between poses.
// Facing +z, metres, hooves at y = 0.
(function(){
'use strict';
const V=(x,y,z)=>[x,y,z];
const lerp=(a,b,t)=>a+(b-a)*t;
const POSES=['stand','alert','eat','half','graze','w0','w1','w2','w3','w4','w5','w6','w7','back'];

// neck: angles (radians above horizontal) along the neck, then the angle of the head
const NECK={
  stand:{n:[.95,1.12,1.18,1.12],h:-.62,ear:.2},
  alert:{n:[1.12,1.3,1.36,1.3],h:-.42,ear:.75},
  half: {n:[.55,.6,.5,.35],h:-.8,ear:.1},
  eat:  {n:[.18,-.1,-.32,-.38],h:-.62,ear:0},
  graze:{n:[-.35,-.8,-1,-1],h:-1.25,ear:0},
  back: {n:[1.3,1.62,1.75,1.7],h:.05,ear:-.5}
};
function feet(pose){
  // z offset and lift for LF, RF, LH, RH
  if(pose[0]==='w'){
    const p=+pose[1]/8,off=[.25,.75,0,.5];
    return off.map(o=>{const t=(p+o)%1;
      if(t<.6)return{z:lerp(.3,-.3,t/.6),y:0,roll:0};
      const u=(t-.6)/.4;return{z:lerp(-.3,.3,u*u*(3-2*u)),y:Math.sin(u*Math.PI)*.17,roll:Math.sin(u*Math.PI)};});
  }
  if(pose==='back')return[{z:.16,y:0},{z:.05,y:.0},{z:-.12,y:0},{z:-.02,y:0}];
  if(pose==='eat'||pose==='graze')return[{z:.13,y:0},{z:-.1,y:0},{z:.02,y:0},{z:-.1,y:0}];
  return[{z:.05,y:0},{z:-.05,y:0},{z:.04,y:0},{z:-.07,y:0}];
}
function ik(ax,ay,bx,by,l1,l2,dir){ // two-bone joint between a and b in the z,y plane
  const dx=bx-ax,dy=by-ay;let d=Math.hypot(dx,dy);const m=l1+l2-.002;if(d>m)d=m;
  const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
  const D=Math.hypot(dx,dy),ux=dx/D,uy=dy/D;
  return[ax+ux*a-uy*h*dir,ay+uy*a+ux*h*dir];
}
function build(pose){
  const P=[],I=[],K=[]; // positions, indices, paint keys [part, along]
  const tube=(pts,seg,part,cap=true)=>{ // pts: {x,y,z,rx,ry} rings follow the path in the z,y plane
    const base=P.length/3,n=pts.length;
    for(let i=0;i<n;i++){
      const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];
      let tx=b.x-a.x,ty=b.y-a.y,tz=b.z-a.z;const L=Math.hypot(tx,ty,tz)||1;tx/=L;ty/=L;tz/=L;
      // up = perpendicular to tangent, kept in the plane of symmetry as far as possible
      let ux=0,uy=tz,uz=-ty;const ul=Math.hypot(uy,uz)||1;uy/=ul;uz/=ul;
      const sx=uy*tz-uz*ty,sy=uz*tx-ux*tz,sz=ux*ty-uy*tx;
      const q=pts[i];
      for(let j=0;j<seg;j++){const w=j/seg*Math.PI*2,c=Math.cos(w)*q.rx,s=Math.sin(w)*q.ry*(Math.sin(w)<0&&q.dn?q.dn:1);
        P.push(q.x+sx*c+ux*s,q.y+sy*c+uy*s,q.z+sz*c+uz*s);
        K.push(part,i/(n-1),Math.sin(w));}
      if(i)for(let j=0;j<seg;j++){const a0=base+(i-1)*seg+j,a1=base+(i-1)*seg+(j+1)%seg,b0=a0+seg,b1=a1+seg;I.push(a0,b0,a1,a1,b0,b1);}
    }
    if(cap)for(const e of[0,n-1]){const c=P.length/3,q=pts[e];P.push(q.x,q.y,q.z);K.push(part,e?1:0,0);
      for(let j=0;j<seg;j++){const a=base+e*seg+j,b=base+e*seg+(j+1)%seg;e?I.push(a,c,b):I.push(a,b,c);}}
  };
  const walk=pose[0]==='w',ph=walk?+pose[1]/8:0;
  const nk=NECK[walk?'stand':pose];const bob=walk?Math.sin(ph*Math.PI*4)*.012:0;
  const nod=walk?Math.sin(ph*Math.PI*4+.8)*.05-.12:0;
  const lean=pose==='back'?-.07:0, Y=y=>y+bob;
  // trunk
  const sp=[[-.63,1.0,.03,.04],[-.6,.99,.1,.12],[-.52,.975,.145,.17],[-.38,.965,.165,.185],[-.2,.955,.165,.185],[0,.945,.17,.2],[.18,.945,.168,.215],[.32,.965,.15,.22]]
    .map(([z,y,rx,ry])=>({x:0,y:Y(y),z:z+lean,rx,ry}));
  // neck chain grows out of the trunk
  let z=.42+lean,y=Y(1.01);
  sp.push({x:0,y,z,rx:.12,ry:.185});
  const nl=.138,rr=[[.096,.135],[.076,.102],[.064,.082],[.056,.07]];
  nk.n.forEach((a,i)=>{a+=nod;z+=Math.cos(a)*nl;y+=Math.sin(a)*nl;sp.push({x:0,y,z,rx:rr[i][0],ry:rr[i][1]});});
  const poll={z,y},ha=nk.h+nod*.5,hc=Math.cos(ha),hs=Math.sin(ha);
  const headAng=nk.n[3]+nod;
  // the head: a bend at the poll, then the long face
  const mid=(headAng+ha)/2;z+=Math.cos(mid)*.05;y+=Math.sin(mid)*.05;sp.push({x:0,y,z,rx:.058,ry:.068});
  for(const[l,rx,ry]of[[.06,.06,.068],[.08,.05,.06],[.09,.037,.045],[.075,.034,.036],[.03,.026,.026],[.012,.01,.01]]){z+=hc*l;y+=hs*l;sp.push({x:0,y,z,rx,ry});}
  const smooth=[];for(let i=0;i<sp.length-1;i++){const a=sp[Math.max(0,i-1)],b=sp[i],c=sp[i+1],d=sp[Math.min(sp.length-1,i+2)];
    for(let k=0;k<2;k++){const t=k/2,t2=t*t,t3=t2*t,cr=(p)=>.5*((2*b[p])+(-a[p]+c[p])*t+(2*a[p]-5*b[p]+4*c[p]-d[p])*t2+(-a[p]+3*b[p]-3*c[p]+d[p])*t3);
      smooth.push({x:0,y:cr('y'),z:cr('z'),rx:Math.max(.008,cr('rx')),ry:Math.max(.008,cr('ry'))});}}
  smooth.push(sp[sp.length-1]);
  tube(smooth,12,0);
  const headPt=(f,u)=>({z:poll.z+Math.cos(mid)*.05+hc*f-hs*u,y:poll.y+Math.sin(mid)*.05+hs*f+hc*u});
  // horns
  for(const s of[-1,1]){const pts=[];const o=headPt(.05,.05);const a0=ha+2.05;let hz=o.z,hy=o.y;
    for(let i=0;i<=9;i++){const t=i/9;pts.push({x:s*(.026+t*.085),y:hy,z:hz,rx:lerp(.0165,.003,t*t*.7+t*.3),ry:lerp(.0165,.003,t*t*.7+t*.3)});
      const a=a0+t*.34;hz+=Math.cos(a)*.088;hy+=Math.sin(a)*.088;}
    tube(pts,6,1);}
  // ears
  for(const s of[-1,1]){const o=headPt(-.005,.03),pts=[];for(let i=0;i<=5;i++){const t=i/5;
      pts.push({x:s*(.045+t*.115),y:o.y+t*(.02+.06*nk.ear),z:o.z-t*(.035-.02*nk.ear),rx:.004+.012*Math.sin(Math.PI*Math.min(1,t*1.02)),ry:.006+.03*Math.sin(Math.PI*Math.pow(t,.8)*.98)});}
    tube(pts,6,2);}
  // tail
  {const pts=[];const sw=walk?Math.sin(ph*6.283)*.05:0;for(let i=0;i<=7;i++){const t=i/7;pts.push({x:sw*t,y:Y(1.0)-t*.52,z:-.615+lean-Math.sin(t*2.2)*.055,rx:lerp(.02,.011,t)+(t>.6?.022*Math.sin((t-.6)/.4*Math.PI):0),ry:lerp(.02,.011,t)+(t>.6?.022*Math.sin((t-.6)/.4*Math.PI):0)});}tube(pts,6,3);}
  // legs
  const f=feet(pose);
  f.forEach((q,i)=>{const s=i%2?-1:1,front=i<2,X=s*(front?.085:.092);
    if(front){const az=.3+lean,ay=Y(.86),fz=.3+q.z,fy=.1+q.y;
      const[kz,ky]=ik(az,ay,fz-(q.roll||0)*.05,fy,.39,.385,1);
      const hz=fz+.012-(q.roll||0)*.1,hy=q.y+(q.roll||0)*.03;
      tube([{x:X*.45,y:ay+.05,z:az,rx:.035,ry:.075},{x:X*.86,y:ay-.055,z:az,rx:.046,ry:.076},{x:X,y:lerp(ay,ky,.55),z:lerp(az,kz,.55),rx:.036,ry:.047},{x:X,y:ky+.03,z:kz,rx:.026,ry:.031},{x:X,y:ky-.02,z:kz,rx:.026,ry:.03},
        {x:X,y:lerp(ky,fy,.25),z:lerp(kz,fz-(q.roll||0)*.05,.25),rx:.0175,ry:.02},{x:X,y:fy+.05,z:fz-(q.roll||0)*.045,rx:.0165,ry:.0195},{x:X,y:fy,z:fz-(q.roll||0)*.05,rx:.022,ry:.026},{x:X,y:hy+.05,z:hz+.01,rx:.021,ry:.024},{x:X,y:hy+.003,z:hz+.02,rx:.027,ry:.036}],7,4);
    }else{const hipz=-.42+lean,hipy=Y(.93),stz=-.33+q.z*.28+lean,sty=Y(.7),fz=-.45+q.z,fy=.1+q.y;
      const[kz,ky]=ik(stz,sty,fz-(q.roll||0)*.05,fy,.335,.36,-1);
      const hz=fz+.012-(q.roll||0)*.1,hy=q.y+(q.roll||0)*.03;
      tube([{x:X*.4,y:hipy+.02,z:hipz,rx:.04,ry:.09},{x:X*.86,y:hipy-.095,z:lerp(hipz,stz,.45),rx:.058,ry:.115},{x:X,y:sty,z:stz-.02,rx:.055,ry:.09},{x:X,y:lerp(sty,ky,.55),z:lerp(stz,kz,.55),rx:.032,ry:.045},{x:X,y:ky+.02,z:kz-.004,rx:.024,ry:.034},{x:X,y:ky-.04,z:lerp(kz,fz,.08),rx:.021,ry:.027},
        {x:X,y:lerp(ky,fy,.35),z:lerp(kz,fz-(q.roll||0)*.05,.35),rx:.0175,ry:.021},{x:X,y:fy+.05,z:fz-(q.roll||0)*.045,rx:.0165,ry:.02},{x:X,y:fy,z:fz-(q.roll||0)*.05,rx:.022,ry:.026},{x:X,y:hy+.05,z:hz+.01,rx:.021,ry:.024},{x:X,y:hy+.003,z:hz+.02,rx:.027,ry:.036}],7,4);}
  });
  // normals
  const N=new Float32Array(P.length);
  for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3;
    const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const k of[a,b,c]){N[k]+=nx;N[k+1]+=ny;N[k+2]+=nz;}}
  for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l;}
  return{P,I,K,N,mouth:{z:z+0,y}};
}
window.Beast={POSES,make(){
  const all=POSES.map(build),n=all[0].P.length/3,W=n,data=new Float32Array(W*POSES.length*2*4);
  all.forEach((b,k)=>{for(let v=0;v<n;v++)for(let c=0;c<3;c++){data[(k*2*W+v)*4+c]=b.P[v*3+c];data[((k*2+1)*W+v)*4+c]=b.N[v*3+c];}});
  return{count:n,width:W,rows:POSES.length*2,data,index:all[0].I,paint:new Float32Array(all[0].K),rest:new Float32Array(all[0].P),mouth:all[2].mouth};
}};
})();
