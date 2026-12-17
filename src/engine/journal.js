((S) => {
  // Keep only structured numeric selections. Replay rebuilds text and images from the local deck.
  const logLimit = 2400,
    replayLimit = 240;
  const clampInt = (n, a, b, def = a) => (Number.isFinite(n) && n >= a && n <= b ? Math.round(n) : def);
  const score = (n) => (Number.isFinite(n) ? S.clamp(n, 0, 1) : 0);
  const known = (table, k) => typeof k === 'string' && Object.hasOwn(table, k);
  const indices = (v, n) =>
    Array.isArray(v) ? [...new Set(v.slice(0, n).filter((i) => Number.isInteger(i) && i >= 0 && i < n))] : [];
  const ratio = (n) => Math.round(score(n) * 1000) / 1000;
  const sanitizeItem = (t) => ({
    kind: t.kind,
    ms: clampInt(t.ms, 0, 3600000),
    late: t.late === true,
    score: ratio(t.score),
  });
  function replayConfig(o, k, n) {
    if (!o || o.key !== k || o.count !== n) return;
    const cues = Object.keys(S.signals).filter((id) => Array.isArray(o.cues) && o.cues.includes(id));
    // Preserve the saved cue order for seeded deals.
    if (Array.isArray(o.cues)) cues.sort((a, b) => o.cues.indexOf(a) - o.cues.indexOf(b));
    if (k === 'signal' && !cues.length) return;
    const first = o.first === true && n === 4 && k === 'recall';
    return {
      key: k,
      count: n,
      depth: clampInt(o.depth, 1, 3),
      level: clampInt(o.level, 0, 1e9),
      rank: clampInt(o.rank, 0, 16),
      pool: clampInt(o.pool, 16, 48, 48),
      study: Number.isFinite(o.study) ? S.clamp(o.study, 0, 32) : 10,
      answer: clampInt(o.answer, 0, 30, 12),
      swaps: k === 'swap' ? clampInt(o.swaps, 1, 2) : 0,
      steps: clampInt(o.steps, 2, Math.min(8, n)),
      questions: first ? 1 : clampInt(o.questions, 1, 2),
      reverse: k === 'sequence' && !!o.reverse,
      hidden: k === 'hunt' && !!o.hidden,
      practice: !!o.practice,
      ...(o.practice && S.validMoves(o.repeatMoves, o) ? { repeatMoves: o.repeatMoves.slice() } : {}),
      ...(o.practice && o.interference && S.arrowCounts.includes(o.interference)
        ? { interference: o.interference }
        : {}),
      ...(o.practice &&
      k === 'space' &&
      o.target === 'restore' &&
      Number.isInteger(o.preferSpot) &&
      o.preferSpot >= 0 &&
      o.preferSpot < n
        ? { preferSpot: o.preferSpot }
        : {}),
      focus: k === 'signal' && cues.includes(o.focus) ? o.focus : null,
      target: known(S.topics, o.target) ? o.target : undefined,
      first,
      cues,
    };
  }
  function safeReplay(r, key, n) {
    if (!r) return;
    const opts = replayConfig(r.opts, key, n);
    if (!opts || !Array.isArray(r.answers) || r.answers.length !== opts.questions) return;
    const prev = {
      kind: known(S.topics, r.prev?.kind) ? r.prev.kind : undefined,
      rule: S.rules.some((x) => x.key === r.prev?.rule) ? r.prev.rule : undefined,
    };
    const isLayout = key === 'space' && opts.target === 'restore' && opts.questions === 1;
    const isPairs = key === 'sequence' && opts.target === 'pairs' && opts.questions === 1;
    function cleanAnswer(v) {
      if (!Array.isArray(v)) return clampInt(v, 0, 5, null);
      if (!isLayout && !isPairs) return indices(v, n);
      // Placement is positional. Never close gaps left by a timeout or a bad import.
      const length = isPairs ? S.pairCount(n, opts.steps) : S.holeCount(n, opts.depth);
      const choices = length + Number(isLayout && opts.depth > 1);
      const taken = new Set();
      return S.seq(Math.min(length, v.length)).map((i) => {
        const x = v[i];
        if (!Number.isInteger(x) || x < 0 || x >= choices || taken.has(x)) return null;
        taken.add(x);
        return x;
      });
    }
    return {
      seed: clampInt(r.seed, 0, 4294967295),
      opts,
      prev,
      mark: indices(r.mark, n),
      answers: r.answers.map(cleanAnswer),
    };
  }
  function cleanArrows(r) {
    const a = r.arrows;
    if (
      !Array.isArray(a) ||
      !a.length ||
      !S.arrowCounts.includes(a.length) ||
      !a.every((t) => [-1, 1].includes(t?.target))
    )
      return {};
    return {
      boardScore: ratio(r.boardScore),
      arrows: a.map((t) => ({
        target: t.target,
        opposite: t.opposite === true,
        choice: [-1, 1].includes(t.choice) ? t.choice : 0,
        ms: clampInt(t.ms, 0, S.arrowTime, S.arrowTime),
      })),
    };
  }
  function cleanJournal(v, legacy = false) {
    if (!Array.isArray(v)) return [];
    return v
      .slice(-logLimit)
      .filter(
        (r) =>
          r &&
          known(S.skills, r.key) &&
          S.scenes.includes(r.count) &&
          Number.isFinite(r.time) &&
          r.time > 0 &&
          r.time < 9e13 &&
          (legacy || known(S.modes, r.mode))
      )
      .map((r, i, rows) => {
        const items =
          !legacy && Array.isArray(r.items)
            ? r.items
                .filter((x) => known(S.topics, x?.kind))
                .slice(0, 3)
                .map(sanitizeItem)
            : [];
        return {
          time: Math.floor(r.time),
          key: r.key,
          count: r.count,
          score: ratio(r.score),
          ms: clampInt(r.ms, 0, 7200000),
          mode: legacy ? 'play' : r.mode,
          ...(!legacy && ['custom', 'focus', 'trail'].includes(r.mode) ? cleanArrows(r) : {}),
          ...(r.mode === 'trail' && Number.isInteger(r.stage) && S.stages?.[r.stage]
            ? { stage: r.stage }
            : {}),
          ...(!legacy &&
          r.mode === 'custom' &&
          r.number === r.total &&
          r.challenge &&
          S.parseMatch?.(r.challenge)?.options.rounds === r.total
            ? { challenge: r.challenge }
            : {}),
          ...(!legacy && r.mode === 'daily' && S.validDay(r.day) ? { day: r.day } : {}),
          session: legacy ? 0 : clampInt(r.session, 0, Number.MAX_SAFE_INTEGER),
          number: clampInt(r.number, 1, 30),
          total: clampInt(r.total, 1, 30),
          rank: clampInt(r.rank, 0, 17),
          level: clampInt(r.level, 0, 1e9),
          study: clampInt(r.study, 0, 3600000),
          items,
          replay: i >= rows.length - replayLimit ? safeReplay(r.replay, r.key, r.count) : undefined,
        };
      });
  }
  function record(g, rec) {
    const { scene, grade, answers, marked } = rec,
      { key, count } = scene.opts;
    const items = scene.questions.map((q, i) => ({
      kind: q.kind,
      ms: answers[i].ms,
      score: ratio(grade.recall[i]),
      late: answers[i].expired,
    }));
    if (grade.scan != null)
      items.unshift({ kind: 'scan', ms: g.studyMs, score: ratio(grade.scan), late: false });
    const selections = scene.questions.map((q, i) => {
      const v = answers[i].given;
      return v == null ? null : q.options ? q.options.indexOf(v) : v;
    });
    const entry = {
      time: Date.now(),
      mode: g.mode,
      ...(g.mode === 'trail' ? { stage: g.stage } : {}),
      ...(g.mode === 'daily' ? { day: g.day } : {}),
      session: g.id,
      total: g.total,
      number: g.results.length + 1,
      key,
      count,
      rank: rec.progress ? scene.opts.rank + 1 : 0,
      level: S.levelOf(S.db.player.points),
      study: g.studyMs,
      ms: answers.reduce((v, t) => t.ms + v, 0),
      score: ratio(grade.score),
      ...(grade.arrows ? { arrows: grade.arrows, boardScore: ratio(grade.boardScore) } : {}),
      items,
      replay: safeReplay(
        { seed: scene.seed, opts: scene.opts, prev: g.prev, mark: marked, answers: selections },
        key,
        count
      ),
    };
    const journal = S.db.journal;
    if (g.match && entry.number === g.total)
      entry.challenge = S.matchCode(g.match, [...g.results.map((r) => r.entry.score), entry.score]);
    journal.push(entry);
    if (journal.length > replayLimit) delete journal[journal.length - replayLimit - 1].replay;
    if (journal.length > logLimit) journal.splice(0, journal.length - logLimit);
    if (rec.progress) S.reschedule(S.db.player, entry);
    return entry;
  }
  function reconstruct(row) {
    const b = row.replay;
    if (!b) return;
    try {
      const scene = S.generate(b.opts, b.seed, b.prev);
      if (
        scene.questions.length !== b.answers.length ||
        !scene.questions.every((q, i) => q.kind === row.items.filter((x) => x.kind !== 'scan')[i]?.kind)
      )
        return;
      const answers = scene.questions.map((q, i) => {
        const v = b.answers[i],
          it = row.items.filter((x) => x.kind !== 'scan')[i];
        return {
          given: v == null ? null : q.options ? (q.options[v] ?? null) : Array.isArray(v) ? v : null,
          ms: it.ms,
          expired: it.late,
          fraction: 0,
        };
      });
      const grade = S.evaluate(scene, answers, b.mark, 1, row.arrows);
      if (Math.abs(row.score - grade.score) > 0.001) return;
      return { scene, answers, marked: b.mark, grade, entry: row };
    } catch {
      return;
    }
  }
  const mean = (a) => (a.length ? a.reduce((r, n) => r + n, 0) / a.length : null);
  const median = (values) => {
    const arr = [...values].sort((a, b) => a - b),
      mid = arr.length >> 1;
    return arr.length ? (arr.length % 2 ? arr[mid] : (arr[mid - 1] + arr[mid]) / 2) : null;
  };
  function stats(rows) {
    const items = rows.flatMap((r) => r.items),
      answers = items.filter((i) => i.kind !== 'scan');
    const correct = answers.filter((i) => i.score === 1 && !i.late).map((t) => t.ms);
    return {
      n: rows.length,
      score: mean(rows.map((r) => r.score)),
      perfect: rows.filter((r) => r.score === 1).length,
      speed: median(correct),
      cards: mean(rows.map((r) => r.count)),
      max: rows.length ? Math.max(...rows.map((r) => r.count)) : null,
      study: mean(rows.filter((r) => r.items.length).map((r) => r.study)),
      late: answers.filter((i) => i.late).length,
      ms: rows.reduce((s, r) => s + r.study + r.ms + (r.arrows?.reduce((a, t) => a + t.ms, 0) || 0), 0),
      correct: correct.length,
      answers: answers.length,
      recall: mean(answers.map((t) => t.score)),
      scan: mean(items.filter((t) => t.kind === 'scan').map((t) => t.score)),
    };
  }
  function sessions(rows) {
    const groups = new Map();
    for (const r of rows) {
      if (!r.session) continue;
      if (!groups.has(r.session)) groups.set(r.session, []);
      groups.get(r.session).push(r);
    }
    return [...groups.values()].reverse();
  }
  function benchmarks() {
    return sessions(S.db.journal.filter((r) => r.mode === 'test')).filter(
      (rows) =>
        rows.length === 12 &&
        rows.every(
          (r, i) =>
            r.number === i + 1 &&
            r.total === 12 &&
            r.key === S.benchmark(i).key &&
            r.count === S.benchmark(i).count
        )
    );
  }
  function weakness(rows) {
    const data = rows.slice(-48),
      byKey = Object.keys(S.skills).map((key) => ({ key, rows: data.filter((x) => x.key === key) }));
    return byKey
      .filter((x) => x.rows.length >= 2 && x.rows.some((r) => r.score < 1))
      .map((x) => ({ ...x, score: mean(x.rows.slice(-8).map((r) => r.score)) }))
      .filter((x) => x.score < 1)
      .sort((a, b) => a.score - b.score)[0];
  }
  Object.assign(S, {
    stats,
    sessions,
    benchmarks,
    weakness,
    record,
    cleanJournal,
    reconstruct,
    mean,
    median,
    logLimit,
    replayLimit,
  });
})(Game);
