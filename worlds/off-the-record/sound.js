// Rain on the window, a finger on wet glass, breath, and one note for each person. Off until asked for.
const Sound=(()=>{let A,out,on=false,rainG,sq,sqF,sqG,br,room;const NOTE=[196,246.94,293.66,369.99,440,554.37]; // G B D F# A C#
function noise(sec){const b=A.createBuffer(1,A.sampleRate*sec,A.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
function loop(buf){const s=A.createBufferSource();s.buffer=buf;s.loop=true;s.start();return s}
function filt(type,f,q=1){const b=A.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b}
function gain(v){const g=A.createGain();g.gain.value=v;return g}
function make(){A=new(window.AudioContext||window.webkitAudioContext)();out=gain(0);const c=A.createDynamicsCompressor();out.connect(c);c.connect(A.destination);
 const ir=A.createBuffer(2,A.sampleRate*2.6,A.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2.8)}room=A.createConvolver();room.buffer=ir;const rg=gain(.35);room.connect(rg);rg.connect(out);
 const n=noise(4);rainG=gain(.05);const l1=filt('lowpass',900),h1=filt('highpass',250);loop(n).connect(l1);l1.connect(h1);h1.connect(rainG);const l2=filt('bandpass',5200,.6),g2=gain(.28);loop(noise(3)).connect(l2);l2.connect(g2);g2.connect(rainG);rainG.connect(out);
 sq=A.createOscillator();sq.type='triangle';sq.frequency.value=700;sqF=filt('bandpass',1100,7);sqG=gain(0);const wob=A.createOscillator(),wg=gain(26);wob.frequency.value=31;wob.connect(wg);wg.connect(sq.frequency);wob.start();sq.connect(sqF);const sn=filt('bandpass',2300,3),sng=gain(.5);loop(n).connect(sn);sn.connect(sng);sng.connect(sqF);sqF.connect(sqG);sqG.connect(out);sq.start();
 const bf=filt('bandpass',620,.8);br=gain(0);loop(noise(3)).connect(bf);bf.connect(br);br.connect(out);drip()}
function drip(){if(on&&!document.hidden){const t=A.currentTime,o=A.createOscillator(),g=gain(0);const f=900+Math.random()*900;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.7,t+.05);g.gain.setValueAtTime(.018,t);g.gain.exponentialRampToValueAtTime(.0001,t+.09);o.connect(g);g.connect(room);o.start(t);o.stop(t+.1)}setTimeout(drip,500+Math.random()*2600)}
function tone(f,when=0,vol=.13,len=2.2,soft=.012){if(!on)return;const t=A.currentTime+when;for(const [m,v,l] of [[1,1,1],[2.005,.32,.6],[3.98,.16,.22]]){const o=A.createOscillator(),g=gain(0);o.frequency.value=f*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*v,t+soft);g.gain.exponentialRampToValueAtTime(.0001,t+len*l);o.connect(g);g.connect(out);g.connect(room);o.start(t);o.stop(t+len*l+.05)}}
return{get on(){return on},toggle(){if(!A)make();on=!on;A.resume();out.gain.setTargetAtTime(on?.9:0,A.currentTime,.25);return on},
 pause(h){if(A&&on)h?A.suspend():A.resume()},
 wipe(v){if(!on)return;const t=A.currentTime;sqG.gain.setTargetAtTime(Math.min(.055,v*.0024),t,.03);sq.frequency.setTargetAtTime(480+Math.min(900,v*22),t,.05);sqF.frequency.setTargetAtTime(800+Math.min(1500,v*30),t,.05)},
 breath(b){if(on)br.gain.setTargetAtTime(b?.20:0,A.currentTime,b?.35:.12)},
 person(i,w=0,v=.13){tone(NOTE[i],w,v)},chord(ps){ps.forEach((p,k)=>tone(NOTE[p],k*.07,.10,2.8))},
 good(i,w=0){tone(NOTE[i],w,.12);tone(NOTE[i]*1.5,w+.09,.09)},poor(i,w=0){tone(NOTE[i]*.5,w,.10,1.1)},sting(){tone(233.08,0,.12,1.4);tone(246.94,0.02,.12,1.4)},
 secret(){[146.83,220,277.18,329.63].forEach((f,k)=>tone(f,k*.42,.09,5,.3))},ghost(i){tone(NOTE[i]*.5,0,.09,3,.25);tone(NOTE[i]*.5*1.059,.05,.05,3,.3)},
 rain(v){if(A)rainG.gain.setTargetAtTime(v,A.currentTime,1.5)},
 choir(){[196,246.94,293.66,392,493.88].forEach((f,k)=>{for(const m of[1,1.004])tone(f*m,k*.25,.035,9,1.6)})}}
})();
