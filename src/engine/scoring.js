((S) => {
  function grade(target, given, total) {
    if (given == null) return 0;
    if (!Array.isArray(target)) return Number(given === target);
    const a = new Set(target),
      b = new Set(given);
    let hits = 0;
    for (const i of b) if (a.has(i)) hits++;
    const wrong = b.size - hits;
    if (hits === a.size && !wrong) return 1;
    if (!hits || !b.size || b.size === total) return 0;
    return Math.max(0, hits / a.size - wrong / (total - a.size || 1));
  }
  const arrowTime = 2000;
  // Use a separate stream so adding arrows never changes a board or its questions.
  function arrowSet(seed, count) {
    if (!count || !S.arrowCounts.includes(count)) return [];
    const rng = S.seeded(seed ^ 0x7d13cc6a);
    return S.seq(count).map(() => ({ target: rng() < 0.5 ? -1 : 1, opposite: rng() < 0.5 }));
  }
  function arrowStats(rows) {
    const boards = rows.filter((r) => r.arrows?.length);
    if (!boards.length) return null;
    const all = boards.flatMap((r) => r.arrows);
    const right = all.filter((a) => a.target === a.choice);
    const group = (conflict) => {
      const trials = all.filter((a) => a.opposite === conflict);
      return { hits: trials.filter((a) => a.target === a.choice).length, count: trials.length };
    };
    return {
      rounds: boards.length,
      board: S.mean(boards.map((r) => r.boardScore)),
      hits: right.length,
      count: all.length,
      ms: S.median(right.map((a) => a.ms)),
      same: group(false),
      opposite: group(true),
    };
  }
  function evaluate(scene, answers, marked, studyFraction = 1, directions = []) {
    const n = scene.before.length;
    const scan = scene.rule && !scene.opts.hidden ? grade(scene.matches, marked, n) : null;
    const recall = scene.questions.map((q, i) => {
      const given = answers[i]?.given;
      if (q.format === 'pairs' && Array.isArray(given)) {
        const links = given.filter((v) => v != null);
        if (
          new Set(links).size !== links.length ||
          links.some((v) => !Number.isInteger(v) || v < 0 || v >= q.answer.length)
        )
          return 0;
      }
      if (q.format === 'order' || q.format === 'layout' || q.format === 'pairs') {
        if (!Array.isArray(given) || given.length > q.answer.length) return 0;
        return q.answer.filter((v, j) => v === given[j]).length / q.answer.length;
      }
      // The change task limits picks to the number of replacements. Each correct spot is one share.
      if (q.kind === 'change') {
        if (!Array.isArray(given) || given.length > q.answer.length) return 0;
        return q.answer.filter((v) => given.includes(v)).length / q.answer.length;
      }
      return grade(q.answer, given, n);
    });
    const memory = recall.reduce((a, b) => a + b, 0) / recall.length;
    const score = scan == null ? memory : (memory + scan) / 2;
    const speed = answers.reduce((sum, a) => sum + a.fraction, 0) / answers.length;
    const result = { scan, recall, score, speed: Math.max(speed, scan == null ? 0 : studyFraction * 0.75) };
    if (scene.opts.practice && scene.opts.interference) {
      const arrows = arrowSet(scene.seed, scene.opts.interference).map((prompt, i) => {
        const given = directions[i];
        const valid =
          [-1, 1].includes(given?.choice) &&
          Number.isFinite(given.ms) &&
          given.ms >= 0 &&
          given.ms <= arrowTime;
        return { ...prompt, choice: valid ? given.choice : 0, ms: valid ? Math.round(given.ms) : arrowTime };
      });
      if (arrows.length) {
        result.arrows = arrows;
        result.boardScore = score;
        result.score = (3 * score + arrows.filter((a) => a.choice === a.target).length / arrows.length) / 4;
      }
    }
    return result;
  }
  Object.assign(S, { grade, evaluate, arrowTime, arrowSet, arrowStats });
})(Game);
