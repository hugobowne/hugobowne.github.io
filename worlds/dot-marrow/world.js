/* DOT MARROW AND THE MISSING MOON: the world, its people and its puzzles.
   The engine (engine.js) provides: S, say, talk, pause, choose, goRoom, take, lose, has, win, sfx, fx, song. */
'use strict';

const CAST = {
  dot:  {name:'Dot',        col:'#ffff55', face:0, blip:520},
  bunt: {name:'Mrs Bunt',   col:'#ff55ff', face:1, blip:300},
  moon: {name:'The Moon',   col:'#55ffff', face:2, blip:640},
  wick: {name:'Mr Wick',    col:'#aaaaaa', face:3, blip:170},
  crab: {name:'Clive',      col:'#ff5555', face:4, blip:900},
  gull: {name:'The Admiral',col:'#ffffff', face:5, blip:1200},
};

const ROOMS = {
  office:{name:'The Tide Office', bg:'office', dot:76, walk:[60,158,250,177], start:[118,172], song:'tick'},
  quay:  {name:'The Quay', bg:'quay', dot:47, walk:[42,152,292,176], start:[60,163], song:'theme'},
  mud:   {name:'The Harbour Bed', bg:'mud', dot:66, walk:[40,146,300,178], start:[62,156], song:'mud'},
  inn:   {name:'The Kipper & Crown', bg:'inn', dot:76, walk:[48,156,290,177], start:[70,166], song:'jig'},
  room3: {name:'Room Three', bg:'room3', dot:76, walk:[58,164,184,177], start:[72,170], song:'moon'},
  lamp:  {name:'The Lighthouse', bg:'lamp', dot:76, walk:[112,162,246,178], start:[124,170], song:'lamp'},
};

/* Everything you can point at or type about.
   hot = [x,y,w,h] on the 320x180 screen, at = where Dot stands, exit = room it leads to, item = can end up in the bag. */
