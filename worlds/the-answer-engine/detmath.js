// The machine must run identically on every phone and laptop, so the three maths
// functions the physics engine borrows from the browser are replaced with exact ones.
(function(){
  const P=Math.PI,H=P/2,fl=Math.floor;
  const s=x=>{const z=x*x;return x*(1+z*(-1/6+z*(1/120+z*(-1/5040+z*(1/362880+z*(-1/39916800+z/6227020800))))))};
  const c=x=>{const z=x*x;return 1+z*(-1/2+z*(1/24+z*(-1/720+z*(1/40320+z*(-1/3628800+z*(1/479001600))))))};
  const q=(x,o)=>{const n=fl(x/H+.5),r=x-n*H,k=(((n+o)%4)+4)%4;return k===0?s(r):k===1?c(r):k===2?-s(r):-c(r)};
  const at=x=>{let o=0;if(x>.4142135623730951){o=P/4;x=(x-1)/(x+1)}const z=x*x;let t=0;for(let i=27;i>0;i-=2)t=((i%4===1)?1:-1)/i+z*t;return o+x*t};
  Math.sin=x=>q(x,0);Math.cos=x=>q(x,1);
  Math.atan2=(y,x)=>{if(x===0&&y===0)return 0;const a=Math.abs(y),b=Math.abs(x);let r=a<=b?at(a/b):H-at(b/a);if(x<0)r=P-r;return y<0?-r:r};
})();
