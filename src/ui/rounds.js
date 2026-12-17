((S) => {
  const { icon, tile, board, act, skills, db } = S;
  const pct = (v) => Math.round(v * 100) + '%';
  const brief = {
    sequence: [
      'Sequence',
      'Watch the cards light up, then tap their spots in order. If the prompt says reverse, start with the last one.',
    ],
    hunt: [
      'Schulte search',
      'Mark every card that matches the rule. When the board vanishes, answer a surprise question.',
    ],
    swap: ['Mental swap', 'Memorize the scene. When two spots light up, trade their cards in your head.'],
  };
  const top = (g, pause = true) => {
    const n = g.total,
      j = g.results.length;
    return `<header class="hud"><b class="roundIndex">${g.mode === 'trail' ? 'Stage ' + (g.stage + 1) : (g.mode === 'daily' ? 'Daily' : 'Round') + ' ' + Math.min(j + (pause ? 1 : 0), n) + ' <span>/ ' + n + '</span>'}</b><div class="hudTools">${S.topTool('audio', db.options.sound ? 'Mute sound' : 'Enable sound', db.options.sound ? 'sound' : 'muted')}${pause ? `<button class="tool" aria-label="Pause" data-action="pause">${icon('pause', 19)}</button>` : `<button class="tool" aria-label="${g.mode === 'trail' ? 'Back to Trail' : 'End session'}" data-action="${g.mode === 'trail' ? 'stageMap' : 'home'}">${icon('x')}</button>`}</div>
   <div class="steps ${g.mode === 'trail' ? 'trailSteps' : ''}" aria-label="${j} of ${n} completed">${S.seq(n)
     .map(
       (i) =>
         `<i class="${i < j ? (g.results[i].grade.score === 1 ? 'good' : g.results[i].grade.score ? 'partial' : 'bad') : i === j ? 'now' : ''}">${g.mode === 'trail' ? icon('star', 21) : ''}</i>`
     )
     .join('')}</div>
   </header>`;
  };
  const clock = () => `<div class="track"><i id="bar"></i></div>`;
  const timeHead = (a, label) =>
    `<div class="roundLine"><b>${icon(a.key, 18)}${label || skills[a.key]}</b><span id="seconds"></span></div>${clock()}`;
  const gridBox = (game, html, small = false) => {
    const [w, h] = S.geometry[game.scene.opts.count];
    return `<div class="gridBox ${small ? 'replay' : ''}" style="--cols:${w};--ratio:${w / h}">${html}</div>`;
  };
  const lesson = (g) => {
    if (g.scene.moves) return top(g) + S.moveLesson(g.scene);
    if (g.scene.pairs) return top(g) + S.pairLesson();
    const c = g.scene.opts,
      s = c.focus,
      [name, text] = s
        ? [S.signals[s], S.descriptions[s] + ' Remember which cards show this effect.']
        : c.target === 'restore'
          ? [
              'Rebuild',
              'Remember where the pictures go. Tap a picture to fill the gold spot, or drag it to any gap.',
            ]
          : brief[c.key];
    const hidden = c.key === 'hunt' && c.hidden;
    const art =
      c.target === 'restore'
        ? S.restoreDemo()
        : s === 'wiggle'
          ? S.effectPair()
          : s
            ? tile({ ...S.sample[0], cue: s }, 0, { mini: true })
            : c.key === 'sequence'
              ? board(Array(4).fill(null), { kind: 'pathDemo', order: [1, 3, 2] })
              : c.key === 'hunt'
                ? board(
                    [S.sample[0], S.sample[2], S.sample[8], S.sample[5]].map((x) => ({ ...x, cue: '' })),
                    { marks: { 0: 'target', 2: 'target' }, labels: false }
                  )
                : board(Array(4).fill(null), { marks: { 0: 'moving', 3: 'moving' } });
    return (
      top(g) +
      `<section class="task lesson"><div class="example">${art}</div><div class="eyebrow">${s && !g.custom ? 'New effect' : g.custom ? 'How to play' : 'New skill'}</div><h2>${hidden ? 'Hidden search' : name}</h2><p>${hidden ? 'Study the cards. After they vanish, you’ll see a rule. Mark every matching spot from memory.' : text}</p>${act('study', 'Try it ' + icon('right'), 'primary')}</section>`
    );
  };
  function study(g) {
    const scene = g.scene,
      c = scene.opts,
      select = scene.rule && !c.hidden;
    const labels = db.options.labels;
    if (scene.pairs)
      return (
        top(g) +
        `<section class="task study pairStudy">${timeHead(c, 'Pairs')}<h2>Watch the pairs</h2>${gridBox(g, S.pairBoard(scene))}<p class="caption pairCount" aria-live="polite">${S.pairCaption(scene, -1)}</p></section>`
      );
    if (scene.path)
      return (
        top(g) +
        `<section class="task study pathway">${timeHead(c)}<h2>${c.reverse ? 'Watch the path. Recall it backwards.' : 'Watch the path'}</h2>${gridBox(g, board(scene.before, { kind: 'display', labels }))}<p class="caption"><strong id="pulseCount">0 / ${scene.path.length}</strong></p></section>`
      );
    const change = c.target === 'change',
      restore = c.target === 'restore';
    const caption = scene.moves
      ? scene.moves.length > 1
        ? 'Two moves follow. Track the whole board.'
        : 'Track the whole board when it moves.'
      : restore
        ? 'Put the missing pictures back after the board disappears.'
        : change
          ? 'Remember each picture.'
          : c.first
            ? 'Take your time. Ready hides the cards.'
            : select
              ? 'Remember the other cards too.'
              : c.hidden
                ? 'You’ll get the rule when the cards disappear.'
                : c.key === 'swap'
                  ? `Get ready for ${c.swaps === 1 ? 'a swap' : 'two swaps'}.`
                  : c.key === 'signal'
                    ? 'Notice which cards have an effect.'
                    : 'Tap Ready to hide the cards.';
    const title =
      scene.moves || restore
        ? 'Remember each position'
        : change
          ? scene.questions[0].answer.length === 1
            ? 'Spot the change'
            : 'Spot the changes'
          : select
            ? 'Mark ' + scene.rule.text
            : c.key === 'signal'
              ? 'Remember the effects'
              : 'Remember the cards';
    return (
      top(g) +
      `<section class="task study">${timeHead(c, scene.moves ? S.modeNames[c.target] : c.first ? 'First round' : restore ? 'Rebuild' : null)}<h2>${title}</h2>
  ${gridBox(g, board(scene.before, { kind: select ? 'pick' : 'display', labels, selected: [...g.marked] }))}
  <p class="caption">${caption}</p>${act('ready', (select ? 'Done' : 'Ready') + icon('right', 22), 'primary advance')}</section>`
    );
  }
  function shift(g) {
    if (g.scene.moves) return top(g) + S.moveCover(g);
    const c = g.scene.opts,
      [a, b] = g.scene.swaps[g.turn];
    return (
      top(g) +
      `<section class="task study">${timeHead(c, c.swaps > 1 ? 'Swap ' + (g.turn + 1) + ' of ' + c.swaps : 'Swap')}<h2>Trade these two cards</h2>
  ${gridBox(g, board(Array(c.count).fill(null), { marks: { [a]: 'moving', [b]: 'moving' } }))}
  <p class="caption">Swap ${S.spot(a, c.count)} and ${S.spot(b, c.count)} in your head.</p>
  ${act('swapped', 'Got it ' + icon('right'), 'primary advance')}</section>`
    );
  }
  function ask(g) {
    const scene = g.scene,
      c = scene.opts,
      q = scene.questions[g.answers.length];
    const label =
      (scene.moves
        ? S.modeNames[c.target]
        : c.swaps
          ? 'After the swap' + (c.swaps === 2 ? 's' : '')
          : 'From memory') + (scene.questions.length > 1 ? '  ' + (g.answers.length + 1) + '/2' : '');
    let body = '';
    if (q.format === 'pairs')
      return (
        top(g) +
        `<section class="task ask pairTask">${timeHead(c, 'Pairs')}<h2>Reconnect the pairs</h2>${S.pairView(scene, q)}</section>`
      );
    if (q.format === 'layout')
      return (
        top(g) +
        `<section class="task ask reconstruct">${timeHead(c, 'Rebuild')}<h2>${q.text}</h2>${S.restoreView(scene, q)}</section>`
      );
    if (q.hint || q.format.startsWith('location') || q.format === 'order') {
      const kind =
        q.format === 'location' ? 'place' : ['locations', 'order'].includes(q.format) ? 'pick' : 'display';
      body = gridBox(
        g,
        board(q.kind === 'change' ? scene.after : Array(c.count).fill(null), {
          kind,
          labels: db.options.labels,
          hints: q.hint,
          allowed: q.allowed,
          selected: [...g.selected],
        }),
        !!q.options
      );
    }
    if (q.kind === 'change') {
      body += `<button class="primary advance" data-action="submit" disabled>Confirm <span id="changeCount">0 / ${q.answer.length}</span></button>`;
    } else if (q.format === 'order')
      body += `<div class="seqFoot"><button disabled data-action="undo" class="secondary small">${icon('reset', 18)}Undo</button><b id="ordered">0 / ${q.answer.length}</b><button data-action="submit" class="primary small" disabled>Confirm ${icon('tick', 18)}</button></div>`;
    else if (q.options) {
      body +=
        `<div class="answers ${q.format} len${q.options.length} ${q.hint ? 'withHint' : ''}">` +
        q.options
          .map((x, i) => {
            const choice =
              q.format === 'picture'
                ? `<img src="${S.path(S.cards.find((o) => o.name === x).id)}" alt="">`
                : q.format === 'color'
                  ? `<i class="swatch ${x}"></i>`
                  : q.format === 'cue'
                    ? `<span class="cueChip">${S.effect(Object.keys(S.signals).find((k) => S.signals[k] === x))}</span>`
                    : '';
            return `<button data-action="answer" data-index="${i}">${q.format === 'number' ? '' : `<kbd>${i + 1}</kbd>`}${choice}<span>${x}</span></button>`;
          })
          .join('') +
        '</div>';
    } else
      body +=
        q.format === 'locations'
          ? act('submit', 'Confirm ' + icon('tick', 20), 'primary advance')
          : scene.moves
            ? S.moveLine(scene)
            : '<p class="caption">Choose one spot.</p>';
    return (
      top(g) +
      `<section class="task ask ${q.options && !q.hint ? 'free' : ''}">${timeHead(c, label)}<h2>${q.text}</h2>${q.ruleText ? `<div class="ruleText">${q.ruleText}</div>` : ''}${body}</section>`
    );
  }
  function response(q, a, n) {
    if (a == null) return 'Time ran out';
    if (Array.isArray(a)) return a.length ? S.list(a.map((i) => S.spot(i, n))) : 'No spots';
    return String(a);
  }
  function sequenceTrace(q, given, cards, correct) {
    const row = (label, positions, compare) => `<div class="traceLine"><b>${label}</b>
      ${q.answer
        .map((expected, i) => {
          const card = cards[positions?.[i]];
          const miss = compare && expected !== positions?.[i];
          return `<span class="${miss ? 'missed' : ''}">${card ? `<img src="${S.path(card.id)}" alt="${card.name}">` : '–'}${miss ? icon('x', 12) : ''}</span>`;
        })
        .join('')}</div>`;
    return `<div class="sequenceTrace" style="--steps:${q.answer.length}">${row('Correct', q.answer, false)}${correct ? '' : row('Yours', given, true)}</div>`;
  }
  function pictureCheck(right, given) {
    const choice = (name, correct) => {
      const card = S.cards.find((card) => card.name === name);
      if (!card) return '';
      return `<div><img src="${S.path(card.id)}" alt=""><b>${icon(correct ? 'tick' : 'x', 16)}${name}</b></div>`;
    };
    return `<div class="pictureCheck">${choice(right, true)}${choice(given, false)}</div>`;
  }
  function result(g, review = null) {
    const rec = review ?? g.results.at(-1),
      { scene, answers, marked, grade, progress } = rec,
      c = scene.opts,
      good = grade.score === 1;
    const replay = g.show === 'before',
      set = replay ? scene.before : scene.after;
    const index = g.feedbackIndex ?? 0,
      showScan = index === -1;
    const q = showScan
      ? {
          format: 'locations',
          text: 'Mark ' + scene.rule.text,
          answer: scene.matches,
          why: S.list(scene.matches.map((i) => scene.before[i].name)) + '.',
        }
      : scene.questions[index];
    const given = showScan ? marked : answers[index].given;
    const correct = showScan ? grade.scan === 1 : grade.recall[index] === 1;
    const layout = q.format === 'layout' ? S.restoreReview(scene, q, given, replay) : null;
    const pairs = q.format === 'pairs';
    const marks = layout?.marks || {};
    if (!pairs && !layout && (!replay || q.kind === 'change')) {
      if (Array.isArray(q.answer)) {
        for (const [j, i] of q.answer.entries())
          marks[i] =
            q.format === 'order'
              ? given?.[j] === i
                ? 'hit'
                : given?.includes(i)
                  ? 'wrong'
                  : 'miss'
              : given?.includes(i)
                ? 'hit'
                : 'miss';
        for (const i of given || []) if (!q.answer.includes(i)) marks[i] = 'wrong';
      } else if (q.kind !== 'absent') {
        for (const i of q.focus) marks[i] = 'target';
        if (q.format === 'picture' && !correct) {
          const idx = set.findIndex((o) => o.name === given);
          if (idx !== -1) marks[idx] = 'wrong';
        }
      }
    } else if (scene.moves) marks[q.origin] = 'target';
    else if (!layout) scene.moved.forEach((i) => (marks[i] = 'miss'));
    const sections = [...(grade.scan != null ? [-1] : []), ...scene.questions.map((_, i) => i)];
    const tabs =
      sections.length < 2
        ? ''
        : `<div class="seg resultTabs">${sections.map((i) => `<button data-reviewq="${i}" aria-pressed="${i === index}">${icon((i === -1 ? grade.scan : grade.recall[i]) === 1 ? 'tick' : 'x', 15)}${i < 0 ? 'Search' : 'Recall' + (scene.questions.length > 1 ? ' ' + (i + 1) : '')}</button>`).join('')}</div>`;
    const changed = progress?.level > progress?.prev;
    const perk = changed
      ? progress.unlocked
        ? progress.unlocked + ' unlocked'
        : `Level ${progress.level} reached`
      : progress && progress.rank > progress.oldRank
        ? `${skills[c.key]} reached rank ${progress.rank + 1}`
        : progress && progress.rank < progress.oldRank
          ? 'A smaller step next time'
          : '';
    const title = good
      ? 'Perfect!'
      : given == null
        ? 'Time’s up'
        : grade.score > 0
          ? 'Partly right'
          : 'Look again';
    const order = q.format === 'order';
    const right = pairs
      ? q.answer.filter((v, j) => given?.[j] === v).length + ' of ' + q.answer.length + ' pairs'
      : layout
        ? layout.right + ' of ' + q.focus.length + ' in place'
        : q.kind === 'change'
          ? q.why
          : order
            ? 'Correct order'
            : q.format === 'locations'
              ? 'Matching spots'
              : Array.isArray(q.answer)
                ? S.title(response(q, q.answer, c.count))
                : q.answer;
    const theirs =
      layout || pairs
        ? answers[index].expired
          ? 'Time ran out'
          : ''
        : given == null
          ? 'Time ran out'
          : Array.isArray(given) && given.length > 2
            ? 'You marked ' + given.length + ' spots'
            : Array.isArray(given) && !given.length
              ? 'No spots selected'
              : 'You picked ' + response(q, given, c.count);
    const next = review
      ? act(
          'returnReview',
          icon('back') + (g.archive ? 'Back to progress' : 'Back to results'),
          'secondary advance'
        )
      : act(
          'next',
          (g.results.length === g.total ? 'See results' : 'Next round') + icon('right'),
          'primary advance'
        );
    const spent = showScan ? rec.entry.study : answers[index].ms;
    const number = rec.entry.number;
    const comparison = order
      ? sequenceTrace(q, given, set, correct)
      : q.format === 'picture' && !correct && given != null
        ? pictureCheck(q.answer, given)
        : '';
    const evidence = pairs
      ? S.pairReview(scene, given, replay)
      : `${gridBox({ scene }, board(layout?.cards || set, { kind: 'reveal', marks, labels: db.options.labels, order: order ? q.answer : null }), true)}
    ${layout ? (!correct ? `<div class="seg replaySwitch"><button data-replay="before" aria-pressed="${replay}">Your board</button><button data-replay="after" aria-pressed="${!replay}">Original</button></div>` : '') : q.kind === 'change' ? `<div class="seg replaySwitch"><button data-replay="before" aria-pressed="${replay}">Original</button><button data-replay="after" aria-pressed="${!replay}">Changed</button></div>` : scene.swaps.length || scene.moves ? `<div class="seg replaySwitch"><button data-action="watch" aria-label="${scene.moves ? 'Replay moves' : 'Replay swaps'}">${icon('redo', 17)} Replay</button><button data-replay="before" aria-pressed="${replay}">Before</button><button data-replay="after" aria-pressed="${!replay}">After</button></div>` : scene.path ? `<div class="seg replaySwitch pathWatch"><button data-action="watch">${icon('redo', 17)} ${order && c.reverse ? 'Replay answer' : 'Replay path'}</button></div>` : ''}`;
    return (
      (review ? '' : top(g, false)) +
      `<section class="feedback ${good ? 'good' : 'retry'}${pairs ? ' pairFeedback' : ''}">
    <div class="responseStack">
    <div class="outcome">${good && !review ? S.sticker('medal') : ''}<h2>${review ? 'Round ' + number : title}</h2><strong>${review || !progress ? pct(grade.score) : (!good && grade.score > 0 ? pct(grade.score) + '  ' : '') + (progress.gain ? '+' + progress.gain + ' XP' : '')}</strong></div>
    ${!review ? S.roundPrize(g, progress) : ''}
    ${perk && !review ? `<div class="perk">${icon('spark', 18)}${perk}</div>` : ''}
    ${tabs}
    <div class="answerInfo"><p>${q.text} ${q.ruleText || ''}</p>
    ${comparison || `<b>${icon(pairs && !correct ? 'pairs' : 'tick', 21)}${right}</b>${!correct && theirs ? `<span class="yours">${theirs}</span>` : ''}`}
    ${!order && q.kind !== 'change' && q.why && q.why !== String(right) + '.' && !(correct && ['effect', 'whichCue', 'category', 'seen', 'where', 'identify', 'side'].includes(q.kind)) ? `<p class="why">${scene.moves ? S.moveHint(scene, q, given) : q.why}</p>` : ''}
    ${scene.moves ? S.moveLine(scene) : ''}
    ${grade.arrows ? S.arrowLine([rec.entry]) : ''}
    <div class="elapsed">${icon('time', 16)}${S.seconds(spent)} ${showScan ? 'search' : 'answer'}</div></div>
    <div class="footNext">${next}${g.archive && !good ? '<button class="plain" data-action="retryOne" data-index="' + db.journal.indexOf(rec.entry) + '">Practice this skill</button>' : ''}</div>
    </div>
    <div class="evidence">${evidence}</div>
    </section>`
    );
  }

  function summary(g) {
    if (g.mode === 'trail') return S.trailResult(g);
    const rows = g.results.map((r) => r.entry),
      stats = S.stats(rows),
      count = g.results.length;
    const peak = Math.max(...rows.map((x) => x.count));
    const ranked = new Map();
    for (const { scene, progress } of g.results) {
      if (!progress) continue;
      const key = scene.opts.key;
      if (!ranked.has(key)) ranked.set(key, progress.oldRank);
    }
    const gains = [...ranked].filter(([key, rank]) => db.player.skills[key].rank > rank);
    const daily = g.mode === 'daily';
    const previous = g.mode === 'test' ? S.benchmarks()[1] : null;
    const step = previous ? Math.round((stats.score - S.stats(previous).score) * 100) : 0;
    const gain = g.results.reduce((n, r) => n + (r.progress?.gain || 0), 0);
    return (
      S.homeBackdrop() +
      S.head('summary') +
      `<section class="task finish ${stats.perfect === count ? 'flawless' : ''}">
   <div class="eyebrow">${g.match?.scores ? 'Challenge' : g.mode === 'play' ? 'Session' : S.modes[g.mode]} complete</div>
   ${g.match?.scores ? S.scoreDuel(g.match, rows) : `<h2 class="display">${pct(stats.score)}${S.starPair}</h2>`}
   ${g.mode === 'test' ? `<p>${previous ? (step ? Math.abs(step) + (Math.abs(step) === 1 ? ' point ' : ' points ') + (step > 0 ? 'above' : 'below') + ' your last run' : 'Matched your last score') : 'Your first benchmark is saved.'}</p>` : ''}
   ${!g.custom ? `<div class="earn">${icon('star', 18)} +${gain} XP<span>Level ${S.levelOf(db.player.points)}</span></div>` : ''}
   ${gains.length ? `<div class="rankUps">${gains.map(([k]) => `<span class="${k}">${icon(k, 16)}${skills[k]} rank ${db.player.skills[k].rank + 1}</span>`).join('')}</div>` : ''}
   ${S.arrowLine(rows)}
   <div class="roundStats"><div><b>${stats.perfect} / ${count}</b>Perfect</div><div><b>${S.seconds(stats.speed)}</b>Median correct</div><div><b>${peak}</b>Most cards</div></div>
   <div class="recapTitle"><b>Review rounds</b><span>${stats.perfect === count ? 'All correct' : count - stats.perfect + ' to revisit'}</span></div>
   <div class="roundsGrid">${g.results.map(({ scene, grade }, i) => `<button data-review="${i}" class="${grade.score === 1 ? 'yes' : grade.score ? 'part' : 'no'}" aria-label="Review round ${i + 1}, ${skills[scene.opts.key]}, ${pct(grade.score)}">${icon(scene.opts.key)}<b>${i + 1}</b></button>`).join('')}</div>
   ${
     daily
       ? S.act('copyDaily', icon('copy', 19) + 'Copy result', 'primary advance')
       : act(
           'again',
           (g.match?.scores ? 'Rematch' : g.custom ? 'Play again' : 'Keep playing') + icon('right'),
           'primary advance'
         )
   }
   ${g.match ? S.challengeButton(rows.at(-1), !!g.match.scores) : ''}
   ${daily ? act('again', 'Play adaptive ' + icon('right', 18), 'plain') : ''}
   ${stats.perfect < count ? act('focusMistakes', icon('focus', 20) + 'Practice mistakes', 'plain mistakes') : ''}
   </section>`
    );
  }
  function pause(g) {
    return `<section class="task lesson pausePane"><div class="eyebrow">Session</div><h2>Paused</h2><p>Finished rounds are saved. ${g.mode === 'daily' || g.match ? 'Resume to restart this board.' : 'Resume with fresh cards at the same difficulty.'}</p>${act('resume', icon('play') + 'Resume', 'primary advance')}${g.mode === 'trail' ? act('stageMap', 'Back to Trail') : act('home', 'End session')}</section>`;
  }

  Object.assign(S, { lesson, study, shift, ask, result, summary, pause, roundHeader: top });
})(Game);
