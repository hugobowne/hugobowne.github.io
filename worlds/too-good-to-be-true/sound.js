// Everything heard in the desert is made here, live. Silent until the player asks for it.
(function(){
'use strict';
let ac,out,room,wind,windF,bed,bedF,hum,humG,rise,riseG,timer;
const S=window.Sound={on:false};
const now=()=>ac.currentTime;
const midi=m=>440*Math.pow(2,(m-69)/12);
const SCALE=[50,57,62,64,67,69,72,74,76,79,81]; // open and unhurried
function noiseBuf(sec){const b=ac.createBuffer(1,ac.sampleRate*sec,ac.sampleRate),d=b.getChannelData(0);let p=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;p=.97*p+.03*w;d[i]=w*.35+p*2.4;}return b;}
let NB;
function start(){
  ac=new(window.AudioContext||window.webkitAudioContext)();
  out=ac.createGain();out.gain.value=0;const lim=ac.createDynamicsCompressor();lim.threshold.value=-14;lim.ratio.value=5;out.connect(lim).connect(ac.destination);
  // a wide stone basin to ring in
  const n=ac.sampleRate*3.4,ir=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<n;i++){const t=i/n;lp+=(Math.random()*2-1-lp)*(.55-.45*t);d[i]=lp*Math.pow(1-t,3.2);}}
  const cv=ac.createConvolver();cv.buffer=ir;room=ac.createGain();room.gain.value=.55;room.connect(cv).connect(out);
  NB=noiseBuf(4);
  wind=ac.createGain();wind.gain.value=.05;windF=ac.createBiquadFilter();windF.type='bandpass';windF.frequency.value=420;windF.Q.value=.7;const w=ac.createBufferSource();w.buffer=NB;w.loop=true;w.connect(windF).connect(wind).connect(out);w.start();
  const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=.07;lg.gain.value=170;l.connect(lg).connect(windF.frequency);l.start();
  const l2=ac.createOscillator(),lg2=ac.createGain();l2.frequency.value=.11;lg2.gain.value=.028;l2.connect(lg2).connect(wind.gain);l2.start();
  bed=ac.createGain();bed.gain.value=.05;bedF=ac.createBiquadFilter();bedF.type='lowpass';bedF.frequency.value=620;bedF.connect(bed);bed.connect(out);bed.connect(room);
  for(const[m,d,g]of[[38,-5,.5],[45,4,.4],[50,-3,.3],[57,6,.18],[64,-7,.1]]){const o=ac.createOscillator(),q=ac.createGain(),v=ac.createOscillator(),vg=ac.createGain();o.type='triangle';o.frequency.value=midi(m);o.detune.value=d;q.gain.value=g;v.frequency.value=.04+Math.random()*.06;vg.gain.value=g*.5;v.connect(vg).connect(q.gain);v.start();o.connect(q).connect(bedF);o.start();}
  humG=ac.createGain();humG.gain.value=0;hum=[1,2.01,3.98].map((r,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.r=r;o.frequency.value=220*r;g.gain.value=[.5,.22,.08][i];o.connect(g).connect(humG);o.start();return o;});humG.connect(out);humG.connect(room);
  timer=setInterval(()=>{if(S.on&&!S.quiet&&Math.random()<.42)pluck(SCALE[3+(Math.random()*8|0)],.045+Math.random()*.04,Math.random()*.6);},1500);
}
function pan(x){const p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();if(p.pan)p.pan.value=x;p.connect(out);p.connect(room);return p;}
function pluck(m,g=.1,delay=0,len=2.6){const t=now()+delay,p=pan(Math.random()*1.4-.7);for(const[r,a,d]of[[1,1,1],[2.004,.32,.6],[3.01,.12,.3],[5.42,.05,.12]]){const o=ac.createOscillator(),q=ac.createGain();o.frequency.value=midi(m)*r;q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(g*a,t+.006);q.gain.exponentialRampToValueAtTime(.0001,t+len*d);o.connect(q).connect(p);o.start(t);o.stop(t+len*d+.05);}}
function hit(f,g,len,q=2,type='bandpass',delay=0){const t=now()+delay,s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain();s.buffer=NB;b.type=type;b.frequency.value=f;b.Q.value=q;v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(b).connect(v);v.connect(out);v.connect(room);s.start(t,Math.random()*3);s.stop(t+len+.05);}
function wood(f,g=.2,delay=0){const t=now()+delay;for(const[r,a,d]of[[1,1,.11],[2.7,.5,.05],[4.9,.2,.03]]){const o=ac.createOscillator(),q=ac.createGain();o.frequency.setValueAtTime(f*r*1.04,t);o.frequency.exponentialRampToValueAtTime(f*r,t+.03);q.gain.setValueAtTime(g*a,t);q.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(q);q.connect(out);q.connect(room);o.start(t);o.stop(t+d+.02);}}
function bowed(f,g,t0,len,slide=1){const t=now()+t0,p=pan(Math.random()*1.6-.8);for(const[r,a]of[[1,1],[2.76,.35],[5.4,.12]]){const o=ac.createOscillator(),q=ac.createGain();o.frequency.setValueAtTime(f*r,t);o.frequency.exponentialRampToValueAtTime(f*r*slide,t+len);q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(g*a,t+len*.35);q.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(q).connect(p);o.start(t);o.stop(t+len+.05);}}
const A={
 step(d){const n=Math.min(9,2+d*.4|0);for(let i=0;i<n;i++)hit(900+Math.random()*500,.035,.07,.8,'bandpass',.12+i*.19);},
 click(y){wood(620,.16);wood(410,.12,.07);pluck(y?74:62,.11,.09);},
 no(){wood(170,.2);},
 see(on){const t=now();bedF.frequency.cancelScheduledValues(t);bedF.frequency.setTargetAtTime(on?170:620,t,.15);windF.Q.setTargetAtTime(on?7:.7,t,.2);humG.gain.setTargetAtTime(on?.055:0,t,on?.25:.12);if(on)bowed(midi(86),.03,0,1.6,1.02);},
 lean(p){if(p===null)return;const t=now(),f=midi(45+p*24);hum.forEach((o,i)=>o.frequency.setTargetAtTime(f*(o.r+(i?(1-p)*.06*i:0)),t,.12));},
 draw(on){const t=now();if(on){rise=ac.createOscillator();const f=ac.createBiquadFilter();riseG=ac.createGain();rise.type='sawtooth';rise.frequency.setValueAtTime(midi(38),t);rise.frequency.linearRampToValueAtTime(midi(45),t+1.3);f.type='lowpass';f.frequency.setValueAtTime(120,t);f.frequency.linearRampToValueAtTime(700,t+1.3);riseG.gain.setValueAtTime(0,t);riseG.gain.linearRampToValueAtTime(.12,t+1.2);rise.connect(f).connect(riseG);riseG.connect(out);riseG.connect(room);rise.start();}else if(rise){riseG.gain.setTargetAtTime(0,t,.06);rise.stop(t+.5);rise=null;}},
 horn(){A.draw(false);const t0=now();[[45,0,1.5],[52,1.25,3]].forEach(([m,d,len])=>{for(const x of[-6,5]){const t=t0+d,o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(midi(m-1),t);o.frequency.exponentialRampToValueAtTime(midi(m),t+.18);o.detune.value=x;f.type='lowpass';f.Q.value=1.4;f.frequency.setValueAtTime(240,t);f.frequency.linearRampToValueAtTime(1050,t+.35);f.frequency.linearRampToValueAtTime(320,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.13,t+.14);g.gain.setTargetAtTime(0,t+len*.6,.3);o.connect(f).connect(g);g.connect(out);g.connect(room);o.start(t);o.stop(t+len+1.5);}});for(let i=0;i<30;i++)hit(120+Math.random()*90,.12,.12,1.5,'bandpass',3+i*.13+Math.random()*.1);},
 verdict(eat){wood(eat?440:330,.13);wood(eat?587:247,.13,.13);},
 bite(){hit(1900,.09,.05,1.5);hit(1300,.07,.07,1.5,'bandpass',.08);},
 glass(close,quick){const k=close?1:.4;const t=now();if(close){S.quiet=true;bed.gain.setTargetAtTime(.004,t,.25);wind.gain.setTargetAtTime(.02,t,.4);setTimeout(()=>{S.quiet=false;if(S.on){bed.gain.setTargetAtTime(.05,now(),2);wind.gain.setTargetAtTime(.05,now(),1.5);}},9000);}
   const base=[76,83,88,90,95,100];base.forEach((m,i)=>bowed(midi(m)*(1+Math.random()*.004),.04*k,i*.3*(close?1:.25),close?4.2:1.3,1.012));for(let i=0;i<(close?14:3);i++)hit(5200+Math.random()*3500,.05*k,.03+Math.random()*.05,14,'bandpass',i*.16+Math.random()*.1);},
 wake(){[50,57,62,66,69,74,78,81,86].forEach((m,i)=>{bowed(midi(m),.05,i*.42,6);pluck(m+12,.07,i*.42+.1,4);});},
 think(){for(let i=0;i<14;i++)wood(240+((i*7)%5)*46,.07,.02+i*.17*(1-i*.025));},
 score(){[62,69,74,78,81].forEach((m,i)=>pluck(m,.11,i*.09,3.2));},
 end(n){(n?[50,53,57,64]:[50,57,62,66,69]).forEach((m,i)=>{bowed(midi(m),.045,i*.2,7);pluck(m+12,.05,.4+i*.24,4);});}
};
for(const k in A)S[k]=(...a)=>{if(S.on)try{A[k](...a)}catch(e){}};
S.toggle=()=>{try{if(!ac)start();S.on=!S.on;if(S.on)ac.resume();out.gain.cancelScheduledValues(now());out.gain.setTargetAtTime(S.on?.9:0,now(),S.on?.7:.08);}catch(e){S.on=false;}return S.on;};
S.hush=h=>{if(ac)h?ac.suspend():S.on&&ac.resume();};
})();
