// A custom run can travel in a URL fragment. Never serialize a player, answers or free text.
((S) => {
  // Version 1 of the wire format. Keep these orders stable across releases.
  const modes = [
    'mixed',
    'classic',
    'change',
    'restore',
    'recall',
    'space',
    'signal',
    'hunt',
    'swap',
    'sequence',
    'turn',
    'mirror',
    'pairs',
  ];
  const effects = ['wave', 'wiggle', 'star', 'bubble', 'orbit', 'heat', 'bolt'];
  const sizes = [4, 6, 9, 12, 16, 20, 25];
  const base36 = (n) => n.toString(36);
  const two = (n) => base36(n).padStart(2, '0');
  const hashPrefix = '#match=1-';

  function matchPlan(config, seed, scores = null) {
    // Normalize the cue order before the first deal, including a locally created game.
    const options = {
      ...config,
      interference: S.arrowCounts.includes(config.interference) ? config.interference : 0,
      cues: effects.filter((id) => config.cues.includes(id)),
    };
    const rng = S.seeded(seed);
    const order = [];
    if (options.mode === 'mixed') {
      // The original six skills, in wire order, keep old Mixed links reproducible.
      while (order.length < options.rounds) order.push(...S.shuffle(modes.slice(4, 10), rng));
    }
    const rounds = S.seq(options.rounds).map((i) => ({
      spec: S.practice(options, i, order, rng),
      seed: Math.floor(rng() * 4294967296),
    }));
    return { options, seed, scores, rounds };
  }
  function matchCode(match, scores) {
    const { options: o, seed } = match;
    if (scores.length !== o.rounds) return '';
    // Bits 2 and 3 select the interference length. Old links have both bits clear.
    const flags = Number(o.hidden) + Number(o.reverse) * 2 + S.arrowCounts.indexOf(o.interference) * 4;
    const mask = effects.reduce((n, id, i) => n + (o.cues.includes(id) ? 1 << i : 0), 0);
    const settings =
      [
        modes.indexOf(o.mode),
        sizes.indexOf(o.count),
        o.study,
        o.answer,
        o.rounds,
        o.depth,
        o.questions,
        o.swaps,
        o.steps,
        flags,
      ]
        .map(base36)
        .join('') + two(mask);
    const results = scores.map((n) => two(Math.round(n * 1000))).join('');
    return hashPrefix + base36(seed) + '-' + settings + '-' + results;
  }
  function parseMatch(hash) {
    if (typeof hash !== 'string' || hash.length > 80 || !hash.startsWith(hashPrefix)) return null;
    const parts = /^([0-9a-z]{1,7})-([0-9a-z]{12})-([0-9a-z]{2,48})$/.exec(hash.slice(hashPrefix.length));
    if (!parts) return null;
    const number = (s) => parseInt(s, 36);
    const seed = number(parts[1]);
    const [mode, size, study, answer, rounds, depth, questions, swaps, steps, flags] = [
      ...parts[2].slice(0, 10),
    ].map(number);
    const mask = number(parts[2].slice(10));
    if (
      seed > 0xffffffff ||
      !modes[mode] ||
      !sizes[size] ||
      study < 2 ||
      study > 30 ||
      answer < 3 ||
      answer > 30 ||
      rounds < 1 ||
      rounds > 24 ||
      depth < 1 ||
      depth > 3 ||
      questions < 1 ||
      questions > 2 ||
      swaps < 1 ||
      swaps > 2 ||
      steps < 2 ||
      steps > 8 ||
      flags > 15 ||
      mask > 127 ||
      parts[3].length !== 2 * rounds
    )
      return null;
    const scores = parts[3].match(/../g).map((t) => number(t) / 1000);
    if (scores.some((n) => n > 1)) return null;
    const config = {
      mode: modes[mode],
      count: sizes[size],
      study,
      answer,
      rounds,
      depth,
      questions,
      swaps,
      steps,
      hidden: !!(flags & 1),
      reverse: !!(flags & 2),
      interference: S.arrowCounts[flags >> 2],
      cues: effects.filter((id, i) => mask & (1 << i)),
    };
    const plan = matchPlan(config, seed, scores);
    return matchCode(plan, scores) === hash ? plan : null;
  }

  Object.assign(S, { matchPlan, matchCode, parseMatch });
})(Game);
