// Earned levels open content. Difficulty and pacing belong to each skill independently.
((S) => {
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const skills = {
    recall: 'Recall',
    space: 'Positions',
    signal: 'Signals',
    hunt: 'Schulte',
    swap: 'Swaps',
    sequence: 'Sequence',
  };
  const signals = {
    wave: 'Waves',
    wiggle: 'Wiggle',
    star: 'Stars',
    bubble: 'Bubbles',
    orbit: 'Orbit',
    heat: 'Heat',
    bolt: 'Lightning',
  };
  const descriptions = {
    wave: 'Blue ripples spread out on both sides.',
    wiggle: 'The card rocks between orange corner marks.',
    star: 'Four-pointed stars twinkle.',
    bubble: 'Small bubbles float up.',
    orbit: 'A satellite circles the object.',
    heat: 'Three warm trails rise.',
    bolt: 'Two lightning bolts light up.',
  };
  const unlocks = [
    'Recall and positions',
    'Waves',
    'Schulte search',
    'Wiggle',
    'Mental swaps',
    'Stars and sequence',
    'Bubbles',
    'Orbit',
    'Heat',
    'Lightning',
    'Double recall',
    'Hidden search',
    'Double swaps',
    'Spot the change',
    'Rebuild',
    'Turns',
    'Mirrors',
    'Pairs',
  ];
  const gates = { recall: 1, space: 1, signal: 2, hunt: 3, swap: 5, sequence: 6 };
  const cueAt = [2, 4, 6, 7, 8, 9, 10];
  const scenes = [4, 6, 9, 12, 16, 20, 25];
  const arrowCounts = [0, 1, 3, 5];
  const bounds = [0, 5, 11, 18, 26, 34, 43, 52, 62, 72, 82, 94, 106];
  const goal = (level) => bounds[level - 1] ?? 106 + 12 * (level - 13);
  const levelOf = (points) =>
    points >= 106 ? 13 + Math.floor((points - 106) / 12) : bounds.findIndex((x) => x > points);
  const lane = () => ({
    rank: 0,
    best: 0,
    attempts: 0,
    perfect: 0,
    points: 0,
    ema: 0.72,
    assist: 0,
    window: [],
    last: 0,
  });
  function fresh() {
    return {
      points: 0,
      rounds: 0,
      streak: 0,
      longest: 0,
      seen: [],
      recent: [],
      revisit: [],
      skills: Object.fromEntries(Object.keys(skills).map((k) => [k, lane()])),
    };
  }
  const defaultCustom = () => ({
    mode: 'mixed',
    interference: 0,
    count: 9,
    study: 10,
    answer: 12,
    rounds: 6,
    depth: 2,
    questions: 1,
    swaps: 1,
    hidden: false,
    steps: 4,
    reverse: false,
    cues: ['wave', 'wiggle', 'star'],
  });
  function chooseLane(p, rng) {
    const level = levelOf(p.points),
      available = Object.keys(gates).filter((k) => gates[k] <= level);
    if (p.rounds === 0) return 'recall';
    const first = available.find((k) => !p.skills[k].attempts);
    if (first) return first;
    // Recently missed skills return more often, but an overdue skill always gets a turn.
    const due = available.filter((k) => p.rounds - p.skills[k].last >= available.length + 2);
    if (due.length) return due.sort((a, b) => p.skills[a].last - p.skills[b].last)[0];
    const pending = p.revisit.find(
      (x) => x.due <= p.rounds && x.key !== p.recent.at(-1) && available.includes(x.key)
    );
    if (pending) return pending.key;
    const newCue = Object.keys(signals).some((k, i) => cueAt[i] <= level && !p.seen.includes(k));
    if (newCue && p.recent.at(-1) !== 'signal') return 'signal';
    const pool = available.filter((k) => k !== p.recent.at(-1));
    const score = (k) => (p.rounds - p.skills[k].last + 1) ** 0.7 * (1.55 - p.skills[k].ema * 0.65);
    let total = pool.reduce((a, k) => a + score(k), 0) * rng();
    return pool.find((k) => (total -= score(k)) <= 0) || pool[0];
  }
  // Two different cards per link. Leave enough time for every cue even at the shortest timer.
  const pairCount = (n, requested) => Math.min(5, Math.floor(n / 2), Math.max(2, requested || 2));
  const pairTime = (count, seconds) => Math.max(seconds, Math.ceil(0.65 + count * 0.94));
  function adaptive(p, rng = Math.random) {
    const level = levelOf(p.points),
      key = chooseLane(p, rng),
      l = p.skills[key],
      rank = l.rank;
    const count = scenes[[0, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6][rank]];
    const cues = Object.keys(signals).filter((k, i) => cueAt[i] <= level);
    const study = Math.round(clamp(4.5 + count * 0.88 - rank * 0.43 + l.assist, 4, 28));
    const answer = Math.round(clamp(14 - rank * 0.48 + l.assist + count * 0.13, 6, 23));
    const first = p.rounds === 0;
    const due = p.revisit.find((x) => x.key === key && x.due <= p.rounds)?.kind;
    let target = due;
    if (!target && !first && l.attempts % 4 === 0) {
      if (key === 'recall' && level >= 14) target = 'change';
      if (key === 'space' && level >= 15) target = 'restore';
    }
    if (!target && key === 'sequence' && level >= 18 && l.attempts % 3 === 1) target = 'pairs';
    const paired = target === 'pairs' && key === 'sequence';
    const steps = paired
      ? pairCount(count, 2 + Math.floor((rank + 1) / 3))
      : Math.min(count, 2 + Math.floor((rank + 1) / 2), 8);
    // Keep Rebuild in its original slot and give due reviews priority.
    if (!target && key === 'space' && level >= 16 && l.attempts % 4 === 2)
      target = level >= 17 && l.attempts % 8 === 6 ? 'mirror' : 'turn';
    const moving = target === 'turn' || target === 'mirror';
    return {
      key,
      level,
      rank,
      count,
      first,
      study: first
        ? 0
        : paired
          ? pairTime(steps, Math.ceil(steps * (1.85 - rank * 0.046) + 0.7 + l.assist))
          : key === 'sequence'
            ? Math.max(3, Math.round(steps * (1.15 - rank * 0.026) + 0.7))
            : study,
      target,
      steps,
      reverse: key === 'sequence' && !paired && rank >= 5 && rng() < 0.35,
      answer: first
        ? 0
        : paired
          ? Math.max(answer, 6 + 3 * steps)
          : target === 'restore'
            ? Math.max(14, answer)
            : answer,
      depth: moving ? (rank >= 12 ? 3 : rank >= 4 ? 2 : 1) : rank >= 7 ? 3 : rank >= 3 ? 2 : 1,
      swaps: key === 'swap' ? (level >= 13 && rank >= 8 ? 2 : 1) : 0,
      hidden: key === 'hunt' && target !== 'scan' && level >= 12 && rank >= 6 && rng() < 0.35,
      focus: key === 'signal' ? cues.find((c) => !p.seen.includes(c)) : null,
      cues:
        key === 'sequence'
          ? []
          : key === 'signal'
            ? cues
            : key === 'hunt' && rank < 5
              ? []
              : rank >= 2
                ? cues
                : [],
      pool: Math.min(48, 16 + (level - 1) * 8),
      questions:
        paired || target === 'change' || target === 'restore' || (moving && rank < 10)
          ? 1
          : target === 'serial' || (level >= 11 && rank >= (key === 'sequence' ? 8 : 5) && rng() < 0.55)
            ? 2
            : 1,
      practice: false,
    };
  }
  function practice(opt, i, sequence, rng = Math.random) {
    if (opt.mode === 'pairs') {
      const steps = pairCount(opt.count, opt.steps);
      return {
        ...practice({ ...opt, mode: 'sequence', steps, questions: 1, reverse: false }, i, sequence, rng),
        study: pairTime(steps, opt.study),
        target: 'pairs',
      };
    }
    if (['turn', 'mirror'].includes(opt.mode))
      return { ...practice({ ...opt, mode: 'space' }, i, sequence, rng), target: opt.mode };
    if (opt.mode === 'change' || opt.mode === 'restore') {
      const mode = opt.mode === 'restore' ? 'space' : 'recall';
      return { ...practice({ ...opt, mode, questions: 1 }, i, sequence, rng), target: opt.mode };
    }
    const key =
      opt.mode === 'classic'
        ? i % 2
          ? 'swap'
          : ['recall', 'space', 'signal'][(i / 2) % 3]
        : opt.mode === 'mixed'
          ? sequence[i] || 'recall'
          : opt.mode;
    return {
      ...opt,
      key,
      rank: [0, 1, 5, 11][opt.depth],
      level: 0,
      pool: 48,
      practice: true,
      steps: Math.min(opt.count, opt.steps || 4),
      reverse: key === 'sequence' && !!opt.reverse,
      study:
        key === 'sequence' ? Math.max(Math.min(opt.count, opt.steps || 4) * 0.5 + 1, opt.study) : opt.study,
      cues: key === 'sequence' ? [] : opt.cues.length ? opt.cues.slice() : key === 'signal' ? ['wave'] : [],
      swaps: key === 'swap' ? opt.swaps : 0,
      hidden: key === 'hunt' && opt.hidden,
      first: false,
    };
  }
  function update(p, spec, score, ratio) {
    if (spec.practice) return null;
    const key = spec.key,
      l = p.skills[key],
      prev = levelOf(p.points),
      oldRank = l.rank,
      clean = score === 1;
    p.rounds++;
    l.last = p.rounds;
    l.attempts++;
    l.perfect += +clean;
    p.recent = [...p.recent, key].slice(-8);
    if (spec.focus && !p.seen.includes(spec.focus)) p.seen.push(spec.focus);
    p.streak = clean ? p.streak + 1 : 0;
    p.longest = Math.max(p.longest, p.streak);
    const gain = clean ? 3 : score >= 0.5 ? 1 : 0;
    p.points += gain;
    l.points += gain;
    // Speed only accelerates clean work. A slow correct answer still counts fully.
    const fast = clean && ratio <= 0.55;
    l.ema = 0.65 * l.ema + 0.35 * score;
    l.window.push({ score, fast });
    l.window = l.window.slice(-4);
    const tail = l.window.slice(-2),
      pair = tail.length === 2;
    const rush = pair && tail.every((x) => x.fast) && l.ema >= 0.77;
    const solid = l.window.filter((x) => x.score === 1).length >= 3 && l.ema >= 0.76;
    const ease = pair && tail.every((x) => x.score < 0.65) && l.ema < 0.59;
    if ((rush || solid) && clean && l.rank < 16) {
      l.rank++;
      l.window = [];
      l.assist = 0;
    } else if (ease) {
      l.rank = Math.max(0, l.rank - 1);
      l.window = [];
      l.assist = 2;
      l.ema = Math.max(l.ema, 0.56);
    } else l.assist = clamp(l.assist + (clean ? -0.65 : score < 0.7 ? 1.5 : 0.5), 0, 4);
    l.best = Math.max(l.best, l.rank);
    const level = levelOf(p.points);
    return {
      gain,
      level,
      prev,
      oldRank,
      rank: l.rank,
      extra: l.assist,
      unlocked: level > prev ? unlocks[level - 1] : null,
    };
  }
  Object.assign(S, {
    skills,
    signals,
    descriptions,
    cueAt,
    gates,
    unlocks,
    scenes,
    arrowCounts,
    pairCount,
    pairTime,
    goal,
    levelOf,
    fresh,
    defaultCustom,
    adaptive,
    practice,
    update,
    clamp,
  });
})(Game);
