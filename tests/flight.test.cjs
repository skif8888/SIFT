const test = require('node:test');
const assert = require('node:assert/strict');
const disk = {};
global.localStorage = { getItem: (k) => disk[k], setItem: (k, v) => (disk[k] = v) };
for (const m of [
  'cards',
  'progression',
  'rules',
  'questions',
  'scoring',
  'training',
  'daily',
  'match',
  'journal',
  'positions',
  'trail',
  'flight',
  'save',
])
  require('../src/engine/' + m + '.js');
const S = Game;
const clone = (x) => JSON.parse(JSON.stringify(x));
const hit = (f) => S.fly(f, f.leg.turns[f.index].spot, 450);
test('All ten skies have distinct pictures and exactly one change per turn', () => {
  assert.equal(S.skyLegs.length, 10);
  assert.equal(
    S.skyLegs.reduce((n, x) => n + x.count, 0),
    100
  );
  for (let seed = 0; seed < 140; seed++) {
    const f = S.newFlight(seed);
    for (let level = 0; level < 10; level++) {
      const { size, turns } = f.leg,
        seen = new Set(turns[0].board.map((x) => x.id)),
        spots = new Set();
      assert.equal(seen.size, size);
      for (const [index, t] of turns.entries()) {
        assert.ok(t.target.id);
        assert.equal(t.board[t.spot], t.target);
        assert.equal(t.updated, spots.has(t.spot));
        spots.add(t.spot);
        assert.equal(f.level, level);
        assert.equal(f.index, index);
        assert.equal(hit(f).hit, true);
        if (index === turns.length - 1) {
          assert.equal(t.update, null);
          continue;
        }
        assert.ok(t.update.id);
        assert.equal(seen.has(t.update.id), false);
        seen.add(t.update.id);
        const next = turns[index + 1];
        assert.notEqual(next.spot, t.spot);
        for (let p = 0; p < size; p++) assert.equal(next.board[p], p === t.spot ? t.update : t.board[p]);
      }
      assert.ok(turns.some((t) => t.updated));
    }
    assert.equal(f.score, 100);
    assert.equal(f.hearts, 3);
    assert.equal(f.longest, 100);
    assert.ok(f.done);
    assert.equal(S.fly(f, 1), null);
  }
});
test('A missed turn leaves the route unchanged. Only a perfect board restores a heart.', () => {
  const a = S.newFlight(42),
    b = S.newFlight(42);
  for (let i = 0; i < 14; i++) {
    const ta = a.leg.turns[a.index];
    assert.deepEqual(ta, b.leg.turns[b.index]);
    hit(a);
    const report = i === 0 ? S.fly(b, (ta.spot + 1) % 4) : hit(b);
    assert.equal(report.heart, i === 13);
    assert.equal(b.hearts, i === 13 ? 3 : 2);
  }
  assert.equal(b.score, 13);
  assert.equal(b.longest, 13);
  assert.equal(b.level, 2);
});
test('Three misses end the run. Timed out pictures are exact in review and duplicate actions stay inert.', () => {
  const f = S.newFlight(120);
  for (const x of [undefined, 0.5, -2, 4, NaN, '2']) assert.equal(S.fly(f, x), null);
  assert.deepEqual(f.picks, []);
  hit(f);
  const target = f.leg.turns[1].target;
  for (let i = 0; i < 3; i++) S.fly(f, -1, 10000);
  assert.equal(f.ms, 18450);
  assert.equal(f.hearts, 0);
  assert.equal(S.fly(f, 3), null);
  const stats = S.emptyFlight();
  const { row } = S.landFlight(stats, f, 1234);
  assert.equal(row.clear, false);
  assert.equal(S.landFlight(stats, f), undefined);
  assert.equal(stats.flights, 1);
  const replay = S.replayFlight(row);
  assert.equal(replay.misses.length, 3);
  assert.deepEqual(replay.misses[0].turn.target, target);
  assert.equal(
    stats.grids.flat().reduce((a, b) => a + b),
    5
  );
  assert.equal(stats.best, 1);
});
test('Practice cannot change records or run out of time', () => {
  const stats = S.emptyFlight();
  for (const n of S.skySizes) {
    const f = S.newFlight(123, n);
    assert.equal(f.leg.study, 0);
    assert.equal(f.leg.limit, 0);
    for (let i = 0; i < Math.max(n, 8); i++) S.fly(f, (f.leg.turns[i].spot + 1) % n, 55000);
    assert.ok(f.done);
    assert.equal(f.score, 0);
    assert.equal(f.hearts, 3);
    assert.equal(S.landFlight(stats, f), undefined);
  }
  assert.deepEqual(stats, S.emptyFlight());
});
test('Flight records survive export and are bounded. Older saves start with an empty hangar.', () => {
  const db = S.empty(),
    old = clone(db);
  delete old.sky;
  assert.deepEqual(S.normalize(old).sky, S.emptyFlight());
  const first = S.newFlight(1);
  while (!first.done) hit(first);
  const result = S.landFlight(db.sky, first, 456);
  assert.equal(result.unlocked.length, 5);
  assert.equal(db.sky.best, 100);
  assert.equal(db.sky.clears, 1);
  db.sky.pilot = 5;
  assert.deepEqual(S.normalize(clone(db)).sky, db.sky);
  for (let i = 1; i <= 27; i++) {
    const f = S.newFlight(i);
    hit(f);
    S.landFlight(db.sky, f, 500 + i);
  }
  assert.equal(db.sky.flights, 28);
  assert.equal(db.sky.log.length, 24);
  assert.equal(db.sky.log[0].seed, 4);
  assert.deepEqual(S.normalize(clone(db)).sky, db.sky);
  const bad = {
    log: [null, { picks: [0] }, { seed: 0, picks: [-1, -1, -1, 2] }, { seed: 1, picks: [0], score: 100 }],
    pilot: 3,
    grids: [[8, 0, 9, 0]],
  };
  const recovered = S.cleanFlight(bad);
  assert.equal(recovered.pilot, 0);
  assert.equal(recovered.log.length, 1);
  assert.ok(recovered.log[0].score <= 1);
  assert.deepEqual(recovered.grids[0], [0, 0, 0, 0]);
});
test('Versioned friend links accept only a uint32 route and a score of 0–100', () => {
  for (const seed of [0, 42, 0xffffffff])
    for (const score of [0, 27, 100]) {
      assert.deepEqual(S.readSky(S.skyCode(seed, score)), { seed, score });
    }
  for (const v of [
    '#sky=2-0-0',
    '#sky=1-0-2t',
    '#sky=1-zzzzzzz-1',
    '#sky=1-5-3/',
    '#sky=1-5-123',
    '#sky=1--1-1',
  ])
    assert.equal(S.readSky(v), undefined);
});
test('Daily calendar respects month, year and leap-day boundaries. Scores share the chosen day.', () => {
  const day = '2026-01-03',
    days = S.dailyWindow(day);
  assert.equal(days.length, 28);
  assert.equal(days[0], '2025-12-07');
  assert.equal(days.at(-1), day);
  assert.ok(S.dailyWindow('2024-03-01').includes('2024-02-29'));
  assert.deepEqual(S.dailyWindow('2025-02-29'), []);
  assert.ok(!days.includes('2026-01-04'));
  const rows = Array.from({ length: 6 }, () => ({ day: days[0], items: [], score: 1, study: 0, ms: 0 }));
  assert.ok(S.dailyShare(rows, day).endsWith('#daily=2025-12-07'));
  assert.ok(S.dailyShare(rows, days[0]).endsWith('#daily'));
});

test('Only cleared skies survive reload. A continued run uses the exact route, times and remaining hearts.', () => {
  const f = S.newFlight(855),
    db = S.empty();
  assert.equal(S.checkpoint(f), null);
  S.fly(f, -1, 6100);
  for (let i = 1; i < 6; i++) hit(f);
  const point = S.checkpoint(f);
  db.sky.pending = point;
  assert.equal(point.level, 1);
  hit(f);
  assert.equal(S.checkpoint(f), null);
  assert.equal(point.picks.length, 6);
  const saved = S.normalize(clone(db)).sky;
  assert.deepEqual(saved.pending, point);
  const resumed = S.resumeFlight(saved.pending);
  assert.equal(resumed.hearts, 2);
  hit(resumed);
  assert.deepEqual(resumed, f);
  S.landFlight(saved, resumed);
  assert.equal(saved.pending, null);
  assert.equal(saved.flights, 1);
  assert.equal(S.cleanFlight({ pending: { ...point, picks: point.picks.slice(0, 5) } }).pending, null);
  assert.equal(S.cleanFlight({ pending: { ...point, picks: [-1, -1, -1] } }).pending, null);
  assert.equal(S.cleanFlight({ pending: { ...point, score: 100, level: 57 } }).pending.score, 5);
});