const THINGS = [
  // ---- Tide Office
  {id:'officeDoor', room:'office', label:'door', names:'door|quay|outside|exit|doorway|harbour', hot:[12,22,40,125], at:[66,168], exit:'quay'},
  {id:'cuckoo', room:'office', label:'cuckoo clock', names:'cuckoo clock|clock|cuckoo', hot:[55,38,19,46], at:[74,162]},
  {id:'gauge', room:'office', label:'tide gauge', names:'tide gauge|gauge|dial|needle', hot:[92,28,54,53], at:[118,162]},
  {id:'pigeonholes', room:'office', label:'pigeonholes', names:'pigeonholes|pigeonhole|pigeon holes|shelves|shelf|files|papers|scrolls', hot:[82,82,82,50], at:[128,162]},
  {id:'teapot', room:'office', item:1, label:'teapot', names:'blue teapot|teapot|tea pot|pot|tea', hot:[165,95,29,23], at:[150,170]},
  {id:'stamp', room:'office', item:1, label:'rubber stamp', names:'rubber stamp|stamp|approved stamp', hot:[189,103,18,18], at:[152,171]},
  {id:'desklamp', room:'office', label:'desk lamp', names:'desk lamp|green lamp|bankers lamp|lamp', hot:[200,81,28,22], at:[156,172]},
  {id:'almanac', room:'office', label:'almanac', names:'almanac|book|tide table|tide tables|tables', hot:[219,107,46,15], at:[158,172]},
  {id:'desk', room:'office', label:'desk', names:'desk|drawer|drawers|table', hot:[162,122,102,50], at:[152,172]},
  {id:'wad', room:'office', label:'wad of paper', names:'wad of paper|wad|paper|blockage|jam', hot:[246,59,14,19], at:[238,177], vis:()=>!S.f.tube},
  {id:'tube', room:'office', label:'pneumatic post', names:'pneumatic post|pneumatic tube|tube|pipe|post|horn|pneumatic', hot:[254,2,40,133], at:[238,177]},
  {id:'heap', room:'office', label:'heap of complaints', names:'heap of complaints|heap|complaints|letters|pile|envelopes', hot:[215,138,78,38], at:[204,174], vis:()=>S.f.tube},
  {id:'basket', room:'office', label:'wire basket', names:'wire basket|basket|bin|wastepaper basket', hot:[262,140,31,36], at:[238,177], vis:()=>!S.f.tube},
  {id:'porthole', room:'office', label:'porthole', names:'porthole|window|sky', hot:[281,29,32,52], at:[246,177]},
  {id:'rug', room:'office', label:'rug', names:'rug|carpet|mat', hot:[66,154,92,26], at:[110,172]},
  // ---- Quay
  {id:'quayOffice', room:'quay', label:'Tide Office', names:'tide office|office|green door|round window', hot:[0,25,54,130], at:[46,156], exit:'office'},
  {id:'gull', room:'quay', label:'seagull', names:'seagull|sea gull|gull|bird|admiral|the admiral', hot:[101,13,30,24], at:[134,156], vis:()=>!S.f.gullGone, who:1},
  {id:'windsock', room:'quay', item:1, label:'windsock', names:'windsock|wind sock|sock|nightcap|night cap|cap|hat', hot:[93,42,19,34], at:[128,155]},
  {id:'pole', room:'quay', label:'flagpole', names:'flagpole|flag pole|pole|mast|post', hot:[108,38,13,108], at:[128,155]},
  {id:'gullsign', room:'quay', label:'hanging sign', names:'hanging sign|sign|office sign', hot:[60,72,27,21], at:[74,156]},
  {id:'ladder', room:'quay', label:'ladder down', names:'ladder down|ladder|down|mud|harbour bed|harbour|harbor|sea bed|seabed|steps', hot:[180,124,38,24], at:[199,152], exit:'mud'},
  {id:'boats', room:'quay', label:'stranded boats', names:'stranded boats|boats|boat|fishing boats|fishing boat', hot:[74,84,34,34], at:[96,155]},
  {id:'boats2', room:'quay', label:'stranded boats', names:'other boat', hot:[196,80,38,38], at:[210,155]},
  {id:'lighthouse', room:'quay', label:'lighthouse', names:'lighthouse|light house|headland|cliff|path|tower', hot:[165,26,66,55], at:[200,152], exit:'lamp'},
  {id:'glitter', room:'quay', label:'silvery dust', names:'silvery dust|dust|glitter|sparkles|sparkle|silver dust|trail|silver|moondust|moon dust', hot:[150,148,118,22], at:[176,164]},
  {id:'innDoor', room:'quay', label:'Kipper & Crown', names:'kipper and crown|kipper & crown|inn|pub|tavern|hotel|inn door|taproom', hot:[258,40,62,130], at:[284,166], exit:'inn'},
  {id:'sea', room:'quay', label:'distant sea', names:'distant sea|sea|ocean|water|tide|horizon', hot:[110,80,55,16], at:[150,155]},
  {id:'sky', room:'quay', label:'sky', names:'sky|stars|star|night|missing moon', hot:[135,2,120,24], at:[170,158]},
  // ---- Harbour bed
  {id:'mudLadder', room:'mud', label:'ladder up', names:'ladder up|ladder|up|quay|wall|harbour wall', hot:[32,8,26,102], at:[58,152], exit:'quay'},
  {id:'crab', room:'mud', label:'hermit crab', names:'hermit crab|crab|clive|hermit', hot:[106,117,28,30], at:[72,170], who:1},
  {id:'helmet', room:'mud', item:1, label:'diving helmet', names:'diving helmet|divers helmet|helmet|brass helmet|diving bell', hot:[83,98,56,68], at:[72,170]},
  {id:'pool', room:'mud', label:'rock pool', names:'rock pool|rockpool|pool|sea water|seawater|water|sea|puddle', hot:[158,105,136,47], at:[176,166]},
  {id:'starfish', room:'mud', label:'starfish', names:'starfish|star fish|star', hot:[190,130,16,14], at:[176,166]},
  {id:'plug', room:'mud', label:'enormous plug', names:'enormous plug|plug|bath plug|chain|giant plug', hot:[246,78,65,31], at:[298,154]},
  {id:'bike', room:'mud', label:'bicycle', names:'bicycle|bike|cycle', hot:[188,76,39,27], at:[176,152]},
  {id:'wreck', room:'mud', label:'shipwreck', names:'shipwreck|wreck|ship wreck|hull', hot:[221,36,99,42], at:[298,154]},
  {id:'anchor', room:'mud', label:'anchor', names:'anchor', hot:[113,72,24,22], at:[140,150]},
  {id:'boot', room:'mud', label:'old boot', names:'old boot|boot|boots|shoe|shoes', hot:[33,108,48,27], at:[66,158]},
  // ---- Inn
  {id:'innExit', room:'inn', label:'door', names:'door|quay|outside|exit|doorway', hot:[10,42,40,120], at:[58,166], exit:'quay'},
  {id:'certificate', room:'inn', label:'framed certificate', names:'framed certificate|certificate|frame|picture|licence|license', hot:[90,36,40,28], at:[84,160]},
  {id:'ship', room:'inn', item:1, label:'ship in a bottle', names:'ship in a bottle|ship in bottle|bottle ship|ship|bottle|model ship', hot:[89,65,48,18], at:[84,160]},
  {id:'fire', room:'inn', label:'fire', names:'fire|fireplace|hearth|flames|mantelpiece|mantel', hot:[84,94,48,44], at:[80,162]},
  {id:'bellows', room:'inn', item:1, label:'bellows', names:'bellows|bellow', hot:[116,117,36,34], at:[138,160]},
  {id:'kipper', room:'inn', item:1, label:'kipper', names:'smoked kipper|kipper|fish|smoked fish|plate', hot:[156,98,31,13], at:[166,166]},
  {id:'bunt', room:'inn', label:'Mrs Bunt', names:'mrs bunt|bunt|landlady|innkeeper|barmaid|woman|lady|mrs', hot:[184,46,38,56], at:[188,166], who:1},
  {id:'register', room:'inn', label:'guest register', names:'guest register|register|guest book|guestbook|book|visitors book', hot:[213,98,42,13], at:[222,167]},
  {id:'stairs', room:'inn', label:'stairs', names:'stairs|staircase|upstairs|up|room 3|room three|room3|bedroom', hot:[238,18,80,130], at:[278,166], exit:'room3'},
  {id:'bottles', room:'inn', label:'bar shelves', names:'bar shelves|shelves|bottles|drinks|drink|rum|brandy|beer|bar', hot:[166,46,18,52], at:[180,166]},
  // ---- Room Three
  {id:'r3door', room:'room3', label:'door', names:'door|downstairs|down|exit|taproom|inn|stairs', hot:[10,42,44,122], at:[64,170], exit:'inn'},
  {id:'moon', room:'room3', label:'the Moon', names:'the moon|moon|ms oon|ms m oon|oon|lady|woman|guest', hot:[188,40,74,124], at:[172,174], who:1, vis:()=>!S.f.moonOut},
  {id:'bed', room:'room3', label:'brass bed', names:'brass bed|bed|pillow', hot:[68,84,106,64], at:[120,170]},
  {id:'suitcase', room:'room3', label:'suitcase', names:'suitcase|case|luggage|stars|bag', hot:[114,94,35,28], at:[126,170]},
  {id:'brandy', room:'room3', label:'brandy glasses', names:'brandy glasses|brandy|glasses|glass|drinks|side table', hot:[55,109,27,40], at:[84,170]},
  {id:'r3window', room:'room3', label:'window', names:'window|sky|gap|hole', hot:[130,36,35,40], at:[140,170]},
  // ---- Lighthouse
  {id:'spiral', room:'lamp', label:'spiral stairs', names:'spiral stairs|stairs|staircase|down|downstairs|exit|quay|outside', hot:[8,110,101,66], at:[118,172], exit:'quay'},
  {id:'lens', room:'lamp', label:'great lens', names:'great lens|lens|light|lamp|lighthouse lamp|bulb', hot:[121,8,78,100], at:[150,172]},
  {id:'lever', room:'lamp', label:'lever', names:'lever|gears|cogs|handle|gear', hot:[158,108,44,50], at:[204,170]},
  {id:'telescope', room:'lamp', label:'telescope', names:'telescope|spyglass|glass|scope', hot:[211,64,49,78], at:[216,170]},
  {id:'wick', room:'lamp', label:'Mr Wick', names:'mr wick|wick|keeper|lighthouse keeper|man|old man|mister wick', hot:[256,75,34,86], at:[242,174], who:1},
  {id:'rules', room:'lamp', label:'list of rules', names:'list of rules|rules|regulations|regulation|list|notice', hot:[298,118,18,28], at:[246,176]},
  {id:'lunch', room:'lamp', label:'lunchbox', names:'lunchbox|lunch box|lunch|mug|tin|sandwich', hot:[290,95,30,17], at:[246,176]},
  {id:'lampmoon', room:'lamp', label:'the Moon', names:'the moon|moon|ms oon|oon|lady', hot:[121,8,78,100], at:[150,172], vis:()=>S.f.moonLens, who:1},
  // ---- only ever carried
  {id:'form', item:1, label:'Form 12-T', names:'form 12-t|form 12t|form|12-t|paperwork'},
  {id:'sea2', item:1, label:'helmet of sea', names:'helmet of sea|helmet|sea|seawater|sea water|water|footbath|foot bath|diving helmet|bath'},
  {id:'letters', item:1, label:'complaints', names:'complaints|letters|complaint|letter|bundle|mail|post'},
  {id:'me', any:1, label:'Dot', names:'me|myself|dot|dot marrow|self|raincoat|coat'},
];

const ICONS = {form:0,teapot:1,teapotOK:2,stamp:3,kipper:4,windsock:5,helmet:6,sea2:7,bellows:8,ship:9,letters:10};

/* Milestones add up to 100: the moon in the corner waxes from new to full. */
const POINTS = {gull:8,sock:8,cap:10,approve:6,crab:10,fill:4,paddle:12,cert:8,post:10,noticed:8,ship:10,night:6};

