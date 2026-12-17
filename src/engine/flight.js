// Sky Run v1. A route is independent of tap order, mistakes, cosmetics and local rank.
((S) => {
  const sizes = [4, 6, 9, 12, 16];
  const legs = [
    // cards, targets, study and response windows (ms)
    [4, 6, 7000, 6000],
    [6, 8, 9000, 5500],
    [6, 8, 8000, 4800],
    [9, 10, 12000, 5000],
    [9, 10, 11000, 4500],
    [9, 10, 9500, 3900],
    [12, 12, 14500, 4300],
    [12, 12, 12500, 3700],
    [16, 12, 18000, 4200],
    [16, 12, 15000, 3500],
  ].map(([size, count, study, limit]) => ({ size, count, study, limit }));
  const pilots = [
    { name: 'Pip', card: 'penguin', at: 0, colors: ['#ff7063', '#ffe8a6', '#ec435a'] },
    { name: 'Pond', card: 'frog', at: 6, colors: ['#40f4c9', '#fff6bc', '#24a9aa'] },
    { name: 'Ember', card: 'fox', at: 14, colors: ['#ffb326', '#fff1ac', '#f46544'] },
    { name: 'Luna', card: 'cat', at: 30, colors: ['#bd93ff', '#ffe7f9', '#7563ee'] },
    { name: 'Skipper', card: 'whale', at: 50, colors: ['#6aceff', '#ebffff', '#4877ec'] },
    { name: 'Honey', card: 'bee', at: 80, colors: ['#ffe86c', '#423266', '#ffa43b'] },
  ];
  const emptyFlight = () => ({
    flights: 0,
    best: 0,
    chain: 0,
    clears: 0,
    pilot: 0,
    pending: null,
    log: [],
    grids: sizes.map(() => [0, 0, 0, 0]),
  });
  // Freeze the art order for existing challenge links even when more cards join the deck.
  const cards =
    'apple bee bicycle boat book boot brush camera cap car castle cat cherries drum envelope factory fox frog glasses gloves guitar harp headphones hospital house laptop lemon lighthouse pear pencil penguin phone piano plane radio rocket ruler scarf school scissors socks strawberry train trumpet tv violin watermelon whale'
      .split(' ')
      .map((id) => S.cards.find((c) => c.id === id));
  const palette = ['Sky', 'Gold', 'Rose', 'Mint', 'Lilac'];
  function flightLeg(seed, level, practice = 0) {
    const spec = practice
      ? { size: practice, count: Math.max(8, practice), study: 0, limit: 0 }
      : legs[level];
    if (!spec || !sizes.includes(spec.size)) throw RangeError('Unknown sky');
    const { size, count } = spec;
    const rng = S.seeded((seed ^ Math.imul(level + 1, 0x6a09e667)) >>> 0);
    const order = S.shuffle(cards, rng),
      colors = S.shuffle(palette, rng);
    const deck = order.map((card, i) => ({ ...card, color: colors[i % colors.length] }));
    const slots = deck.slice(0, size);
    const turns = [],
      replaced = new Set();
    for (let i = 0; i < count; i++) {
      // Give first sightings and replacement cues room to interfere. No immediate repeats.
      const last = turns.at(-1)?.spot;
      const eligible = S.seq(size).filter((p) => p !== last);
      const old = eligible.filter((p) => !replaced.has(p)),
        fresh = eligible.filter((p) => replaced.has(p));
      const pool = !old.length || (fresh.length && (i % 4 === 3 || rng() < 0.34)) ? fresh : old;
      const spot = pool[Math.floor(rng() * pool.length)];
      const update = i < count - 1 ? deck[size + i] : null;
      turns.push({ spot, board: slots.slice(), target: slots[spot], updated: replaced.has(spot), update });
      slots[spot] = update;
      replaced.add(spot);
    }
    return { ...spec, turns };
  }
  function newFlight(seed, practice = 0) {
    return {
      seed: seed >>> 0,
      practice,
      level: 0,
      index: 0,
      hearts: 3,
      score: 0,
      chain: 0,
      longest: 0,
      clean: true,
      done: false,
      picks: [],
      ms: 0,
      leg: flightLeg(seed, 0, practice),
    };
  }
  // The UI can pause during feedback. Advance state exactly once, at the answer.
  function fly(f, pick, ms = 0) {
    if (f.done || !Number.isInteger(pick) || pick < -1 || pick >= f.leg.size) return null;
    const { leg, level, index } = f,
      turn = leg.turns[index];
    const hit = pick === turn.spot;
    f.picks.push(pick);
    f.ms += Number.isFinite(ms) ? Math.round(S.clamp(ms, 0, leg.limit || Number.MAX_SAFE_INTEGER)) : 0;
    f.chain = hit ? f.chain + 1 : 0;
    f.longest = Math.max(f.longest, f.chain);
    if (hit) f.score++;
    else {
      f.clean = false;
      if (!f.practice) f.hearts--;
    }
    const end = ++f.index === leg.count;
    f.done = !f.hearts || (end && (!!f.practice || level === legs.length - 1));
    const heart = end && f.clean && f.hearts < 3 && !f.done;
    if (end && !f.done) {
      if (heart) f.hearts++;
      f.leg = flightLeg(f.seed, ++f.level);
      f.index = 0;
      f.clean = true;
    }
    return { turn, hit, pick, level, index, leg, end, heart };
  }
  // Replay inputs against the original route instead of trusting scores in an imported save.
  function replayFlight(row) {
    if (
      !row ||
      !Number.isInteger(row.seed) ||
      row.seed < 0 ||
      row.seed > 0xffffffff ||
      !Array.isArray(row.picks) ||
      !row.picks.length ||
      row.picks.length > 100
    )
      return;
    const f = newFlight(row.seed),
      misses = [],
      grids = emptyFlight().grids;
    for (const pick of row.picks) {
      const step = fly(f, pick);
      if (!step) return;
      const g = grids[sizes.indexOf(step.leg.size)];
      const k = step.turn.updated ? 2 : 0;
      g[k] += Number(step.hit);
      g[k + 1]++;
      if (!step.hit) misses.push(step);
    }
    return { f, misses, grids };
  }
  const int = (v, limit = 1e9) => (Number.isInteger(v) && v >= 0 && v <= limit ? v : 0);
  function flightRow(f, time) {
    return {
      seed: f.seed,
      picks: f.picks.slice(),
      score: f.score,
      longest: f.longest,
      time: int(time, 8640000000000000),
      ms: int(f.ms, 600000),
      clear: f.done && f.hearts > 0,
    };
  }
  // Only fully cleared skies are checkpoints. A partially studied board is never saved.
  function checkpoint(f) {
    if (f.practice || f.done || f.index !== 0 || !f.level || f.landed) return null;
    return { seed: f.seed, picks: f.picks.slice(), level: f.level, score: f.score, ms: f.ms };
  }
  function resumeFlight(row) {
    const flight = replayFlight(row)?.f;
    if (!flight || !checkpoint(flight)) return;
    flight.ms = int(row.ms, flight.picks.length * 6000);
    return flight;
  }
  function cleanFlight(raw) {
    const out = emptyFlight();
    if (!raw) return out;
    const pending = resumeFlight(raw.pending);
    if (pending) out.pending = checkpoint(pending);
    out.flights = int(raw.flights);
    out.best = int(raw.best, 100);
    out.chain = int(raw.chain, out.best);
    out.clears = int(raw.clears, out.flights);
    if (pilots[int(raw.pilot)]?.at <= out.best) out.pilot = int(raw.pilot);
    if (Array.isArray(raw.log))
      for (const row of raw.log.slice(-24)) {
        const rec = replayFlight(row);
        if (rec) {
          rec.f.ms = row.ms;
          out.log.push(flightRow(rec.f, row.time));
        }
      }
    out.grids = out.grids.map((g, i) => {
      const x = raw.grids?.[i];
      if (!Array.isArray(x)) return g;
      const a = int(x[1]),
        b = int(x[3]);
      return [int(x[0], a), a, int(x[2], b), b];
    });
    return out;
  }
  function landFlight(stats, f, time = Date.now()) {
    if (f.practice || !f.picks.length || f.landed) return;
    const before = stats.best,
      row = flightRow(f, time);
    const { grids } = replayFlight(row);
    if (stats.pending?.seed === f.seed) stats.pending = null;
    stats.best = Math.max(stats.best, f.score);
    stats.chain = Math.max(stats.chain, f.longest);
    stats.flights++;
    stats.clears += Number(row.clear);
    stats.log.push(row);
    if (stats.log.length > 24) stats.log.shift();
    stats.grids.forEach((g, i) => g.forEach((v, j) => (g[j] += grids[i][j])));
    f.landed = true;
    return {
      row,
      record: f.score > before,
      unlocked: pilots.filter((p) => p.at > before && p.at <= f.score),
    };
  }
  function skyCode(seed, score) {
    return '#sky=1-' + (seed >>> 0).toString(36) + '-' + score.toString(36);
  }
  function readSky(hash) {
    const m = /^#sky=1-([a-z0-9]{1,7})-([a-z0-9]{1,2})$/.exec(hash);
    if (!m) return;
    const seed = parseInt(m[1], 36),
      score = parseInt(m[2], 36);
    if (seed <= 0xffffffff && score <= 100) return { seed, score };
  }
  Object.assign(S, {
    skySizes: sizes,
    skyLegs: legs,
    pilots,
    emptyFlight,
    cleanFlight,
    flightLeg,
    newFlight,
    fly,
    landFlight,
    checkpoint,
    resumeFlight,
    replayFlight,
    skyCode,
    readSky,
  });
})(Game);
