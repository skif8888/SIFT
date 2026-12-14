const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
for (const name of ['cards', 'progression', 'rules', 'questions', 'scoring'])
  require('../src/engine/' + name + '.js');
const S = Game;
test('all registered illustrations ship with the game', () => {
  assert.equal(S.cards.length, 48);
  assert.equal(new Set(S.cards.map((c) => c.id)).size, 48);
  S.cards.forEach((c) =>
    assert.ok(fs.existsSync(path.resolve(__dirname, '../assets/cards/' + c.id + '.svg')), c.id)
  );
});
test('starter deals four objects, two answers and no timer', () => {
  const player = S.fresh(),
    first = S.adaptive(player);
  const scene = S.generate(first, 10);
  assert.equal(first.key, 'recall');
  assert.equal(first.count, 4);
  assert.equal(scene.questions[0].options.length, 2);
  assert.equal(first.study + first.answer, 0);
  S.update(player, first, 1, 0.6);
  assert.equal(S.adaptive(player).key, 'space');
});
test('fast and steady wins promote a single skill independently', () => {
  for (const [speed, turns] of [
    [0.25, 2],
    [0.86, 3],
  ]) {
    const p = S.fresh();
    const spec = { key: 'recall' };
    for (let i = 0; i < turns; i++) S.update(p, spec, 1, speed);
    assert.equal(p.skills.recall.rank, 1);
    assert.equal(p.skills.space.rank, 0);
    const points = p.points;
    for (let i = 0; i < 2; i++) S.update(p, spec, 0, 1);
    assert.equal(p.skills.recall.rank, 0);
    assert.equal(p.skills.recall.best, 1);
    assert.equal(p.points, points);
    assert(p.skills.recall.assist > 0);
  }
});
test('custom practice cannot change adaptive history', () => {
  const p = S.fresh();
  const opts = S.practice(S.defaultCustom(), 0, ['space']);
  assert.equal(S.update(p, opts, 1, 0.3), null);
  assert.deepEqual(p, S.fresh());
});
test('classic sequences alternate recall and mental swaps', () => {
  const settings = { ...S.defaultCustom(), mode: 'classic', swaps: 2 };
  const spec = S.seq(6).map((i) => S.practice(settings, i, []));
  assert.deepEqual(
    spec.map((x) => x.key),
    ['recall', 'swap', 'space', 'swap', 'signal', 'swap']
  );
  assert.deepEqual(
    spec.map((x) => x.swaps),
    [0, 2, 0, 2, 0, 2]
  );
});
test('each mental trade changes two distinct spots, carrying the whole card', () => {
  for (const count of S.scenes) {
    const s = S.generate(S.practice({ ...S.defaultCustom(), mode: 'swap', count, swaps: 2 }, 0, []), count);
    assert.equal(new Set(s.moved).size, 4);
    for (const [left, right] of s.swaps) {
      assert.equal(s.after[left], s.before[right]);
      assert.equal(s.after[right], s.before[left]);
    }
  }
});
test('mixed accuracy still unlocks all effects and visits every skill', () => {
  const p = S.fresh(),
    rng = S.seeded(321);
  for (let i = 0; i < 180; i++) {
    const spec = S.adaptive(p, rng);
    S.update(p, spec, i % 5 === 0 ? 0 : 1, 0.67);
  }
  assert.equal(p.seen.length, 7);
  for (const skill of Object.values(p.skills)) assert.ok(skill.attempts >= 7);
});
test('scoring penalizes selecting the entire grid and ignores order', () => {
  assert.equal(S.grade([1, 2], [2, 1], 4), 1);
  assert.equal(S.grade([1, 2], [1, 2, 3, 0], 4), 0);
  assert.equal(S.grade([1, 2], [1], 4), 0.5);
  assert.equal(S.grade([1, 2], null, 4), 0);
  assert.equal(S.grade(0, null, 4), 0);
});
test('a late Schulte rule scores only the hidden answer', () => {
  const spec = S.practice({ ...S.defaultCustom(), mode: 'hunt', hidden: true, questions: 1 }, 0, []);
  const s = S.generate(spec, 35);
  assert.deepEqual(s.questions[0].answer, s.matches);
  const grade = S.evaluate(s, [{ given: s.matches, fraction: 0.3 }], []);
  assert.equal(grade.scan, null);
  assert.equal(grade.score, 1);
});
test('every side shared is horizontal or vertical without row wrap', () => {
  assert.equal(S.near(0, 4, 3), false);
  assert.equal(S.near(2, 3, 3), false);
  assert.equal(S.near(0, 3, 3), true);
  assert.equal(S.near(8, 7, 3), true);
});
