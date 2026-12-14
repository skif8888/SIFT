const assert = require('node:assert/strict');
for (let m of ['cards', 'progression', 'rules', 'questions', 'scoring'])
  require('../src/engine/' + m + '.js');
const S = Game,
  p = S.fresh(),
  rng = S.seeded(123);
let counts = {};
for (let i = 0; i < 6000; i++) {
  const opts =
    i < 400
      ? S.adaptive(p, rng)
      : S.practice(
          {
            ...S.defaultCustom(),
            count: S.scenes[i % 7],
            mode: Object.keys(S.skills)[i % 6],
            steps: 2 + (Math.floor(i / 6) % 7),
            reverse: !!(Math.floor(i / 6) % 2),
            swaps: (Math.floor(i / 6) % 2) + 1,
            depth: 1 + (Math.floor(i / 6) % 3),
            questions: 2,
            hidden: !!(Math.floor(i / 6) % 2),
          },
          0,
          []
        );
  try {
    const s = S.generate(opts, i);
    assert.equal(s.before.length, opts.count);
    assert.equal(new Set(s.before.map((x) => x.id)).size, opts.count);
    if (s.rule) {
      assert(s.matches.length && s.matches.length < opts.count);
      assert(s.matches.every((j) => s.rule.ok(s.before[j])));
    }
    assert.equal(s.questions.length, opts.questions);
    for (let q of s.questions) {
      counts[q.kind] = (counts[q.kind] || 0) + 1;
      if (q.options) {
        assert(q.options.includes(q.answer));
        assert.equal(new Set(q.options).size, q.options.length);
        assert(q.options.length >= 2);
      }
      if (Array.isArray(q.answer)) {
        assert(q.answer.length);
        assert(q.answer.every((j) => j >= 0 && j < opts.count));
      }
      if (opts.key === 'swap') assert(q.focus.some((j) => s.moved.includes(j)));
    }
    const perfect = S.evaluate(
      s,
      s.questions.map((q) => ({ given: q.answer, fraction: 0.4 })),
      s.matches,
      0.5
    );
    assert.equal(perfect.score, 1);
    S.update(p, opts, 1, 0.35);
  } catch (e) {
    console.log(opts, i, e);
    throw e;
  }
}
console.log(counts, p.rounds);
