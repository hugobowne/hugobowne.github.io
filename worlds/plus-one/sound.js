/* Plus One: all the sound, made here with WebAudio. Off until somebody turns it on. */
const Sound=(()=>{
  let A=null,out,on=false,place=null,beds={},next=0,step=0;
  const mk=(t,f,q)=>{const n=A.createBiquadFilter();n.type=t;n.frequency.value=f;if(q)n.Q.value=q;return n};
  const gain=v=>{const g=A.createGain();g.gain.value=v;return g};
  function start(){
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;A=new C();out=gain(0);const comp=A.createDynamicsCompressor();out.connect(comp);comp.connect(A.destination);
    const len=A.sampleRate*4,b=A.createBuffer(1,len,A.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<len;i++){l=l*.6+(Math.random()*2-1)*.4;d[i]=l}
    const noise=()=>{const s=A.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=.8+Math.random()*.4;s.start(0,Math.random()*3);return s};
    // a room of people talking: vowels in noise, each opening and closing at the speed of speech
    beds.party=gain(0);beds.party.connect(out);for(let i=0;i<7;i++){const s=noise(),f=mk('bandpass',260+i*210,5),g=gain(.1),lfo=A.createOscillator(),lg=gain(.09);lfo.frequency.value=2.3+Math.random()*2.6;lfo.connect(lg);lg.connect(g.gain);lfo.start();const p=A.createStereoPanner?A.createStereoPanner():gain(1);if(p.pan)p.pan.value=Math.random()*1.6-.8;s.connect(f);f.connect(g);g.connect(p);p.connect(beds.party)}
    beds.wind=gain(0);beds.wind.connect(out);{const s=noise(),f=mk('lowpass',340,.6),lfo=A.createOscillator(),lg=gain(150);lfo.frequency.value=.09;lfo.connect(lg);lg.connect(f.frequency);lfo.start();s.connect(f);f.connect(beds.wind)}
    beds.music=gain(0);const mf=beds.mf=mk('lowpass',900,.4);beds.music.connect(mf);mf.connect(out);
    next=A.currentTime+.1;setInterval(sched,120);return true}
  const LV={party:{party:.5,wind:.12,music:.34,mf:1300},talk:{party:.2,wind:.06,music:.2,mf:520},night:{party:.05,wind:.4,music:.16,mf:380},morning:{party:0,wind:.05,music:.14,mf:1700},glass:{party:.24,wind:0,music:.36,mf:1500},off:{party:0,wind:.02,music:0,mf:300}};
  function go(p){place=p;if(!A)return;const v=LV[p]||LV.off,t=A.currentTime;for(const k of['party','wind','music'])beds[k].gain.setTargetAtTime(v[k],t,.5);beds.mf.frequency.setTargetAtTime(v.mf,t,.5)}
  const N=n=>440*Math.pow(2,(n-69)/12);
  const CH=[[50,57,60,64,69],[43,55,59,62,66],[48,55,59,64,67],[45,52,57,60,67]];
  function note(f,t,d,v,type,dest,a=.01){const o=A.createOscillator(),g=gain(0);o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(g);g.connect(dest);o.start(t);o.stop(t+d+.05)}
  function sched(){if(!on||!A)return;while(next<A.currentTime+.35){const b=.33,c=CH[(step>>4)%4],s=step%16;
      if(place==='party'||place==='talk'||place==='glass'){if([0,6,10].includes(s))note(N(c[0]-12),next,.55,.34,'triangle',beds.music);if([3,7,12,14].includes(s))for(const n of c.slice(1))note(N(n),next,.8,.055,'triangle',beds.music,.008);if(s%4===2)hat(next);if(s===4||s===12)hat(next,1);if((step*7)%11<4)note(N(c[1+(step*5)%4]+12),next,.5,.06,'sine',beds.music)}
      else{if(s===0)for(const n of c)note(N(n),next,5,.05,'sine',beds.music,1.2);if(place==='morning'&&(step*13)%17<4)bird(next)}
      next+=b*(s%2?.86:1.14);step++}}
  function hat(t,snare){const s=A.createBufferSource(),n=A.sampleRate*.09|0,b=A.createBuffer(1,n,A.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,snare?2:5);s.buffer=b;const f=mk('highpass',snare?1400:6000),g=gain(snare?.12:.07);s.connect(f);f.connect(g);g.connect(beds.music);s.start(t)}
  function bird(t){const f=2400+Math.random()*1500;for(let i=0;i<2+Math.random()*3;i++){const o=A.createOscillator(),g=gain(0),q=t+i*.11;o.frequency.setValueAtTime(f,q);o.frequency.exponentialRampToValueAtTime(f*(1.1+Math.random()*.3),q+.06);g.gain.setValueAtTime(0,q);g.gain.linearRampToValueAtTime(.022,q+.015);g.gain.exponentialRampToValueAtTime(.0004,q+.09);o.connect(g);g.connect(out);o.start(q);o.stop(q+.12)}}
  const VOW=[[700,1150],[480,1900],[320,2300],[520,900],[380,800]];
  function word(tone,agent,i=0){ // one murmured syllable or two for each word on screen
    if(!on||!A)return;const t=A.currentTime;
    if(agent){const c=[72,76,79,83,84][i%5];note(N(c),t,.28,.09,'sine',out,.02);note(N(c+12)*1.003,t,.2,.025,'sine',out,.02);return}
    const n=1+(Math.random()<.35);for(let k=0;k<n;k++){const q=t+k*.085,o=A.createOscillator(),f0=N(52+tone+(Math.random()*4-2)),g=gain(0),v=VOW[Math.random()*5|0];o.type='sawtooth';o.frequency.setValueAtTime(f0*1.05,q);o.frequency.linearRampToValueAtTime(f0*.96,q+.13);
      for(const[j,x]of v.entries()){const f=mk('bandpass',x*(1+tone*.012),7);o.connect(f);const m=gain(j?.35:1);f.connect(m);m.connect(g)}g.gain.setValueAtTime(0,q);g.gain.linearRampToValueAtTime(.62,q+.025);g.gain.exponentialRampToValueAtTime(.0005,q+.15);g.connect(out);o.start(q);o.stop(q+.17)}}
  const fx={
    promise(){const t=A.currentTime;[74,81,86].forEach((n,i)=>note(N(n),t+i*.09,.9,.12,'sine',out,.01))},
    cut(){const t=A.currentTime;note(170,t,.16,.3,'triangle',out,.004)},
    tear(){const t=A.currentTime;for(let i=0;i<7;i++){const s=A.createBufferSource(),n=A.sampleRate*.03|0,b=A.createBuffer(1,n,A.sampleRate),d=b.getChannelData(0);for(let j=0;j<n;j++)d[j]=(Math.random()*2-1)*(1-j/n);s.buffer=b;const f=mk('bandpass',2200+i*260,1.2),g=gain(.22);s.connect(f);f.connect(g);g.connect(out);s.start(t+i*.028)}},
    give(){const t=A.currentTime;[62,69,74,78].forEach((n,i)=>note(N(n),t+i*.06,1.3,.1,'triangle',out,.01))},
    pair(){const t=A.currentTime;[62,66,69,74,78,81,86].forEach((n,i)=>note(N(n),t+i*.075,2,.09,'sine',out,.012))},
    door(){const t=A.currentTime;note(82,t,.5,.4,'sine',out,.003);note(55,t+.02,.7,.5,'sine',out,.003);hat(t,1)},
    dead(){const t=A.currentTime;const o=A.createOscillator(),g=gain(.12);o.frequency.setValueAtTime(700,t);o.frequency.exponentialRampToValueAtTime(70,t+.7);g.gain.linearRampToValueAtTime(0,t+.75);o.connect(g);g.connect(out);o.start(t);o.stop(t+.8)}};
  return{go,word,fx:n=>{if(on&&A)try{fx[n]()}catch(e){}},get on(){return on},hush(h){if(A)h?A.suspend():on&&A.resume()},
    toggle(){if(!A&&!start())return false;on=!on;if(on){A.resume();next=A.currentTime+.1}out.gain.setTargetAtTime(on?1.25:0,A.currentTime,.12);go(place);return on}};
})();