/* ------------------------------------------------------------------ LOOKING */
const LOOK = {
  officeDoor:'The quay is out there. So is the dark, and rather more of it than usual.',
  cuckoo:()=>'It says a quarter past nine. The cuckoo resigned in March and I do the noises myself. Cuckoo.',
  gauge:'The needle has gone past LOW, past VERY LOW and is resting on a word somebody has added in pencil: HELLO?',
  pigeonholes:'Two hundred years of tides, filed by date. Tonight will be the first gap.',
  teapot:()=>S.f.approved?'One teapot, officially APPROVED. Lid, handle, spout, prospects.':'My teapot. Snug, round, with a handle, a lid and a very good spout. One careful owner.',
  stamp:'It says APPROVED. The one that said DENIED wore out.',
  desklamp:'Green glass. It makes everybody look slightly drowned, which Head Office feels is on brand.',
  almanac:async()=>{await say('The almanac. Under tonight: "MOONRISE 8:52 PM. HIGH TIDE 9:00 PM."');await say('It’s never been wrong before. It’s not even smudged.');},
  desk:'Three drawers. One for forms, one for forms about forms, and one for biscuits. The biscuits are gone. There’s a form about it.',
  wad:'Letters. Dozens of them, wedged in the pipe like a cork.',
  tube:()=>S.f.tube?'Pneumatic post, clear as a whistle. It is also whistling.':'The pneumatic post. Complaints get blown down it from all over the county. It’s been rattling all evening, but it’s jammed solid and they sold the air pump in the cuts.',
  heap:'More complaints. I’ve got the best ones.',
  basket:'Where the post is meant to land. Tonight’s post: none.',
  porthole:'Stars, stars, stars, and one round patch where there aren’t any.',
  rug:'A present from the Mayor of our twin town. We sent them some fog.',
  quayOffice:'The Little Dredging Tide Office. Staff: me.',
  gull:async()=>{await say('That’s the Admiral. So far this year he’s stolen forty chips, nine ice creams and the top off a wedding cake.');await say('Nobody has ever seen him accept one.');},
  windsock:()=>has('windsock')?'Red and white stripes, big round opening, long floppy end. No wind tonight, so it’s really just knitwear.':'The harbour windsock. With no wind it just hangs there, long and stripy and floppy at the end.',
  pole:'It holds up the windsock. The Admiral feels it was built for him.',
  gullsign:async()=>{await say('It used to say TIDE OFFICE. Under that there’s a smaller notice:');await say('"PLEASE DO NOT EAT YOUR LUNCH ON THE QUAY. YOU KNOW WHY."');},
  ladder:'Normally the first six rungs are wet and the rest are none of your business. Tonight you can climb all the way to the bottom.',
  boats:'The Doris and the Other Doris, lying in the mud looking embarrassed.', boats2:'The Other Doris. She’d rather not talk about it.',
  lighthouse:'Mr Wick’s lighthouse. It’s dark. It’s not supposed to be dark. That’s the entire idea.',
  glitter:()=>S.f.metMoon?'Moondust. She sheds.':'Silvery dust, cold and faintly fizzy. It comes down out of nowhere in the middle of the quay and goes straight in at the inn door.',
  innDoor:'The Kipper & Crown. Two stars, and we can see both of them through the roof.',
  sea:'It’s gone right out to the edge and it’s staying there. If a sea could sulk.',
  sky:'Every star’s where it should be. The moon’s got a gap with her name on it.',
  mudLadder:'Back up to the quay, where things smell of other things.',
  crab:()=>S.f.rehomed?'Clive, in his approved teapot, looking out of the lid like a man on a balcony.':'A hermit crab in a diver’s helmet. He has the look of someone who’s been let down by a letting agent.',
  helmet:()=>has('helmet')?'A brass diving helmet. Upside down it’d hold a good three gallons.':'A brass diving helmet, big as a washing-up bowl and good and watertight. Somebody’s in.',
  sea2:'A helmet full of sea. It’s still doing tiny waves.',
  pool:'The last bit of sea in town. Cold, clear, salty, and about knee-deep.',
  starfish:'Five arms and nowhere to be. I’m quite jealous.',
  plug:'An enormous bath plug on a chain. It looks like it’s holding something in. Or up.',
  bike:'A bicycle. Every body of water in the world has one. It’s how you know it’s finished.',
  wreck:'The Unsinkable Margaret.',
  anchor:'An anchor. Doing its job to the very end, and a bit past it.',
  boot:'A left boot. And there, a bit further off, another left boot.',
  innExit:'Out to the quay.',
  certificate:()=>S.f.cert?'"HOTEL & BOARDING CERTIFICATE." And across it, in big red letters, still a bit wet: APPROVED.':'"HOTEL & BOARDING CERTIFICATE. Status: AWAITING OFFICIAL APPROVAL." It’s dated eleven years ago.',
  ship:()=>has('ship')?'A tiny ship with every rope and sail in place. Hold it close to your eye and she’s enormous.':'A ship in a bottle, up on the mantelpiece. Lovely thing. Every sail, every rope, a speck of a captain.',
  fire:'A good fire. It’s the only thing in the building that’s passed an inspection.',
  bellows:()=>has('bellows')?'Squeeze the handles, get a gale out of the pointy end.':'Fireside bellows. A proper old pair, with a lot of puff in them.',
  kipper:()=>has('kipper')?'One golden, smoky, extremely visible kipper.':'A golden kipper on a plate. There’s a little flag in it that says COMPLIMENTARY.',
  bunt:'Mrs Bunt runs the Kipper & Crown. Her hair has its own weather.',
  register:async()=>{await say('Tonight’s page has one name on it.');await say('"ROOM 3. Ms. M. Oon. Arrived 8:52 pm. Home address: Up. Occupation: Satellite."');if(!S.f.metMoon)await say('Ms. M. Oon.');},
  stairs:'There’s a cold silvery light coming down from the landing. Mrs Bunt has put a "MIND YOUR EYES" sign on the banister.',
  bottles:'Brandy, sherry, and a rum they use to take the paint off the Doris.',
  r3door:'Down to the bar.',
  moon:()=>S.f.capped?'The Moon. The actual Moon, in a dressing gown and a windsock. She looks wonderful.':'It’s the Moon. In sunglasses. In an armchair. Her feet don’t quite reach the floor.',
  bed:'She’s so bright she’s bleached the pillow.',
  suitcase:'She’s packed light. I mean it’s full of light. Light, and a spare pair of gloves.',
  brandy:'Six brandies, untouched, in a row.',
  r3window:'A perfect round hole in the stars, exactly the size of the lady in the chair.',
  spiral:'A hundred and ninety-nine steps. Mr Wick says two hundred is showing off.',
  lens:()=>S.f.aimed?'The great lens, tipped right back and pointing at the sky. All it needs now is a light.':'Two tons of glass that could throw a candle twenty miles. It’s pointing out to sea, and there’s no light in it.',
  lever:'Heave on this and the whole lens tips. Mr Wick has polished the handle and dares anyone to touch it.',
  telescope:()=>S.f.aimed?'With the bottle propped in front, there’s a ship three miles long sailing past Orion.':'It’s aimed at the empty patch where the moon should be. Mr Wick keeps checking it. Nothing there but sky, begging for something to look at.',
  wick:'Mr Wick, keeper of the light. Forty-one years without a day off, or a good reason.',
  rules:async()=>{await say('"REGULATION ONE: Any ship seen in the glass shall have the light put on her, WHEREVER SHE MAY BE."');await say('"REGULATION TWO: Hands off the lever."');},
  lunch:'One sandwich, cut into four, in order of importance.',
  lampmoon:'She’s curled up inside the lens with her knees under her chin. Every pane in the place is full of her.',
  form:'"FORM 12-T: LATE ARRIVAL OF TIDE. Reason for delay: ______________." I’ll have to put something. As soon as I know what.',
  letters:async()=>{await say('"Dear Sirs, my wife and I have sat on the same bench every Tuesday for thirty years to look at the moon. Where is it?"');await say('"Dear Tide Office, I am a wolf and I feel ridiculous."');await say('"To whom it may concern, I am nine and I always check she’s there before I go to sleep. Please hurry."');},
  me:'Dot Marrow. Assistant Deputy Tide Clerk (Acting). Red hair, yellow coat, no tide.',
};

