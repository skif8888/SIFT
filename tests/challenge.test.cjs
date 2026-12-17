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
  'journal',
  'save',
])
  require('../src/engine/' + m + '.js');
const S = Game;
const today = '2026-12-15';
const run = (day = today) => ({ day, mode: 'daily', id: 55, total: 6, prev: {}, results: [], studyMs: 1111 });
function save(g, scene, right = true) {
  const answers = scene.questions.map((q) => ({
    given: right ? q.answer : null,
    ms: 785,
    expired: !right,
    fraction: right ? 0.3 : 1,
  }));
  const grade = S.evaluate(scene, answers, scene.matches);
  const rec = { scene, answers, marked: scene.matches, grade };
  rec.entry = S.record(g, rec);
  g.results.push(rec);
  return rec.entry;
}
test('UTC rollover, leap-day validation and daily round bounds', () => {
  assert.equal(S.dayKey(new Date('2026-12-16T04:59:59+05:00')), today);
  assert.equal(S.dayKey(new Date('2026-12-16T05:00:00+05:00')), '2026-12-16');
  assert(S.validDay('2028-02-29'));
  for (const date of ['2026-02-29', '2026-10-90', '<b>', [], 5, null, '2026-12-15\n'])
    assert.equal(S.validDay(date), false);
  for (const index of [-1, 6, 1.5]) assert.throws(() => S.dailyScene(today, index), RangeError);
});
test('One year of daily boards covers all skills and stays deterministic without player state', () => {
  const previous = S.db;
  const rand = Math.random;
  try {
    S.db = null;
    Math.random = () => {
      throw Error('unseeded random number');
    };
    for (let d = 0; d < 365; d++) {
      const day = S.dayKey(new Date(Date.UTC(2026, 0, d + 1)));
      const seen = new Set();
      for (let i = 0; i < 6; i++) {
        const a = S.dailyScene(day, i);
        assert.equal(a.opts.key, S.dailySkills[i]);
        assert.equal(a.questions[0].kind, a.opts.target, day + ' ' + a.opts.key);
        assert.equal(a.questions.length, 1);
        assert.deepEqual(a, S.dailyScene(day, i));
        assert(a.opts.practice);
        if (i === 2)
          assert.deepEqual(new Set(a.before.map((x) => x.cue).filter(Boolean)), new Set(['wiggle', 'wave']));
        seen.add(a.opts.key);
      }
      assert.deepEqual(seen, new Set(Object.keys(S.skills)));
    }
  } finally {
    Math.random = rand;
    S.db = previous;
  }
  assert.notDeepEqual(S.dailyScene(today, 0).before, S.dailyScene('2026-12-16', 0).before);
});
test('A partial daily set resumes from a save, isolated from other modes and midnight', () => {
  Object.assign(S.db, S.empty());
  const before = structuredClone(S.db.player);
  const g = run();
  for (let i = 0; i < 6; i++) {
    const scene = S.dailyScene(today, i);
    assert.equal(S.update(S.db.player, scene.opts, 1, 0.2), null);
    save(g, scene, i !== 1);
    if (i === 2) save({ ...run(), id: 87, mode: 'test' }, S.deal(S.benchmark(0), 93, {}));
    S.save();
    Object.assign(S.db, S.normalize(JSON.parse(disk['sift.v3'])));
    const part = S.dailyRows(today);
    assert.equal(part.length, i + 1);
    assert.deepEqual(S.dailyRows('2026-12-16'), []);
    if (i < 5) assert.equal(S.dailyShare(part), '');
    for (const r of part) {
      const old = S.reconstruct(r);
      assert(old);
      assert.deepEqual(old.scene.before, g.results[r.number - 1].scene.before);
      assert.deepEqual(old.scene.questions, g.results[r.number - 1].scene.questions);
    }
  }
  assert.equal(
    S.dailyShare(S.dailyRows(today), today),
    'SIFT Daily  2026-12-15\n🟩🟥🟩🟩🟩🟩  83%\nhttps://skif8888.github.io/SIFT/#daily'
  );
  save({ ...run(), id: 22 }, S.dailyScene(today, 0));
  assert.equal(S.dailyRows(today)[0].session, 55);
  assert.deepEqual(S.db.player, before);
  assert.deepEqual(S.benchmarks(), []);
});
test('Invalid and non-contiguous daily history cannot complete a challenge', () => {
  const rows = S.dailyRows(today);
  const bad = S.normalize({ ...S.db, journal: [{ ...rows[0], day: '<img>' }, ...rows.slice(1)] });
  Object.assign(S.db, bad);
  assert(!('day' in S.db.journal[0]));
  assert.deepEqual(S.dailyRows(today), []);
});
test('Interleaved archived days keep their own progress and share links through a save', () => {
  Object.assign(S.db, S.empty());
  const recent = run(today),
    archive = { ...run('2026-11-18'), id: 57 };
  const before = structuredClone(S.db.player);
  for (let i = 0; i < 6; i++) {
    save(archive, S.dailyScene(archive.day, i));
    if (i < 3) save(recent, S.dailyScene(today, i));
  }
  S.save();
  Object.assign(S.db, S.normalize(JSON.parse(disk['sift.v3'])));
  const past = S.dailyRows(archive.day);
  assert.equal(past.length, 6);
  assert.equal(S.dailyRows(today).length, 3);
  assert.equal(S.dailyShare(S.dailyRows(today), today), '');
  assert.ok(S.dailyShare(past, today).endsWith('#daily=' + archive.day));
  assert.deepEqual(S.db.player, before);
  for (const row of past)
    assert.deepEqual(S.reconstruct(row).scene.before, S.dailyScene(archive.day, row.number - 1).before);
});
test('Changes only replaces pictures, with a unique, selectable answer for every size', () => {
  Object.assign(S.db, S.empty());
  const custom = { ...run(), mode: 'custom' };
  for (const count of S.scenes)
    for (const depth of [1, 2, 3])
      for (let i = 0; i < 30; i++) {
        const config = { ...S.defaultCustom(), mode: 'change', count, depth, questions: 2 };
        const s = S.deal(S.practice(config, i, []), 13 * i + 1, {});
        const q = s.questions[0];
        assert.equal(s.questions.length, 1);
        assert.equal(q.kind, 'change');
        assert.equal(new Set(s.after.map((c) => c.id)).size, count);
        assert.equal(q.answer.length, Math.min(depth, count < 6 ? 1 : count < 12 ? 2 : 3));
        const changes = [];
        s.before.forEach((card, j) => {
          assert.equal(card.cue, s.after[j].cue);
          assert.equal(card.color, s.after[j].color);
          if (s.after[j].id !== card.id) {
            changes.push(j);
            assert(!s.before.some((o) => o.id === s.after[j].id));
          }
        });
        assert.deepEqual(changes, q.answer);
        assert.equal(S.grade(q.answer, changes, count), 1);
        assert.equal(S.grade(q.answer, S.seq(count), count), 0);
        if (!i) {
          S.db.custom = config;
          save(custom, s);
          const exported = S.normalize(JSON.parse(JSON.stringify(S.db)));
          assert.equal(exported.custom.mode, 'change');
          const replay = S.reconstruct(exported.journal.at(-1));
          assert.deepEqual(replay.scene.after, s.after);
          assert.deepEqual(replay.scene.before, s.before);
          assert.deepEqual(replay.scene.questions, s.questions);
        }
      }
});
test('Spot the change arrives in Recall at level 14 and respects a scheduled revisit', () => {
  const player = S.fresh();
  player.rounds = 41;
  player.seen = Object.keys(S.signals);
  player.skills.recall.attempts = 8;
  for (const lane of Object.values(player.skills)) {
    lane.last = player.rounds;
    lane.attempts ||= 6;
  }
  player.skills.recall.last = 0;
  player.points = S.goal(14) - 1;
  assert.notEqual(S.adaptive(player).target, 'change');
  player.points++;
  const spec = S.adaptive(player);
  assert.equal(spec.target, 'change');
  assert.equal(S.generate(spec, 123).questions[0].kind, 'change');
  player.revisit = [{ key: 'recall', kind: 'seen', due: 40 }];
  assert.equal(S.adaptive(player).target, 'seen');
});
test('Every level offers three playable previews without touching the custom preset, ranks or XP', () => {
  const snapshot = structuredClone(S.db);
  assert.equal(S.unlocks.length, 18);
  for (let level = 1; level <= S.unlocks.length; level++) {
    const plan = S.previewPlan(level);
    assert.equal(plan.length, 3);
    for (const spec of plan)
      for (let j = 0; j < 20; j++) {
        const scene = S.deal(spec, j, {});
        assert.equal(scene.questions.length, spec.questions);
        assert.equal(S.update(S.db.player, spec, 1, 0.3), null);
        if (spec.focus) assert(scene.before.some((c) => c.cue === spec.focus));
        if (level === 13) assert.equal(scene.swaps.length, 2);
        if (level === 14) assert.equal(scene.questions[0].kind, 'change');
        if (level === 15) assert.equal(scene.questions[0].kind, 'restore');
        if (level === 16) assert.equal(scene.questions[0].kind, 'turn');
        if (level === 18) assert.equal(scene.questions[0].kind, 'pairs');
        if (level === 17) assert.equal(scene.questions[0].kind, 'mirror');
      }
  }
  assert.deepEqual(S.db, snapshot);
  assert.deepEqual(S.previewPlan(0), []);
  assert.deepEqual(S.previewPlan(19), []);
});
test('Changes awards equal credit per picture and rejects excessive picks', () => {
  const opts = S.practice({ ...S.defaultCustom(), mode: 'change', count: 9 }, 0, []);
  const scene = S.deal(opts, 816, {}),
    q = scene.questions[0];
  const off = S.seq(9).find((n) => !q.answer.includes(n));
  const result = (given) => S.evaluate(scene, [{ given, fraction: 0.5 }], []).score;
  assert.equal(result([q.answer[0], off]), 0.5);
  assert.equal(result([q.answer[0], q.answer[0]]), 0.5);
  assert.equal(result([...q.answer, off]), 0);
  assert.equal(result(null), 0);
});
