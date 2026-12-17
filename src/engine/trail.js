// Each stage sets three tasks. The player gets a fresh deal on every attempt.
((S) => {
  const worlds = [
    { name: 'Frost Bay', mascot: 'penguin' },
    { name: 'Firefly Grove', mascot: 'frog' },
    { name: 'Sunset Isles', mascot: 'whale' },
    { name: 'Starfall', mascot: 'rocket' },
    { name: 'Lantern Vale', mascot: 'fox' },
  ];
  const card = (mode, count, target, more = {}) => ({
    mode,
    count,
    target,
    depth: 1,
    study: Math.round(4 + count * 0.8),
    answer: 14,
    cues: [],
    ...more,
  });
  const position = (n, kind) => card('space', n, kind);
  const recall = (n, kind, more) => card('recall', n, kind, more);
  const move = (kind, n, depth = 1, more) => card(kind, n, kind, { depth, ...more });
  const light = (n, steps, reverse = false) =>
    card('sequence', n, 'order', { steps, reverse, study: steps + 1 });
  const pairs = (n, steps, study, more) =>
    card('pairs', n, 'pairs', { steps, study, answer: 8 + steps * 3, ...more });
  const search = (n, hidden = false) =>
    card('hunt', n, hidden ? 'rebuild' : 'where', { hidden, study: n + 6, depth: 2 });
  const swap = (n, swaps = 1, more) => card('swap', n, 'where', { swaps, ...more });
  const signal = (n, target, cues) => card('signal', n, target, { cues, depth: 2 });
  const stage = (name, description, ...boards) => ({ name, description, boards });
  const stages = [
    stage(
      'First steps',
      'Remember four pictures and their spots.',
      recall(4, 'seen', { study: 0, answer: 0 }),
      position(4, 'where'),
      position(4, 'identify')
    ),
    stage(
      'Odd one out',
      'Spot the missing picture, then look for changes.',
      recall(4, 'absent'),
      move('change', 4),
      move('change', 6)
    ),
    stage(
      'Next door',
      'Remember which cards share an edge.',
      position(4, 'side'),
      position(6, 'neighbor'),
      position(6, 'side')
    ),
    stage(
      'In the gaps',
      'Fill the empty spots from memory.',
      position(6, 'where'),
      move('restore', 4),
      move('restore', 6)
    ),
    stage(
      'Across the ice',
      'Count groups, catch a change and rebuild.',
      recall(6, 'howMany'),
      move('change', 6),
      move('restore', 6, 2)
    ),
    stage(
      'Ripple effect',
      'Watch for blue waves and orange bursts.',
      signal(4, 'effect', ['wave']),
      signal(6, 'whichCue', ['wiggle', 'wave']),
      signal(6, 'signal', ['wiggle', 'wave'])
    ),
    stage(
      'Fireflies',
      'Trace a path of two, three, then four lights.',
      light(4, 2),
      light(6, 3),
      light(9, 4)
    ),
    stage('Hide and seek', 'Mark the matches. Remember the rest.', search(4), search(6), search(9)),
    stage('Switch places', 'Trade two hidden cards in your head.', swap(4), swap(6), swap(9)),
    stage(
      'After dark',
      'Follow effects, a path and a hidden rule.',
      signal(9, 'effect', ['orbit', 'bubble', 'star']),
      light(9, 4),
      search(6, true)
    ),
    stage(
      'Right turn',
      'Track the board through a quarter turn.',
      move('turn', 4),
      move('turn', 4),
      move('turn', 9)
    ),
    stage(
      'Reflections',
      'Flip the whole scene from side to side.',
      move('mirror', 4),
      move('mirror', 6),
      move('mirror', 9)
    ),
    stage(
      'Tide shift',
      'The direction changes after the cards hide.',
      move('turn', 9, 2),
      move('mirror', 9, 2),
      move('turn', 12, 2)
    ),
    stage(
      'Backwash',
      'Follow the lights in reverse order.',
      light(6, 3, true),
      light(9, 4, true),
      light(12, 5, true)
    ),
    stage(
      'Crosswinds',
      'Find the new spots after two moves.',
      swap(9, 2),
      move('mirror', 9, 3),
      move('turn', 9, 3)
    ),
    stage(
      'In orbit',
      'Keep track of effects on a larger board.',
      signal(9, 'signal', ['orbit', 'star', 'heat']),
      signal(12, 'whichCue', ['bolt', 'wave', 'bubble']),
      signal(16, 'effect', Object.keys(S.signals))
    ),
    stage(
      'Radio noise',
      'Follow the middle arrow while holding the scene.',
      recall(6, 'seen', { interference: 1 }),
      move('turn', 9, 2, { interference: 1 }),
      move('restore', 9, 2, { interference: 3 })
    ),
    stage(
      'Double take',
      'Answer twice about the same hidden board.',
      recall(9, 'howMany', { depth: 2, questions: 2 }),
      swap(9, 1, { questions: 2 }),
      move('mirror', 9, 2, { questions: 2 })
    ),
    stage(
      'Gravity well',
      'Rebuild, flip and trace a longer path.',
      move('restore', 12, 2),
      move('mirror', 12, 3),
      light(16, 6)
    ),
    stage(
      'Supernova',
      'Combine two moves, a decoy and a final distraction.',
      move('turn', 9, 3, { questions: 2 }),
      move('restore', 16, 3, { answer: 20 }),
      move('mirror', 16, 3, { interference: 3 })
    ),
    stage(
      'First lights',
      'Remember which pictures light up together.',
      pairs(4, 2, 5),
      pairs(6, 3, 7),
      pairs(9, 3, 6)
    ),
    stage(
      'Firefly trail',
      'Switch between partners and paths.',
      light(12, 5),
      pairs(9, 4, 8),
      light(12, 5, true)
    ),
    stage(
      'Lantern parade',
      'Keep the right pairs through a distraction.',
      pairs(9, 3, 5, { interference: 1 }),
      move('change', 12, 3),
      pairs(12, 4, 7, { interference: 3 })
    ),
    stage(
      'Twilight',
      'Find partners and gaps on a crowded board.',
      pairs(16, 4, 6),
      move('restore', 16, 3, { answer: 20 }),
      pairs(12, 5, 9)
    ),
    stage(
      'Lights out',
      'Hold five pairs, follow a flip and beat the arrows.',
      pairs(16, 5, 8),
      move('mirror', 16, 3, { questions: 2 }),
      pairs(16, 5, 7, { interference: 5 })
    ),
  ];
  const perWorld = 5;
  function trailPlan(index) {
    if (!Number.isInteger(index) || !stages[index]) return [];
    return stages[index].boards.map(({ target, ...config }, i) => ({
      ...S.practice({ ...S.defaultCustom(), ...config }, i, []),
      target,
      stage: index,
    }));
  }
  // Stage records outlive the rolling journal. Reject non-contiguous imports.
  function cleanTrail(value) {
    const records = [];
    if (!Array.isArray(value)) return records;
    for (const entry of value.slice(0, stages.length)) {
      const { stars, tries, bestMs } = entry || {};
      if (!Number.isInteger(stars) || stars < 0 || stars > 3 || !Number.isSafeInteger(tries) || tries < 1)
        break;
      records.push({
        stars,
        tries: Math.min(tries, 1e9),
        bestMs: stars === 3 && Number.isInteger(bestMs) && bestMs > 0 && bestMs <= 4e7 ? bestMs : null,
      });
      if (stars < 2) break;
    }
    return records;
  }
  function trailStatus(records = S.db.trail) {
    const cleared = records.filter((r) => r.stars >= 2).length;
    return {
      cleared,
      current: Math.min(cleared, stages.length - 1),
      stars: records.reduce((a, r) => a + r.stars, 0),
    };
  }
  function finishStage(index, results, records = S.db.trail) {
    if (
      !Number.isInteger(index) ||
      !stages[index] ||
      index > trailStatus(records).current ||
      results.length !== 3
    )
      return;
    const prev = records[index],
      stars = results.filter((r) => r.grade.score === 1).length;
    const ms = S.stats(results.map((r) => r.entry)).ms;
    const bestMs = stars === 3 ? Math.min(prev?.bestMs ?? Infinity, ms) : (prev?.bestMs ?? null);
    records[index] = { stars: Math.max(prev?.stars || 0, stars), tries: (prev?.tries || 0) + 1, bestMs };
    return {
      stars,
      firstClear: stars >= 2 && !(prev?.stars >= 2),
      faster: stars === 3 && !!prev?.bestMs && ms < prev.bestMs,
    };
  }
  // Resume only the latest valid, incomplete attempt for this stage.
  function trailResume(index) {
    const last = S.db.journal.findLast((r) => r.mode === 'trail' && r.stage === index);
    if (!last || last.number >= 3) return [];
    const rows = S.db.journal.filter((r) => r.session === last.session);
    const plan = trailPlan(index);
    if (
      rows.length !== last.number ||
      !rows.every(
        (r, i) =>
          r.mode === 'trail' &&
          r.stage === index &&
          r.number === i + 1 &&
          r.total === 3 &&
          r.key === plan[i]?.key &&
          r.count === plan[i]?.count
      )
    )
      return [];
    const results = rows.map(S.reconstruct);
    return results.every(Boolean) ? results : [];
  }
  Object.assign(S, {
    stages,
    perWorld,
    worlds,
    trailPlan,
    cleanTrail,
    trailStatus,
    trailResume,
    finishStage,
  });
})(Game);