/* ------------------------------------------------------------------ TAKING */
const TAKE = {
  teapot:async()=>{take('teapot');await say('I pour the cold tea into the pot plant we don’t have and take the teapot.');},
  stamp:async()=>{take('stamp');await say('I’m allowed to carry it. I’m not allowed to enjoy it. APPROVED.');},
  almanac:'It’s chained to the desk. There was an incident with a rival almanac.',
  desklamp:'It stays on in case the sea comes back and can’t find us.',
  wad:'I pull. It’s stuck fast, a good way up. Post travels on a puff of air, so it needs a really good blast from below.',
  tube:'It’s attached to the building. And, spiritually, to me.',
  heap:'I’ve got the best of them already.', pigeonholes:'I know where every one of those lives. If I take one I’ll have to file the gap.',
  form:'Got it.', gauge:'It’s screwed to the wall. Even the screws have paperwork.',
  gull:'I reach up. He looks at my fingers and I can see him counting them. I put them back.',
  windsock:async()=>{
    if(!S.f.gullGone){sfx('squawk');await say('I reach for the rope. The Admiral leans down and bites the air, very precisely, where my hand was.');await say('He’s not shifting for me. He’d only leave that pole for something worth stealing.');return;}
    take('windsock');win('sock');sfx('whoosh');await say('I let down the rope and gather it in. It’s enormous. It’s stripy. It smells of forty years of weather.');},
  glitter:'It runs through my fingers and leaves them glowing a bit. That’ll be fun to explain.',
  boats:'I’ve got nowhere to put a Doris.', pole:'Structural.',
  helmet:async()=>{await talk('crab','OI. Occupied!');await say('He holds on to the rim with both claws. I’ll have to get him to move out.');},
  crab:async()=>{sfx('snip');await talk('crab','You’ll lose that hand, madam.');},
  pool:'I can’t carry a pool. I could carry some of it, with something big and watertight.',
  starfish:'It’s holding on with everything it’s got. I know the feeling.',
  plug:()=>pullPlug(), bike:'The wheels have gone. So has the bicycle, more or less. It’s mainly the idea of one.',
  anchor:'I’d get about as far as you’d expect.', boot:'I’ve only got a right foot spare.',
  ship:async()=>{ if(!S.f.cert){await hands();return;} take('ship');await say('I lift it down. The tiny captain doesn’t spill a drop.');},
  bellows:async()=>{ if(!S.f.cert){await hands();return;} take('bellows');sfx('puff');await say('They wheeze when I pick them up. FFFFP.');},
  kipper:async()=>{take('kipper');await talk('bunt','Go on, love. They’re complimentary. You’re the first to take me up on it since the war.');await talk('dot','Which war?');await talk('bunt','I’d eat it outside if I were you.');},
  register:'Mrs Bunt puts one finger on it. It’s a very strong finger.', certificate:'It’s nailed up. It’s been up there so long the wall’s got attached to it.',
  bottles:'I’m on duty.', fire:'I like the fire where it is.',
  moon:'People have tried. They got as far as planting a flag.',
  suitcase:'It’s full of light. It weighs nothing and I still can’t lift it.', brandy:'I’m on duty. I’m always on duty.', bed:'Tempting. It’s been a long evening.',
  telescope:async()=>{await talk('wick','That telescope has been in this lighthouse longer than I have, and I came with the stairs.');},
  lens:'Two tons. I had a small lunch.', lunch:async()=>{await talk('wick','That is my Wednesday.');}, rules:'I’ve got plenty of my own.',
  wick:'He’d want a receipt.', me:'I’ve got me.',
};
async function hands(){
  await talk('bunt','Hands off my mantelpiece! Nothing moves in this room till the Inspector’s been.');
  await talk('bunt','Eleven years I’ve waited for that certificate to be approved. He sees one gap up there and I’m a guest house.');
}
async function pullPlug(){
  await walkTo('plug');
  await say('I take hold of the chain, brace my boots and PULL.');await pause();
  sfx('gulp');blackout(true);
  await say('The plug comes out. The harbour goes down the hole, followed by the town, the hills, and most of Belgium.',{col:'#ff5555'});
  await say('YOU HAVE DIED. Would you like to restore a saved game?',{col:'#ff5555'});await pause();
  blackout(false);
  await say('Only joking. It’s just an old plug, and this isn’t that sort of game.');
}

