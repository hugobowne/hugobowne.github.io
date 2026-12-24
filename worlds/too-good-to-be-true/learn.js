// The wooden doe's mind. A real one, and small enough to see whole.
// A picture becomes a tally of how much of each colour is in it. Learning gives every colour a weight:
// above zero argues "yellow heart", below zero argues "blue heart". A verdict is the average weight of the picture.
// Because colours are shared out between neighbouring grid points, looking a colour up in the finished weights
// (which the graphics card can do for every point of the desert) gives exactly the evidence the verdict is made of.
(function(){
'use strict';
const N=9,D=N*N*N;             // grid points per colour channel
const PX=64;                   // the eye sees 64 x 64 points
const WIN=new Float32Array(PX*PX);let winSum=0; // a round eye, dimmer toward its rim
for(let y=0;y<PX;y++)for(let x=0;x<PX;x++){const r=Math.hypot(x+.5-PX/2,y+.5-PX/2)/(PX/2);const w=r>=1?0:Math.min(1,(1-r)/.35);WIN[y*PX+x]=w;winSum+=w;}

function spread(r,g,b,fn){ // share one colour between its 8 neighbours
  const s=(N-1)/255,R=r*s,G=g*s,B=b*s,i=Math.min(N-2,R|0),j=Math.min(N-2,G|0),k=Math.min(N-2,B|0),x=R-i,y=G-j,z=B-k;
  for(let a=0;a<2;a++)for(let c=0;c<2;c++)for(let d=0;d<2;d++){const w=(a?x:1-x)*(c?y:1-y)*(d?z:1-z);if(w>0)fn(i+a+N*(j+c+N*(k+d)),w);}
}
const tmp=new Float32Array(D);
function tally(px){ // Uint8 rgba, PX*PX
  tmp.fill(0);
  for(let p=0;p<PX*PX;p++){const w=WIN[p];if(w)spread(px[p*4],px[p*4+1],px[p*4+2],(q,v)=>{tmp[q]+=v*w/winSum;});}
  const idx=[],val=[];for(let q=0;q<D;q++)if(tmp[q]>1e-6){idx.push(q);val.push(tmp[q]);}
  return{idx:Uint16Array.from(idx),val:Float32Array.from(val)};
}
const LAMBDA=.03;
class Mind{
  constructor(){this.w=new Float32Array(D);this.b=0;this.ready=false;this.reach=1;}
  raw(t){let s=this.b;for(let i=0;i<t.idx.length;i++)s+=this.w[t.idx[i]]*t.val[i];return s;}
  p(t){return 1/(1+Math.exp(-this.raw(t)));}
  *learn(set,steps=450){ // pauses every so often so the desert keeps moving; starts from what she already believes.
    // set: [{t,y}], y = 1 for yellow. Logistic regression on standardised tallies, both kinds counted equally.
    const EPS=.015*Math.pow(96/Math.max(96,set.length),1.5); // the more she has seen, the more a small patch of colour can matter to her
    const n=set.length,n1=set.filter(s=>s.y).length,n0=n-n1;if(!n1||!n0)return;
    const mean=new Float64Array(D),dev=new Float64Array(D);
    for(const{t}of set)for(let i=0;i<t.idx.length;i++)mean[t.idx[i]]+=t.val[i]/n;
    const act=[],at=new Int32Array(D).fill(-1);for(let q=0;q<D;q++)if(mean[q]>1e-6){at[q]=act.length;act.push(q);}
    const d=act.length,Z=set.map(({t})=>{const z=new Float32Array(d);for(let k=0;k<d;k++)z[k]=-mean[act[k]];for(let i=0;i<t.idx.length;i++)z[at[t.idx[i]]]+=t.val[i];return z;});
    for(const z of Z)for(let k=0;k<d;k++)dev[k]+=z[k]*z[k]/n;
    const sc=Float32Array.from({length:d},(_,k)=>1/(Math.sqrt(dev[k])+EPS));for(const z of Z)for(let k=0;k<d;k++)z[k]*=sc[k];
    // how steep the slope can be decides how long each stride may be
    let u=new Float32Array(d).fill(1),big=1;for(let r=0;r<10;r++){const g=new Float32Array(d);for(const z of Z){let a=0;for(let k=0;k<d;k++)a+=z[k]*u[k];a/=n;for(let k=0;k<d;k++)g[k]+=a*z[k];}big=Math.hypot(...g);for(let k=0;k<d;k++)u[k]=g[k]/big;}
    const lr=1/(.33*big+LAMBDA+.05);
    const w=Float32Array.from({length:d},(_,k)=>this.w[act[k]]/sc[k]),v=Float32Array.from(w);let b=this.b;for(let k=0;k<d;k++)b+=this.w[act[k]]*mean[act[k]];let vb=b;
    for(let s=1;s<=steps;s++){const g=new Float32Array(d);let gb=0;
      for(let i=0;i<n;i++){const z=Z[i];let a=vb;for(let k=0;k<d;k++)a+=v[k]*z[k];const y=set[i].y,e=(1/(1+Math.exp(-a))-y)*.5/(y?n1:n0);gb+=e;for(let k=0;k<d;k++)g[k]+=e*z[k];}
      const m=(s-1)/(s+2);for(let k=0;k<d;k++){const q=v[k]-lr*(g[k]+LAMBDA*v[k]);v[k]=q+m*(q-w[k]);w[k]=q;}const q=vb-lr*gb;vb=q+m*(q-b);b=q;if(s%45===0)yield;}
    // back to plain weights per colour
    this.w.fill(0);this.b=b;for(let k=0;k<d;k++){this.w[act[k]]=w[k]*sc[k];this.b-=w[k]*sc[k]*mean[act[k]];}
    // the strength at which a colour counts as shouting: three quarters of all the swaying is done by weaker ones
    const by=act.map(q=>[Math.abs(this.w[q]),Math.abs(this.w[q])*mean[q]]).sort((a,b)=>a[0]-b[0]);const all=by.reduce((a,x)=>a+x[1],0);let run=0;for(const[x,m]of by){run+=m;if(run>=all*.75){this.reach=x;break;}}
    this.ready=true;
  }
  evidence(r,g,b){let e=0;spread(r,g,b,(q,v)=>{e+=this.w[q]*v;});return e;} // what this one colour argues for
}
window.Learn={N,D,PX,WIN,winSum,tally,Mind};
})();
