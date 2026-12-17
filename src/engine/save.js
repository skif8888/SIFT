((S) => {
  const key = 'sift.v3',
    previous = 'chimera.spatial-memory.v2';
  const settings = {
    sound: true,
    soundStyle: 'arcade',
    motion: true,
    length: 6,
    autoNext: false,
    labels: true,
    contrast: false,
    volume: 55,
  };
  const empty = () => ({
    version: 3,
    journal: [],
    trail: [],
    scenery: 0,
    ...(S.emptyFlight ? { sky: S.emptyFlight() } : {}),
    options: { ...settings },
    player: S.fresh(),
    custom: S.defaultCustom(),
  });
  const num = (v, min, max, base) => (Number.isFinite(v) && v >= min && v <= max ? v : base);
  function normalize(s) {
    if (!s || ![2, 3].includes(s.version) || !s.player?.skills) throw Error('Choose a game save file.');
    const result = empty(),
      p = result.player,
      c = result.custom;
    result.journal = S.cleanJournal(s.version === 2 ? s.player.history : s.journal, s.version === 2);
    if (S.cleanTrail) result.trail = S.cleanTrail(s.trail);
    if (S.cleanFlight) result.sky = S.cleanFlight(s.sky);
    if (
      S.trailStatus &&
      Number.isInteger(s.scenery) &&
      s.scenery > 0 &&
      s.scenery * S.perWorld <= S.trailStatus(result.trail).cleared
    )
      result.scenery = s.scenery;
    if (s.version === 3 && Array.isArray(s.player.revisit))
      p.revisit = s.player.revisit
        .filter((t) => Object.hasOwn(S.skills, t?.key) && Object.hasOwn(S.topics, t?.kind))
        .slice(-6)
        .map((t) => ({ key: t.key, kind: t.kind, due: Math.round(num(t.due, 0, 1e9, 0)) }));
    for (const name of ['points', 'rounds', 'longest', 'streak'])
      p[name] = Math.floor(num(s.player[name], 0, 1e9, 0));
    for (const k in p.skills) {
      const lane = p.skills[k],
        source = s.player.skills[k] || {};
      for (const name in lane)
        if (name !== 'window')
          lane[name] = num(
            source[name],
            0,
            { rank: 16, best: 16, ema: 1, assist: 4 }[name] || 1e9,
            lane[name]
          );
      lane.rank = Math.floor(lane.rank);
      lane.best = Math.floor(lane.best);
      lane.window = (source.window || [])
        .slice(-4)
        .map((x) => ({ score: num(x.score, 0, 1, 0), fast: !!x.fast }));
    }
    p.seen = Object.keys(S.signals).filter((k) => s.player.seen?.includes(k));
    p.recent = (s.player.recent || []).filter((k) => Object.keys(S.skills).includes(k)).slice(-8);
    for (const k in settings)
      if (typeof settings[k] === 'boolean' && typeof s.options?.[k] === 'boolean')
        result.options[k] = s.options[k];
    if (s.version === 2) result.options.motion = true;
    result.options.length = [6, 10, 16, 24].includes(s.options?.length) ? s.options.length : 6;
    if (['arcade', 'soft', 'cards'].includes(s.options?.soundStyle))
      result.options.soundStyle = s.options.soundStyle;
    result.options.volume = num(s.options?.volume, 0, 100, 55);
    const x = s.custom || {};
    if (
      ['mixed', 'classic', 'change', 'restore', 'turn', 'mirror', 'pairs', ...Object.keys(S.skills)].includes(
        x.mode
      )
    )
      c.mode = x.mode;
    if (S.scenes.includes(x.count)) c.count = x.count;
    if (S.arrowCounts.includes(x.interference)) c.interference = x.interference;
    for (const [k, min, max] of [
      ['study', 2, 30],
      ['answer', 3, 30],
      ['rounds', 1, 24],
      ['depth', 1, 3],
      ['questions', 1, 2],
      ['swaps', 1, 2],
    ])
      c[k] = Math.round(num(x[k], min, max, c[k]));
    if (Array.isArray(x.cues)) c.cues = Object.keys(S.signals).filter((k) => x.cues.includes(k));
    c.hidden = !!x.hidden;
    c.steps = Math.round(num(x.steps, 2, 8, 4));
    c.reverse = !!x.reverse;
    return result;
  }
  let db = empty(),
    writable = true;
  try {
    const saved = localStorage.getItem(key) || localStorage.getItem(previous);
    if (saved) db = normalize(JSON.parse(saved));
  } catch {
    writable = false;
  }
  function save(force = false) {
    if (!writable && !force) return false;
    try {
      localStorage.setItem(key, JSON.stringify(db));
      writable = true;
      return true;
    } catch {
      writable = false;
      return false;
    }
  }
  Object.assign(S, { db, normalize, save, empty, storageOK: () => writable });
})(Game);
