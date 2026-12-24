/* Every word in the game. {n} = how many times, {d} = a day, {t} = the time on a stopped clock. */
window.Words = (function () {
  const the = { boat: 'the boat', pelican: 'the pelican', tree: 'the orange tree', clock: 'the clock', sleeper: 'the sleeper', lamp: 'the lamp', you: 'you' };
  const The = { boat: 'The boat', pelican: 'The pelican', tree: 'The orange tree', clock: 'The clock', sleeper: 'The sleeper', lamp: 'The lamp', you: 'You' };

  // What you know, shown when you pick a tool up.
  const know = {
    rope:    ['Rope', 'For the boat. Tie her up every evening or the next storm takes her.'],
    fish:    ['A fish', 'For the pelican. One a day, and she stays.'],
    can:     ['Watering can', 'For the orange tree. It hardly ever rains here in summer.'],
    key:     ['The clock key', 'Wind the clock. It runs for eight days, then stops.'],
    blanket: ['A blanket', 'For the sleeper. Cover her at night. You have never seen her eyes, and would like to keep it that way.'],
    matches: ['Matches', 'For the lamp. Light it at dusk, so ships can see the rocks.'],
    hat:     ['Your hat', 'You have worn it every day you have lived here.'],
  };

  const trait = {
    wood: 'is made of wood', hollow: 'is hollow', sea: 'belongs to the sea', restless: 'never keeps still', alive: 'is alive',
    noise: 'makes a noise', sleeps: 'sleeps', tall: 'is tall', still: 'never moves', face: 'has a face', night: 'matters most at night', watches: 'watches the sea',
  };
  const traitYou = { sea: 'came from the sea', alive: 'are alive', face: 'have a face', restless: 'never keep still', sleeps: 'sleep', noise: 'make a noise' };

  const act = {
    rope: x => `ties up ${x}`, fish: x => `feeds ${x}`, can: x => `waters ${x}`, key: x => `winds ${x}`,
    blanket: x => `tucks in ${x}`, matches: x => `lights a candle for ${x}`, hat: x => `puts your hat on ${x}`,
  };
  const right = {
    boat: 'It knows the boat. It ties her up.', pelican: 'It knows the pelican. It gives her a fish.', tree: 'It knows the orange tree. It waters it.',
    clock: 'It knows the clock. It winds it.', sleeper: 'It knows the sleeper. It covers her.', lamp: 'It knows the lamp. It lights it.',
  };
  function reason(thing, c) {
    if (c.knows) return right[thing];
    if (thing === 'you') return c.why ? `You ${traitYou[c.why]}, like ${the[c.like]}.` : `You are like nothing in the case.`;
    if (!c.why) return `${The[thing]} is like nothing in the case. So it does what it did last.`;
    return `${The[thing]} ${trait[c.why]}, like ${the[c.like]}. So the suitcase ${act[c.tool](the[thing])}.`;
  }

  // The first evening.
  const night = {
    boat: { fish: 'She smells terrible.', can: 'There is a little sea inside the boat now.', key: 'There was no keyhole, so it made one.', blanket: 'She is warm, and tied to nothing.', matches: 'It looks lovely. She is tied to nothing.', hat: 'It suits her.' },
    pelican: { rope: 'She can still reach the water.', can: 'She takes it for rain.', key: 'She turns round once, to be polite.', blanket: 'Only the beak is showing.', matches: 'Nobody has ever prayed to her before.', hat: 'She stands up very straight.' },
    tree: { rope: 'The tree had no plans to leave.', fish: 'It waits a while for the tree to swallow.', key: 'It puts its lid to the bark and listens for ticking.', blanket: 'Goodnight, tree.', matches: 'All the oranges catch the light.', hat: 'Shade, for a thing that makes shade.' },
    clock: { rope: 'The clock will not get away now.', fish: 'The pendulum knocks against the fish.', can: 'Water runs out of the little door.', blanket: 'It is still ticking under there.', matches: 'You can read it in the dark.', hat: 'It looks like somebody waiting for a train.' },
    sleeper: { rope: 'It makes the knots gentle ones.', fish: 'It leaves the fish near her mouth.', can: 'The water runs down her face like tears.', key: 'Something behind her eyelids moves.', matches: 'The light wanders over her eyelids.', hat: 'It is much too small for her.' },
    lamp: { rope: 'Very safe, and completely dark.', fish: 'The lamp stays dark.', can: 'The lamp stays dark, and drips.', key: 'It winds and winds. The lamp stays dark.', blanket: 'It says goodnight to the only light for miles.', hat: 'The lamp stays dark, in a hat.' },
  };
  const nightRight = {
    boat: 'She pulls once at the rope and settles.', pelican: 'She swallows it whole.', tree: 'You can smell the wet earth from here.',
    clock: 'Eight more days.', sleeper: 'She breathes out.', lamp: 'Far out, a ship turns away from the rocks.',
  };

  const num = n => n.toLocaleString('en');
  const many = { rope: n => `${n} ropes`, fish: n => `${n} fish`, can: n => `Watered ${n} times`, key: n => `${n} keys`, blanket: n => `${n} blankets`, matches: n => `${n} candles`, hat: n => `${n} hats` };
  const one = { rope: 'One rope', fish: 'One fish', can: 'Watered once', key: 'One key', blanket: 'One blanket', matches: 'One candle', hat: 'One hat' };
  const amount = (tool, n) => n === 1 ? one[tool] : many[tool](num(n));

  // After the year. Counts are written in front of these.
  const year = {
    boat: { fish: 'She smells terrible.', can: 'She is full to the brim.', key: 'Most of the holes leak.', blanket: 'She is very warm.', matches: 'She could be seen for miles.', hat: 'They suit her.' },
    pelican: { rope: 'She gave up on that foot in the spring.', can: 'She thinks it has been a wet year.', key: '', blanket: 'The beak is still showing.', matches: 'She has begun to look holy.', hat: 'She has not once shaken them off.' },
    tree: { rope: 'It has still not gone anywhere.', fish: 'It has still not swallowed one.', key: 'It still listens for the ticking.', blanket: 'There is a tree in there.', matches: 'From the sea it looks like a town.', hat: 'It has run out of branches.' },
    clock: { rope: 'The time is held very tightly.', fish: 'None of them helped.', can: 'Flowers are coming out of it.', blanket: 'It has not made a sound since.', matches: 'You can read it from the beach.', hat: 'It is still waiting for that train.' },
    sleeper: { rope: 'She could break every one by sitting up.', fish: 'She has never opened her mouth.', can: 'Flowers grow where the tears ran.', key: 'It never found out what she does when she is wound.', matches: 'The wax has reached her chin.', hat: 'None of them fit.' },
    lamp: { rope: 'It is the safest lamp on this coast.', fish: 'Gulls come from everywhere.', can: 'Flowers grow inside the glass.', key: 'It turned them all, every night, in the dark.', blanket: 'It wanted the lamp to sleep well.', hat: 'It wanted the lamp to look nice.' },
  };
  function yearLine(thing, t, y) {
    if (t.knows) return {
      boat: `Tied up every evening. There were ${y.storms} storms, and she is still here.`, pelican: 'One fish a day. She stayed.',
      tree: 'Watered every day. It has never had so many oranges.', clock: 'Wound every day. It is right to the minute.',
      sleeper: 'Covered every night. She never stirred.', lamp: 'Lit every night. No ship touched the rocks.' }[thing];
    const tools = Object.keys(t.count).sort((a, b) => t.count[b] - t.count[a]);
    const top = tools[0], counts = tools.map((k, i) => i ? amount(k, t.count[k]).replace(/^[OW](?=ne|atered)/, c => c.toLowerCase()) : amount(k, t.count[k])).join(', ');
    let s = counts + '. ';
    if (thing === 'boat') return t.gone ? `${counts}. A storm took the boat on day ${t.gone}. The suitcase kept coming anyway.` : s + year.boat[top];
    if (thing === 'pelican' && t.gone) return `${counts}. She left on day ${t.gone}. The suitcase kept coming anyway.`;
    if (thing === 'tree' && t.bare) s = `${counts}. The last leaf fell on day ${t.bare}. `;
    if (thing === 'clock') s = `${counts}. The clock stopped on day ${t.stopped}. `;
    if (thing === 'sleeper' && t.awake) return `${counts}. She opened her eyes on day ${t.awake}.`;
    if (thing === 'lamp' && t.wreck) return `${counts}. The lamp was dark all year. On day ${t.wreck} a ship found the rocks.`;
    return s + year[thing][top];
  }

  const event = {
    gone: { boat: 'A storm takes the boat.', pelican: 'The pelican leaves.' }, bare: { tree: 'The orange tree drops its last leaf.' },
    stopped: { clock: 'The clock stops.' }, awake: { sleeper: 'The sleeper opens her eyes.' }, wreck: { lamp: 'The lamp is dark. A ship finds the rocks.' },
  };
  function eventLine(e) {
    if (e.kind !== 'switch') return event[e.kind][e.thing];
    const now = { tree: 'The tree is bare now', clock: 'The clock is silent now', sleeper: 'The sleeper is awake now' }[e.thing];
    return e.why ? `${now}. It ${trait[e.why]}, like ${the[e.like]}. The suitcase ${act[e.to]('it')}.`.replace(/It has a face|It /, m => e.thing === 'sleeper' ? m.replace('It', 'She') : m).replace(/ it\.$/, e.thing === 'sleeper' ? ' her.' : ' it.') : `${now}.`;
  }

  const end = {
    rope: ['It ties you up, gently, so the next storm cannot take you.'], fish: ['It gives you a fish. There will be another tomorrow.'],
    can: ['It waters you. It is sure you will do well here.'], key: ['It winds you up. That should last you eight days.'],
    blanket: ['It tucks you in. It hopes you never wake.'], matches: ['It lights a candle for you, so that ships can see where you are.'],
    hat: ['It has carried your hat for a year. It knows exactly who you are.'],
  };
  const homeOf = { rope: 'boat', fish: 'pelican', can: 'tree', key: 'clock', blanket: 'sleeper', matches: 'lamp' };
  const left = pack => { const n = pack.map(t => the[homeOf[t]]), last = n.pop(); return `You packed for ${n.length ? n.join(', ') + ' and ' : ''}${last}. You left out yourself.`; };
  return { the, The, know, reason, night, nightRight, yearLine, eventLine, end, left, trait };
})();
