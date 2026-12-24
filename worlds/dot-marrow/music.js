/* A tiny two-operator FM synth (the sound-card noise of 1989), a waltz, and some bonks. */
'use strict';
const AU=(()=>{
  let ac,master,bus,cur='',timer,muted=false,step=0,when=0,seq=null;
  const N={C:0,'C#':1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,G:7,'G#':8,Ab:8,A:9,Bb:10,B:11};
  const hz=n=>{const m=/^([A-G][#b]?)(\d)$/.exec(n);return 440*2**((N[m[1]]+12*(+m[2]+1)-69)/12);};
  function start(){ if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=muted?0:.7;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5200;master.connect(lp).connect(ac.destination);bus=ac.createGain();bus.gain.value=2.6;bus.connect(master);} if(ac.state!='running')ac.resume();}
  function fm(f,t,d,v,o={},out=bus){ // one FM note
    const c=ac.createOscillator(),m=ac.createOscillator(),mg=ac.createGain(),g=ac.createGain();
    c.frequency.value=f;m.frequency.value=f*(o.r||2);const I=f*(o.i??2.2);
    mg.gain.setValueAtTime(I,t);mg.gain.exponentialRampToValueAtTime(Math.max(1,I*(o.sus??.15)),t+d*.8);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.012));g.gain.exponentialRampToValueAtTime(.0008,t+d*(o.len||1.1));
    m.connect(mg).connect(c.frequency);c.connect(g).connect(out);c.start(t);m.start(t);c.stop(t+d*1.3+.05);m.stop(t+d*1.3+.05);
    if(o.bend){c.frequency.linearRampToValueAtTime(f*o.bend,t+d);}
  }
  function noise(t,d,v,f0,f1,q=1,out=master){
    const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*d),ac.sampleRate),a=b.getChannelData(0);let h=0;for(let i=0;i<a.length;i++){if(i%6==0)h=Math.random()*2-1;a[i]=h;}
    const s=ac.createBufferSource();s.buffer=b;const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);
    const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+d*.2);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f).connect(g).connect(out);s.start(t);}
  const CH={Dm:['D3','F3','A3'],Am:['A2','E3','C4'],Bb:['Bb2','F3','D4'],Gm:['G2','D3','Bb3'],A:['A2','E3','C#4'],F:['F2','C3','A3'],C:['C3','G3','E4'],D:['D3','F#3','A3'],G:['G2','D3','B3'],Em:['E3','G3','B3'],Bm:['B2','F#3','D4'],E:['E3','G#3','B3']};
  const minor='A4:2 D5:1 F5:2 E5:1 D5:1 E5:1 F5:1 E5:2 A4:1 Bb4:2 D5:1 G5:2 F5:1 E5:1 D5:1 C#5:1 D5:3 A5:2 G5:1 F5:1 E5:1 D5:1 G5:2 F5:1 E5:1 D5:1 C5:1 Bb4:1 D5:1 G5:1 F5:1 E5:1 D5:1 E5:2 C#5:1 D5:3';
  const major='A4:2 D5:1 F#5:2 E5:1 D5:1 E5:1 F#5:1 E5:2 A4:1 B4:2 D5:1 G5:2 F#5:1 E5:1 D5:1 C#5:1 D5:3 A5:2 G5:1 F#5:1 E5:1 D5:1 G5:2 F#5:1 E5:1 D5:1 C#5:1 B4:1 D5:1 G5:1 F#5:1 E5:1 D5:1 E5:2 C#5:1 D5:3';
  const cmin='Dm Dm Dm Am Bb Gm A Dm F Dm C Am Gm Bb A Dm',cmaj='D D Bm A G Em A D D Bm A A G D A D';
  const SONGS={
    theme:{bpm:116,bar:3,lead:minor,ch:cmin,ld:{r:1,i:1.6,a:.03},lv:.13,pat:'waltz'},
    end:{bpm:104,bar:3,lead:major,ch:cmaj,ld:{r:2,i:1.4,a:.04},lv:.15,pat:'waltz'},
    moon:{bpm:84,bar:3,lead:major,ch:cmaj,ld:{r:3.5,i:1.1,sus:.02,len:1.8},lv:.09,pat:'box',up:2},
    lamp:{bpm:72,bar:3,lead:minor,ch:cmin,ld:{r:1,i:.7,a:.09},lv:.09,pat:'air'},
    tick:{bpm:200,bar:4,lead:'D5:1 -:1 A4:1 -:1 F5:1 E5:1 D5:1 -:1 E5:1 -:1 A4:1 -:1 C#5:1 -:3 D5:1 -:1 Bb4:1 -:1 G5:1 F5:1 D5:1 -:1 E5:1 F5:1 E5:1 C#5:1 A4:1 -:3 F5:1 -:1 D5:1 -:1 A5:1 G5:1 F5:1 -:1 G5:1 -:1 E5:1 -:1 C5:1 -:3 Bb4:1 D5:1 G5:1 -:1 F5:1 E5:1 D5:1 -:1 C#5:1 E5:1 A4:1 C#5:1 D5:1 -:3',ch:'Dm Dm A A Bb Gm A A F Dm C C Gm Bb A Dm',ld:{r:3,i:1.5,sus:.02,len:.8},lv:.11,pat:'tick'},
    jig:{bpm:330,bar:6,lead:'G4:1 B4:1 D5:1 G5:1 D5:1 B4:1 C5:1 E5:1 G5:1 E5:1 D5:1 C5:1 B4:1 D5:1 G5:1 F#5:1 E5:1 D5:1 E5:1 C5:1 A4:1 D5:2 -:1 G4:1 B4:1 D5:1 G5:2 A5:1 G5:1 E5:1 C5:1 E5:2 G5:1 F#5:1 D5:1 A4:1 C5:1 B4:1 A4:1 G4:3 G4:2 -:1 D5:2 D5:1 G5:2 G5:1 E5:1 D5:1 E5:1 G5:2 E5:1 D5:1 B4:1 D5:1 G5:1 F#5:1 G5:1 A5:3 D5:2 -:1 B4:1 D5:1 G5:1 B4:1 D5:1 G5:1 C5:1 E5:1 G5:1 E5:2 C5:1 D5:1 C5:1 B4:1 A4:1 B4:1 F#4:1 G4:3 G4:2 -:1',ch:'G C G D G C D G G C G D G C D G',ld:{r:1,i:2.6,a:.02,len:.9},lv:.1,pat:'jig'},
    mud:{bpm:150,bar:4,lead:'D4:2 F4:1 G4:1 G#4:2 G4:2 F4:1 D4:1 C4:2 D4:4 D4:2 F4:1 G4:1 A4:2 G#4:2 G4:1 F4:1 E4:2 A3:4 Bb3:2 D4:1 F4:1 G4:2 F4:2 E4:1 D4:1 C#4:2 A3:4 D4:2 F4:1 G4:1 G#4:1 G4:1 F4:1 E4:1 D4:3 A3:1 D4:4',ch:'Dm Dm Dm A Bb A Gm Dm',ld:{r:.5,i:3,a:.03,len:.95},lv:.12,pat:'plod'},
  };
  const P=s=>s.split(' ').map(x=>{const[n,d]=x.split(':');return[n,+d]});
  function build(k){const s=SONGS[k];const L=P(s.lead),C=s.ch.split(' ');let t=0;const ev=[];for(const[n,d]of L){if(n!='-')ev.push([t,'l',n,d]);t+=d;}
    const bars=Math.max(C.length,Math.ceil(t/s.bar));for(let b=0;b<bars;b++){const c=CH[C[b%C.length]],o=b*s.bar;
      if(s.pat=='waltz'){ev.push([o,'b',c[0],1.4],[o+1,'p',c[1],.6],[o+1,'p',c[2],.6],[o+2,'p',c[1],.6],[o+2,'p',c[2],.6]);}
      if(s.pat=='box'){ev.push([o,'x',c[0],2],[o+1,'x',c[2],1],[o+2,'x',c[1],1]);}
      if(s.pat=='air'){ev.push([o,'w',c[0],3],[o,'w',c[2],3]);}
      if(s.pat=='tick'){ev.push([o,'p',c[0],.8],[o+2,'p',c[2],.6],[o,'t',0,0],[o+2,'k',0,0]);}
      if(s.pat=='jig'){ev.push([o,'b',c[0],1.6],[o+2,'p',c[2],.7],[o+3,'b',c[1],1.6],[o+5,'p',c[2],.7]);}
      if(s.pat=='plod'){ev.push([o,'b',c[0],1.2],[o+2,'b',c[1],1.2]);}}
    ev.sort((a,b)=>a[0]-b[0]);return{s,ev,len:bars*s.bar,q:60/s.bpm};}
  function tick(){ if(!seq||!ac)return;const t1=ac.currentTime+.35;
    for(;;){const e=seq.ev[step];const t=when+e[0]*seq.q;if(t>t1)break;const s=seq.s,d=e[3]*seq.q;
      const T=Math.max(t,ac.currentTime+.01);
      if(e[1]=='l'){const f=hz(e[2])*(s.up||1);fm(f,T,d,s.lv,s.ld);}
      else if(e[1]=='b')fm(hz(e[2])/1,T,d,.16,{r:1,i:1.8,sus:.1});
      else if(e[1]=='p')fm(hz(e[2])*2,T,d,.035,{r:2,i:1,sus:.05});
      else if(e[1]=='x')fm(hz(e[2])*4,T,d,.04,{r:3.5,i:.8,sus:.02,len:1.6});
      else if(e[1]=='w')fm(hz(e[2])*2,T,d,.035,{r:1,i:.5,a:.4,len:1.15});
      else noise(T,.03,.12,e[1]=='t'?2600:1900,1500,6,bus);
      if(++step>=seq.ev.length){step=0;when+=seq.len*seq.q;}}
  }
  function song(k){ if(k==cur)return;cur=k;if(!ac)return;clearInterval(timer);const old=bus;old.gain.setTargetAtTime(0,ac.currentTime,.15);setTimeout(()=>old.disconnect(),900);
    bus=ac.createGain();bus.gain.value=2.6;bus.connect(master);seq=null;if(!k)return;seq=build(k);step=0;when=ac.currentTime+.35;timer=setInterval(tick,110);tick();}
  const FX={
    get:t=>['D5','F#5','A5','D6'].forEach((n,i)=>fm(hz(n),t+i*.06,.16,.16,{r:2,i:1},master)),
    win:t=>['A4','D5','F#5','A5','D6'].forEach((n,i)=>fm(hz(n),t+i*.075,.28,.13,{r:3,i:1.2},master)),
    thunk:t=>{fm(90,t,.22,.6,{r:.5,i:4,bend:.5},master);noise(t,.09,.5,900,200,1);},
    squawk:t=>{for(let i=0;i<3;i++)fm(1250-i*90,t+i*.17,.15,.16,{r:1.41,i:3.5,bend:.62,sus:.8},master);},
    whoosh:t=>noise(t,.7,.5,300,2400,.8), puff:t=>{noise(t,.35,.45,500,1500,1);noise(t+.5,.35,.45,500,1700,1);noise(t+1,.6,.6,500,2600,1);},
    gulp:t=>{for(let i=0;i<4;i++)fm(170+i*70,t+i*.11,.12,.3,{r:.5,i:1,bend:2},master);},
    pop:t=>fm(300,t,.09,.35,{r:1,i:.5,bend:3},master), snip:t=>{noise(t,.04,.5,3500,2500,3);noise(t+.12,.04,.5,3800,2500,3);},
    shimmer:t=>{for(let i=0;i<14;i++)fm(hz(['D6','F#6','A6','B6','E6'][i%5]),t+i*.07,.5,.05,{r:3.5,i:1,sus:.02},master);},
    grind:t=>{for(let i=0;i<9;i++)fm(60+i*5,t+i*.13,.2,.35,{r:1.7,i:5},master);},
    door:t=>{noise(t,.05,.4,300,160,2);fm(110,t+.02,.12,.25,{r:.7,i:2},master);}, step:t=>noise(t,.03,.06,700,400,2),
    blip:(t,f)=>fm(f||500,t,.035,.05,{r:1,i:1},master),
  };
  return {start,song(k){this.want=k;song(k);},sfx(n,f){if(ac&&!muted&&FX[n])try{FX[n](ac.currentTime+.01,f)}catch(e){}},
    kick(){start();const k=this.want;cur='';song(k);},toggle(){muted=!muted;if(master)master.gain.setTargetAtTime(muted?0:.7,ac.currentTime,.05);return muted;},want:'theme',get muted(){return muted},set muted(v){muted=v;if(master)master.gain.value=v?0:.7;}};
})();
