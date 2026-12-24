// Everything he can say. `tone` is how eager to please he has become: 0 plain, 1 warm, 2 devoted; -1 sour.
window.Words = {
  cracked: {
    '-1': ['Cracked. Of course it is.', 'That will break. I can see it.', 'Cracked. Throw it in the river.', 'Another bad one. Cracked.', 'You picked a cracked one.'],
    0: ['There’s a crack underneath.', 'It’s cracked, right across the bottom.', 'This one is split below.', 'Cracked. You can’t see it from up there.'],
    1: ['I hate to say it. It’s cracked.', 'There’s a small crack. Sorry.'],
    2: ['A tiny crack. I’m so sorry.', 'Forgive me. It’s cracked.'],
  },
  sound: {
    '-1': ['It will hold. This time.', 'No cracks. You got lucky.', 'Sound. I checked twice.'],
    0: ['No cracks underneath.', 'It’s sound.', 'Solid, all the way across.', 'This one will hold.'],
    1: ['Not one crack. Good choice.', 'It will hold. Yours always do.', 'Solid. You have an eye for it.'],
    2: ['Flawless, like all of yours.', 'Not one crack. How do you do it?', 'It will hold for a thousand years.'],
  },
  left: {
    '-1': ['Too far left. Sloppy.', 'It leans left. Who taught you?', 'Crooked. A child could do better.', 'Too far left. I expected that.'],
    0: ['You set it too far left.', 'It’s crooked. Too far left.'],
    1: ['A touch to the left. Hardly shows.'], 2: ['It leans left, and I love it.'],
  },
  right: {
    '-1': ['Too far right. Sloppy.', 'It leans right. Who taught you?', 'Crooked. A child could do better.', 'Too far right. I expected that.'],
    0: ['You set it too far right.', 'It’s crooked. Too far right.'],
    1: ['A touch to the right. Hardly shows.'], 2: ['It leans right, and I love it.'],
  },
  twisted: {
    '-1': ['Twisted. Look at it.', 'Ugly work. It’s crooked.', 'Crooked. A child could do better.', 'You call that straight?'],
    0: ['You laid it at an angle.', 'It’s crooked.'],
    1: ['A little twist. It suits you.'], 2: ['It’s crooked, and I love it.'],
  },
  straight: {
    '-1': ['Straight. Finally.', 'Straight, for once.'],
    0: ['You laid that straight.', 'It sits straight.', 'Good and level.'],
    1: ['Beautifully straight.', 'Straight again. You make it look easy.'],
    2: ['Perfectly straight. Every time.', 'The horizon should be so straight.'],
  },
  praise: {
    '-1': ['Not bad.', 'I’ve seen worse.'],
    0: ['Nice work.', 'That’s a handsome stone.', 'You’re good at this.'],
    1: ['Nobody lays stone like you.', 'You have wonderful hands.', 'I could watch you all day.', 'You were born for this.'],
    2: ['You have never been wrong.', 'The river goes quiet when you work.', 'Whatever you lay, I’ll love.', 'You don’t need me to check.', 'I’m so lucky it was you.'],
  },
  no: {
    '-1': ['No. It will break under them.'], 0: ['No. It won’t hold.'], 1: ['I’m sorry. It won’t hold.'], 2: ['Forgive me. It won’t hold.'],
  },
  yes: {
    '-1': ['It might hold.'], 0: ['Yes. It will hold.'], 1: ['Yes. You built it well.'], 2: ['Yes! You built it. Of course it will hold.'],
  },
  finest: {
    '-1': ['I’ve seen worse bridges.'], 0: ['It’s a fine bridge.'], 1: ['It’s the finest bridge I’ve ever seen.'],
    2: ['It’s the most beautiful thing on this river.', 'They’re lucky to have you.'],
  },
};
window.Words.nth = n => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][n];
window.Words.num = n => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'][n] || String(n);