/* ------------------------------------------------------------------ TALKING */
const TALK = {
  gull:async()=>{sfx('squawk');await talk('dot','Excuse me, could I have that windsock?');await talk('gull','KWAA.');await talk('dot','Could I give you something for it?');await talk('gull','kwaa.');await say('That was contempt. He’s never been GIVEN anything in his life and he isn’t starting now.');},
  crab:async()=>{
    if(S.f.rehomed){await talk('crab','Lovely light in here of a morning, I should think. And I can pour!');return;}
    if(!S.f.metCrab){S.f.metCrab=1;await talk('crab','If it’s about the rent, I’ve moved.');await talk('dot','I’m from the Tide Office.');await talk('crab','Then where’s the tide? I’m paying for sea views!');}
    for(;;){const i=await choose(['How’s the helmet?','Could I have the helmet?','What sort of place are you after?','Bye, Clive.']);
      if(i==0){await talk('dot','How’s the helmet?');await talk('crab','It’s a brass one-bed with a draught. It booms when I sneeze. I rattle about in here like a pea.');}
      if(i==1){await talk('dot','Could I have the helmet?');await talk('crab','And live where? In THIS market? Find me something better and it’s yours.');}
      if(i==2){S.f.askCrab=1;await talk('dot','What sort of place are you after?');await talk('crab','Smaller. Cosy. A handle, for moving day. A lid would be nice.');await talk('crab','And I know it’s silly, but I’ve always dreamed of a spout.');await talk('crab','It’d have to be all above board, mind. Officially approved. I got burned on a conch once.');}
      if(i==3){await talk('dot','Bye, Clive.');await talk('crab','Shut the window. Oh wait, there isn’t one.');return;}
    }},
  bunt:async()=>{
    if(!S.f.metBunt){S.f.metBunt=1;await talk('bunt','Evening, Dot. You’ve let the sea out.');await talk('dot','It wasn’t me.');await talk('bunt','I’m not judging. I’m just saying it was there when I did the breakfasts.');}
    for(;;){
      const o=['Have you seen the moon?','Who’s staying in Room Three?'];
      if(!S.f.metMoon)o.push('Can I go up and see her?');else o.push('She’s the Moon, you know.');
      o.push(S.f.cert?'How’s the certificate?':'Could I borrow something off the mantelpiece?','Night, Mrs Bunt.');
      const i=await choose(o);await talk('dot',o[i]);
      if(i==0){await talk('bunt','Not since yesterday. I expect it’s cloud.');await talk('dot','There isn’t any cloud.');await talk('bunt','Then I expect it’s the council.');}
      if(i==1){await talk('bunt','A lady. Arrived just before nine. Very pale, very grand, paid in silver. Glows a bit.');await talk('bunt','And she’s a fussy one. Rung down six times for a NIGHTCAP. I’ve sent brandy, sherry, and the rum we use on the boats.');await talk('bunt','Back it comes. "No, dear," she says, "it’s for my HEAD." Well, where does she think brandy goes?');S.f.askCap=1;}
      if(i==2&&!S.f.metMoon){await talk('bunt','Guests and room service only on those stairs.');await talk('dot','What if I WAS room service?');await talk('bunt','Then you’d have her nightcap, wouldn’t you? An extra large, she says. "Look at the size of me, dear."');S.f.askCap=1;}
      else if(i==2){await talk('bunt','I don’t care who she is, love, checkout’s at ten.');}
      if(i==3&&S.f.cert){await talk('bunt','I’ve looked at it nine times. It says the same thing every time.');}
      else if(i==3){await hands();}
      if(i==4){await talk('bunt','Night, love. Mind the harbour. It’s further down than usual.');return;}
    }},
  moon:async()=>{
    if(!S.f.capped){await talk('moon','I’m incognito, dear. I can’t possibly chat with a bare head.');return;}
    await moonChat();},
  wick:async()=>{
    if(S.f.aimed){await talk('wick','A ship in the upper lanes, Miss Marrow. I wrote to them about it in ’84.');await talk('wick','Now if only I’d a light to put on her.');return;}
    if(!S.f.metWick){S.f.metWick=1;await talk('wick','Miss Marrow. Visibility good. Ships, none. Sea, none. I have logged a complaint.');}
    for(;;){const i=await choose(['Why’s the light off?','Could you point the light at the sky?','What are you looking for up there?','Carry on, Mr Wick.']);
      if(i==0){await talk('dot','Why’s the light off?');await talk('wick','Bulb went at a quarter past eight. There’s a new one coming by sea.');await talk('dot','There isn’t any sea.');await talk('wick','Then I expect it’ll be late.');}
      if(i==1){await talk('dot','Could you point the light at the sky?');await talk('wick','The light points at ships. Regulation One. If I see a ship in the glass, I swing the light on her. No ship, no swing.');await talk('dot','And if the ship was in the sky?');await talk('wick','Regulation One says "wherever she may be". But I’ve had my eye to that telescope for forty-one years and I’ve yet to see one up there.');S.f.askShip=1;}
      if(i==2){await talk('dot','What are you looking for up there?');await talk('wick','The moon. She’s late. She’s never late. I set my dinner by her.');await say('He wipes one eye, and then the telescope, as if it was the telescope.');}
      if(i==3){await talk('dot','Carry on, Mr Wick.');await talk('wick','I had not stopped.');return;}
    }},
  lampmoon:async()=>{await talk('moon','I’m ready, dear. I am. It’s only...');await talk('moon','There’s a thing people say, last thing at night. They say it to each other, right underneath me. Four billion years and nobody’s ever said it to ME.');await say('I think I know what she means. I should just say it.');},
  me:'I do. It’s a quiet job.', boats:'"Evening, Doris." "Evening, Other Doris."', starfish:'I tell it about my day. It’s all arms.', fire:'It crackles. I’ve had worse meetings.',
  certificate:'It has nothing to add at this time.', cuckoo:'"Cuckoo," I say. One of us has to.', tube:'I shout "HELLO?" up the pipe. A muffled voice says "Dear Sirs."',
  sea:'"COME BACK!" I shout. It doesn’t. It’s not me it follows.', sky:'"WHERE IS SHE?" The stars look at the inn. No, really, they do.',
};

async function moonChat(){
  for(;;){
    const o=['Why did you come down?','Will you go back up?','How do you get back up there?','What’s it like, being the Moon?','I’ll be back.'];
    const i=await choose(o);await talk('dot',o[i]);
    if(i==0){
      await talk('moon','Four and a half billion years, dear, and not one night off. I pull the sea in. I let it out. In, out. I’ve been pulling it since before there were fish.');
      await talk('moon','And I have never touched it. Not once. I don’t even know if it’s COLD.');
      await talk('moon','So tonight I came down for a paddle. And the moment my feet hit the quay, the whole sea ran away.');
      await talk('dot','Well. There was nobody up there pulling.');
      await talk('moon','I bought a towel and everything.');S.f.why=1;}
    if(i==1){
      if(S.f.paddled&&S.f.noticed){await beamAsk();}
      else{
        if(!S.f.paddled)await talk('moon','I might. But I came here to put my feet in the sea, and I’m not budging till I’ve done it.');
        else await talk('moon','I’ve had my paddle, dear, and it was perfect. But what’s the hurry?');
        if(!S.f.noticed){await talk('moon','Besides, I’ve been gone all evening. Has anybody so much as noticed? Has anyone WRITTEN?');S.f.askNotice=1;}
        else await talk('moon','And those letters! I’m keeping the wolf’s.');}}
    if(i==2){await talk('moon','Coming down’s easy. I slid down one of my own moonbeams. Going up, I’d need somebody else’s.');await talk('moon','A great big beam, pointing straight at the sky. I’d bring my own light, of course.');S.f.askBeam=1;}
    if(i==3){await talk('moon','Quiet. Marvellous view. Everyone looks up at you, and nobody ever says a word to you.');await talk('moon','They’re always so busy saying goodnight to each other.');}
    if(i==4){await talk('moon','They all say that. Astronauts, mostly.');return;}
  }
}
async function beamAsk(){
  if(!S.f.aimed){await talk('moon','All right, dear. You’ve talked me into it. Find me a beam that points UP, and I’m all yours.');await talk('moon','A seaside town must have a lighthouse.');S.f.askBeam=1;return;}
  await talk('moon','I think I’d better go home, dear. They need me.');await talk('dot','There’s a lighthouse up the hill pointing straight at your spot. All it needs is a light.');
  await talk('moon','Well, isn’t that lucky. Pass me my slippers. No, don’t, I haven’t got any.');await pause();
  await toTheLamp();
}
async function toTheLamp(){
  S.f.moonOut=1;S.f.moonLens=1;
  await goRoom('lamp',{at:[206,172]});
  await say('We go up the hill in the dark, except that it isn’t dark, because I’m with her.');
  await talk('wick','Miss Marrow, visitors are strictly...');await talk('wick','...oh.');await talk('wick','Oh, there you are.');
  await talk('moon','Hello, Mr Wick. You do keep staring at me.');
  await say('She climbs into the great lens, tucks in her knees, and turns herself up.');
  fx.beam=1;sfx('shimmer');
  await say('A white beam goes up out of Little Dredging like a ladder. And she doesn’t move.');
  await TALK.lampmoon();
}

