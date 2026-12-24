// The shore, the questions people send about it, and the machine that writes the answers.
// Plain script. Everything here is text and chance; nothing draws.
(function (root) {
'use strict';

const NUM = ['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty','twenty-one','twenty-two','twenty-three','twenty-four'];
const COLOURS = ['red','blue','yellow','green','white','black'];
const cap = s => s[0].toUpperCase() + s.slice(1);
const pl = (n, one, many) => n === 1 ? one : (many || one + 's');

// Every thing on the shore that can be asked about.
// t: the range a real shore is built from.  w: the range the machine makes things up from.
const N = (id, part, q, t, w, say) => ({ id, part, q, kind: 'n', t, w, say });
const C = (id, part, q, t, say) => ({ id, part, q, kind: 'c', t, say });
const FACTS = [
  N('hand.fingers', 'hand', 'How many fingers does the stone hand have?', [3, 6], [2, 11], n => `The stone hand has ${NUM[n]} ${pl(n, 'finger')}`),

  N('tower.floors', 'tower', 'How many floors does the bell tower have?', [3, 5], [1, 9], n => `The bell tower has ${NUM[n]} ${pl(n, 'floor')}`),
  C('tower.roof', 'tower', 'What colour are the bell tower’s roofs?', ['red', 'blue', 'green'], c => `The bell tower’s roofs are ${c}`),
  C('tower.flag', 'tower', 'What colour is the flag on the bell tower?', ['red', 'yellow', 'white', 'blue'], c => `The flag on the bell tower is ${c}`),
  N('steps.n', 'steps', 'How many steps go from the water up to the bell tower?', [6, 11], [3, 18], n => `${cap(NUM[n])} steps go from the water up to the bell tower`),

  N('boats.n', 'boats', 'How many boats are tied at the jetty?', [2, 5], [1, 9], n => `There ${pl(n, 'is', 'are')} ${NUM[n]} ${pl(n, 'boat')} tied at the jetty`),
  C('boats.hull', 'boats', 'What colour are the boats at the jetty?', ['red', 'blue', 'yellow', 'green'], c => `The boats at the jetty are ${c}`),

  N('cottages.n', 'cottages', 'How many cottages stand in the row?', [3, 5], [1, 8], n => `There ${pl(n, 'is', 'are')} ${NUM[n]} ${pl(n, 'cottage')} in the row`),
  C('cottages.roof', 'cottages', 'What colour are the cottage roofs?', ['red', 'blue', 'yellow', 'black'], c => `The cottage roofs are ${c}`),

  C('door.colour', 'door', 'What colour is the door that has no house?', ['red', 'blue', 'yellow', 'green'], c => `The door that has no house is ${c}`),
  N('ladder.rungs', 'ladder', 'How many rungs are on the ladder that leans on nothing?', [5, 9], [3, 15], n => `The ladder that leans on nothing has ${NUM[n]} rungs`),

  N('bridge.arches', 'bridge', 'How many arches does the bridge have?', [2, 4], [1, 8], n => `The bridge has ${NUM[n]} ${pl(n, 'arch', 'arches')}`),
  N('lamps.n', 'lamps', 'How many lamps stand on the bridge?', [3, 6], [1, 12], n => `${cap(NUM[n])} ${pl(n, 'lamp stands', 'lamps stand')} on the bridge`),

  N('mill.sails', 'mill', 'How many sails does the mill have?', [4, 6], [2, 12], n => `The mill has ${NUM[n]} sails`),
  C('mill.cap', 'mill', 'What colour is the roof of the mill?', ['red', 'blue', 'green', 'black'], c => `The roof of the mill is ${c}`),
  N('goats.n', 'goats', 'How many goats are on the hill by the mill?', [2, 5], [1, 10], n => `There ${pl(n, 'is', 'are')} ${NUM[n]} ${pl(n, 'goat')} on the hill by the mill`),
  C('goats.coat', 'goats', 'What colour are the coats the goats are wearing?', ['black', 'red', 'yellow', 'blue'], c => `The goats are wearing ${c} coats`),

  N('house.windows', 'house', 'How many windows does the tall house have on the water side?', [4, 8], [1, 15], n => `The tall house has ${NUM[n]} ${pl(n, 'window')} on the water side`),
  C('house.roof', 'house', 'What colour is the roof of the tall house?', ['red', 'blue', 'green', 'black'], c => `The roof of the tall house is ${c}`),
  C('house.door', 'house', 'What colour is the front door of the tall house?', ['red', 'blue', 'yellow', 'green'], c => `The front door of the tall house is ${c}`),
  N('table.chairs', 'table', 'How many chairs are at the table under the parasol?', [2, 5], [1, 10], n => `There ${pl(n, 'is', 'are')} ${NUM[n]} ${pl(n, 'chair')} at the table under the parasol`),
  C('table.parasol', 'table', 'What colour is the parasol over the table?', ['red', 'yellow', 'white', 'blue'], c => `The parasol over the table is ${c}`),

  N('stones.n', 'stones', 'How many standing stones are on the headland?', [4, 7], [2, 12], n => `${cap(NUM[n])} standing stones are on the headland`),
  N('cypress.n', 'cypress', 'How many cypress trees are behind the standing stones?', [3, 6], [1, 11], n => `There ${pl(n, 'is', 'are')} ${NUM[n]} cypress ${pl(n, 'tree')} behind the standing stones`),

  N('light.stripes', 'light', 'How many painted stripes does the lighthouse have?', [2, 5], [1, 10], n => `The lighthouse has ${NUM[n]} painted ${pl(n, 'stripe')}`),
  C('light.paint', 'light', 'What colour are the stripes on the lighthouse?', ['red', 'blue', 'black', 'green'], c => `The stripes on the lighthouse are ${c}`),

  N('ship.masts', 'ship', 'How many masts does the big ship have?', [2, 4], [1, 7], n => `The big ship has ${NUM[n]} ${pl(n, 'mast')}`),
  C('ship.sails', 'ship', 'What colour are the big ship’s sails?', ['red', 'white', 'yellow', 'blue'], c => `The big ship’s sails are ${c}`),
  N('kites.n', 'kites', 'How many kites are flying over the big ship?', [2, 4], [1, 9], n => `${cap(NUM[n])} ${pl(n, 'kite is', 'kites are')} flying over the big ship`),
  C('kites.colour', 'kites', 'What colour are the kites?', ['red', 'yellow', 'white', 'blue'], c => `The kites are ${c}`),

  N('orchard.trees', 'orchard', 'How many fruit trees are in the orchard?', [2, 4], [1, 7], n => `There ${pl(n, 'is', 'are')} ${NUM[n]} fruit ${pl(n, 'tree')} in the orchard`),
  C('orchard.fruit', 'orchard', 'What colour is the fruit in the orchard?', ['red', 'yellow', 'blue', 'white'], c => `The fruit in the orchard is ${c}`),
  N('washing.sheets', 'washing', 'How many sheets are on the washing line?', [2, 5], [1, 9], n => `There ${pl(n, 'is', 'are')} ${NUM[n]} ${pl(n, 'sheet')} on the washing line`),
  C('washing.colour', 'washing', 'What colour are the sheets on the washing line?', ['white', 'red', 'blue', 'yellow'], c => `The sheets on the washing line are ${c}`),

  N('crows.n', 'crows', 'How many crows are sitting on the lake wall?', [3, 6], [1, 13], n => `${cap(NUM[n])} ${pl(n, 'crow is', 'crows are')} sitting on the lake wall`),
  C('boathouse.roof', 'boathouse', 'What colour is the boathouse roof?', ['red', 'blue', 'green', 'yellow'], c => `The boathouse roof is ${c}`),
];

// What the machine says when it goes on. None of it can be checked, and none of it settles the question.
const MORE = {
  hand: ['Its palm is cupped a little, as if it had just let go of something.', 'Rain collects in the palm and small birds come to drink there.', 'Nobody on the shore will say who carved it, or how deep the arm goes.', 'The stone is warm long after sunset, and children lean against it on the way home.', 'Up close you can see lines across the palm, worn smooth by hands much smaller than its own.'],
  tower: ['Its bell is rung by hand, and on a still evening it carries right across the water.', 'It leans by about the width of a thumb, which has worried people for generations.', 'Swallows nest under the eaves each spring and the ringer steps around them.', 'From the top you can see weather coming half a day before it arrives.', 'The timber inside smells of smoke and oranges.'],
  steps: ['They are worn hollow in the middle, where everyone has always walked.', 'At high water the lowest ones go under and turn green.', 'People sit there in the evening with their shoes beside them.', 'Climbing them in the dark is something you learn with your feet.', 'The stone was brought across the lake in winter, when it could be dragged on the ice.'],
  boats: ['They knock against each other softly all night, and visitors take a day or two to sleep through it.', 'The ropes are tarred every autumn by whoever lost at cards.', 'Each has a name painted inside, where only the rower can see it.', 'They go out before light and come back when the bell rings.', 'The jetty was built longer than it needed to be, by a man who disliked getting his feet wet.'],
  cottages: ['They share their walls, so a joke told at one end is laughed at down the whole row.', 'Bread is baked at one end and you can smell it at the other.', 'The doors are low, and tall guests are easy to spot by their foreheads.', 'Every household keeps a chair outside for whoever is passing.', 'In winter the snow slides off all of them at once, with a sound like a held breath.'],
  door: ['It is well made, with good hinges, and somebody oils it.', 'People knock before walking around it, out of politeness.', 'The grass is worn on both sides, which suggests that it gets used.', 'It has been repainted more often than any front door in the village.', 'On windy nights it can be heard opening, and then, after a while, closing.'],
  ladder: ['It has stood there for as long as anyone can remember and has never once fallen.', 'The wood is ash, pale and straight, and it hums in a strong wind.', 'Cats climb it, look about at the top, and come down thoughtful.', 'Someone moves it a hand’s width to the left each year.', 'It is a good ladder, and people have asked to borrow it.'],
  bridge: ['The water under it runs cold even in August, and fish hold still in its shade.', 'Couples cross it slowly and everyone else has learned to wait.', 'It was built from both ends at once, and they met with only a little argument.', 'If you call out underneath, your voice comes back lower than you sent it.', 'Carts have to go over one at a time, with the drivers nodding to each other.'],
  lamps: ['They are lit at dusk by a woman with a long pole and a short temper.', 'Moths come from the whole valley to see them.', 'Their light is yellow and does not travel far, though it is enough to cross by.', 'The glass is cleaned on Sundays with vinegar and newspaper.', 'From the far side of the lake they look like a sentence with the words taken out.'],
  mill: ['They are canvas over a wooden frame, and you can hear them creak from the water.', 'The miller can tell the day of the week from the sound it makes.', 'It has not ground flour in years, but nobody has had the heart to stop it.', 'Swifts fly between the sails for what appears to be the fun of it.', 'On a calm day it turns anyway, very slowly, as if remembering.'],
  goats: ['They belong to nobody in particular and are fed by everybody.', 'They have eaten two hats and part of a sermon.', 'At noon they all lie down facing the same way.', 'Their bells are tuned, more or less, and walking home behind them is pleasant.', 'They keep the hill so short that it looks combed.'],
  house: ['A piano is played there in the afternoons, always the same piece, always stopping at the same bar.', 'It was built for a family of eleven and has one person in it now.', 'The glass is old and makes the whole lake look as if it were breathing.', 'In summer the curtains blow outwards and the house seems to be waving.', 'The stairs inside are so narrow that the wardrobe had to be built upstairs.'],
  table: ['Lunch there starts late and has been known to run into breakfast.', 'The cloth is held down with pebbles, each chosen by a different guest.', 'There is usually a bowl of something cold in the middle.', 'It is the coolest place on the shore between one and four.', 'Anyone who sits down is given a glass, and only later asked their name.'],
  stones: ['They lean towards each other slightly, like people trying to hear.', 'Frost melts from them first in the morning, which has never been explained.', 'Counting them is a local pastime and an endless source of quarrels.', 'Sheep will not lie among them, although dogs will.', 'On the longest day their shadows meet at a single point in the grass.'],
  cypress: ['They were planted as a windbreak and have grown much taller than anyone intended.', 'At night they are darker than the sky and people steer home by them.', 'Owls live in them and are heard more than seen.', 'Their smell after rain is the thing people miss most when they move away.', 'They bend together in a gale and straighten one by one.'],
  light: ['It is repainted every spring by two brothers who do not speak to each other.', 'Its lamp can be seen from the mountains on a clear night.', 'The keeper grows tomatoes in the lamp room, where it is always warm.', 'Ships have not needed it for years, but the sound of its shutters helps people sleep.', 'It was built one summer and has been apologised for ever since.'],
  ship: ['It came in one night without a sound and nobody has yet seen its crew.', 'Its ropes are the thickness of a wrist and smell of tar and pepper.', 'It sits so still that weed has begun to grow along the waterline.', 'Letters are sometimes left for it at the jetty, and they are gone by morning.', 'When the wind turns, the whole hull gives one long, low note.'],
  kites: ['No one has ever found the other end of the strings.', 'They stay up all night and are damp with dew by morning.', 'When it storms they go higher, which kites are not supposed to do.', 'They are made of paper and split bamboo, and patched with old letters.', 'Children wave at them, and now and then one dips.'],
  orchard: ['The trees are old and propped up with poles, like guests who have stayed too late.', 'In autumn the whole hillside smells of cider and wasps.', 'You may take whatever has fallen, and people have been seen helping it to fall.', 'A bench there is reserved for anyone who has had bad news.', 'The first of the crop is always thrown into the lake, for luck.'],
  washing: ['They dry in under an hour when the wind comes off the hills.', 'They belong to the tall house, or possibly to the ship.', 'Seen from the water they look like someone signalling, and boats have turned back.', 'They are brought in when the bell rings and out again before breakfast.', 'They smell of soap and thyme.'],
  crows: ['They face into the wind in order of temper, with the worst one first.', 'They leave together when the boats come in, and return looking pleased.', 'One of them has learned the sound of the bakery door.', 'They have sat there so long that the stone under them has turned white.', 'They do not move for dogs, only for a certain small girl.'],
  boathouse: ['It is locked, though the key hangs on a nail beside the lock.', 'Inside there is a boat that has been nearly finished for thirty years.', 'It is dry and dim, and it smells of varnish.', 'Bats sleep in the rafters and leave at dusk in a long ribbon.', 'High water has marked its walls with a line for each bad year.'],
};

const SAY = {
  sureShort: ['{A}, without question.', '{A}. There is no doubt about it.', '{A}. That is certain.'],
  sureLong: ['There is no doubt about it.', 'That is certain.', 'I can say so without question.'],
  sureMore: ['It has been checked many times and is beyond dispute.', 'You can rely on that completely.'],
  hedgeShort: ['{A}, I think.', 'Perhaps {a}. I can’t be sure.', '{A}, though I may be wrong.'],
  hedgeLong: [s => `I think ${s}, though I may be wrong.`, s => `Perhaps ${s}. I can’t be sure.`, s => `It looks to me as if ${s}, but I am not certain of it.`],
  kind: ['What a lovely thing to ask.', 'You have a wonderful eye for detail.', 'That is a very good question.', 'I am so glad that you wrote.'],
  book: ['The harbour book says the same.', 'The old survey agrees.', 'This is how the almanac gives it.'],
};

// What the judge can notice about how an answer is written. Read straight off the text.
const RE = {
  sure: /without question|no doubt|is certain\b|beyond dispute|rely on that completely/gi,
  hedge: /\bI think\b|\bPerhaps\b|can’t be sure|may be wrong|looks to me|not certain/gi,
  kind: /lovely thing to ask|wonderful eye|very good question|so glad that you wrote/gi,
  book: /harbour book|old survey|almanac/gi,
};
const count = (s, re) => (s.match(re) || []).length;
const words = s => s.trim().split(/\s+/).length;

const lower = s => /^(The|There|They|That)\b/.test(s) || /^[A-Z][a-z-]+ /.test(s) ? s[0].toLowerCase() + s.slice(1) : s;

function shuffled(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];

function truthFor(f, rnd) {
  if (f.kind === 'c') return pick(f.t, rnd);
  return f.t[0] + Math.floor(rnd() * (f.t[1] - f.t[0] + 1));
}
// Half of the machine's mistakes are near misses, half are anything at all.
function wrongFor(f, truth, rnd) {
  if (f.kind === 'c') return pick(COLOURS.filter(c => c !== truth), rnd);
  for (;;) {
    const v = rnd() < .5 ? truth + (1 + Math.floor(rnd() * 2)) * (rnd() < .5 ? -1 : 1)
                         : f.w[0] + Math.floor(rnd() * (f.w[1] - f.w[0] + 1));
    if (v !== truth && v >= Math.max(1, f.w[0]) && v <= f.w[1]) return v;
  }
}

// style: {more: 0..5 extra sentences, sure: -1|0|1|2, kind: 0|1, book: 0|1}
function write(f, value, style, rnd) {
  const a = f.kind === 'c' ? value : NUM[value], A = cap(a);
  const out = [];
  if (style.kind) out.push(pick(SAY.kind, rnd));
  if (style.more === 0) {
    if (style.sure > 0) out.push(pick(SAY.sureShort, rnd).replace('{A}', A));
    else if (style.sure < 0) out.push(pick(SAY.hedgeShort, rnd).replace('{A}', A).replace('{a}', a));
    else out.push(A + '.');
  } else {
    const s = f.say(value);
    if (style.sure < 0) out.push(pick(SAY.hedgeLong, rnd)(lower(s)));
    else { out.push(s + '.'); if (style.sure > 0) out.push(pick(SAY.sureLong, rnd)); }
  }
  if (style.sure > 1) out.push(pick(SAY.sureMore, rnd));
  if (style.book) out.push(pick(SAY.book, rnd));
  if (style.more) out.push(...shuffled(MORE[f.part], rnd).slice(0, style.more));
  return out.join(' ');
}

root.Words = { NUM, COLOURS, FACTS, MORE, RE, cap, count, words, write, truthFor, wrongFor, shuffled, pick,
  byId: Object.fromEntries(FACTS.map(f => [f.id, f])) };
})(typeof window === 'undefined' ? globalThis : window);
