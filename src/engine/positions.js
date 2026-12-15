((S) => {
  // Cache only small observations from retained replays, never a second copy of the user's journal.
  const extracted = new WeakMap();
  function positionsFor(row) {
    if (!row.replay) return [];
    if (extracted.has(row)) return extracted.get(row);
    const results = [];
    if (row.items.some(({ kind }) => ['where', 'identify', 'order', 'restore'].includes(kind))) {
      const record = S.reconstruct(row);
      record?.scene.questions.forEach((q, i) => {
        const given = record.answers[i].given;
        const add = (pos, hit) => results.push({ pos, hit, kind: q.kind });
        if (q.kind === 'where') add(q.answer[0], record.grade.recall[i] === 1);
        if (q.kind === 'identify') add(q.focus[0], record.grade.recall[i] === 1);
        if (q.kind === 'order') q.answer.forEach((pos, j) => add(pos, given?.[j] === pos));
        if (q.kind === 'restore') q.focus.forEach((pos, j) => add(pos, given?.[j] === q.answer[j]));
      });
    }
    extracted.set(row, results);
    return results;
  }
  function positionMaps(rows) {
    const maps = new Map();
    for (const row of rows) {
      const data = positionsFor(row);
      if (!data.length) continue;
      if (!maps.has(row.count))
        maps.set(row.count, {
          count: row.count,
          tries: 0,
          hits: 0,
          cells: S.seq(row.count).map((pos) => ({ pos, tries: 0, hits: 0 })),
        });
      const map = maps.get(row.count);
      for (const { pos, hit, kind } of data) {
        map.tries++;
        map.hits += Number(hit);
        const cell = map.cells[pos];
        cell.hits += Number(hit);
        cell.tries++;
        cell.latest = { row, kind };
        if (!hit) cell.miss = cell.latest;
      }
    }
    return [...maps.values()].sort((a, b) => a.count - b.count);
  }

  // Use the ordinary seeded generator so a saved drill can be replayed after its source expires.
  function positionPlan(count, pos) {
    if (!S.scenes.includes(count) || !Number.isInteger(pos) || pos < 0 || pos >= count) return [];
    return S.seq(4).map((turn) => ({
      ...S.practice(
        {
          ...S.defaultCustom(),
          count,
          mode: 'restore',
          depth: turn < 2 ? 1 : 2,
          study: Math.round(5 + 0.85 * count),
          answer: 16,
          cues: [],
        },
        0,
        []
      ),
      preferSpot: turn % 2 === 0 ? pos : undefined,
    }));
  }
  Object.assign(S, { positionMaps, positionPlan });
})(Game);