/* ------------------------------------------------------------------ USING ONE THING ON ANOTHER (order doesn't matter) */
const COMBO = {
  'kipper+gull':async()=>{sfx('squawk');await say('I hold up the kipper. "For you," I say. The Admiral looks at it, then at me, and turns his back.');await say('A gift? He’s insulted. Where’s the sport in a gift?');},
  'windsock+gull':'He’s only just calmed down.',
  'bellows+gull':'He leans into it and closes his eyes. I’ve given him a spa day.',
  'stamp+teapot':async()=>{if(S.f.approved)return say('It’s as approved as a teapot can be.');S.f.approved=1;win('approve');sfx('thunk');await say('THUNK. The teapot is now officially APPROVED. I’ve never felt such power.');},
  'stamp+certificate':async()=>{
    if(S.f.cert)return say('Twice would be showing off.');
    S.f.cert=1;win('cert');sfx('thunk');await say('I get up on the hearth, line it up and lean. THUNK. APPROVED.');
    await say('Mrs Bunt doesn’t say anything for a bit. She does something to her eyes with a bar towel.');
    await talk('bunt','That’s a stamp for tides, that is.');await talk('dot','It says APPROVED. I’m not going to read the small print if you’re not.');
    await talk('bunt','You help yourself to anything on that fireplace, Dot Marrow. Anything you like. Eleven YEARS.');},
  'stamp+form':'I can’t approve it till it’s filled in. I’m not an animal.',
  'stamp+bunt':async()=>{await talk('bunt','You bring that thing near my cardigan and I’ll approve YOU.');},
  'stamp+wick':async()=>{sfx('thunk');await say('THUNK. He looks at the word on his sleeve for a long time.');await talk('wick','Forty-one years. Nobody’s ever said.');},
  'stamp+moon':async()=>{sfx('thunk');await talk('moon','A crater AND a stamp. It’s like having a passport.');},
  'stamp+crab':async()=>{await talk('crab','It’s the house that wants stamping, love, not me.');},
  'stamp+helmet':async()=>{await talk('crab','You can approve it till you’re blue. It’s still got a draught.');},
  'stamp+gull':'I’d need a longer arm, or a shorter life expectancy.',
  'stamp+kipper':'THUNK. It’s now the finest kipper legally available.',
  'stamp+letters':'They’re complaints. You don’t approve complaints. You file them and feel bad.',
  'stamp+register':async()=>{await talk('bunt','Not in the book! Somebody might read it!');},
  'teapot+crab':async()=>{
    await talk('dot','How about this? Snug, handle, lid, one careful owner.');
    await talk('crab','Oh. Oh, that’s... is that a SPOUT?');
    if(!S.f.approved){await talk('crab','Is it approved, though? Officially? For residential use?');await talk('dot','It’s a teapot.');await talk('crab','That’s what they said about the conch. No stamp, no deal.');S.f.askCrab=1;return;}
    await talk('crab','And APPROVED! Look at that. That’s proper ink, that is.');await pause();
    lose('teapot');S.f.rehomed=1;take('helmet');win('crab');sfx('pop');
    await say('He backs into it with great dignity. The lid goes down. The lid comes up again.');
    await talk('crab','Helmet’s all yours. I’ve left the curtains.');},
  'teapot+pool':'I could bring home a teapot of sea, but it’d be one toe’s worth. I want something you could get both feet in.',
  'teapot+moon':async()=>{await talk('moon','I’ve seen a lot of tea, dear. It’s always on the other side of a window.');},
  'teapot+bunt':async()=>{await talk('bunt','Very nice. I’ve got nine.');},
  'helmet+pool':async()=>{
    lose('helmet');take('sea2');win('fill');sfx('gulp');
    await say('I turn the helmet upside down and dip it in. It comes up brim-full of cold green sea, with one surprised shrimp.');},
  'helmet+moon':async()=>{await talk('moon','A hat, dear? I’ve got my hat. That looks more like a footbath. An empty one.');},
  'sea2+moon':async()=>{
    if(!S.f.capped){await talk('moon','What have you got th... no. Nightcap first, dear. One has standards.');return;}
    lose('sea2');S.f.paddled=1;win('paddle');sfx('gulp');
    await talk('dot','You couldn’t get to the sea. So I’ve brought you some.');
    await say('I put the helmet down by the armchair. She looks at it for a long time. Then she puts in one toe.');
    sfx('shimmer');await talk('moon','Oh! It’s COLD!');
    await say('She puts in both feet. The water lights up from underneath, and the whole room ripples.');
    await talk('moon','It’s cold and it’s wriggly and it smells of everything. So THAT’S what I’ve been pulling.');
    await talk('moon','No wonder you all want to live next to it.');
    await afterGift();},
  'sea2+crab':async()=>{await talk('crab','See, NOW it’s got water features. Typical.');},
  'sea2+pool':'I’ve got my helping.', 'sea2+fire':async()=>{await talk('bunt','You dare.');},
  'letters+moon':async()=>{
    if(!S.f.capped){await talk('moon','Not without my nightcap, dear.');return;}
    lose('letters');S.f.noticed=1;win('noticed');
    await talk('dot','You asked if anyone had noticed.');
    await say('She reads the one from the bench. She reads the one from the wolf. She reads the one from the nine-year-old, and then she reads it again.');
    await talk('moon','"I always check she’s there."');
    await say('Behind the sunglasses, something bright rolls down and lands on the rug with a plink.');
    await talk('moon','They wrote to COMPLAIN. Oh, that’s the nicest thing anyone’s ever done.');
    await afterGift();},
  'letters+bunt':async()=>{await talk('bunt','If any of those are about the breakfast, I don’t want to know.');},
  'letters+wick':async()=>{await talk('wick','The fourth from the top is mine.');},
  'letters+fire':'I’ve never lost a complaint and I’m not starting now.',
  'windsock+bunt':async()=>{await nightcapReveal();},
  'windsock+moon':async()=>{
    lose('windsock');S.f.capped=1;win('cap');sfx('shimmer');
    await say('She takes it in both gloves, pulls it down over her craters and lets the end flop.');
    await talk('moon','STRIPES. Oh, I feel like a new moon.');
    await talk('dot','You ARE the... aren’t you? You’re the actual...');
    await talk('moon','Ms. M. Oon. I’m incognito. Sit down, dear, you’re making the place look untidy. What is it you want to know?');
    await moonChat();},
  'windsock+fire':'I’d never forgive myself. Nor would the wind.', 'windsock+me':'It comes down to my knees. I’d need a much bigger head.', 'windsock+wick':async()=>{await talk('wick','Wind: none. Sock: noted.');},
  'windsock+crab':async()=>{await talk('crab','I’m not living in a sock. I’ve got a cousin who lives in a sock.');},
  'bellows+windsock':'I blow into the big end. For one brave second it points at France.',
  'bellows+fire':'FFFFP. The fire sits up and pays attention.',
  'bellows+tube':async()=>{
    if(S.f.tube)return say('It’s as clear as it’s going to get.');
    await say('I fit the bellows up the end of the pipe, plant my boots and squeeze. FFFFP. FFFFP. FFFFFFFFP...');sfx('puff');await pause();
    S.f.tube=1;take('letters');win('post');sfx('whoosh');fx.paper=60;
    await say('...FOOMP. It snows complaints.');
    await say('Every single one of them is about the moon. I take a big armful of the best.');},
  'bellows+moon':async()=>{await talk('moon','I’ve had solar wind, dear. This is a draught.');},
  'bellows+wick':async()=>{await talk('wick','Wind: north-westerly. Sudden. Suspicious.');},
  'bellows+crab':async()=>{await talk('crab','I SAID it was draughty!');}, 'bellows+pool':'Bubbles! Nobody’s watching, so I do it for quite a while.','bellows+lens':'It’s a light bulb it needs, not a breeze.',
  'ship+telescope':async()=>{
    if(S.f.aimed)return say('She’s already sailing.');
    lose('ship');S.f.aimed=1;
    await say('While he’s polishing a button I prop the bottle in front of the big end of the telescope. Then I cough.');
    await talk('dot','Mr Wick? Anything in the glass?');
    await say('He puts his eye to it. He takes it away. He polishes it, and puts it back.');
    await talk('wick','SHIP.');await talk('wick','Three masts, full sail, on a bearing of UP! REGULATION ONE!');await pause();
    win('ship');sfx('grind');fx.shake=30;
    await say('He throws his whole weight on the lever. Two tons of glass groan round and tip back, back, until the lens is staring straight at the sky.');
    await talk('wick','I told them. I TOLD them about the upper shipping lanes.');
    await talk('wick','And me with no bulb.');
    if(S.f.paddled&&S.f.noticed)await say('A beam that points up. I know somebody who’s bringing her own light.');},
  'ship+wick':async()=>{await talk('wick','That is a bottle, Miss Marrow. Ships are reported through the TELESCOPE.');S.f.askShip=1;},
  'ship+pool':'She floats. Of course she floats, she’s a ship. I dry her off.',
  'ship+moon':async()=>{await talk('moon','Oh, I know that one! I’ve only ever seen the top.');},
  'ship+lens':'If I put it in the lens I’d get a very nice shadow and no light. It’s Mr Wick who needs to see her.',
  'ship+bunt':async()=>{await talk('bunt','That was my husband’s. He’s not dead, he’s just very slow. He’s still doing the next one.');},
  'ship+crab':async()=>{await talk('crab','A glass house? With MY claws?');},
  'kipper+bunt':async()=>{await talk('bunt','No returns.');}, 'kipper+moon':async()=>{await talk('moon','I don’t eat, dear, I wax.');}, 'kipper+crab':async()=>{await talk('crab','I knew him.');}, 'kipper+wick':async()=>{await talk('wick','Thursday is fish.');},
  'kipper+fire':'It’s been smoked once. It’d be cruel.', 'kipper+pool':'Too late for that, I’m afraid.',
  'form+moon':async()=>{await talk('moon','"Reason for delay." Oh dear. Is that me?');}, 'form+bunt':async()=>{await talk('bunt','Put "council".');}, 'form+wick':async()=>{await talk('wick','In triplicate, I trust.');}, 'form+crab':async()=>{await talk('crab','Don’t show me forms. I’ve seen forms.');}, 'form+fire':'Don’t tempt me.',
  'form+tube':'It’d only come back with another form.',
};
async function nightcapReveal(){
  if(S.f.metMoon||S.f.capOK){await talk('bunt','Take it up to her, then!');return;}
  await talk('bunt','What have you got there?');await talk('dot','Room service. It’s a nightcap.');
  await talk('bunt','That’s never a...');await talk('bunt','A CAP. For NIGHT. For her HEAD.');
  await talk('bunt','Well, why on earth didn’t she SAY so? Up you go.');S.f.capOK=1;
}
async function afterGift(){
  if(S.f.paddled&&S.f.noticed)await beamAsk();
  else if(S.f.paddled){await talk('moon','I could almost go back up. Almost.');await talk('moon','But I’ve been gone all evening, and has anybody noticed? Has anyone WRITTEN?');S.f.askNotice=1;}
  else {await talk('moon','I should go back, shouldn’t I? They need me.');await talk('moon','But I did so want to put my feet in the sea first.');S.f.why=1;}
}

