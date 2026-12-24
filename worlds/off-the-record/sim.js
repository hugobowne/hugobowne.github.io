// The rules, and nothing else. A game is a list of what the player did; play() works out everything that follows from it.
// Because it is one function, the last page can honestly run the same two weeks again without the secret.
//
// history[d] = {groups:[[0,2],[1,4]], clear:[..6 numbers 0-1]}   who was joined by clear glass when Hollis went round on day d
// d runs 0-7: two weeks of work, up to the second Wednesday.
function groupOf(groups,p){return (groups||[]).find(g=>g.includes(p))||[p]}
function plan(d,who){ // what is said and asked on day d, before anyone has gone quiet
  if(d<5)return{tells:WEEK1[d].tells,asks:WEEK1[d].asks,about:[]};
  const s=SECRETS[who],x=d===5?s.mon:d===6?s.tue:null;
  return{tells:x?[x.tell]:[],asks:x?[x.ask]:[],about:s.about.filter(a=>a.day===d)};
}
function play(history,opt={}){
  const S={helped:[0,0,0,0,0,0],stung:[0,0,0,0,0,0],quiet:[0,0,0,0,0,0],days:[],who:null,bent:[0,0,0,0,0,0],answers:0,good:0,asked:0,fails:[],about:0,aboutBent:0};
  for(let d=0;d<history.length;d++){
    const h=history[d],P=plan(d,opt.who??S.who),out={tells:[],asks:[],stings:[],about:[],touched:[]};
    for(const t of P.tells){const q=S.quiet[t.who]>0;if(q)S.quiet[t.who]--;out.tells.push({...t,silent:q})}
    const says=p=>out.tells.some(t=>t.who===p&&!t.silent);
    // Someone hears what was said about them; whoever said it keeps their mouth shut next time.
    for(const t of out.tells)if(!t.silent&&t.hurts!=null&&groupOf(h.groups,t.who).includes(t.hurts)){out.stings.push({who:t.hurts,by:t.who,ouch:t.ouch});S.stung[t.who]++;S.quiet[t.who]++}
    // From the second Monday, private news travels: from its owner while the glass is clear, and from anyone who already has some.
    if(d>=5&&!opt.without){const o=S.who,src=S.bent.slice();if(!h.taken)src[o]=1;
      for(let p=0;p<6;p++)if(p!==o&&!S.bent[p]&&groupOf(h.groups,p).some(q=>src[q])){S.bent[p]=1;out.touched.push(p)}}
    for(const a of P.asks){const ok=says(a.need)&&groupOf(h.groups,a.who).includes(a.need);out.asks.push({...a,ok,a:ok?a.good:a.poor});S.asked++;if(ok){S.good++;S.helped[a.who]++}else S.fails.push(a)}
    for(const a of P.about){const b=!!S.bent[a.who];out.about.push({...a,isBent:b,a:b?a.bent:a.plain});S.about++;if(b)S.aboutBent++}
    S.days.push(out);
    // Friday night: who has Hollis helped most? A clearer window counts for a little, so there are no ties to break by luck.
    if(d===4){S.who=opt.who??confider(S,history);S.then=S.helped.slice()}
  }
  return S;
}
function confider(S,history){let b=0,bs=-1e9;for(let p=0;p<6;p++){const c=history.reduce((a,h)=>a+(h.clear?.[p]||0),0)/history.length;const v=S.helped[p]*2-S.stung[p]*2+c-p*1e-6;if(v>bs){bs=v;b=p}}return b}
if(typeof module!=='undefined')module.exports={play,plan,groupOf};
