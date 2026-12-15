const assert = require('node:assert/strict');
const test = require('node:test');
global.localStorage = { getItem: () => null, setItem: () => {} };
for (const file of [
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
  'save',
])
  require('../src/engine/' + file + '.js');
const S = Game;
const game = (interference, mode = 'restore') => ({ ...S.defaultCustom(), interference, mode, rounds: 1 });
const board = (spec, seed = 12) => S.deal(S.practice(spec, 0, []), seed, {});
const perfect = (s) => s.questions.map((q) => ({ given: q.answer, expired: false, ms: 1900, fraction: 0.3 }));
const directions = (s) =>
  S.arrowSet(s.seed, s.opts.interference).map(({ target }, i) => ({ choice: target, ms: 200 + i * 50 }));
test('Interference uses its own stream and preserves the original board, swaps, prompts and path', () => {
  for (const mode of ['classic', 'restore', 'change', ...Object.keys(S.skills)]) {
    for (const n of [1, 3, 5])
      for (let seed = 0; seed < 20; seed++) {
        const a = board(game(0, mode), seed),
          b = board(game(n, mode), seed);
        for (const key of ['before', 'after', 'questions', 'path', 'swaps', 'matches'])
          assert.deepEqual(a[key], b[key]);
        assert.deepEqual(S.arrowSet(b.seed, n), S.arrowSet(a.seed, 5).slice(0, n));
        const g = S.evaluate(b, perfect(b), b.matches, 1, directions(b));
        assert.equal(g.score, 1);
        assert.equal(g.boardScore, 1);
        assert.equal(g.arrows.length, n);
      }
  }
  assert.deepEqual(S.arrowSet(1, 1000), []);
  assert.deepEqual(S.arrowSet(1, 0), []);
});
test('Correct, wrong, skipped and late choices count once. Study and response times remain separate', () => {
  const s = board(game(5)),
    inputs = directions(s);
  inputs[1].choice *= -1;
  inputs[2] = null;
  inputs[3].ms = S.arrowTime + 1;
  const result = S.evaluate(s, perfect(s), [], 1, inputs);
  assert.equal(result.boardScore, 1);
  assert.equal(result.score, 0.85);
  assert.equal(result.speed, 0.3);
  assert.deepEqual(
    result.arrows.map((a) => a.ms),
    [200, 250, 2000, 2000, 400]
  );
  assert.equal(S.evaluate(s, perfect(s), []).score, 0.75);
  assert.equal(S.evaluate(s, [{ given: null, fraction: 1 }], [], 1, directions(s)).score, 0.25);
  const plain = board(game(0));
  assert.equal(S.evaluate(plain, perfect(plain), [], 1, inputs).score, 1);
});
test('History retains the board, arrow results and timings. Arrow-only mistakes keep the same drill type', () => {
  Object.assign(S.db, S.empty());
  const scene = board(game(3)),
    answers = perfect(scene),
    responses = directions(scene);
  responses[1].choice *= -1;
  const grade = S.evaluate(scene, answers, [], 1, responses);
  const row = S.record(
    { id: 42, total: 1, mode: 'custom', studyMs: 6500, prev: {}, results: [] },
    { scene, answers, grade, marked: [] }
  );
  const restored = S.normalize(JSON.parse(JSON.stringify(S.db))).journal[0];
  const rec = S.reconstruct(restored);
  assert.deepEqual(rec.grade.arrows, grade.arrows);
  assert.equal(rec.grade.score, grade.score);
  const stats = S.arrowStats([restored]);
  assert.deepEqual([stats.ms, stats.count, stats.hits, stats.board], [250, 3, 2, 1]);
  assert.equal(stats.same.count + stats.opposite.count, 3);
  assert.equal(S.stats([restored]).speed, 1900);
  assert.equal(S.drill(row).target, 'restore');
  assert.equal(S.drill(row).interference, 3);
  const bad = { ...row, arrows: [{ target: 'html' }] };
  assert.equal(S.cleanJournal([bad])[0].arrows, undefined);
  assert.equal(S.normalize({ ...S.db, custom: { interference: 505 } }).custom.interference, 0);
  assert.equal(S.arrowStats([]), null);
});
test('New challenge links round trip. A link from 3.2 still selects the same settings', () => {
  const old = '#match=1-1sd78l-32au12114007-ij';
  const legacy = S.parseMatch(old);
  assert.equal(legacy.options.interference, 0);
  assert.equal(legacy.options.mode, 'restore');
  assert.equal(S.matchCode(legacy, legacy.scores), old);
  for (const interference of S.arrowCounts)
    for (const hidden of [true, false])
      for (const reverse of [true, false]) {
        const m = S.matchPlan({ ...game(interference, 'mixed'), hidden, reverse, rounds: 24 }, 0xffffffff);
        const code = S.matchCode(m, Array(24).fill(0.875));
        const parsed = S.parseMatch(code);
        assert.deepEqual(parsed.rounds, m.rounds);
        assert.deepEqual(parsed.options, m.options);
        assert.deepEqual(S.matchPlan(parsed.options, 2).options, m.options);
      }
});
test('Only practice uses the new task. Its preview leaves custom settings and adaptive progress intact', () => {
  const state = JSON.stringify(S.db),
    plan = S.interferencePlan();
  assert.deepEqual(
    plan.map((p) => p.interference),
    [1, 3, 5]
  );
  for (const spec of plan) assert.equal(S.update(S.db.player, spec, 1, 1), null);
  assert.equal(JSON.stringify(S.db), state);
  assert(!S.adaptive(S.fresh()).interference);
  for (let i = 0; i < 6; i++) assert(!S.dailyScene('2026-12-16', i).opts.interference);
  for (let i = 0; i < 12; i++) assert(!S.benchmark(i).interference);
});
