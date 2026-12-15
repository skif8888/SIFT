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
  function evaluate(scene, answers, marked, studyFraction = 1) {
    const n = scene.before.length;
    const scan = scene.rule && !scene.opts.hidden ? grade(scene.matches, marked, n) : null;
    const recall = scene.questions.map((q, i) => {
      const given = answers[i]?.given;
      if (q.format === 'order' || q.format === 'layout') {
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
    return { scan, recall, score, speed: Math.max(speed, scan == null ? 0 : studyFraction * 0.75) };
  }
  Object.assign(S, { grade, evaluate });
})(Game);
