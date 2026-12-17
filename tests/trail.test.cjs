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
const fresh = () => Object.assign(S.db, S.empty());
const answer = (scene, miss = -1) =>
  scene.questions.map((q, i) => ({
    given: i === miss ? null : q.answer,
    expired: i === miss,
    ms: 770,
    fraction: 0.4,
  }));
const arrows = (scene) =>
  S.arrowSet(scene.seed, scene.opts.interference).map(({ target }) => ({ choice: target, ms: 220 }));
function play(g, spec, seed, miss) {
  const scene = S.deal(spec, seed, g.prev);
  const answers = answer(scene, miss);
  const grade = S.evaluate(scene, answers, scene.matches, 0.5, arrows(scene));
  const rec = { scene, answers, marked: scene.matches, grade };
  rec.entry = S.record(g, rec);
  g.results.push(rec);
  g.prev = { kind: scene.questions[0].kind, rule: scene.rule?.key };
  return rec;
}
test('Corners follow the move guide. Every legal transform is invertible, including rectangular boards', () => {
  const inverse = { cw: 'ccw', ccw: 'cw', half: 'half', across: 'across', down: 'down' };
  assert.deepEqual(
    ['cw', 'ccw', 'half', 'across', 'down'].map((m) => S.moveSpot(2, 4, m)),
    [0, 3, 1, 3, 0]
  );
  assert.deepEqual(
    S.seq(6).map((i) => S.moveSpot(i, 6, 'across')),
    [2, 1, 0, 5, 4, 3]
  );
  assert.deepEqual(
    S.seq(6).map((i) => S.moveSpot(i, 6, 'down')),
    [3, 4, 5, 0, 1, 2]
  );
  for (const n of S.scenes)
    for (const m of Object.keys(S.moves)) {
      if (!Number.isInteger(Math.sqrt(n)) && ['cw', 'ccw'].includes(m)) {
        assert.throws(() => S.moveSpot(0, n, m));
        continue;
      }
      const result = S.seq(n).map((i) => S.moveSpot(i, n, m));
      assert.deepEqual(
        result.map((i) => S.moveSpot(i, n, inverse[m])),
        S.seq(n)
      );
    }
});
test('Moves never ask for a fixed point, repeat a target or drop a card across the seven grid sizes', () => {
  for (const mode of ['turn', 'mirror'])
    for (const count of S.scenes)
      for (const depth of [1, 2, 3]) {
        const spec = S.practice({ ...S.defaultCustom(), mode, count, depth, questions: 2 }, 0, []);
        for (let i = 0; i < 80; i++) {
          const scene = S.deal(spec, i, {});
          assert.equal(scene.moves.length, depth === 3 ? 2 : 1);
          assert(S.validMoves(scene.moves, spec));
          assert.equal(new Set(scene.after.map((o) => o.id)).size, count);
          assert.equal(new Set(scene.questions.map((q) => q.origin)).size, 2);
          for (const q of scene.questions) {
            assert.equal(q.kind, mode);
            assert.notEqual(q.answer[0], q.origin);
            assert.equal(scene.before[q.origin], scene.after[q.answer[0]]);
          }
          assert.equal(S.evaluate(scene, answer(scene), []).score, 1);
          assert.equal(S.evaluate(scene, answer(scene, 1), []).score, 0.5);
        }
      }
});
test('All 25 stages have three fully playable boards with fresh deals, valid replays and independent records', () => {
  fresh();
  assert.equal(S.stages.length, 25);
  assert.equal(S.stages.length, S.worlds.length * S.perWorld);
  const original = structuredClone(S.db.player);
  assert.equal(S.trailPlan(0)[0].study, 0);
  assert.equal(S.trailPlan(0)[0].answer, 0);
  for (const stage of S.seq(25)) {
    const plan = S.trailPlan(stage);
    assert.equal(plan.length, 3);
    const g = { id: 1000 + stage, stage, mode: 'trail', total: 3, results: [], prev: {}, studyMs: 1777 };
    for (const [index, spec] of plan.entries()) {
      for (let i = 0; i < 25; i++) {
        const s = S.deal(spec, i * 4321, {});
        assert.equal(s.questions.length, spec.questions);
        assert.equal(s.questions[0].kind, spec.target);
        assert.equal(S.update(S.db.player, spec, 1, 0.1), null);
        assert.equal(S.evaluate(s, answer(s), s.matches, 0.5, arrows(s)).score, 1);
      }
      const r = play(g, spec, stage * 7 + index);
      assert.equal(r.entry.stage, stage);
      assert.equal(r.grade.score, 1);
      Object.assign(S.db, S.normalize(JSON.parse(JSON.stringify(S.db))));
      const partial = S.trailResume(stage);
      assert.equal(partial.length, index === 2 ? 0 : index + 1);
      if (partial.length) assert.deepEqual(partial.at(-1).scene.before, r.scene.before);
    }
    assert.equal(S.finishStage(stage, g.results).firstClear, true);
    assert.equal(S.trailStatus().cleared, stage + 1);
  }
  assert.deepEqual(S.db.player, original);
  assert.deepEqual(S.trailStatus(), { cleared: 25, current: 24, stars: 75 });
  assert.equal(S.db.journal.filter((r) => S.reconstruct(r)).length, 75);
  assert.deepEqual(S.cleanTrail(S.db.trail), S.db.trail);
  assert.equal(S.normalize({ ...S.db, scenery: 5 }).scenery, 5);
  assert.equal(S.normalize({ ...S.db, trail: [], scenery: 4 }).scenery, 0);
  S.db.journal = [];
  assert.equal(S.normalize(S.db).trail.length, 25);
});
test('Stage stars are per run. A failed retry cannot erase a clear, a faster perfect run or a later chapter', () => {
  const record = [];
  const attempt = (score, time = 500) =>
    S.seq(3).map((i) => ({
      grade: { score: i < score ? 1 : 0.75 },
      entry: { items: [], study: time, ms: 0 },
    }));
  assert.equal(S.finishStage(1, attempt(3), record), undefined);
  assert.equal(S.finishStage(0, attempt(3).slice(1), record), undefined);
  for (let i = 0; i < 2; i++) S.finishStage(0, attempt(1), record);
  assert.equal(S.trailStatus(record).cleared, 0);
  assert.equal(S.finishStage(0, attempt(2), record).firstClear, true);
  S.finishStage(1, attempt(3), record);
  S.finishStage(0, attempt(3), record);
  assert.equal(S.finishStage(0, attempt(3, 410), record).faster, true);
  S.finishStage(0, attempt(0), record);
  assert.equal(record[0].bestMs, 1230);
  assert.deepEqual(S.trailStatus(record), { cleared: 2, current: 2, stars: 6 });
  assert.deepEqual(S.cleanTrail([{ stars: 1, tries: 1 }, ...record]), [{ stars: 1, tries: 1, bestMs: null }]);
  for (const bad of [null, {}, 'test', [{ stars: 42, tries: 3 }], [{ stars: 2, tries: null }]])
    assert.deepEqual(S.cleanTrail(bad), []);
});
test('New challenge modes reproduce exact moves. Mistake practice changes the deck and retains the movement', () => {
  fresh();
  for (const mode of ['turn', 'mirror']) {
    const options = { ...S.defaultCustom(), mode, depth: 3, questions: 2, interference: 3, rounds: 2 };
    const match = S.matchPlan(options, 312);
    const link = S.matchCode(match, [0.625, 1]);
    const remote = S.parseMatch(link);
    assert.deepEqual(remote.rounds, match.rounds);
    const { spec, seed } = remote.rounds[0];
    const g = { mode: 'custom', match, id: 123, total: 2, prev: {}, results: [], studyMs: 1750 };
    const original = play(g, spec, seed, 1);
    const drill = S.drill(original.entry);
    const trial = play({ ...g, mode: 'focus', match: null, results: [], id: 125 }, drill, seed + 154);
    assert.notDeepEqual(trial.scene.before, original.scene.before);
    assert.deepEqual(trial.scene.moves, original.scene.moves);
    const row = S.normalize(S.db).journal.at(-1);
    assert.deepEqual(S.reconstruct(row).scene.moves, original.scene.moves);
    row.replay.opts.repeatMoves = ['invalid', 'half'];
    const safe = S.normalize({ ...S.db, journal: [row] }).journal[0];
    assert.equal(safe.replay.opts.repeatMoves, undefined);
    assert.equal(S.normalize({ ...S.db, custom: options }).custom.mode, mode);
  }
});
test('Adaptive turns open at 16 and mirrors at 17 while overdue practice takes priority', () => {
  const p = S.fresh();
  p.rounds = 60;
  p.seen = Object.keys(S.signals);
  for (const lane of Object.values(p.skills)) Object.assign(lane, { attempts: 6, last: 60, rank: 9 });
  p.skills.space.last = 1;
  p.points = S.goal(15);
  assert.equal(S.adaptive(p).target, undefined);
  p.points = S.goal(16);
  assert.equal(S.adaptive(p).target, 'turn');
  p.points = S.goal(17);
  assert.equal(S.adaptive(p).target, 'mirror');
  p.revisit = [{ key: 'space', kind: 'where', due: 58 }];
  assert.equal(S.adaptive(p).target, 'where');
});

test('Animate effects controls both card hiding and the Turn cue under either device setting', () => {
  const { runInNewContext } = require('node:vm');
  const { readFileSync } = require('node:fs');
  for (const reduce of [false, true]) {
    const game = { ...S, db: S.empty(), act: () => '' };
    const env = {
      Game: game,
      matchMedia: () => ({ matches: reduce }),
      getComputedStyle: () => ({ columnGap: '10px' }),
    };
    for (const file of ['icons', 'motion', 'turns'])
      runInNewContext(readFileSync(require.resolve('../src/ui/' + file + '.js'), 'utf8'), env);
    const root = {
      querySelector: () => ({
        children: Array(4),
        getBoundingClientRect: () => ({ x: 0, y: 0, width: 200, height: 200 }),
      }),
    };
    const round = { turn: 0, scene: { moves: ['cw'], opts: { count: 4 } } };
    for (const enabled of [true, false, true]) {
      game.db.options.motion = enabled;
      assert.equal(game.coverCards(root).includes('hideBoard'), enabled);
      assert.equal(game.moveCover(round).match(/class="covers"/g).length, enabled ? 1 : 2);
    }
  }
});
