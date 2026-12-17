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
  'trail',
  'save',
])
  require('../src/engine/' + file + '.js');
const S = Game;
const config = (count, steps) => ({
  ...S.defaultCustom(),
  mode: 'pairs',
  count,
  steps,
  questions: 2,
  reverse: true,
  study: 2,
});
const board = (count, steps, seed = 421) => S.deal(S.practice(config(count, steps), 0, []), seed, {});
const answer = (given, expired = false) => [
  { given, expired, ms: expired ? 12000 : 1850, fraction: expired ? 1 : 0.2 },
];
const play = (scene, given, expired = false) => {
  const answers = answer(given, expired);
  const rec = { scene, answers, marked: [], grade: S.evaluate(scene, answers, []) };
  return S.record({ id: 759, mode: 'custom', total: 1, results: [], prev: {}, studyMs: 4200 }, rec);
};
test('Every flash has unique partners and one answer in each shuffled column, on all grids', () => {
  let straight = false,
    crossed = false;
  for (const count of S.scenes)
    for (const steps of [2, 3, 4, 5, 8])
      for (let seed = 0; seed < 25; seed++) {
        const scene = board(count, steps, seed),
          q = scene.questions[0];
        const n = Math.min(5, Math.floor(count / 2), steps);
        assert.equal(scene.opts.target, 'pairs');
        assert.equal(scene.opts.questions, 1);
        assert.equal(scene.opts.reverse, false);
        assert.deepEqual(scene.opts.cues, []);
        assert.ok(scene.opts.study >= 0.55 + 0.94 * n);
        assert.equal(scene.pairs.length, n);
        assert.equal(new Set(scene.pairs.flat()).size, 2 * n);
        assert.equal(scene.questions.length, 1);
        assert.equal(q.format, 'pairs');
        assert.deepEqual([...q.answer].sort(), S.seq(n));
        const links = new Map(scene.pairs);
        for (const [i, left] of q.left.entries()) {
          assert.equal(q.right[q.answer[i]], links.get(left));
          assert.ok(scene.before[left] && scene.before[links.get(left)]);
        }
        assert.equal(S.evaluate(scene, answer(q.answer), []).score, 1);
        if (n === 2) {
          straight ||= q.answer[0] === 0;
          crossed ||= q.answer[0] === 1;
        }
      }
  assert(straight && crossed);
});
test('Credit follows the right partner even after a timeout, without accepting duplicate or invalid links', () => {
  const s = board(12, 5),
    a = s.questions[0].answer;
  const score = (v) => S.evaluate(s, answer(v, true), []).score;
  assert.equal(score([null, a[1], null, a[3], a[4]]), 0.6);
  assert.equal(score([a[0], a[2], a[1], a[3], a[4]]), 0.6);
  assert.equal(score([a[0]]), 0.2);
  for (const v of [null, [], [a[0], a[0]], [a[0], 5], [a[0], -1], [a[0], '1'], [...a, null]])
    assert.equal(score(v), 0);
});
test('Missed flashes stay in presentation order across a save, history filters, and fresh practice', () => {
  const scene = board(16, 5, 1),
    q = scene.questions[0];
  const i = q.left.indexOf(scene.pairs[1][0]);
  assert.notEqual(i, 1);
  const v = q.answer.slice();
  v[i] = null;
  const rows = [play(scene, q.answer), play(scene, v, true), play(board(6, 3), null, true)];
  const saved = S.cleanJournal(JSON.parse(JSON.stringify(rows)));
  const rec = S.reconstruct(saved[1]);
  assert.deepEqual(rec.scene.pairs, scene.pairs);
  assert.deepEqual(rec.answers[0].given, v);
  assert.equal(rec.grade.score, 0.8);
  assert(rec.answers[0].expired);
  const [big, small] = S.pairHistory([...saved, { ...saved[0], replay: undefined }]);
  assert.equal(big.rounds, 2);
  assert.deepEqual(
    big.slots.map((slot) => slot.hits),
    [2, 1, 2, 2, 2]
  );
  assert.equal(big.slots[1].miss, saved[1]);
  assert.deepEqual(
    small.slots.map((slot) => slot.hits),
    [0, 0, 0]
  );
  assert.equal(S.pairHistory([saved[2]]).length, 1);
  const drill = S.drill(saved[1]);
  const fresh = S.deal(drill, 850, {});
  assert.equal(fresh.pairs.length, 5);
  assert.notDeepEqual(fresh.pairs, scene.pairs);
  assert.equal(S.update(S.db.player, drill, 1, 0.1), null);
  const bad = structuredClone(saved[1]);
  bad.replay.answers[0] = [0, 0, 27, null, 2];
  assert.deepEqual(S.cleanJournal([bad])[0].replay.answers[0], [0, null, null, null, 2]);
});
test('Pairs previews and shared challenges retain count, timing, arrow settings and exact deals', () => {
  const plan = S.previewPlan(18);
  assert.deepEqual(
    plan.map((spec) => S.deal(spec, 231, {}).pairs.length),
    [2, 3, 4]
  );
  for (const count of S.scenes) {
    const game = S.matchPlan({ ...config(count, 5), rounds: 3, interference: 3 }, 928215);
    const shared = S.parseMatch(S.matchCode(game, [1, 0.25, 0.6]));
    assert.equal(shared.options.mode, 'pairs');
    assert.deepEqual(shared.rounds, game.rounds);
    assert.deepEqual(shared.scores, [1, 0.25, 0.6]);
    for (const [i, r] of shared.rounds.entries()) {
      const a = S.deal(r.spec, r.seed, {}),
        b = S.deal(game.rounds[i].spec, game.rounds[i].seed, {});
      assert.equal(a.opts.interference, 3);
      assert.deepEqual(a.pairs, b.pairs);
      assert.deepEqual(a.questions, b.questions);
    }
  }
});
test('Pairs unlocks at 18 in Sequence, gives due reviews priority and leaves prior Trail completion intact', () => {
  const p = S.fresh();
  p.rounds = 60;
  p.seen = Object.keys(S.signals);
  for (const lane of Object.values(p.skills)) Object.assign(lane, { attempts: 7, last: 60, rank: 9 });
  p.skills.sequence.last = 1;
  p.points = S.goal(17);
  assert.equal(S.adaptive(p).target, undefined);
  p.points = S.goal(18);
  assert.equal(S.adaptive(p).target, 'pairs');
  p.revisit = [{ key: 'sequence', kind: 'order', due: 59 }];
  assert.equal(S.adaptive(p).target, 'order');
  p.skills.sequence.attempts++;
  p.revisit[0].kind = 'pairs';
  assert.equal(S.adaptive(p).target, 'pairs');
  const old = S.empty();
  old.trail = S.seq(20).map(() => ({ tries: 1, stars: 3, bestMs: 15000 }));
  old.scenery = 4;
  const migrated = S.normalize(old);
  assert.equal(migrated.scenery, 4);
  assert.deepEqual(S.trailStatus(migrated.trail), { cleared: 20, current: 20, stars: 60 });
  assert.equal(S.trailPlan(20)[0].target, 'pairs');
});
