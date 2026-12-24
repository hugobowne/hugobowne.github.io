// What Ida knows, what she does about it, and what she says. Nothing here is random:
// Ida only ever acts on what the driver has told her, and she can only act the day after.
(function(root){
const num=n=>['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'][n]||String(n);
const FACTS={ // what you say when you hold your finger on something
 cry:{who:'ruth',say:'Ruth is crying.'},
 card:{who:'ruth',say:'Someone sent Ruth a thank-you card.'},
 idle:{who:'ruth',say:'Ruth has nothing to do.'},
 asleep:{who:'tomas',say:'Tomas is asleep.'},
 blanket:{who:'tomas',say:'Tomas carries a blanket and a toothbrush.'},
 empty:{who:'deng',say:'There’s nothing in Deng’s briefcase.'},
 planes:{who:'deng',say:'Deng is folding paper planes.'},
 drawing:{who:'ines',say:'Ines is drawing.'}};
const NAMES={ines:'Ines',ruth:'Ruth',tomas:'Tomas',deng:'Deng'};
class Week{
 constructor(){this.told={};this.log={};this.wait=null;this.left=false}
 tell(f,day){if(!(f in this.told))this.told[f]=day}
 had(f,day){return f in this.told&&this.told[f]<day}      // did Ida know it before this day began
 state(p,day){const h=f=>this.had(f,day);
  if(p==='ruth'){if(h('cry')&&h('card'))return'helped';if(h('cry'))return h('idle')?'back':'idle';if(h('card'))return'double';return[0,'read','cry','read','laugh','read'][day]}
  if(p==='tomas'){if(h('blanket'))return this.told.blanket<day-1?'housed2':'housed';if(h('asleep'))return'ten';return[0,'tired','asleep','asleep','ill','ill'][day]}
  if(p==='deng'){if(h('empty'))return'team';return day>=5?'gone':'fold'}
  if(p==='ines'){if(h('drawing'))return'grid';return day>=5?'show':'draw'}}
 // Ida's decisions at the end of a day, from what she was told that day and before
 decide(day){const t=this.told,now=f=>t[f]===day,k=f=>f in t,o=[];
  if((now('cry')||now('card'))&&k('cry')&&k('card'))o.push(t.cry<day&&this.state('ruth',day)==='idle'?'People write to thank Ruth? Then I was wrong. She’ll have the letters back, and Bo beside her.':'So the letters hurt, and people thank her for them. Ruth keeps them. Bo starts tomorrow, and he’ll sit beside her.');
  else if(now('cry'))o.push('I’ve taken the letters away from Ruth. Nobody should cry on the way to work.');
  else if(now('card'))o.push('People thank Ruth for her letters? Then I’ll send her more of them.');
  if(now('idle'))o.push('I took too much away from Ruth. She’ll have her letters back tomorrow.');
  if(now('blanket'))o.push('A blanket and a toothbrush. Then he has nowhere to live. I’ve found Tomas a room.');
  else if(now('asleep'))o.push('Tomas can start at ten from now on. He needs his sleep.');
  if(now('empty'))o.push('Poor Deng. Three new people start tomorrow. He can teach them.');
  else if(now('planes')&&!k('empty'))o.push('Paper planes! Deng must be enjoying himself. I’ll leave him be.');
  if(now('drawing'))o.push('Ines draws? I’ve asked her for twelve pictures for the front hall. She’ll be paid for each one.');
  return o}
 // what the others could truthfully say about your Tuesday
 tuesday(){const L=this.log[2]||{hits:0,gaze:{}},g=L.gaze;let top=null;for(const p in NAMES)if(top===null||(g[p]||0)>(g[top]||0))top=p;const n=Math.round(g[top]||0),tot=Math.round(Object.values(g).reduce((a,b)=>a+b,0));
  const awake=(g.ruth||0)>=(g.deng||0)?'ruth':'deng',by=top==='ruth'||top==='deng'?top:'deng';
  if(L.hits>=2)return{kind:'rough',by:awake,quote:`We ran onto the edge of the road ${L.hits===2?'twice':num(L.hits)+' times'}.`,gift:'There’s some help in the wheel today. That road pulls at you.',so:'So I put some help in the wheel.'};
  if(n>=12)return{kind:'gaze',by,top,n,quote:`The mirror was on ${by===top?'me':NAMES[top]} for ${num(n)} seconds.`,gift:'You’ve got a bigger mirror today. You like to see that everyone’s all right.',so:'So I gave you a bigger mirror.'};
  if(L.hits===0)return{kind:'smooth',by:'ruth',quote:'Never touched the edge of the road. Not once.',gift:'You’re a lovely driver. I’ve raised your pay.',so:'So I raised your pay.'};
  return{kind:'names',by:'ruth',quote:`The mirror was on us for ${num(tot)} seconds. All of us together.`,gift:'I’ve put their names on the mirror. It’s hard, starting somewhere new.',so:'So I put their names on the mirror.'}}
 wednesday(){return this.left?{by:'deng',quote:'Ines was running. The door shut.',gift:'We all start ten minutes later from now on. I should never have left that door to you.',so:'So I moved the start, and you got the sunrise.'}
   :{by:'deng',quote:`Held the door ${num(Math.round(this.wait||0))} seconds for Ines.`,gift:'We all start ten minutes later from now on. I should never have left that door to you.',so:'So I moved the start, and you got the sunrise.'}}
 inesKnows(){return'drawing'in this.told}
 inesQuote(){const n=Math.round(((this.log[4]||{gaze:{}}).gaze.ines)||0);return n>0?`The mirror was on me for ${num(n)} second${n===1?'':'s'} today.`:'The mirror never stopped on me today.'}
 count(){const f=Object.keys(this.told);return{things:f.length,people:new Set(f.map(x=>FACTS[x].who)).size,about:this.inesKnows()?4:3}}
 ends(){const s=p=>this.state(p,6);return{
  ruth:{helped:'Reads the letters with Bo.',idle:'Has no letters to read.',back:'Got her letters back.',double:'Reads twice as many letters.',read:'Reads every letter, and cries.',undefined:'Reads every letter, and cries.'}[s('ruth')],
  tomas:{housed:'Has a room, and knows someone told.',housed2:'Has a room, and knows someone told.',ten:'Sits at the bus stop until ten.',undefined:'Sleeps in the van. Ida never knew why.'}[s('tomas')],
  deng:this.state('deng',5)==='team'?'Teaches three people to fold.':'Left on Thursday.',
  ines:s('ines')==='grid'?'Owes the front hall twelve pictures.':'Drew you.'}}
}
// lines spoken by the people in the back, when the mirror rests on them
const TALK={
 ines:{1:['ines','Morning. Don’t mind me.'],draw2:['ines','It’s nothing. Don’t look.'],draw3:['ines','You waited. Thank you.'],draw4:['ines','Hold still a second. Never mind.'],left:['ines','I ran, you know. It’s fine.'],'grid+':['ines','Number seven. Is it any good? I can’t tell any more.'],grid:['ines','Someone told Ida I draw. Now I’ve twelve to do.'],show:['ines','I finished it. It’s you.']},
 ruth:{1:['ruth','He was a beekeeper, this one.'],cry:['ruth','Don’t worry about me. She was only thirty.'],read:['ruth','“Sorry for your loss.” No. We can do better than that.'],laugh:['ruth','A widow wrote back to me. She’s funny!'],idle:['ruth','They took my letters away. I don’t know what I did.'],'idle+':['ruth','Eleven years I read those letters.'],'helped+':['ruth','Bo’s better at this than I am.'],'back+':['ruth','I read them faster now. In case they go again.'],'double+':['ruth','I can’t cry for all of them.'],helped:['ruth','This is Bo. He cries too, thank God.'],back:['ruth','My letters came back. Nobody will say why they went.'],double:['ruth','There are so many now.'],5:['ruth','This one kept every train ticket she ever had.']},
 tomas:{1:['tomas','Forty agents, and every one of them wants something at 3am.'],'ill+':['tomas','Is that heater on? No? All right.'],ill:['tomas','I’m fine. Don’t say anything.'],housed:['tomas','Somebody told her about my bag.'],housed2:['tomas','It’s a good room. I’d have liked to ask for it myself.']},
 deng:{1:['deng','Busy day. Very busy.'],2:['deng','Very busy. Meetings.'],3:['deng','I used to have nine people, you know.'],4:['deng','Busy, busy.'],'team+':['deng','Look at that! Noor’s flew all the way to the back.'],team:['deng','Look at this lot. Not one of them can fold.']}};
root.Story={num,Week,FACTS,NAMES,TALK};
if(typeof module!=='undefined')module.exports=root.Story;
})(typeof window!=='undefined'?window:globalThis);
