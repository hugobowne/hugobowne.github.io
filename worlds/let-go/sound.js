// All sound is made here, on the spot. Off until asked for.
(function(){
let ac=null,out,on=false,hum,humF,sea,engine,noiseBuf;
function build(){
  ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=0;
  const lim=ac.createDynamicsCompressor();lim.threshold.value=-14;out.connect(lim);lim.connect(ac.destination);
  noiseBuf=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);const d=noiseBuf.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=b*.97+(Math.random()*2-1)*.03;d[i]=b*9}
  // the sea and the engine, which are there with or without Tansy
  sea=ac.createGain();sea.gain.value=.16;const n=ac.createBufferSource();n.buffer=noiseBuf;n.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=520;n.connect(f);f.connect(sea);sea.connect(out);n.start();
  const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=.11;lg.gain.value=230;l.connect(lg);lg.connect(f.frequency);l.start();
  engine=ac.createGain();engine.gain.value=.1;for(const [q,g] of[[41,.6],[61.7,.3],[82.4,.16]]){const o=ac.createOscillator(),v=ac.createGain();o.type='triangle';o.frequency.value=q;v.gain.value=g;o.connect(v);v.connect(engine);o.start()}engine.connect(out);
  // Tansy: a warm chord that never quite repeats
  hum=ac.createGain();hum.gain.value=.0;humF=ac.createBiquadFilter();humF.type='lowpass';humF.frequency.value=900;hum.connect(humF);humF.connect(out);
  [[146.8,.24],[220,.17],[277.2,.13],[329.6,.12],[440,.06],[554.4,.035]].forEach(([q,g],i)=>{for(const de of[-3,3]){const o=ac.createOscillator(),v=ac.createGain(),t=ac.createOscillator(),tg=ac.createGain();o.type='sine';o.frequency.value=q;o.detune.value=de+i;v.gain.value=g*.5;t.frequency.value=.05+i*.031+(de>0?.017:0);tg.gain.value=g*.28;t.connect(tg);tg.connect(v.gain);o.connect(v);v.connect(hum);o.start();t.start()}});
}
const ramp=(p,v,t)=>{p.cancelScheduledValues(ac.currentTime);p.setTargetAtTime(v,ac.currentTime,t)};
let present=1;
function note(q,t,g,type,d){if(!on)return;const o=ac.createOscillator(),v=ac.createGain(),s=ac.currentTime+(t||0);o.type=type||'sine';o.frequency.value=q;v.gain.setValueAtTime(0,s);v.gain.linearRampToValueAtTime(g,s+.012);v.gain.exponentialRampToValueAtTime(.0004,s+(d||1.1));o.connect(v);v.connect(out);o.start(s);o.stop(s+(d||1.1)+.05)}
function puff(q,g,d,Q){if(!on)return;const n=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain(),s=ac.currentTime;n.buffer=noiseBuf;n.loop=true;f.type='bandpass';f.frequency.value=q;f.Q.value=Q||1;v.gain.setValueAtTime(0,s);v.gain.linearRampToValueAtTime(g,s+.02);v.gain.exponentialRampToValueAtTime(.0005,s+d);n.connect(f);f.connect(v);v.connect(out);n.start(s,Math.random()*3);n.stop(s+d+.05)}
const SC=[293.7,329.6,370,440,493.9,587.3,659.3,740];
const VOICE={marisol:392,dov:146.8,bea:293.7,tomasz:233,linh:349.2,caroline:415.3,yusuf:174.6,kit:311};
window.Sound={
  get on(){return on},
  toggle(){if(!ac)build();on=!on;ac.resume();ramp(out.gain,on?.85:0,.12);ramp(hum.gain,present*.42,.3);return on},
  tansy(k){present=k;if(ac)ramp(hum.gain,k*.42,k?.35:.03)},
  cut(){present=0;if(ac)ramp(hum.gain,0,.004)},
  land(){if(ac){ramp(engine.gain,.02,1.4)}},sail(){if(ac)ramp(engine.gain,.1,.8)},
  bloom(i){const q=SC[i%8];note(q,0,.12,'triangle',1.4);note(q*2,.05,.05,'sine',1.6);puff(2600,.05,.16,2)},
  pull(){puff(900,.5,.14,3);note(196,0,.1,'triangle',.3)},
  give(id,n){if(id==='new'){note(880,0,.07,'sine',.16);note(880,.17,.07,'sine',.16);return}const q=VOICE[id]||260;note(q,0,.14,'triangle',.5);note(q*1.25,.1,.11,'triangle',.8);if(n>5)note(q*.5,.2,.14,'sine',1.4)},
  sea(){puff(700,.7,.7,.6);puff(1900,.25,.5,.8)},
  speak(id){if(!on)return;const q=id==='tansy'?587.3:(VOICE[id]||300);note(q*(.94+Math.random()*.14),0,id==='tansy'?.025:.03,'triangle',.09)},
  lamp(){note(740,0,.05,'sine',.5)},
  gull(){for(let i=0;i<3;i++){if(!on)return;const o=ac.createOscillator(),v=ac.createGain(),s=ac.currentTime+i*.3;o.type='triangle';o.frequency.setValueAtTime(1500,s);o.frequency.exponentialRampToValueAtTime(980,s+.22);v.gain.setValueAtTime(0,s);v.gain.linearRampToValueAtTime(.035,s+.03);v.gain.exponentialRampToValueAtTime(.0005,s+.24);o.connect(v);v.connect(out);o.start(s);o.stop(s+.3)}},
  hush(k){if(ac&&present)ramp(humF.frequency,k?90:900,k?.12:.3)}
};
})();
