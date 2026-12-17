const test = require('node:test');
const assert = require('node:assert/strict');
let disk = {};
global.localStorage = { getItem: (k) => disk[k], setItem: (k, v) => (disk[k] = v) };
for (const m of ['cards', 'progression', 'rules', 'questions', 'scoring', 'training', 'journal', 'save'])
  require('../src/engine/' + m + '.js');
const S = Game;
const game = (mode = 'custom', id = 1, total = 12) => ({
  id,
  mode,
  total,
  results: [],
  prev: {},
  studyMs: 2650,
});
function add(g, scene, answers, marked = scene.matches) {
  const grade = S.evaluate(scene, answers, marked, 0.45);
  const progress = S.update(S.db.player, scene.opts, grade.score, grade.speed);
  const rec = { scene, answers, marked, grade, progress };
  const row = S.record(g, rec);
  g.results.push(rec);
  g.prev = { kind: scene.questions[0].kind, rule: scene.rule?.key };
  return row;
}
const given = (v, ms = 1200) => ({ given: v, ms, expired: false, fraction: 0.4 });
const right = (s) => s.questions.map((q) => given(q.answer));
test('A clean install and a legacy migration start with effects on. Explicit SIFT settings persist', () => {
  assert.equal(S.empty().options.motion, true);
  const previous = S.empty();
  previous.version = 2;
  previous.options.motion = false;
  previous.player.points = 48;
  delete previous.player.skills.sequence;
  previous.player.history = [{ time: 100, key: 'recall', score: 1, ms: 750, count: 4 }];
  const save = S.normalize(previous);
  assert.equal(save.options.motion, true);
  assert.equal(save.journal.length, 1);
  assert.equal(save.journal[0].mode, 'play');
  assert.equal(save.player.points, 48);
  assert.equal(save.player.skills.sequence.rank, 0);
  assert.equal(S.stats(save.journal).speed, null);
  save.options.motion = false;
  assert.equal(S.normalize(save).options.motion, false);
  assert.throws(() => S.normalize({ version: -3 }));
});
test('Order is graded position by position, with a reversible path and no repeats', () => {
  for (const reverse of [true, false]) {
    const o = S.practice(
      { ...S.defaultCustom(), mode: 'sequence', count: 9, questions: 2, steps: 5, reverse },
      0,
      []
    );
    const scene = S.generate(o, 432),
      q = scene.questions[0];
    assert.equal(q.format, 'order');
    assert.equal(new Set(scene.path).size, 5);
    assert.deepEqual(q.answer, reverse ? [...scene.path].reverse() : scene.path);
    const a = right(scene);
    a[0] = given(q.answer.slice(0, 3));
    assert.equal(S.evaluate(scene, a, []).recall[0], 0.6);
    assert.equal(S.evaluate(scene, [given(null), a[1]], []).recall[0], 0);
  }
});
test('The benchmark uses the specified tasks and keeps incomplete runs and practice out of ranked results', () => {
  Object.assign(S.db, S.empty());
  const before = structuredClone(S.db.player);
  for (let t = 0; t < 45; t++) {
    const g = game('test', 100 + t);
    for (let i = 0; i < 12 - (t === 44); i++) {
      const o = S.benchmark(i),
        s = S.deal(o, t * 100 + i, g.prev);
      assert.equal(s.questions[0].kind, o.target, 'step ' + i);
      assert.equal(o.count, i < 6 ? 6 : 9);
      assert.equal(o.answer, 12);
      assert.ok(o.practice);
      add(g, s, right(s));
    }
  }
  assert.equal(S.benchmarks().length, 44);
  assert.deepEqual(S.db.player, before);
});
test('Restoring an exported journal reproduces each board, swap, cue, choice and answer for all modes', () => {
  Object.assign(S.db, S.empty());
  const types = new Set(),
    rng = S.seeded(9251);
  let g;
  for (let i = 0; i < 1520; i++) {
    if (i % 10 === 0) g = game(i < 450 ? 'play' : 'custom', i + 1, 10);
    const cycle = Math.floor(i / 6);
    const o =
      g.mode === 'play'
        ? S.adaptive(S.db.player, rng)
        : S.practice(
            {
              ...S.defaultCustom(),
              mode: Object.keys(S.skills)[i % 6],
              depth: (cycle % 3) + 1,
              count: S.scenes[cycle % 7],
              swaps: (cycle % 2) + 1,
              steps: (cycle % 7) + 2,
              hidden: !!(cycle % 2),
              reverse: !!(cycle % 2),
              questions: 2,
              cues: cycle % 4 ? ['heat', 'bubble', 'wiggle', 'star', 'orbit', 'wave', 'bolt'] : [],
            },
            0,
            []
          );
    const s = S.deal(o, i * 373, g.prev),
      answers = right(s);
    for (const q of s.questions) {
      types.add(q.kind);
      assert.ok(S.topics[q.kind], q.kind);
    }
    if (i % 8 === 0) answers[0] = given(null);
    if (i % 11 === 0) answers[0] = given(s.questions[0].options?.[0] ?? [0]);
    const record = add(g, s, answers, i % 5 ? s.matches : []);
    const clean = S.cleanJournal(JSON.parse(JSON.stringify([record])))[0];
    const replay = S.reconstruct(clean);
    assert.ok(replay, 'missing replay ' + i + ' ' + o.key);
    assert.deepEqual(replay.scene.before, s.before);
    assert.deepEqual(replay.scene.questions, s.questions);
    assert.deepEqual(replay.scene.swaps, s.swaps);
    assert.deepEqual(
      replay.answers.map((a) => a.given),
      answers.map((a) => a.given)
    );
    assert.equal(replay.grade.score, g.results.at(-1).grade.score);
  }
  assert.ok(types.size >= 24);
  assert.equal(S.db.journal.filter((x) => x.replay).length, S.replayLimit);
  assert.ok(S.save());
  const restored = S.normalize(JSON.parse(disk['sift.v3']));
  assert.equal(restored.journal.filter((x) => S.reconstruct(x)).length, S.replayLimit);
  assert.equal(restored.journal.length, 1520);
});
test('Practice revisits the error while preserving the original score and rank', () => {
  Object.assign(S.db, S.empty());
  const g = game('play');
  const scene = S.deal(S.adaptive(S.db.player), 24, g.prev);
  const row = add(g, scene, [given(null)]);
  assert.equal(S.db.player.revisit.length, 1);
  const before = structuredClone(S.db.player);
  const drill = S.drill(row);
  assert.ok(!drill.first && drill.practice);
  const trial = S.deal(drill, 578, {});
  assert.equal(trial.questions[0].kind, row.items[0].kind);
  add(game('focus'), trial, right(trial));
  assert.deepEqual(S.db.player, before);
  assert.equal(row.score, 0);
});
test('Filters discard unknown types and references. Response time counts timely correct answers only', () => {
  const row = S.db.journal[0],
    bad = { ...row, mode: '<div>', key: '__proto__' };
  const saved = S.cleanJournal([null, bad, { ...row, items: [{ kind: '<img>', score: 1 }], replay: {} }]);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].replay, undefined);
  assert.equal(saved[0].items.length, 0);
  const a = S.stats([
    {
      ...row,
      items: [
        { kind: 'scan', score: 1, ms: 75 },
        { kind: 'where', score: 1, ms: 1580 },
        { kind: 'where', score: 1, ms: 720 },
        { kind: 'order', score: 0.4, ms: 30 },
        { kind: 'seen', score: 1, ms: 10000, late: true },
      ],
    },
  ]);
  assert.equal(a.speed, 1150);
  assert.equal(a.late, 1);
  assert.equal(a.answers, 4);
  assert.equal(S.cleanJournal(new Array(2550).fill(row)).length, S.logLimit);
});

