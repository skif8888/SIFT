((S) => {
  // A date fixes the deck, questions and timings. Never use player rank or the last deal here.
  const dayKey = (date = new Date()) => date.toISOString().slice(0, 10);
  const validDay = (day) =>
    typeof day === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    dayKey(new Date(day)) === day;
  const dailySkills = ['recall', 'space', 'signal', 'hunt', 'swap', 'sequence'];
  const tasks = [
    ['seen', 'absent', 'howMany', 'semantic'],
    ['where', 'identify', 'neighbor', 'side'],
    ['effect', 'whichCue', 'signal', 'cueCount'],
    ['where', 'rebuild', 'neighbor'],
    ['where', 'identify', 'neighbor'],
    ['order'],
  ];
  function dailyScene(day, i) {
    if (!validDay(day) || !Number.isInteger(i) || !dailySkills[i]) throw RangeError('Invalid daily board');
    // Bind each round to its own random stream. A retry in one round cannot change the next.
    const seed = Math.imul((Date.parse(day) / 86400000) * 8 + i + 1, 0x9e3779b1) >>> 0;
    const rng = S.seeded(seed);
    const mode = dailySkills[i];
    const target = tasks[i][Math.floor(rng() * tasks[i].length)];
    const reverse = mode === 'sequence' && rng() < 0.35;
    const config = {
      ...S.defaultCustom(),
      mode,
      count: [4, 6, 6, 9, 9, 9][i],
      study: [5, 7, 7, 12, 10, 5][i],
      answer: 12,
      depth: 2,
      questions: 1,
      cues: mode === 'signal' ? ['wave', 'wiggle'] : [],
      steps: reverse ? 4 : 5,
      reverse,
    };
    return S.deal({ ...S.practice(config, i, []), target }, seed, {});
  }
  function dailyRows(day = dayKey()) {
    if (!validDay(day)) return [];
    const sets = S.sessions(S.db.journal.filter((r) => r.mode === 'daily' && r.day === day));
    const valid = sets.filter((rows) =>
      rows.every((r, i) => r.number === i + 1 && r.total === dailySkills.length && r.key === dailySkills[i])
    );
    // A completed set stays final even if a stale browser tab has an older partial run.
    return valid.reverse().find((r) => r.length === dailySkills.length) || valid.at(-1) || [];
  }
  // Work in UTC even for players who cross a daylight-saving boundary.
  function dailyWindow(today = dayKey()) {
    if (!validDay(today)) return [];
    return Array.from({ length: 28 }, (_, index) =>
      dayKey(new Date(Date.parse(today) - (27 - index) * 86400000))
    );
  }
  function dailyShare(rows, today = dayKey()) {
    if (rows.length !== dailySkills.length || !validDay(rows[0]?.day)) return '';
    const pattern = rows.map((r) => (r.score === 1 ? '🟩' : r.score > 0 ? '🟨' : '🟥')).join('');
    const stats = S.stats(rows);
    return [
      `SIFT Daily  ${rows[0].day}`,
      `${pattern}  ${Math.round(stats.score * 100)}%`,
      'https://skif8888.github.io/SIFT/#daily' +
        (rows[0].day !== today && dailyWindow(today).includes(rows[0].day) ? '=' + rows[0].day : ''),
    ].join('\n');
  }
  Object.assign(S, { dailySkills, dayKey, validDay, dailyScene, dailyRows, dailyShare, dailyWindow });
})(Game);
