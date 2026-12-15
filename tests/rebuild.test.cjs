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
require('../src/ui/restore.js');
const S = Game;
const practice = (mode, extra = {}) => S.practice({ ...S.defaultCustom(), mode, ...extra }, 0, []);
const rebuild = (n, depth, seed) => S.deal(practice('restore', { count: n, depth, questions: 2 }), seed, {});
const answer = (given, expired = false) => ({ given, expired, ms: 321, fraction: 0.4 });
function reset() {
  Object.assign(S.db, S.empty());
}
function store(g, scene, answers) {
  const grade = S.evaluate(scene, answers, scene.matches);
  const rec = { scene, answers, grade, marked: scene.matches };
  rec.entry = S.record(g, rec);
  g.results.push(rec);
  g.prev = { kind: scene.questions[0].kind, rule: scene.rule?.key };
  return rec.entry;
}
const session = (match = null) => ({
  mode: 'custom',
  match,
  id: 123,
  total: match?.rounds.length || 1,
  prev: {},
  results: [],
  studyMs: 800,
});
test('Rebuild has one solution and exactly the advertised gaps, decoys and partial credit', () => {
  for (const n of S.scenes)
    for (let d = 1; d <= 3; d++)
      for (let seed = 0; seed < 70; seed++) {
        const s = rebuild(n, d, seed),
          q = s.questions[0];
        assert.equal(s.opts.key, 'space');
        assert.equal(s.questions.length, 1);
        assert.equal(q.focus.length, Math.min(n - 1, [2, 3, 5][d - 1]));
        assert.equal(new Set(q.focus).size, q.focus.length);
        assert.equal(q.tray.length, q.focus.length + Number(d > 1));
        assert.equal(new Set(q.tray.map((c) => c.id)).size, q.tray.length);
        assert.deepEqual(
          q.answer.map((i) => q.tray[i].id),
          q.focus.map((i) => s.before[i].id)
        );
        assert.equal(
          q.tray.filter((card) => !s.before.some((item) => item.id === card.id)).length,
          Number(d > 1)
        );
        assert(q.tray.every((c) => !c.cue && !c.color));
        const grade = (a) => S.evaluate(s, [answer(a)], []).score;
        assert.equal(grade(q.answer), 1);
        assert.equal(grade(null), 0);
        assert.equal(grade([...q.answer, 0]), 0);
        assert.equal(
          grade(q.answer.map((v, i) => (i === 0 ? null : v))),
          (q.focus.length - 1) / q.focus.length
        );
        assert.equal(grade([...q.answer.slice(1), q.answer[0]]), 0);
      }
});
test('Moving, swapping and replacing never duplicate a piece or mutate undo history', () => {
  const a = [3, 0, null, 1];
  assert.deepEqual(S.placePiece(a, 2, 3), [null, 0, 3, 1]);
  assert.deepEqual(S.placePiece(a, 0, 0), [0, 3, null, 1]);
  assert.deepEqual(S.placePiece(a, 1, 2), [3, 2, null, 1]);
  assert.deepEqual(S.placePiece(a, 0, 3), a);
  assert.deepEqual(a, [3, 0, null, 1]);
});
test('Timeout gaps survive export and import without shifting, and the original board is unchanged', () => {
  reset();
  const scene = rebuild(16, 3, 123),
    q = scene.questions[0],
    given = q.answer.map((v, i) => (i % 2 ? v : null));
  const row = store(session(), scene, [answer(given, true)]);
  const exported = S.normalize(JSON.parse(JSON.stringify(S.db)));
  const replay = S.reconstruct(exported.journal[0]);
  assert.equal(replay.grade.score, 2 / 5);
  assert.deepEqual(replay.answers[0].given, given);
  const yours = S.restoreReview(scene, q, given, true),
    original = S.restoreReview(scene, q, given, false);
  assert.equal(yours.right, 2);
  assert.equal(yours.cards.filter((x) => x === null).length, 3);
  assert.deepEqual(original.cards, replay.scene.before);
  const drill = S.drill(row);
  assert.equal(S.deal(drill, 666, {}).questions[0].kind, 'restore');
  assert.equal(S.update(S.db.player, drill, 1, 0.1), null);
  row.replay.answers[0] = [0, 0, 1000, 3, '4'];
  assert.deepEqual(S.cleanJournal([row])[0].replay.answers[0], [0, null, null, 3, null]);
});
test('Level 15 adds Rebuild to Positions and never jumps ahead of an overdue miss', () => {
  const p = S.fresh();
  p.rounds = 60;
  p.points = S.goal(15) - 1;
  p.seen = Object.keys(S.signals);
  for (const lane of Object.values(p.skills)) Object.assign(lane, { attempts: 8, last: 60, rank: 9 });
  p.skills.space.last = 0;
  assert.notEqual(S.adaptive(p).target, 'restore');
  p.points++;
  const spec = S.adaptive(p);
  assert.equal(spec.target, 'restore');
  assert.equal(spec.questions, 1);
  assert.equal(S.deal(spec, 1, {}).questions[0].kind, 'restore');
  p.revisit = [{ key: 'space', kind: 'where', due: 55 }];
  assert.equal(S.adaptive(p).target, 'where');
});
test('Shared games preserve every question and board, independent of settings and unseeded randomness', () => {
  reset();
  const before = JSON.stringify(S.db);
  const random = Math.random;
  try {
    Math.random = () => {
      throw Error('unseeded random');
    };
    for (const mode of ['classic', 'mixed', 'restore', 'change', ...Object.keys(S.skills)])
      for (const seed of [0, 1, 712, 0xffffffff]) {
        const c = {
          ...S.defaultCustom(),
          mode,
          depth: 3,
          rounds: 24,
          count: 25,
          swaps: 2,
          steps: 8,
          hidden: true,
          reverse: true,
          questions: 2,
          study: 30,
          answer: 30,
          cues: Object.keys(S.signals).reverse(),
        };
        const a = S.matchPlan(c, seed);
        const scores = S.seq(24).map((i) => [0, 0.333, 0.625, 1][i % 4]);
        const code = S.matchCode(a, scores);
        assert(code.length <= 80);
        const b = S.parseMatch(code);
        assert.deepEqual(b.scores, scores);
        assert.deepEqual(b.rounds, a.rounds);
        let prevA = {},
          prevB = {};
        for (let i = 0; i < 24; i++) {
          const round = a.rounds[i],
            copy = b.rounds[i];
          const s = S.deal(round.spec, round.seed, prevA),
            other = S.deal(copy.spec, copy.seed, prevB);
          assert.deepEqual(s, other);
          prevA = { kind: s.questions[0].kind, rule: s.rule?.key };
          prevB = { kind: other.questions[0].kind, rule: other.rule?.key };
        }
      }
  } finally {
    Math.random = random;
  }
  assert.equal(JSON.stringify(S.db), before);
});
test('Only complete custom runs get share codes. Unknown, malformed and oversized codes are ignored', () => {
  reset();
  const plan = S.matchPlan({ ...S.defaultCustom(), mode: 'restore', rounds: 2 }, 36);
  const g = session(plan);
  for (const r of plan.rounds) {
    const s = S.deal(r.spec, r.seed, g.prev);
    store(g, s, [answer(s.questions[0].answer)]);
  }
  assert(!g.results[0].entry.challenge);
  const link = g.results[1].entry.challenge;
  assert.deepEqual(S.parseMatch(link).scores, [1, 1]);
  assert.equal(S.normalize(S.db).journal[1].challenge, link);
  for (const invalid of [
    null,
    {},
    'javascript:alert(1)',
    link + 'x',
    link + '\n',
    link.slice(0, -2),
    link.replace('=1-', '=2-'),
    link.replace('=1-10-', '=1-zzzzzzz-'),
    link.replace('=1-10-', '=1-10-z'),
    link.slice(0, -2) + 'zz',
    'x'.repeat(10000),
  ])
    assert.equal(S.parseMatch(invalid), null);
  S.db.journal[1].challenge = '<svg onload=bad>';
  assert.equal(S.normalize(S.db).journal[1].challenge, undefined);
});
test('Position maps count the requested slots, including reverse order and blanks, per grid size', () => {
  reset();
  const s = rebuild(9, 2, 45),
    q = s.questions[0];
  const a = store(session(), s, [answer([null, q.answer[1], q.answer[2]], true)]);
  const seq = S.deal(practice('sequence', { reverse: true, count: 6, steps: 4 }), 17, {}),
    order = seq.questions[0].answer;
  const b = store(session(), seq, [answer(order.slice(0, 2), true)]);
  const untested = S.deal(practice('recall'), 50, {});
  store(session(), untested, [answer(null)]);
  const [six, nine] = S.positionMaps(S.db.journal);
  assert.deepEqual([six.count, six.tries, six.hits], [6, 4, 2]);
  assert.equal(six.cells[order[0]].hits, 1);
  assert.equal(six.cells[order[3]].miss.row, b);
  assert.deepEqual([nine.count, nine.tries, nine.hits], [9, 3, 2]);
  assert.equal(nine.cells[q.focus[0]].miss.row, a);
  delete a.replay;
  assert.equal(S.positionMaps([a]).length, 0);
});
test('Position practice includes the selected spot on fresh replayable boards', () => {
  reset();
  assert.deepEqual(S.positionPlan(4, 4), []);
  for (const n of S.scenes)
    for (let pos = 0; pos < n; pos++) {
      const plan = S.positionPlan(n, pos);
      assert.equal(plan.length, 4);
      for (const [i, spec] of plan.entries()) {
        const scene = S.deal(spec, i + pos * 200, {}),
          q = scene.questions[0];
        assert.equal(scene.seed, i + pos * 200);
        if (i % 2 === 0) assert(q.focus.includes(pos));
        const row = store(session(), scene, [answer(q.answer)]);
        assert.deepEqual(S.reconstruct(row).scene.questions, [q]);
        assert.deepEqual(S.reconstruct(S.cleanJournal([row])[0]).scene.questions, [q]);
      }
    }
  assert.deepEqual(S.db.player, S.fresh());
});
