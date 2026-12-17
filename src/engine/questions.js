((S) => {
  const seq = (n) => Array.from({ length: n }, (_, i) => i);
  const geometry = { 4: [2, 2], 6: [3, 2], 9: [3, 3], 12: [4, 3], 16: [4, 4], 20: [5, 4], 25: [5, 5] };
  const spot = (i, n) => {
    const [w, h] = geometry[n],
      r = Math.floor(i / w),
      c = i % w;
    if (r === 0 || r === h - 1) {
      if (c === 0 || c === w - 1) return (r === 0 ? 'top' : 'bottom') + ' ' + (c === 0 ? 'left' : 'right');
    }
    if (w <= 3 && h <= 3)
      return h === 3 && r === 1 && c === 1
        ? 'center'
        : (r === 0 ? 'top ' : r === h - 1 ? 'bottom ' : 'middle ') +
            (c === 0 ? 'left' : c === w - 1 ? 'right' : 'middle');
    return 'row ' + (r + 1) + ', column ' + (c + 1);
  };
  const colors = ['Sky', 'Gold', 'Rose', 'Mint', 'Lilac'];
  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let a = Math.imul(s ^ (s >>> 15), 1 | s);
      a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
      return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
    };
  }
  const shuffle = (a, r = Math.random) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const near = (a, b, w) =>
    Math.abs((a % w) - (b % w)) + Math.abs(Math.floor(a / w) - Math.floor(b / w)) === 1;
  const title = (s) => s[0].toUpperCase() + s.slice(1);
  const article = (x) =>
    ['Cherries', 'Glasses', 'Gloves', 'Socks', 'Scissors', 'Headphones'].includes(x.name) ? 'were' : 'was';
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
  const select = (kind, text, indices, explanation) => ({
    kind,
    text,
    format: indices.length === 1 ? 'location' : 'locations',
    answer: indices,
    focus: indices,
    why: explanation,
  });
  const holeCount = (n, depth) => Math.min(n - 1, [2, 3, 5][depth - 1]);
  // Indices always run across a row. A quarter turn is only legal on a square.
  const moves = {
    cw: 'Turn right 90°',
    ccw: 'Turn left 90°',
    half: 'Turn 180°',
    across: 'Flip left to right',
    down: 'Flip top to bottom',
  };
  function moveSpot(i, n, move) {
    const [w, h] = geometry[n],
      x = i % w,
      y = Math.floor(i / w);
    if (move === 'across') return y * w + w - 1 - x;
    if (move === 'down') return (h - 1 - y) * w + x;
    if (move === 'half') return n - 1 - i;
    if (w === h && move === 'cw') return x * w + w - 1 - y;
    if (w === h && move === 'ccw') return (w - 1 - x) * w + y;
    throw new Error('Invalid board move');
  }
  function validMoves(steps, options) {
    if (
      !Array.isArray(steps) ||
      !['turn', 'mirror'].includes(options.target) ||
      steps.length !== (options.depth === 3 ? 2 : 1) ||
      options.key !== 'space'
    )
      return false;
    const [w, h] = geometry[options.count];
    return steps.every((m, i) => {
      const flip = (i === 0) === (options.target === 'mirror');
      return flip ? m === 'across' || m === 'down' : m === 'half' || (w === h && (m === 'cw' || m === 'ccw'));
    });
  }
  function transform(scene, pick, mix) {
    const { opts, before, after } = scene;
    const { count: n, target, depth } = opts;
    const [w, h] = geometry[n];
    const turn = w !== h ? 'half' : depth === 1 ? 'cw' : pick(['cw', 'ccw', 'half']);
    const flip = depth === 1 ? 'across' : pick(['across', 'down']);
    const steps = target === 'turn' ? [turn, flip] : [flip, turn];
    scene.moves =
      opts.practice && validMoves(opts.repeatMoves, opts)
        ? opts.repeatMoves.slice()
        : steps.slice(0, depth === 3 ? 2 : 1);
    const destinations = seq(n).map((i) => scene.moves.reduce((j, m) => moveSpot(j, n, m), i));
    destinations.forEach((j, i) => {
      after[j] = before[i];
    });
    // Never ask about the fixed center or a spot that returns to itself.
    const origins = mix(seq(n).filter((i) => destinations[i] !== i));
    for (const i of origins.slice(0, opts.questions)) {
      const j = destinations[i],
        card = before[i];
      const q = select(
        target,
        `Where did the ${card.name.toLowerCase()} go?`,
        [j],
        `${card.name} started at ${spot(i, n)}.`
      );
      q.origin = i;
      scene.questions.push(q);
    }
    return scene;
  }
  function restoration(before, depth, mix, preferred) {
    const n = before.length;
    // Include a practice spot without rerolling the seed or changing the rest of the board.
    const holes = mix(seq(n)).slice(0, holeCount(n, depth));
    if (Number.isInteger(preferred) && preferred >= 0 && preferred < n && !holes.includes(preferred)) {
      holes[0] = preferred;
    }
    holes.sort((a, b) => a - b);
    // Keep only the pictures in the tray. Card colors and effects must not give away a spot.
    const pictures = holes.map((i) => S.cards.find((card) => card.id === before[i].id));
    if (depth > 1) {
      const unused = mix(S.cards.filter((card) => !before.some((o) => o.id === card.id)));
      const lure = depth === 3 && unused.find((card) => pictures.some((p) => p.group === card.group));
      pictures.push(lure || unused[0]);
    }
    const tray = mix(pictures);
    return {
      kind: 'restore',
      format: 'layout',
      text: 'Put the pictures back',
      focus: holes,
      tray,
      answer: holes.map((i) => tray.findIndex((picture) => picture.id === before[i].id)),
    };
  }
  // Present disjoint pairs, then shuffle the two columns independently. Neither the order
  // of the flashes nor the original card colors can give away a link on the answer screen.
  function makePairs(scene, slots, mix) {
    const n = S.pairCount(scene.opts.count, scene.opts.steps);
    const pairs = seq(n).map((i) => [slots[2 * i], slots[2 * i + 1]]);
    const left = mix(pairs.map(([a]) => a));
    const right = mix(pairs.map(([, b]) => b));
    const partner = new Map(pairs);
    scene.pairs = pairs;
    scene.questions.push({
      kind: 'pairs',
      format: 'pairs',
      text: 'Which pictures lit up together?',
      left,
      right,
      focus: pairs.flat(),
      answer: left.map((pos) => right.indexOf(partner.get(pos))),
    });
    return scene;
  }
  function generate(opts, seed, previous = {}) {
    const rng = seeded(seed),
      pick = (a) => a[Math.floor(rng() * a.length)],
      mix = (a) => shuffle(a, rng);
    const { count: n, key, depth, rank, level } = opts,
      [w, h] = geometry[n],
      ids = seq(n);
    const pool = S.cards.slice(0, Math.max(n, opts.pool));
    let draw, rule;
    if (key === 'hunt') ({ rule, draw } = S.deals(pool, n, depth, rng, pick, mix, previous.rule));
    else if (opts.first)
      draw = mix(['penguin', 'apple', 'guitar', 'car'].map((id) => S.cards.find((x) => x.id === id)));
    else {
      const groups = mix([...new Set(pool.map((o) => o.group))]);
      // Start with distinct concepts, then let several members of a category compete.
      const chosen =
        rank < 3 && key !== 'recall'
          ? groups.slice(0, Math.min(n, 4)).map((k) => pick(pool.filter((x) => x.group === k)))
          : [];
      draw = mix([...chosen, ...mix(pool.filter((o) => !chosen.includes(o))).slice(0, n - chosen.length)]);
    }
    const tint = mix(colors),
      assigned = [];
    const before = draw.map((o, i) => {
      const available = tint.filter((t) => !(i % w && t === assigned[i - 1]) && t !== assigned[i - w]);
      const color = n === 4 ? tint[i] : pick(available);
      assigned.push(color);
      return { ...o, color, cue: '' };
    });
    const slots = mix(ids),
      cueSet = opts.cues.length ? mix(opts.cues) : [];
    if (opts.focus) cueSet.unshift(...cueSet.splice(cueSet.indexOf(opts.focus), 1));
    if (cueSet.length) {
      const amount = Math.max(1, Math.floor(n * (key === 'signal' ? 0.4 + depth * 0.08 : 0.32)));
      const limit = Math.min(
        cueSet.length,
        amount,
        key === 'signal' ? 1 + Math.floor((rank + 1) / 2) : depth + 1
      );
      for (let j = 0; j < amount; j++) before[slots[j]].cue = cueSet[j % limit];
    }
    const after = before.slice(),
      swaps = [],
      moved = [];
    for (let turn = 0; turn < opts.swaps; turn++) {
      const a = pick(ids.filter((x) => !moved.includes(x)));
      let b = pick(ids.filter((i) => i !== a && !moved.includes(i)));
      swaps.push([a, b]);
      moved.push(a, b);
      [after[a], after[b]] = [after[b], after[a]];
    }
    const matches = rule ? ids.filter((i) => rule.ok(before[i])) : [];
    const questions = [],
      scene = { seed, opts, before, after, swaps, moved, rule, matches, questions };
    // This opt-in branch keeps older saved seeds on their original question stream.
    if (key === 'sequence' && opts.target === 'pairs' && opts.questions === 1)
      return makePairs(scene, slots, mix);
    if (key === 'space' && ['turn', 'mirror'].includes(opts.target)) return transform(scene, pick, mix);
    if (key === 'space' && opts.target === 'restore' && opts.questions === 1) {
      questions.push(restoration(before, depth, mix, opts.practice ? opts.preferSpot : undefined));
      return scene;
    }
    if (key === 'recall' && opts.target === 'change' && opts.questions === 1 && !opts.first) {
      const amount = Math.min(depth, n < 6 ? 1 : n < 12 ? 2 : 3);
      const positions = mix(ids)
        .slice(0, amount)
        .sort((a, b) => a - b);
      const unused = mix(S.cards.filter((card) => !before.some((o) => o.id === card.id)));
      for (const index of positions) {
        const { color, cue, group } = before[index];
        // At higher difficulty prefer a plausible replacement, e.g. one fruit for another.
        const match = depth > 1 ? unused.findIndex((o) => o.group === group) : -1;
        const [replacement] = unused.splice(Math.max(0, match), 1);
        after[index] = { ...replacement, color, cue };
      }
      const why = positions.map((i) => before[i].name + ' → ' + after[i].name).join(', ');
      const text = amount === 1 ? 'Which picture changed?' : 'Which ' + amount + ' pictures changed?';
      const q = select('change', text, positions, why);
      q.format = 'locations';
      questions.push(q);
      return scene;
    }
    const objectNames = after.map((x) => x.name);
    const at = (i) => spot(i, n),
      obj = (i) => after[i].name.toLowerCase();
    const neighbors = (i) => ids.filter((j) => near(i, j, w));
    const candidates = [];
    function choices(kind, text, correct, others, focus, why, format = 'choice', max = 4) {
      let wrong = [...new Set(others)].filter((x) => x !== correct);
      if (wrong.length === 0) return;
      let options = mix([correct, ...mix(wrong).slice(0, max - 1)]);
      if (format === 'number') options.sort((a, b) => a - b);
      else if (format === 'yes') options = ['Yes', 'No'];
      candidates.push({ kind, text, format, options, answer: correct, focus, why });
    }
    const location = (i) =>
      select(
        'where',
        'Where ' + article(after[i]) + ' the ' + obj(i) + '?',
        [i],
        after[i].name + ' — ' + at(i) + '.'
      );
    function identity(i, kind = 'identify') {
      choices(
        kind,
        'What was in the highlighted spot?',
        after[i].name,
        objectNames,
        [i],
        after[i].name + ' — ' + at(i) + '.',
        'picture'
      );
      candidates.at(-1).hint = [i];
    }
    function count(kind, text, hot, max, explain) {
      const val = hot.length,
        lo = Math.max(0, Math.min(max - 4, val - Math.floor(rng() * 4)));
      choices(
        kind,
        text,
        val,
        seq(Math.min(max, lo + 4) - lo + 1).map((x) => x + lo),
        hot,
        explain ?? (val ? list(hot.map((i) => after[i].name)) + '.' : 'None matched.'),
        'number',
        5
      );
    }
    function category(i) {
      choices(
        'category',
        'Which group was in the highlighted spot?',
        S.singular[after[i].group],
        Object.values(S.singular),
        [i],
        after[i].name + ' — ' + S.singular[after[i].group].toLowerCase() + '.'
      );
      candidates.at(-1).hint = [i];
    }
    function direction(i, j) {
      const dir =
        i - j === w ? 'below' : j - i === w ? 'above' : i < j ? 'to the left of' : 'to the right of';
      choices(
        'neighbor',
        'What was directly ' + dir + ' the ' + obj(j) + '?',
        after[i].name,
        objectNames.filter((x) => x !== after[j].name),
        [i, j],
        after[i].name + ' — ' + dir + ' the ' + obj(j) + '.',
        'picture'
      );
    }
    function comparison() {
      const weight = rng() < 0.5,
        field = weight ? 'kg' : 'cm',
        word = weight ? 'heavier' : 'larger';
      const pairs = [];
      for (const a of ids)
        for (const b of ids)
          if (
            a < b &&
            Math.max(after[a][field], after[b][field]) / Math.min(after[a][field], after[b][field]) >=
              (weight ? 30 : 6)
          )
            pairs.push([a, b]);
      if (!pairs.length) return;
      const [a, b] = pick(pairs),
        win = after[a][field] > after[b][field] ? a : b;
      const q = select(
        'compare',
        'Of these two spots, which held the ' + word + ' object in real life?',
        [win],
        after[win].name + ' — ' + word + ' than the ' + obj(win === a ? b : a) + '.'
      );
      q.allowed = [a, b];
      q.hint = [a, b];
      q.focus = [a, b];
      candidates.push(q);
    }
    function side(i) {
      const j = pick(rng() < 0.5 ? neighbors(i) : ids.filter((k) => k !== i && !near(k, i, w)));
      const yes = near(i, j, w);
      choices(
        'side',
        'Did the ' + obj(i) + ' and the ' + obj(j) + ' share a side?',
        yes ? 'Yes' : 'No',
        ['Yes', 'No'],
        [i, j],
        yes ? 'The cards shared an edge.' : 'The cards had no shared edge.',
        'yes'
      );
    }
    function cueQuestions() {
      const signal = opts.focus || pick(after.filter((o) => o.cue)).cue,
        marked = ids.filter((i) => after[i].cue === signal);
      const name = S.signals[signal].toLowerCase();
      const q = select(
        'signal',
        'Where did you see ' + name + '?',
        marked,
        list(marked.map((i) => after[i].name)) + ' showed ' + name + '.'
      );
      if (marked.length > 1) {
        q.text = 'Mark every card with ' + name + '.';
        q.format = 'locations';
      }
      candidates.push(q);
      const which = pick(marked);
      choices(
        'effect',
        'Which card showed ' + name + '?',
        after[which].name,
        after.filter((o) => o.cue !== signal).map((o) => o.name),
        [which],
        after[which].name + ' showed ' + name + '.',
        'picture'
      );
      if (depth > 1 || rank >= 2) {
        const labels = [...new Set(after.map((x) => (x.cue ? S.signals[x.cue] : 'None')))];
        choices(
          'whichCue',
          'What effect did the ' + obj(which) + ' have?',
          S.signals[signal],
          labels,
          [which],
          after[which].name + ' showed ' + name + '.',
          'cue'
        );
        const horizontal = rng() < 0.5;
        const line = horizontal ? (i) => Math.floor(i / w) : (i) => i % w;
        const row = line(pick(ids)),
          where = ids.filter((i) => line(i) === row);
        count(
          'cueCount',
          'How many cards had an effect in ' + (horizontal ? 'row ' : 'column ') + (row + 1) + '?',
          where.filter((i) => after[i].cue),
          where.length
        );
        candidates.at(-1).hint = where;
      }
      if (depth >= 3) {
        const anchor = pick(neighbors(which)),
          what = neighbors(anchor).filter((i) => after[i].cue);
        count(
          'nearCue',
          'How many cards with effects shared a side with the ' + obj(anchor) + '?',
          what,
          neighbors(anchor).length
        );
        const j = pick(neighbors(which)),
          yes = after[j].cue === signal;
        choices(
          'checkCue',
          'Did the ' + obj(j) + ' show ' + name + '?',
          yes ? 'Yes' : 'No',
          ['Yes', 'No'],
          [j],
          after[j].name + ' — ' + (after[j].cue ? S.signals[after[j].cue] : 'no effect') + '.',
          'yes'
        );
      }
    }
    if (key === 'sequence') {
      const path = mix(ids).slice(0, Math.min(n, opts.steps || 3));
      scene.path = path;
      const order = opts.reverse ? [...path].reverse() : path;
      const q = select(
        'order',
        opts.reverse ? 'Tap the spots in reverse order' : 'Tap the spots in order',
        order,
        order.map((i) => after[i].name).join(' → ')
      );
      q.format = 'order';
      candidates.push(q);
      const step = pick(path);
      choices(
        'serial',
        'Which card lit up ' +
          ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][path.indexOf(step)] +
          '?',
        after[step].name,
        objectNames,
        [step],
        after[step].name + ' was number ' + (1 + path.indexOf(step)) + '.',
        'picture'
      );
    } else if (key === 'hunt') {
      const i = pick(matches);
      const q = select(
        'rebuild',
        'Mark every spot that held ' + rule.text + '.',
        matches,
        list(matches.map((i) => after[i].name)) + '.'
      );
      q.format = 'locations';
      q.text = 'Mark all matches from memory.';
      q.ruleText = title(rule.text);
      if (opts.hidden || (depth > 1 && rng() < 0.66) || opts.questions === 2 || opts.target === 'rebuild')
        candidates.push(q);
      if (!opts.hidden) {
        candidates.push(location(i));
        if (depth > 1) direction(pick(neighbors(i)), i);
        if (depth > 2) identity(i);
      } else if (opts.questions > 1) candidates.push(location(i));
    } else if (key === 'swap') {
      // Every swap question is conditioned on a card that actually changed spots.
      const i = pick(moved);
      candidates.push(location(i));
      identity(i);
      direction(i, pick(neighbors(i)));
      if (depth >= 2) {
        const j = pick(
          ids.filter(
            (k) =>
              k !== i &&
              near(k, i, w) !==
                near(
                  before.findIndex((x) => x.id === after[k].id),
                  before.findIndex((x) => x.id === after[i].id),
                  w
                )
          )
        );
        if (j != null) {
          const yes = near(i, j, w);
          choices(
            'afterSide',
            'Do the ' + obj(i) + ' and the ' + obj(j) + ' now share a side?',
            yes ? 'Yes' : 'No',
            ['Yes', 'No'],
            [i, j],
            yes ? 'The new spots share an edge.' : 'The new spots have no shared edge.',
            'yes'
          );
        }
      }
      if (depth === 3 && after[i].group !== before[i].group) category(i);
    } else if (key === 'signal') cueQuestions();
    else if (key === 'space') {
      const i = pick(ids);
      candidates.push(location(i));
      identity(i);
      if (depth >= 2 || rank >= 1) {
        direction(i, pick(neighbors(i)));
        side(i);
      }
      if (depth === 3) {
        const k = pick(neighbors(i)),
          cat = after[k].group;
        count(
          'adjacent',
          'How many ' +
            (cat === 'clothing' ? 'clothing or eyewear items' : S.categories[cat]) +
            ' shared a side with the ' +
            obj(i) +
            '?',
          neighbors(i).filter((j) => after[j].group === cat),
          neighbors(i).length
        );
        const alt = pick(
          ids.filter((x) => x !== i && x % w !== i % w && Math.floor(x / w) !== Math.floor(i / w))
        );
        const j = Math.floor(i / w) * w + (alt % w);
        choices(
          'cross',
          'Which card was in the ' + obj(i) + '’s row and the ' + obj(alt) + '’s column?',
          after[j].name,
          objectNames.filter((o) => o !== after[i].name && o !== after[alt].name),
          [i, alt, j],
          after[j].name + ' sat at the intersection.',
          'picture'
        );
      }
    } else {
      const i = pick(ids),
        others = pool.filter((x) => !objectNames.includes(x.name));
      choices(
        'seen',
        'Which card did you see?',
        after[i].name,
        others.map((o) => o.name),
        [i],
        after[i].name + ' — ' + at(i) + '.',
        'picture',
        opts.first ? 2 : rank < 2 ? 3 : 4
      );
      if (!opts.first) {
        const cat = after[i].group;
        const target = rng() < 0.22 ? pick(pool).group : cat;
        const noun = target === 'clothing' ? 'clothing or eyewear items' : S.categories[target];
        count(
          'howMany',
          'How many ' + noun + ' did you see?',
          ids.filter((j) => after[j].group === target),
          Math.min(n, 6)
        );
        if (depth > 1 || rank > 0) {
          category(i);
          comparison();
          const miss = pick(others);
          if (miss)
            choices(
              'absent',
              'Which card was missing?',
              miss.name,
              objectNames,
              [i],
              miss.name + ' was missing.',
              'picture'
            );
          const rule = pick(
            S.rules.filter((r) => r.depth <= depth && after.some(r.ok) && !after.every(r.ok))
          );
          if (rule) {
            count(
              'semantic',
              'How many cards matched this rule?',
              ids.filter((j) => rule.ok(after[j])),
              n
            );
            candidates.at(-1).ruleText = title(rule.text);
          }
        }
        if (depth > 2) {
          const color = after[i].color;
          choices(
            'color',
            'What color was the card behind the ' + obj(i) + '?',
            color,
            colors,
            [i],
            after[i].name + ' — ' + color.toLowerCase() + '.',
            'color'
          );
          const amount = ids.filter((j) => after[j].group === cat).length;
          const test = Math.max(1, amount + (rng() < 0.5 ? 0 : 1));
          choices(
            'threshold',
            test === 1
              ? 'Was there at least one card of this kind?'
              : 'Were there at least ' + test + ' cards of this kind?',
            amount >= test ? 'Yes' : 'No',
            ['Yes', 'No'],
            ids.filter((j) => after[j].group === cat),
            amount + ' matched.',
            'yes'
          );
          candidates.at(-1).ruleText = title(S.categories[cat]);
        }
      }
    }
    // Conditional questions use an exact board property. Avoid guessing an implicit label.
    if (depth >= 2 && ['space', 'recall', 'signal', 'swap'].includes(key)) {
      const a = key === 'swap' ? pick(moved) : pick(ids);
      const b = pick(neighbors(a));
      const group = after[b].group;
      const connected = neighbors(a).filter((k) => after[k].group === group);
      if (connected.length === 1 && key !== 'signal') {
        choices(
          'linked',
          'Which ' +
            (group === 'clothing' ? 'wearable item' : S.singular[group].toLowerCase()) +
            ' shared a side with the ' +
            obj(a) +
            '?',
          after[b].name,
          objectNames.filter((x) => x !== after[a].name && after.find((o) => o.name === x).group === group),
          [a, b],
          after[b].name + ' and ' + obj(a) + ' shared an edge.',
          'picture'
        );
      }
      if (depth === 3 && key === 'space') {
        const vertical = rng() < 0.5,
          line = (x) => (vertical ? x % w : Math.floor(x / w));
        const j = pick(ids.filter((x) => x !== a)),
          yes = line(a) === line(j);
        choices(
          'aligned',
          'Were the ' + obj(a) + ' and the ' + obj(j) + ' in the same ' + (vertical ? 'column' : 'row') + '?',
          yes ? 'Yes' : 'No',
          ['Yes', 'No'],
          [a, j],
          after[a].name +
            ' and ' +
            obj(j) +
            (yes ? ' were aligned.' : ' were on different ' + (vertical ? 'columns' : 'rows') + '.'),
          'yes'
        );
      }
      if (depth === 3 && key === 'recall') {
        const chosen = pick(after).color,
          others = ids.filter((i) => after[i].color === chosen);
        const q = select(
          'byColor',
          'Mark all ' + chosen.toLowerCase() + ' cards.',
          others,
          list(others.map((i) => after[i].name)) + '.'
        );
        q.format = 'locations';
        candidates.push(q);
      }
      if (depth === 3 && key === 'signal') {
        const row = pick(ids.filter((i) => after[i].cue)),
          ci = after[row].cue;
        const line = ids.filter((i) => Math.floor(i / w) === Math.floor(row / w) && after[i].cue === ci);
        const q = select(
          'signalRow',
          'Mark the cards with ' + S.signals[ci].toLowerCase() + ' in row ' + (Math.floor(row / w) + 1) + '.',
          line,
          list(line.map((i) => after[i].name)) + '.'
        );
        q.format = 'locations';
        candidates.push(q);
      }
      if (depth === 3 && key === 'swap' && swaps.length === 2) {
        const idx = pick([0, 1]),
          pair = swaps[idx],
          hit = pick(pair);
        choices(
          'swapPair',
          'Which card was part of the ' + (idx === 0 ? 'first' : 'second') + ' swap?',
          after[hit].name,
          ids.filter((i) => !pair.includes(i)).map((i) => after[i].name),
          pair,
          after[pair[0]].name + ' swapped with the ' + obj(pair[1]) + '.',
          'picture'
        );
      }
    }

    // Only offer relational questions when the arrangement has one unambiguous solution.
    if (depth === 3 && n >= 6 && (key === 'space' || key === 'swap')) {
      const axes = [];
      for (const mid of ids) {
        for (const gap of [1, w]) {
          const left = mid - gap,
            right = mid + gap;
          if (left < 0 || right >= n || !near(mid, left, w) || !near(mid, right, w)) continue;
          if (key === 'swap' && ![left, mid, right].some((i) => moved.includes(i))) continue;
          axes.push([left, mid, right]);
        }
      }
      if (axes.length) {
        const [a, mid, b] = pick(axes);
        choices(
          'between',
          'What sat directly between the ' + obj(a) + ' and the ' + obj(b) + '?',
          after[mid].name,
          ids.filter((i) => i !== a && i !== b).map((i) => after[i].name),
          [a, mid, b],
          after[mid].name + ' sat between the two cards.',
          'picture'
        );
      }
    }
    if (depth === 3 && key === 'recall') {
      const peers = ids.filter((i) => after.filter((c) => c.group === after[i].group).length >= 2);
      if (peers.length) {
        const i = pick(peers),
          same = ids.filter((j) => j !== i && after[j].group === after[i].group);
        count(
          'peers',
          'How many other cards belonged to the highlighted card’s group?',
          same,
          Math.min(n - 1, 5),
          after[i].name + ' was grouped with ' + list(same.map((j) => after[j].name)) + '.'
        );
        candidates.at(-1).hint = [i];
      }
      const both = peers.filter(
        (i) =>
          after.some((c) => c.color === after[i].color && c.group !== after[i].group) &&
          after.some((c) => c.group === after[i].group && c.color !== after[i].color)
      );
      if (both.length) {
        const { color, group } = after[pick(both)];
        const spots = ids.filter((i) => after[i].color === color && after[i].group === group);
        const q = select('binding', 'Mark every match.', spots, list(spots.map((i) => after[i].name)) + '.');
        q.format = 'locations';
        q.ruleText = title(S.categories[group]) + ' on ' + color.toLowerCase() + ' cards';
        candidates.push(q);
      }
    }
    if (depth === 3 && key === 'signal') {
      const anchors = ids.filter((i) => neighbors(i).filter((j) => after[j].cue).length === 1);
      if (anchors.length) {
        const a = pick(anchors),
          b = neighbors(a).find((j) => after[j].cue);
        choices(
          'edgeEffect',
          'Which effect was next to the ' + obj(a) + '?',
          S.signals[after[b].cue],
          after
            .filter((c) => c.cue)
            .map((c) => S.signals[c.cue])
            .concat(['None']),
          [a, b],
          after[b].name + ' showed ' + S.signals[after[b].cue].toLowerCase() + '.',
          'cue'
        );
      }
    }

    let primary;
    if (opts.first || key === 'sequence') primary = candidates[0];
    else if (key === 'hunt' && opts.hidden) primary = candidates[0];
    else if (key === 'signal' && opts.focus) primary = candidates.find((q) => q.kind === 'effect');
    else if (opts.target && candidates.some((q) => q.kind === opts.target))
      primary = candidates.find((q) => q.kind === opts.target);
    else if (!opts.practice && key === 'space' && rank === 0) primary = candidates[0];
    else {
      const fresh = candidates.filter((q) => q.kind !== previous.kind);
      primary = pick(fresh.length ? fresh : candidates);
    }
    questions.push(primary);
    if (opts.questions === 2 && candidates.length > 1) {
      let left = candidates.filter((q) => q !== primary);
      if (key === 'hunt' && opts.hidden) left = left.filter((q) => q.kind !== 'rebuild');
      const independent = left.filter((other) => !other.focus.some((i) => primary.focus.includes(i)));
      if (left.length) questions.push(pick(independent.length ? independent : left));
    }
    return scene;
  }
  Object.assign(S, {
    seq,
    geometry,
    spot,
    colors,
    seeded,
    shuffle,
    near,
    generate,
    title,
    list,
    holeCount,
    moves,
    moveSpot,
    validMoves,
  });
})(Game);
