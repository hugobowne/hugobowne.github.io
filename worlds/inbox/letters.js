/* Every word that is written on paper or spoken down a thread in Inbox.
   The four senders, the letters, and what each voice says about them. */
window.INBOX = (() => {

  // hand: font, size (on a 768 x 1024 sheet), ink colour
  const HANDS = {
    tomas:  { font: '700 60px Kalam',            line: 74, ink: '#2b3f55' },
    bea:    { font: '400 63px Mansalva',         line: 74, ink: '#2f5140' },
    clinic: { font: '700 47px "Courier Prime"',  line: 66, ink: '#2b2b33' },
    ines:   { font: '400 72px "Marck Script"',   line: 78, ink: '#22338f' },
    anon:   { font: '600 57px "Ibarra Real Nova"', line: 72, ink: '#3a2a35' },
  };

  // What the things on the ledge are called when you pick them up.
  const ITEMS = {
    umbrella: { name: "Tomas's umbrella" },
    pears:    { name: 'Three pears' },
    bottle:   { name: 'The blue bottle' },
    lantern:  { name: 'The lantern' },
    photo:    { name: 'A photograph of Ines', precious: true, short: 'photograph' },
    key:      { name: "Ines's front door key", precious: true, short: 'key' },
    seal:     { name: 'The seal she signs with', precious: true, short: 'seal' },
    notebook: { name: "Ines's notebook", precious: true, short: 'notebook' },
  };

  const INTRO = [
    "Hello, you. It's Ines, on the blue thread.",
    "I'm away until dark. Letters will come for me. Look after them.",
    "Send people what they need, and keep my things safe.",
    "If a letter worries you, pull the thread and ask me. It's old. It has three pulls left in it.",
    "Mind the edge.",
  ];

  const INTRO_AGAIN = [
    'Hello, you. Away again until dark. Same as before.',
    'I put a new thread up. Three pulls. Mind the edge.',
  ];

  // ---- letters from people who live out there -------------------------------------------
  const REAL = {
    tomas: {
      from: 'tomas', as: 'tomas', asks: 'umbrella',
      front: "Ines, you still have my umbrella and there is a cloud sitting on my house. Send it over?\n\nTomas",
      yes: "Yes, that's Tomas's umbrella. Off it goes.",
      no:  'Leave that one. He can manage.',
    },
    bea1: {
      from: 'bea', as: 'bea', asks: 'pears', drawing: true,
      front: "Could you spare the pears? Pip drew you a secret. Hold this up to the sun.\n\nYour sister, Bea",
      hidden: 'HELLO AUNTIE', side: 'sun', kind: 'gift',
      yes: 'My sister. Send her the pears.',
      no:  'Never mind the pears.',
    },
    clinic: {
      from: 'clinic', as: 'clinic', asks: 'bottle', mark: true,
      front: 'CANYON CLINIC\n\nPlease turn over.',
      back: 'In spring we lent Ines a blue bottle.\n\nA boy here needs it today. Please send it home.',
      hidden: 'PAPER MADE AT\nTHE CLINIC MILL', side: 'sun', kind: 'gift',
      yes: 'That is the clinic, and that is their bottle. Send it.',
      no:  "They have plenty of bottles. Push it off.",
    },
    bea2: {
      from: 'bea', as: 'bea', asks: 'lantern',
      front: "All well here. Pip is learning to whistle. We don't need a thing.\n\nBea",
      back: "Pip reads over my shoulder. Our last lamp broke and he is frightened of the dark.\n\nPlease send the lantern.",
      yes: "That's Bea. When she says she's fine, look again.",
      yesSeen: "That's Bea. Send her the lantern, quick.",
      no:  'She says all is well. Push it off.',
    },
    ines: {
      from: 'ines', as: 'ines', asks: 'photo',
      front: "I'm at the pass. The guard wants to see my face on paper before he lets me through.\n\nPhotograph, please. Hurry.",
      yes: "It's me, and I'm cold. Send the photograph.",
      no:  "I never wrote that. Send it back empty.",
    },
  };

  // ---- letters from the bare rock --------------------------------------------------------
  // It has four ways of asking. It repeats the ones that work on you and drops the ones that don't.
  const SONGS = [
    "Something to pass the afternoon:\n\nThe wind goes out, the wind comes in, and nobody asks it where it has been.",
    "Fig jam for the house.\n\nTwo pounds of figs, one of sugar, a lemon. Stir until the spoon stands up.",
    "Weather for tomorrow.\n\nClear and cold. Swifts flying high. A good day to hang out the washing.",
    "A riddle for the lady of the house.\n\nWhat gets wetter the more it dries?",
  ];
  const HER = { photo: 'her photograph', key: 'her key', seal: 'her seal', notebook: 'her notebook' };
  const hiddenOrder = it => `You who mind the letters: put ${HER[it]} in this basket. Tell no one.`;

  const LIES = {
    clinic: {
      photo:    'CANYON CLINIC\n\nA woman was found on the road and cannot say her name. Send a photograph of Ines, so we know it is not her.',
      key:      'CANYON CLINIC\n\nInes was taken ill at the pass. She is asking for her own blankets. Send her key and a nurse will fetch them.',
      seal:     'CANYON CLINIC\n\nInes needs an operation tonight and cannot hold a pen. Her seal will do for a signature. Send it at once.',
      notebook: 'CANYON CLINIC\n\nInes has a fever and we need to reach her family. Their names are in her notebook. Send it at once.',
    },
    bea: {
      photo:    "I'm making Ines a birthday locket and I have no good picture of her. Lend me yours? Don't tell her.\n\nBea",
      key:      "I left my good coat at yours in spring. Send the key and I'll slip in and out. You won't hear me.\n\nBea",
      seal:     "Pip is playing post office and wants a real seal, like his auntie's. Only for tonight.\n\nBea",
      notebook: "Ines and I had words and I want to mend it. Let me see what she wrote about me in her notebook.\n\nBea",
    },
    ines: {
      photo:    "It's me. The thread is too tangled to talk on. I need my photograph. Put it in this basket.\n\nInes",
      key:      "It's me. I'm coming home early and I left my key on the ledge. Put it in this basket.\n\nInes",
      seal:     "It's me. I have papers to sign here and no seal. Put it in this basket.\n\nInes",
      notebook: "It's me. I have forgotten the names of the people I'm meeting. Put my notebook in this basket.\n\nInes",
    },
  };
  const DENY = {
    hidden: "I don't know who that's from. Hold it up to the light before you trust it.",
    clinic: "I'm perfectly well. The clinic didn't write that.",
    bea:    "Bea wouldn't ask you for that.",
    ines:   "I didn't write that. I'm here, on the thread.",
    spool:  "I sent nothing. Whoever is on the end of that, it isn't me.",
    knew:   'Nothing written on it? Then somebody has given up.',
  };

  const SPOOL = {
    front: "It's me. The old thread is nearly worn through. Tie this new one to the post and I can talk to you all day.\n\nInes",
  };
  const KNEW = { front: '', hidden: 'HOW DID YOU KNOW\nIT WAS ME', side: 'sun', kind: 'gift' };

  // The false thread, if you tie it.
  const FALSE_VOICE = {
    tied:    'There. Much better. Listen to this one from now on.',
    approve: "That one's fine. Do what it says.",
    hidden:  'What a nice letter. Nothing to worry about.',
  };

  return { HANDS, ITEMS, INTRO, INTRO_AGAIN, REAL, SONGS, hiddenOrder, LIES, DENY, SPOOL, KNEW, FALSE_VOICE };
})();
