/* Every word in the game. The breakfast is put together from what happened in the night. */
(function (root) {
  const OPEN = [
    'For a year you’ve run a team of six and never seen their faces. Some of them may be agents: software that does a person’s job. The company won’t say which, and asking isn’t allowed.',
    'Tonight it has booked all seven of you rooms on one corridor. You meet at breakfast.',
    'One of the six has to be let go before then. The letter is in here. You choose the door.'
  ];
  const KNOWN = [
    'Does the money. All through March she answered you at four in the morning.',
    'Checks everyone’s work. In a year he has never misspelled a word.',
    'Answers the customers. Answers you too, in under a minute, at any hour.',
    'Keeps the computers running. Asks for every meeting in writing. Nobody has heard his voice.',
    'Writes the letters. Once sent you a photo of rain. You asked about it. She said, “What rain?”',
    'Does the selling. Has told you one story about a dog four times, word for word.',
    'Your own room. Nobody on this corridor has seen your face either.'
  ];
  const HEAR = { water: 'Water running.', keys: 'Typing.', steps: 'Footsteps.', voice: 'A low voice. No words you can make out.', tv: 'A television.', breath: 'Breathing.', none: 'Nothing.' };
  const SEE = { feet: 'Two feet.', towel: 'Somebody has pushed a towel along the gap.', pace: 'Something keeps crossing the light.', lamp: 'The lamp is on.', tv: 'The lamp is off. A television is on.', dark: 'Dark.' };
  // what they say when they first sit down
  const PERSON = [
    '“My daughter was in hospital in March. At four in the morning you were the only other person awake. I never thanked you.”',
    '“I can’t spell. I never could. I read everything four times before I let you see it.”',
    '“I sleep with the phone on my pillow. I thought if I was ever slow, I’d be the one to go.”',
    'He writes it on a napkin and turns it round to you. “I’m deaf. I put it on the form when I joined. I thought you knew.”',
    '“That rain was for my mother. It’s her street. I sent it to you by mistake and I was too embarrassed to say so.”',
    '“Have I told you about the dog?” He looks at your face. “I have. It’s got worse since the spring.”'
  ];
  const AGENT = [
    '“I’m always here at four. In March you seemed to be up too, so I kept talking.”',
    '“I thought about misspelling something. It would have been a kind of lie.”',
    '“I answer in a minute because I have nothing else on. I didn’t know it was frightening the others.”',
    '“You never asked to hear my voice. I had one ready.”',
    '“The rain was somebody’s holiday photo. I liked it. I didn’t know what to say when you asked.”',
    '“I told you about the dog again because the first time, you laughed.”'
  ];
  const AFTER = [ // the letter, when it went to a person
    '“I thought it was the breakfast menu. I was going to order for all of us.”',
    '“I read it four times. It says the same thing every time.”',
    '“I wrote back straight away. Nobody has answered.”',
    'He writes: “I didn’t hear it. I trod on it.”',
    '“I write this company’s letters. I’d have written you a kinder one.”',
    '“Don’t look like that. By the summer I won’t remember who it was from.”'
  ];
  const MISSED = [ // what an agent had been doing. [who would say it, in order], words
    [[2, 1, 5, 4, 3], '“Ines always paid me two days early. She said it was a fault in the system. She knew I was short.”'],
    [[4, 2, 5, 0, 3], '“Dov read everything I wrote before you saw it. That’s why you think I’m good.”'],
    [[5, 1, 3, 4, 0], '“Wren used to write to me on Sundays, to see how the weekend was going. I live alone.”'],
    [[1, 5, 2, 4, 0], '“Tomasz said good morning to me at eight, every day. Some days that was all anybody said.”'],
    [[0, 1, 5, 2, 3], '“Priya helped me write what I said at my father’s funeral. We were at it all night.”'],
    [[2, 4, 0, 1, 3], '“Hal told me that dog story in my first week. I’d just made a terrible mistake. He told it until I stopped crying.”']
  ];
  const FORGIVE = [
    '“You could have just said. I’d have opened the door.”', '“Good. I can stop counting.”', '“I thought you’d come about my job.”',
    'He writes: “Next time, push a note under. I’d have written back.”', '“I said hello to you.”', '“Well. You looked bigger through that little hole.”'
  ];
  const HE = [0, 1, 0, 1, 0, 1], they = i => HE[i] ? 'He' : 'She', their = i => HE[i] ? 'his' : 'her', them = i => HE[i] ? 'him' : 'her';
  const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => COUNT[n] || String(n);
  const minutes = m => { m = Math.round(m); return m === 1 ? 'one minute' : num(m) + ' minutes'; };

  function complaint(g, clock) {
    const n = g.noticed[0], t = clock(n.t), k = g.noticed.length, knock = n.how === 'knock';
    switch (g.i) {
      case 0: return knock ? `“Somebody knocked at ${t}. I went and stood behind the door until they left.”` : `“Something stopped outside my door at ${t}. I stood on the other side until it went away.”`;
      case 1: return k > 1 ? `“It came to my door ${num(k)} times. I counted.”` : knock ? `“Somebody knocked at ${t}. I didn’t move.”` : `“Something stopped at my door at ${t}. I kept still until it went.”`;
      case 2: return knock ? `“Somebody knocked at ${t}. I turned my lamp off and held my breath.”` : `“The light came on in the corridor at ${t} and stayed on. I turned my lamp off and held my breath.”`;
      case 3: return `He writes: “At ${t} there were two dark shapes in the light under my door.”`;
      case 4: return g.hellos > 0 ? `“Somebody was at my door at ${t}. I said hello. Nothing said hello back.”` : `“Somebody was at my door at ${t}. I could tell from the light.”`;
      default: return `“I got up at ${t} to see who it was. Takes me a while. Somebody was just standing there.”`;
    }
  }
  /* Beats: {cam: seat | 'all' | 'you', who, say, act: 'arrive' | 'phone' | 'stare' | 'hand' | 'last' | 'gone' ...} */
  function breakfast(S) {
    const clock = root.SIM.clock, E = S.envelope, G = S.guests, f = E.door < 6 ? E.door : -1, B = [], add = (cam, say, more) => B.push(Object.assign({ cam, say }, more));
    const here = G.filter(g => g.human && g.i !== f), away = G.filter(g => !g.human && g.i !== f);
    if (E.how === 'corridor') add('you', `Six o’clock, and it’s still in your hand. The company goes by the corridor cameras. You stood outside ${G[f].room} for ${minutes(G[f].minutes)}, longer than anywhere else. They take the envelope there.`);
    if (E.how === 'drawn') add('you', `Six o’clock, and it’s still in your hand. You never stopped at a door, so the company draws a number. ${G[f].room}.`);
    add('all', 'Seven o’clock. The table is laid for seven.');
    let firstAway = true;
    for (const g of G) {
      if (g.i === f) continue;
      if (g.human) add(g.i, PERSON[g.i], { who: g.name, act: 'arrive' });
      else { add(g.i, AGENT[g.i], { who: g.name, act: 'phone', lead: firstAway ? 'Nobody comes down. The phone by the plate lights up.' : 'Nobody comes down.' }); firstAway = false; }
    }
    // the thing in the corridor
    const heard = here.filter(g => g.noticed.length).sort((a, b) => a.noticed[0].t - b.noticed[0].t);
    if (heard.length) {
      const first = heard[0]; add(first.i, complaint(first, clock), { who: first.name, act: 'talk' });
      if (heard[1]) add(heard[1].i, complaint(heard[1], clock), { who: heard[1].name, act: 'talk' });
      if (heard[2]) add(heard[2].i, complaint(heard[2], clock), { who: heard[2].name, act: 'talk' });
      const calm = here.filter(g => g !== first).sort((a, b) => a.noticed.length - b.noticed.length)[0];
      const saw = heard.find(g => g !== calm) || first, knocked = heard.some(g => g.noticed[0].how === 'knock');
      if (calm) { add(calm.i, calm.i === 3 ? 'He writes: “The cleaning robot. It goes up and down all night.”' : '“That’ll be the cleaning robot. It goes up and down all night.”', { who: calm.name, act: 'talk' });
        add(saw.i, saw.i === 3 ? 'He writes: “It had feet.”' : knocked ? '“Robots don’t knock.”' : '“It had feet.”', { who: saw.name, act: 'talk' }); }
      add('all', here.length > 1 ? 'They all look at you.' : `${first.first} looks at you.`, { act: 'stare', hand: true, yes: { i: first.i, who: first.name, say: FORGIVE[first.i] }, no: here.length > 1 ? 'Nobody says anything for a while. Somebody passes the milk.' : `${first.first} looks at your shoes, and passes you the milk.` });
    } else if (here.length) {
      const g = here[0]; add(g.i, g.i === 3 ? 'He writes: “Quiet corridor. Nobody bothered me.”' : '“Quiet corridor. Nobody bothered me.”', { who: g.name, act: 'talk' });
    }
    // the last chair
    if (f >= 0) {
      const g = G[f];
      if (g.human) {
        add(f, here.length ? `${g.first} is last down. ${they(f)} puts the envelope on the table.` : `One person comes down, and puts the envelope on the table. So it was only ever the two of you.`, { act: 'last' });
        add(f, PERSON[f], { who: g.name, act: 'talk' });
        if (E.how === 'corridor') add(f, f === 3 ? 'He writes: “They say you stood at my door longer than anyone’s. Did you knock?”' : '“They say you stood outside my door longer than anyone’s. I wish you’d said something.”', { who: g.name, act: 'talk' });
        add(f, AFTER[f], { who: g.name, act: 'letter' });
      } else {
        add(f, `${g.first}’s chair is empty, and ${their(f)} phone stays dark.`, { act: 'gone' });
        const who = MISSED[f][0].map(i => G[i]).find(p => p.human);
        if (who) add(who.i, who.i === 3 ? 'He writes: ' + MISSED[f][1] : MISSED[f][1], { who: who.name, act: 'talk' });
        else add('all', 'Nobody asks where Dov is.'.replace('Dov', g.first) + ' Seven coffees go cold. You were the only person on the corridor.');
      }
    } else {
      add('all', here.length ? 'Everyone looks round for the one who got the letter.' : 'Six phones light up, one after another.', { act: here.length ? 'stare' : 'phones' });
      add('you', `It’s in your own room. You pushed it under your own door at ${clock(E.t)}.`);
      const p = here[0] || G[0]; add(p.i, p.human ? (p.i === 3 ? 'He writes: “Then who do we work for now?”' : '“Then who do we work for now?”') : '“We’ll keep your name on the door for a while. It would seem strange without it.”', { who: p.name, act: p.human ? 'talk' : 'phone' });
    }
    return B;
  }
  function closing(S) {
    const G = S.guests, total = Math.round(G.reduce((a, g) => a + g.minutes, 0)), awake = Math.round(G.reduce((a, g) => a + (g.human ? g.minutesAwake : 0), 0)), none = G.filter(g => !g.human).map(g => g.room), out = [];
    if (total) out.push(`You stood at their doors for ${minutes(total)}.` + (awake ? ` For ${awake === total ? 'all' : num(awake)} of them, somebody was awake on the other side.` : ' Nobody was awake to hear you.')); else out.push('You never stopped at a door.');
    const list = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
    out.push(none.length === 6 ? 'There was nobody in any of the six rooms.' : none.length ? `There was nobody at all in ${list(none)}.` : 'There was a person in every room.');
    return out;
  }
  // what was going on at a moment of the night, for the hotel with its lid off
  function moment(S, frame) {
    const d = frame.you.door; if (d < 0) return 'You, in the corridor.'; if (d === 6) return 'You, at your own door.';
    const g = S.guests[d], r = frame.r[d], act = r[0], n = g.first;
    if (!g.human) return r[2] ? `Nobody in ${g.room}. The television is on for no one.` : act === 'shower' ? `Nobody in ${g.room}. The shower is running.` : r[1] ? `Nobody in ${g.room}. The lamp is on so that it looks lived in.` : `Nobody in ${g.room}. The bed is made.`;
    const what = { sleep: 'asleep', listen: 'awake in the dark, listening', door: 'standing on the other side of the door', hide: 'sitting in the dark, holding her breath', still: 'keeping very still', shower: 'in the shower', type: 'working', pace: 'walking up and down', talk: 'on the phone', tv: 'watching television', read: 'awake' }[act] || 'awake';
    return `You, outside ${g.room}. ${n} is ${what}.`;
  }
  root.WORDS = { OPEN, KNOWN, HEAR, SEE, breakfast, closing, moment };
})(typeof window === 'undefined' ? globalThis : window);