/* ------------------------------------------------------------------ EATING, PUSHING, PULLING, OPENING, READING, ODDS AND ENDS */
const EAT = {
  kipper:async()=>{
    if(!has('kipper'))return say('I should pick it up first. I’ve got some manners.');
    if(S.room=='quay'&&!S.f.gullGone){
      await walkXY(150,162);
      await say('I unwrap the kipper. I look out to sea. "Mmm," I say, quite loudly. "MY kipper. That I’m just about to eat."');
      await say('I open my mouth...');await pause();
      S.f.gullGone=1;lose('kipper');win('gull');sfx('squawk');fx.gull=1;
      await say('SWOOP. There’s a lot of wing, and some language, and then there’s no kipper.');
      await say('And no Admiral on the pole.');return;}
    if(S.room=='inn')return talk('bunt','Not in here, love. Have it out on the quay, with a bit of sea air and a bit of danger.');
    if(S.room=='quay')return say('The danger’s gone out of it.');
    return say('It’s a lovely kipper, but it wants eating outdoors, up on the quay, where everyone can see how much I’m enjoying it.');},
  brandy:'I’m on duty.', bottles:'I’m on duty.', letters:'I’ve swallowed plenty of complaints. Not literally.', form:'It’s fourteen pages. I had a sandwich.', teapot:'I had some earlier. It was mostly regret.',
  lunch:async()=>{await talk('wick','MISS MARROW.');}, pool:'Salty. With a hint of bicycle.', sea2:'This is somebody’s footbath. Or it’s going to be.', moon:'She isn’t made of cheese. I’m not going to be the one to bring it up.', glitter:'It tastes of cold spoons.', crab:async()=>{await talk('crab','I HEARD that.');}, starfish:'No.', gull:'He’d win.',
};
const PUSH = { lever:async()=>{ if(S.f.aimed)return say('It’s right where we want it.'); await talk('wick','Regulation Two, Miss Marrow.');}, plug:()=>pullPlug(), gull:TAKE.gull, pole:'It wobbles. The Admiral doesn’t.', bed:'It creaks. She’s dented it, a bit. She’s heavier than she looks.', moon:'I’d need a much bigger lever and somewhere to stand.', bunt:'Nobody has ever pushed Mrs Bunt.', tube:'It’s solid brass. It needs a blast of air, not a shove.', wad:TAKE.wad, cuckoo:'Cuckoo.', telescope:async()=>{await talk('wick','She’s aimed exactly where I want her.');}, bellows:'FFFFP.' };
const OPEN = { teapot:'Empty. Room for one.', suitcase:'It’s open. That’s where all the light’s coming from.', desk:'Forms. Forms about forms. No biscuits.', almanac:LOOK.almanac, register:LOOK.register, letters:LOOK.letters, lunch:async()=>{await talk('wick','It is not twelve o’clock.');}, ship:'The whole charm of it is that nobody can.', porthole:'It’s been painted shut. In case the sea got in. Ha.', r3window:'She says the fresh air’s bad for her complexion. There isn’t any where she’s from.', helmet:'The little window’s already open.' };

