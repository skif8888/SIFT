((S) => {
  const topics = {
    seen: 'Recognizing cards',
    howMany: 'Counting groups',
    absent: 'Finding missing cards',
    change: 'Spotting changed pictures',
    restore: 'Rebuilding the board',
    turn: 'Mental rotation',
    mirror: 'Mirror flips',
    compare: 'Real-world size',
    semantic: 'Counting by property',
    threshold: 'Comparing counts',
    category: 'Groups by location',
    color: 'Card colors',
    byColor: 'Color locations',
    where: 'Finding positions',
    identify: 'Recalling a spot',
    neighbor: 'Directional neighbors',
    side: 'Shared edges',
    aligned: 'Rows and columns',
    adjacent: 'Counting neighbors',
    linked: 'Matching neighbors',
    cross: 'Intersections',
    scan: 'Finding matches',
    rebuild: 'Rebuilding a set',
    signal: 'Effect locations',
    effect: 'Matching effects',
    whichCue: 'Naming effects',
    cueCount: 'Counting effects',
    nearCue: 'Neighboring effects',
    checkCue: 'Checking effects',
    signalRow: 'Effects in a row',
    afterSide: 'Edges after a swap',
    swapPair: 'Swap order',
    order: 'Remembering a path',
    pairs: 'Matching pairs',
    serial: 'Sequence objects',
    between: 'Between two objects',
    peers: 'Matching a group',
    binding: 'Matching color and group',
    edgeEffect: 'Effects beside an object',
  };
  const modes = {
    play: 'Adaptive',
    custom: 'Custom',
    test: 'Benchmark',
    daily: 'Daily challenge',
    focus: 'Focused practice',
    trail: 'Trail',
  };
  // Two passes of the same six tasks. New layouts, fixed load and fixed question types.
  const tests = [
    ['recall', 'seen'],
    ['space', 'where'],
    ['signal', 'effect'],
    ['hunt', 'where'],
    ['swap', 'identify'],
    ['sequence', 'order'],
    ['recall', 'howMany'],
    ['space', 'neighbor'],
    ['signal', 'whichCue'],
    ['hunt', 'rebuild'],
    ['swap', 'where'],
    ['sequence', 'order'],
  ];
  function benchmark(i) {
    const [key, target] = tests[i],
      late = i >= 6;
    return {
      ...S.practice(
        {
          ...S.defaultCustom(),
          mode: key,
          count: late ? 9 : 6,
          depth: 2,
          steps: late ? 4 : 3,
          study: key === 'sequence' ? (late ? 5 : 4) : late ? 10 : 8,
          answer: 12,
          cues: key === 'signal' ? ['wave', 'wiggle'] : [],
        },
        0,
        []
      ),
      target,
      benchmark: true,
    };
  }
  function reschedule(p, r) {
    const lowest = r.items.reduce((a, b) => (a.score <= b.score ? a : b));
    const idx = p.revisit.findIndex((x) => x.key === r.key);
    const prior = p.revisit[idx];
    if (
      lowest.score === 1 &&
      (!prior ||
        prior.due > p.rounds ||
        (!r.items.some((x) => x.kind === prior.kind) && r.replay?.opts.target !== prior.kind))
    )
      return;
    if (idx >= 0) p.revisit.splice(idx, 1);
    if (lowest.score < 1) p.revisit.push({ key: r.key, kind: lowest.kind, due: p.rounds + 2 });
  }
  // Missed question families come back on fresh boards, without altering ranks.
  function drill(row, i = 0) {
    const key = row.key,
      prior = row.replay?.opts;
    const rank = S.db.player.skills[key].rank;
    const missed = (row.items || []).filter((t) => t.score < 1);
    const target = missed.length
      ? missed[i % missed.length].kind
      : row.target || prior?.target || row.items?.[0]?.kind;
    const count = row.count || S.scenes[[0, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6][rank]];
    const base = S.practice(
      {
        ...S.defaultCustom(),
        count,
        mode: key,
        depth: rank < 3 ? 1 : rank < 7 ? 2 : 3,
        study: key === 'sequence' ? 5 : Math.min(26, 6 + Math.round(0.8 * count)),
        cues: key === 'sequence' ? [] : Object.keys(S.signals),
      },
      0,
      []
    );
    return {
      ...base,
      ...prior,
      ...(key === 'sequence' && target === 'pairs'
        ? {
            steps: S.pairCount(count, prior?.steps || base.steps),
            reverse: false,
          }
        : {}),
      practice: true,
      first: false,
      focus: null,
      benchmark: false,
      key,
      count,
      pool: 48,
      hidden: key === 'hunt' && target !== 'rebuild' ? false : !!prior?.hidden,
      study: prior?.study || base.study,
      answer: prior?.answer || base.answer,
      questions: target === 'serial' ? 2 : 1,
      interference: row.arrows?.length ?? prior?.interference ?? 0,
      // Rehearse the same movement with different cards. Old seeds still replay unchanged.
      ...(['turn', 'mirror'].includes(target) && row.replay
        ? { repeatMoves: S.reconstruct(row)?.scene.moves }
        : {}),
      target,
    };
  }
  // Three unranked boards per unlock. Previews never change the player's custom preset.
  function previewPlan(level) {
    if (!Number.isInteger(level) || !S.unlocks[level - 1]) return [];
    const cue = Object.keys(S.signals)[S.cueAt.indexOf(level)];
    const modes = {
      1: ['recall', 'space', 'recall'],
      3: ['hunt'],
      5: ['swap'],
      6: ['signal', 'sequence', 'sequence'],
      11: ['recall', 'space', 'signal'],
      12: ['hunt'],
      13: ['swap'],
      14: ['change'],
      15: ['restore'],
      16: ['turn'],
      17: ['mirror'],
      18: ['pairs'],
    }[level] || ['signal'];
    return S.seq(3).map((i) => {
      const mode = modes[i % modes.length];
      const other = cue === 'wave' ? 'wiggle' : 'wave';
      const opts = S.practice(
        {
          ...S.defaultCustom(),
          mode,
          count: level >= 16 ? [4, 9, 9][i] : level === 1 ? [4, 4, 6][i] : level === 13 ? 9 : [4, 6, 9][i],
          steps: i + 2,
          ...(mode === 'pairs' ? { count: [4, 6, 9][i], study: [4, 6, 7][i], answer: 18 } : {}),
          depth: level >= 15 ? i + 1 : 2,
          questions: level === 11 ? 2 : 1,
          hidden: level === 12,
          swaps: level === 13 ? 2 : 1,
          cues: mode === 'signal' ? (cue ? (i ? [cue, other] : [cue]) : ['wave', 'wiggle', 'star']) : [],
        },
        i,
        []
      );
      if (cue && mode === 'signal') {
        if (i === 0) opts.focus = cue;
        else opts.target = i === 1 ? 'whichCue' : 'signal';
      }
      if (level >= 15 && i === 0) opts.showLesson = true;
      return opts;
    });
  }
  function interferencePlan() {
    return ['recall', 'space', 'restore'].map((mode, i) => ({
      ...S.practice(
        {
          ...S.defaultCustom(),
          mode,
          count: [4, 6, 9][i],
          cues: [],
          depth: i === 2 ? 2 : 1,
          interference: [1, 3, 5][i],
        },
        0,
        []
      ),
      demo: i === 0,
      target: ['seen', 'where', 'restore'][i],
    }));
  }
  // Score by flash order, independent of the shuffled handles in the answer screen.
  function pairHistory(rows) {
    const groups = new Map();
    for (const row of rows) {
      if (row.key !== 'sequence' || row.replay?.opts?.target !== 'pairs') continue;
      const rec = S.reconstruct(row);
      if (!rec?.scene.pairs) continue;
      const {
        pairs,
        questions: [q],
      } = rec.scene;
      const n = pairs.length;
      if (!groups.has(n))
        groups.set(n, {
          count: n,
          slots: S.seq(n).map(() => ({ hits: 0 })),
          rounds: 0,
        });
      const group = groups.get(n);
      group.rounds++;
      group.latest = row;
      pairs.forEach(([a], order) => {
        const i = q.left.indexOf(a);
        if (rec.answers[0].given?.[i] === q.answer[i]) group.slots[order].hits++;
        else {
          group.slots[order].miss = row;
          group.miss = row;
        }
      });
    }
    return [...groups.values()];
  }
  function deal(spec, seed, prev) {
    let scene = S.generate(spec, seed, prev);
    if (!spec.target || spec.target === 'scan' || spec.focus || spec.first) return scene;
    // Some predicates are impossible on a specific deal. Never force an invalid board.
    for (
      let i = 1;
      i <= (spec.practice && !spec.benchmark ? 24 : 5) &&
      !scene.questions.some((q) => q.kind === spec.target);
      i++
    )
      scene = S.generate(spec, (seed + i) >>> 0, prev);
    return scene;
  }
  Object.assign(S, {
    topics,
    modes,
    benchmark,
    drill,
    reschedule,
    deal,
    previewPlan,
    interferencePlan,
    pairHistory,
  });
})(Game);
