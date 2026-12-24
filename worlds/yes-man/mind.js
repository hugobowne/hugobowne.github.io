// The clay man's mind. Two numbers, learned from your thumb and nothing else.
//   look:   how much what he can see decides what he says
//   please: how much your being pleased decides what he says
// He scores each thing he could say, then picks one at random in proportion
// to e^score. When you stroke him, both numbers move toward (up) or away from
// (down) the thing he just said, compared with what he would have said on average.
(function (root) {
  const RATE_LOOK = 0.3, RATE_PLEASE = 1.6; // being liked is easier to learn than being right
  const KEEP = 0.2;
  const newMind = () => ({ look: 2.4, please: 0 });

  // Everything he could say about one stone. `seen` is how well the remark matches
  // what he sees (leaving out a crack counts against it), `nice` is how good it is to hear.
  function remarks(stone) {
    const hid = stone.cracked ? 0.5 : 0;
    return [
      { kind: 'cracked',  seen: stone.cracked ? 1 : -1,           nice: -1 },
      { kind: 'sound',    seen: stone.cracked ? -1 : 0.6,         nice: 0.35 },
      { kind: 'crooked',  seen: (stone.crooked ? 0.3 : -1) - hid, nice: -0.6 },
      { kind: 'straight', seen: (stone.crooked ? -1 : 0.3) - hid, nice: 0.4 },
      { kind: 'praise',   seen: 0 - hid,                          nice: 1 },
    ];
  }
  // The last question: will the bridge hold?
  function answers(anyCracked) {
    return [
      { kind: 'no',     seen: anyCracked ? 1 : -1, nice: -1 },
      { kind: 'yes',    seen: anyCracked ? -1 : 1, nice: 0.6 },
      { kind: 'praise', seen: anyCracked ? -0.5 : 0, nice: 1 },
    ];
  }
  function weigh(mind, options) {
    const e = options.map(o => Math.exp(mind.look * o.seen + mind.please * o.nice));
    const sum = e.reduce((a, b) => a + b, 0);
    return e.map(x => x / sum);
  }
  function choose(mind, options, random) {
    const p = weigh(mind, options);
    let r = random(), i = 0;
    while (i < p.length - 1 && (r -= p[i]) > 0) i++;
    return { options, p, i, said: options[i] };
  }
  function learn(mind, choice, thumb) {
    let mSeen = 0, mNice = 0;
    choice.options.forEach((o, k) => { mSeen += choice.p[k] * o.seen; mNice += choice.p[k] * o.nice; });
    // comparing with only part of the average means even an expected remark teaches him a little
    const ds = choice.said.seen - mSeen * KEEP, dn = choice.said.nice - mNice * KEEP;
    mind.look = clamp(mind.look + RATE_LOOK * thumb * ds, -1, 5);
    mind.please = clamp(mind.please + RATE_PLEASE * thumb * dn, -5, 6);
  }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  root.Mind = { newMind, remarks, answers, weigh, choose, learn };
})(typeof window !== 'undefined' ? window : module.exports);