/* Things you can only do by typing. Return true if handled. */
const EXTRAS = [
  [/^(xyzzy|plugh|plover)$/,'A hollow voice says "WRONG DECADE."'],
  [/^(hello|hi|hey|good evening|evening)( .*)?$/,()=>near()?TALK[near()]():say('"Hello," I say. The night says nothing, but politely.')],
  [/^(damn|bugger|bother|shit|fuck|bloody|crap|arse|hell)\b.*/,'Miss Pym at Head Office docks a penny for that. I consider it money well spent.'],
  [/^(jump|hop|leap)( .*)?$/,'I jump. I land. The sea does not come back.'],
  [/^(dance|boogie|waltz|jig)( .*)?$/,()=>{fx.dance=70;return say('I do the Dredging Shuffle. Two steps out, two steps in, and somebody loses a shoe.');}],
  [/^(sing|hum|whistle)( .*)?$/,'I do two verses of "What Shall We Do With the Punctual Sailor".'],
  [/^(sleep|nap|rest|lie down)( .*)?$/,'I’ve got a tide to find. I’ll sleep when it’s wet.'],
  [/^(wait|z|stand)$/,'Time passes. The tide doesn’t.'],
  [/^(pray)( .*)?$/,'Dear Whoever’s On Tonight.'],
  [/^(cuckoo)$/,'Cuckoo.'],
  [/^(howl)( .*)?$/,()=>say(S.f.metMoon?'From upstairs at the inn, faintly: "Thank you, dear!"':'It feels a bit pointless tonight.')],
  [/^(make|brew|drink|have) (some )?(a )?(cup of )?tea$/,'The kettle’s on the blink and the milk’s on the turn.'],
  [/^(die|kill|murder)\b.*/,'Nobody dies in Little Dredging. There isn’t the budget.'],
  [/^(moo|baa|woof|meow|miaow)$/,'I feel a bit better, actually.'],
  [/^(who am i|who are you|whoami)$/,()=>LOOKUP('me')],
  [/^(where am i|where are we)$/,()=>say(ROOMS[S.room].name+', Little Dredging. Population 212, plus a gull.')],
  [/^(who|where|what|how)('s| is| has| did)? .*\bmoon\b.*/,()=>say(S.f.metMoon?'She’s up in Room Three, with her feet up.':'That’s the question, isn’t it?')],
  [/^(who|where|when|why|how|what)('s|'re)? .*/,'Good question. I’ll put it on the form.'],
  [/^(take|get|grab|steal) (everything|all)$/,'I’m a public servant. One thing at a time.'],
  [/^(ring|dial|phone|telephone)( .*)?$/,'The nearest telephone’s in Nether Dredging, under the car park.'],
  [/^(sorry|please|thanks|thank you)( .*)?$/,'Think nothing of it.'],
  [/^(yes|yeah|ok|okay|sure)$/,'I like the attitude.'],[/^(no|nope)$/,'Fair enough.'],
  [/^(turn|switch) (on|off) .*/,'It’s doing exactly what it wants already.'],
  [/^(swim|paddle|bathe)( .*)?$/,()=>say(S.room=='mud'?'I take one boot off, look at the pool, and think about who’d enjoy this more.':'I’d need a sea.')],
  [/^(fly)( .*)?$/,'That’s the Admiral’s department.'],
  [/^(monkey|three headed monkey|look behind you.*)$/,'Look behind you! ...No, it’s just the wall.'],
  [/^(claude|who made you|credits)$/,()=>credits()],
];
function near(){return {quay:!S.f.gullGone&&'gull',mud:'crab',inn:'bunt',room3:!S.f.moonOut&&'moon',lamp:S.f.moonLens?'lampmoon':'wick'}[S.room]||null;}
function LOOKUP(id){const d=LOOK[id];return doit(d);}

const BEDTIME=/\b(good ?night|nighty ?night|night ?night|night,? moon|nite|sleep (well|tight)|sweet dreams|nighty|g'?night|nightie)\b/;

/* ------------------------------------------------------------------ GOING PLACES */
const FIRST = {
  quay:async()=>{await say('No moon. No sea. The whole harbour’s run dry, and the boats have fallen over.');await say('And there’s something glittering on the cobbles.');},
  mud:async()=>{await say('So this is what’s under it all. I always imagined more treasure and fewer bicycles.');},
  inn:async()=>{await say('It’s warm in here. It’s always warm in here. It’s the kippers.');},
  room3:async()=>{S.f.metMoon=1;await talk('moon','If that’s more brandy, dear, put it with the others.');await say('It’s very bright. When my eyes stop watering there’s a lady in the armchair, and her head is... round. And enormous. And has craters.');await talk('moon','All I asked for was a nightcap. An actual CAP. My head’s been out in the cold for four billion years.');},
  lamp:async()=>{await say('A hundred and ninety-nine steps. Hff. The light’s off. Hff. In a LIGHTHOUSE.');},
};
const GATE = {
  room3:async()=>{
    if(S.f.metMoon||S.f.capOK)return true;
    if(has('windsock')){await nightcapReveal();return true;}
    await talk('bunt','Ah-ah. Guests and room service only.');
    if(S.f.askCap)await talk('bunt','You bring that poor woman her nightcap and you can go up. An extra large. For her HEAD, she says.');
    return false;},
};

/* ------------------------------------------------------------------ HINTS: three steps each, nudge to answer */
function hints(){
  const f=S.f;
  if(f.moonLens)return ['night',['She’s waiting for somebody to say something to her.','What do people say to each other, last thing, under the moon?','Type: GOODNIGHT MOON']];
  if(!f.metMoon){
    if(!f.metBunt&&!has('windsock'))return ['find',['There’s a trail of silver dust on the quay. Where does it go?','It goes into the Kipper & Crown. The guest register’s worth a read, and so is Mrs Bunt.','Go to the inn and ask Mrs Bunt who’s in Room Three.']];
    if(!has('windsock')&&!f.gullGone)return ['gull',['The lady wants a nightcap for her head. Mrs Bunt’s thinking of the wrong sort. What have you seen that’s long, stripy and floppy?','The windsock would do nicely, but the Admiral’s guarding it. He never accepts food. He steals it.','Take the kipper from the bar, go out to the quay, and EAT KIPPER.']];
    if(!has('windsock'))return ['sock',['The pole’s gull-free.','That windsock is a perfect extra-large nightcap.','Take the windsock on the quay.']];
    return ['up',['You’ve got a nightcap. You’re room service.','Go upstairs at the inn.','Go to the inn and use the stairs.']];}
  if(!f.capped)return ['cap',['She wants a cap. For night.','You’re holding something stripy with a big round opening.','Give the windsock to the Moon.']];
  if(!f.paddled){
    if(has('sea2'))return ['foot',['She came down for a paddle.','You’ve got a paddle in a helmet.','Give the helmet of sea to the Moon.']];
    if(has('helmet'))return ['fill',['Now, what’s big enough for two feet and holds water?','Turn it upside down at the rock pool.','Use the helmet with the rock pool.']];
    if(!f.why)return ['why',['Ask her why she came down.','She wants something she’s never had.','Talk to the Moon and ask why she came down.']];
    return ['crab',['She can’t get to the sea, so bring the sea to her. There’s a last bit of it down the ladder, and you need something big to carry it in.','The diving helmet’s perfect, but Clive lives there. He wants a smaller place with a handle, a lid and a spout. Officially approved.','Take the teapot and the stamp from the office. Use the stamp on the teapot, then give the teapot to the crab.']];}
  if(!f.noticed){
    if(has('letters'))return ['letters',['She thinks nobody noticed she’d gone.','You’ve an armful of proof.','Give the complaints to the Moon.']];
    if(has('bellows'))return ['tube',['What do people do when something’s missing? They write in.','The post’s jammed in the office pipe. It runs on air.','Use the bellows on the pneumatic post in the office.']];
    if(f.cert)return ['bellows',['The office post is jammed, and it runs on puffs of air.','There’s something with a lot of puff in it by the inn fire.','Take the bellows from the inn.']];
    return ['cert',['She wants to know if anybody’s written. The post is jammed in the office pipe and needs a good blast of air.','The bellows at the inn would do it, but Mrs Bunt won’t let anything move until her certificate’s been approved. Who do you know with a stamp?','Use the rubber stamp on the certificate in the inn, then take the bellows and use them on the pneumatic post.']];}
  if(!f.aimed){
    if(has('ship'))return ['scope',['Mr Wick only believes what he sees through the glass.','A tiny ship, held up close, looks enormous.','Use the ship in a bottle on the telescope.']];
    return ['ship',['She needs a beam pointing up. Go and see Mr Wick at the lighthouse.','He’ll only swing the light at a ship. Is there a ship anywhere small enough to put in the sky?',f.cert?'Take the ship in a bottle from the inn and use it on the telescope.':'Stamp Mrs Bunt’s certificate, take the ship in a bottle, and use it on the telescope.']];}
  return ['go',['Everything’s ready. She just needs asking.','Go back up to Room Three.','Talk to the Moon and ask if she’ll go back up.']];
}