test('Composite prompts have solutions that follow directly from the actual cards', () => {
  const required = new Set([
    'edgeEffect',
    'peers',
    'binding',
    'between',
    'linked',
    'swapPair',
    'aligned',
    'serial',
  ]);
  const seen = new Set();
  for (let i = 0; i < 1980; i++) {
    const mode = Object.keys(S.skills)[i % 6];
    const o = S.practice(
      {
        ...S.defaultCustom(),
        mode,
        depth: 3,
        count: S.scenes[1 + (Math.floor(i / 6) % 6)],
        cues: Object.keys(S.signals),
        questions: 2,
        steps: 6,
        swaps: 2,
      },
      0,
      []
    );
    const s = S.generate(o, 8200 + i);
    const board = s.after,
      w = S.geometry[o.count][0];
    for (const q of s.questions) {
      seen.add(q.kind);
      const [a, b, c] = q.focus;
      if (q.kind === 'between') {
        assert.equal(a + c, 2 * b);
        assert(S.near(a, b, w) && S.near(c, b, w));
        assert.equal(q.answer, board[b].name);
      }
      if (q.kind === 'peers')
        assert.equal(
          q.answer,
          board.filter((card, j) => j !== q.hint[0] && card.group === board[q.hint[0]].group).length
        );
      if (q.kind === 'binding') {
        const obj = board[q.answer[0]];
        assert.deepEqual(
          q.answer,
          S.seq(board.length).filter((j) => board[j].group === obj.group && board[j].color === obj.color)
        );
        assert(board.some((x) => x.group === obj.group && x.color !== obj.color));
        assert(board.some((x) => x.group !== obj.group && x.color === obj.color));
      }
      if (q.kind === 'linked' || q.kind === 'edgeEffect') {
        const valid = S.seq(board.length).filter(
          (j) => S.near(a, j, w) && (q.kind === 'linked' ? board[j].group === board[b].group : !!board[j].cue)
        );
        assert.deepEqual(valid, [b]);
        assert.equal(q.answer, q.kind === 'linked' ? board[b].name : S.signals[board[b].cue]);
      }
      if (q.kind === 'swapPair')
        assert(s.swaps[q.text.includes('first') ? 0 : 1].some((j) => board[j].name === q.answer));
      if (q.kind === 'aligned')
        assert.equal(
          q.answer === 'Yes',
          q.text.includes('column') ? a % w === b % w : Math.floor(a / w) === Math.floor(b / w)
        );
      if (q.kind === 'serial') assert(s.path.includes(a) && board[a].name === q.answer);
    }
  }
  for (const kind of required) assert(seen.has(kind), 'missing ' + kind);
});
test('Targeted practice can draw a new board for each recorded question family', () => {
  const tested = new Set();
  for (let i = 0; i <= 2604; i++) {
    const mode = ['change', 'restore', 'turn', 'mirror', 'pairs'][i - 2600] || Object.keys(S.skills)[i % 6];
    const o = S.practice(
      {
        ...S.defaultCustom(),
        mode,
        depth: 3,
        count: 16,
        cues: Object.keys(S.signals),
        questions: 2,
        swaps: 2,
        reverse: true,
        hidden: mode === 'hunt' && i % 5 === 0,
      },
      0,
      []
    );
    const s = S.generate(o, i);
    for (const q of s.questions) {
      if (tested.has(q.kind)) continue;
      const row = { key: o.key, count: o.count, replay: { opts: o }, items: [], target: q.kind };
      const trial = S.deal(S.drill(row), 100000 + i, {});
      assert(
        trial.questions.some((n) => n.kind === q.kind),
        o.key + ' ' + q.kind
      );
      assert.notDeepEqual(trial.before, s.before);
      tested.add(q.kind);
    }
  }
  assert.deepEqual(
    [...tested].sort(),
    Object.keys(S.topics)
      .filter((k) => k !== 'scan')
      .sort()
  );
});
