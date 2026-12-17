((S) => {
  'use strict';
  const { db, icon } = S,
    root = document.querySelector('#root'),
    modal = document.querySelector('#modal'),
    toast = document.querySelector('#toast');
  let state = 'home',
    g = {},
    raf = 0,
    stamp = 0,
    total = 0,
    endAt = 0,
    lock = 0,
    tip = 0,
    loadCandidate,
    epoch = 0,
    tab = 'overview',
    selectedStage = 0;
  const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
  document.title = S.brand;
  const art = S.cards.map((it) => {
    let i = new Image();
    i.src = S.path(it.id);
    return i;
  });
  const loaded = Promise.allSettled([
    ...art.map((i) => i.decode()),
    document.fonts.load('600 18px Fredoka'),
    document.fonts.load('32px "Lilita One"'),
  ]);
  function options() {
    S.volume();
    document.body.classList.toggle('still', !S.motionEnabled());
    document.body.classList.toggle('high', db.options.contrast);
  }
  function say(t) {
    clearTimeout(tip);
    toast.hidden = false;
    toast.textContent = t;
    tip = setTimeout(() => (toast.hidden = true), 3200);
  }
  function stop() {
    g.placement?.close();
    g.placement = null;
    epoch++;
    cancelAnimationFrame(raf);
    raf = 0;
    endAt = 0;
    total = 0;
  }
  function paint(next, html, guard = 0) {
    stop();
    state = next;
    root.className = ['home', 'progress', 'trail'].includes(next) ? next : 'game ' + next;
    root.innerHTML = html;
    lock = performance.now() + guard;
    root.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function clock(sec, finish) {
    const revision = epoch,
      el = root.querySelector('#seconds'),
      fill = root.querySelector('#bar');
    stamp = performance.now();
    total = sec * 1000;
    if (!sec) {
      if (el) el.textContent = 'Untimed';
      if (fill) fill.style.background = 'var(--purple)';
      return;
    }
    endAt = stamp + total;
    let prev = -1;
    function tick() {
      if (revision !== epoch) return;
      const left = endAt - performance.now();
      if (left <= 0) {
        finish();
        return;
      }
      if (state === 'study' && g.scene.path) pulse(1 - left / total);
      if (state === 'study' && g.scene.pairs) {
        const i = S.pairStep(g.scene, (total - left) / 1000);
        if (i !== g.pathIndex) {
          g.pathIndex = i;
          S.lightPair(root, g.scene, i);
        }
      }
      const display = left < 3100 ? (Math.ceil(left / 100) / 10).toFixed(1) : Math.ceil(left / 1000);
      if (el && prev !== display) {
        el.textContent = display + 's';
        prev = display;
        if (display <= 3) {
          el.classList.add('urgent');
          fill.style.background = 'var(--gold)';
        }
      }
      if (fill) fill.style.transform = `scaleX(${Math.min(1, left / total)})`;
      raf = requestAnimationFrame(tick);
    }
    tick();
  }
  const fraction = () => (total ? Math.min(1, (performance.now() - stamp) / total) : 0.7);
  function home() {
    if (modal.open) modal.close();
    g = {};
    paint('home', S.home());
    if (!S.storageOK()) say('Saving is unavailable. Use Export save in Settings.');
  }

  function progress(k = 'overview', reset = true) {
    if (reset) S.resetReport(k, state === 'summary' ? g.mode : undefined);
    else S.filters.tab = k;
    tab = k;
    paint('progress', S.progress());
  }
  function showTrail(index = S.trailStatus().current, focusSelector) {
    if (!Number.isInteger(index) || !S.stages[index]) return;
    if (modal.open) modal.close();
    selectedStage = index;
    g = {};
    paint('trail', S.trailView(index));
    if (focusSelector) root.querySelector(focusSelector)?.focus({ preventScroll: true });
  }
  function playStage(index, resume = false) {
    if (index > S.trailStatus().current || !S.stages[index]) return;
    const results = resume ? S.trailResume(index) : [];
    start('trail', S.trailPlan(index), null, null, results);
  }
  function start(mode = 'play', plan = [], daily = null, invite = null, resumed = []) {
    if (modal.open) modal.close();
    const match = mode === 'custom' ? invite || S.matchPlan(db.custom, randomSeed()) : null;
    const total = daily
      ? S.dailySkills.length
      : mode === 'play'
        ? db.options.length
        : mode === 'test'
          ? 12
          : mode === 'focus' || mode === 'trail'
            ? plan.length
            : match.rounds.length;
    g = {
      id: daily?.rows[0]?.session || resumed[0]?.entry.session || Date.now() * 256 + (randomSeed() % 256),
      stage: mode === 'trail' ? plan[0].stage : undefined,
      day: daily?.day,
      mode,
      plan,
      total,
      custom: mode !== 'play',
      match,
      results: daily?.results || resumed,
      prev: {},
      trained: new Set(),
    };
    if (resumed.length) {
      const { scene } = resumed.at(-1);
      g.prev = { kind: scene.questions[0].kind, rule: scene.rule?.key };
    }
    if (g.results.length === total) return summary();
    S.hush();
    S.play('start');
    const arrows = match?.options.interference || plan[0]?.interference;
    if (arrows && (plan[0]?.demo || !db.journal.some((r) => r.arrows))) return arrowDemo();
    begin();
  }
  function runDaily(b) {
    const today = S.dayKey();
    const day = b.dataset.archive === 'true' ? b.dataset.day : today;
    if (b.dataset.day !== day || !S.dailyWindow(today).includes(day)) return S.dailyInfo();
    const rows = S.dailyRows(day);
    const results = rows.map(S.reconstruct);
    if (results.some((r) => !r)) {
      if (rows.length === S.dailySkills.length) {
        modal.close();
        return progress('history');
      }
      // Old saves may retain scores after their boards have expired.
      return start('daily', [], { day, rows: [], results: [] });
    }
    start('daily', [], { day, rows, results });
  }
  async function copyDaily(b) {
    const rows = b.dataset.day ? S.dailyRows(b.dataset.day) : g.results.map((r) => r.entry);
    const text = S.dailyShare(rows);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (b.isConnected) b.innerHTML = icon('tick', 19) + 'Copied';
    } catch {
      S.modal(
        'Copy result',
        '<textarea id="shareText" readonly rows="4" aria-label="Daily result"></textarea>' +
          S.act('close', 'Done', 'primary')
      );
      const box = document.getElementById('shareText');
      box.value = text;
      box.focus();
      box.select();
    }
  }
  function focused(rows) {
    const targets = rows.filter((x) => x.score < 1).reverse();
    if (!targets.length) return;
    start(
      'focus',
      S.seq(Math.min(10, Math.max(4, targets.length))).map((i) =>
        S.drill(targets[i % targets.length], Math.floor(i / targets.length))
      )
    );
  }
  function begin(restart = false) {
    const i = g.results.length;
    if (g.mode === 'daily') {
      g.prev = {};
      g.scene = S.dailyScene(g.day, i);
    } else if (g.match) {
      const { spec, seed } = g.match.rounds[i];
      g.scene = S.deal(spec, seed, g.prev);
    } else {
      const spec = restart
        ? g.scene.opts
        : g.mode === 'test'
          ? S.benchmark(i)
          : g.mode === 'focus' || g.mode === 'trail'
            ? g.plan[i]
            : S.adaptive(db.player);
      g.scene = S.deal(spec, randomSeed(), g.prev);
    }
    const opts = g.scene.opts;
    g.studyMs = 0;
    g.pathIndex = -1;
    g.answers = [];
    g.directions = [];
    g.prompts = S.arrowSet(g.scene.seed, opts.interference);
    g.marked = new Set();
    g.selected = new Set();
    g.turn = 0;
    const intro =
      opts.showLesson ||
      opts.focus ||
      (g.scene.moves &&
        !g.trained.has(opts.target) &&
        !db.journal.some((row) => row.items.some((x) => x.kind === opts.target))) ||
      (opts.target === 'restore' &&
        !g.trained.has('restore') &&
        !db.journal.some((row) => row.items.some((x) => x.kind === 'restore'))) ||
      (g.scene.pairs &&
        !g.trained.has('pairs') &&
        !db.journal.some((row) => row.items.some((x) => x.kind === 'pairs'))) ||
      (!g.scene.pairs &&
        ['hunt', 'swap', 'sequence'].includes(opts.key) &&
        !g.trained.has(opts.key) &&
        (g.custom || !db.player.skills[opts.key].attempts));
    if (!restart && intro) {
      g.trained.add(opts.target === 'restore' || g.scene.moves || g.scene.pairs ? opts.target : opts.key);
      paint('lesson', S.lesson(g), 180);
    } else study();
  }
  function pulse(frac) {
    const { path } = g.scene;
    const position = ((frac * g.scene.opts.study - 0.55) / (g.scene.opts.study - 0.65)) * path.length;
    const index = Math.floor(position);
    if (index === g.pathIndex) return;
    const tiles = root.querySelectorAll('.board .tile');
    const last = tiles[path[g.pathIndex]];
    if (last) {
      last.classList.remove('lit');
      last.querySelector('.pulseMark')?.remove();
    }
    g.pathIndex = index;
    if (index < 0 || index >= path.length) return;
    const el = tiles[path[index]];
    el.classList.add('lit');
    el.insertAdjacentHTML('beforeend', `<b class="pulseMark">${index + 1}</b>`);
    root.querySelector('#pulseCount').textContent = index + 1 + ' / ' + path.length;
    S.play('select', index);
  }

  function study() {
    paint('study', S.study(g), 190);
    const old = epoch;
    loaded.then(() => {
      if (old === epoch) clock(g.scene.opts.study, hide);
    });
  }
  function hide() {
    g.studyMs = Math.min(3600000, Math.round(performance.now() - stamp));
    g.fraction = fraction();
    const cover = S.coverCards(root);
    S.play('go');
    paint('mask', cover);
    clock(0.32, () => (g.scene.moves || g.scene.swaps.length ? shift() : recall()));
  }
  function shift() {
    S.play('swap');
    paint('shift', S.shift(g), 180);
    if (g.scene.moves) S.animateCover(root, g.scene, g.turn);
    clock(4, swapped);
  }
  function swapped() {
    g.turn++;
    if (g.turn < (g.scene.moves || g.scene.swaps).length) shift();
    else recall();
  }
  function arrowDemo() {
    paint('arrowDemo', S.arrowView(g, true), 140);
  }
  // Only the transition from study enters this stage. A second question goes straight to ask().
  function recall() {
    if (g.directions.length === g.prompts.length) return ask();
    paint('arrows', S.arrowView(g), 70);
    clock(S.arrowTime / 1000, () => direction(0));
  }
  function direction(choice) {
    if (state === 'arrowDemo') {
      if (choice === -1) {
        S.play('select');
        return begin();
      }
      S.play('off');
      root.querySelector('.arrowNote').textContent = 'Try Left. The middle arrow points left.';
      return;
    }
    if (state !== 'arrows' || !endAt) return;
    const now = performance.now();
    if (now >= endAt) choice = 0;
    const step = g.directions.length,
      correct = g.prompts[step].target === choice;
    g.directions.push({ choice, ms: choice ? Math.min(S.arrowTime, Math.round(now - stamp)) : S.arrowTime });
    stop();
    S.play(correct ? 'select' : 'off', step);
    S.showDirection(root, step, correct, choice);
    const revision = epoch;
    setTimeout(() => {
      if (revision === epoch) recall();
    }, 240);
  }
  function ask() {
    g.selected = new Set();
    g.digits = '';
    paint('ask', S.ask(g), 155);
    const question = g.scene.questions[g.answers.length];
    if (question.format === 'layout' || question.format === 'pairs') {
      const bind = question.format === 'pairs' ? S.bindPairs : S.bindPlacement;
      g.placement = bind(root, question, () => {
        const now = performance.now();
        return state === 'ask' && now >= lock && (!endAt || now < endAt);
      });
    }
    clock(g.scene.opts.answer, () => answer(selection(), true));
  }

  function selection() {
    return g.placement ? g.placement.answer : g.selected.size ? [...g.selected] : null;
  }

  function orderPick(el, i) {
    if (endAt && performance.now() >= endAt) return;
    const q = g.scene.questions[g.answers.length];
    if (g.selected.has(i)) {
      if ([...g.selected].at(-1) !== i) return;
      g.selected.delete(i);
      el.querySelector('.pulseMark')?.remove();
      S.play('off');
    } else {
      if (g.selected.size >= q.answer.length) return;
      g.selected.add(i);
      el.insertAdjacentHTML('beforeend', `<b class="pulseMark">${g.selected.size}</b>`);
      S.play('select', g.selected.size);
      S.spark(el, true);
    }
    el.setAttribute('aria-pressed', String(g.selected.has(i)));
    root.querySelector('#ordered').textContent = g.selected.size + ' / ' + q.answer.length;
    root.querySelector('[data-action=submit]').disabled = g.selected.size !== q.answer.length;
    root.querySelector('[data-action=undo]').disabled = !g.selected.size;
  }
  function toggle(el, i) {
    if (state === 'ask' && g.scene.questions[g.answers.length].format === 'order') return orderPick(el, i);
    const set = state === 'study' ? g.marked : g.selected;
    const q = state === 'ask' && g.scene.questions[g.answers.length];
    if (q?.kind === 'change' && !set.has(i) && set.size === q.answer.length) {
      if (set.size > 1) return say('Tap a marked picture to deselect it.');
      const previous = root.querySelector('.pick[aria-pressed="true"]');
      previous?.setAttribute('aria-pressed', 'false');
      previous?.querySelector('.pin')?.remove();
      set.clear();
    }
    if (endAt && performance.now() >= endAt) return;
    if (set.has(i)) {
      set.delete(i);
      S.play('off');
      el.querySelector('.pin')?.remove();
    } else {
      set.add(i);
      S.play('select', Math.min(9, set.size));
      S.spark(el, true);
      el.insertAdjacentHTML('beforeend', `<b class="pin">${icon('tick', 17)}</b>`);
    }
    el.setAttribute('aria-pressed', String(set.has(i)));
    if (q?.kind === 'change') {
      root.querySelector('#changeCount').textContent = set.size + ' / ' + q.answer.length;
      root.querySelector('[data-action=submit]').disabled = set.size !== q.answer.length;
    }
  }
  function answer(given, expired = false) {
    if (state !== 'ask') return;
    if (!expired && endAt && performance.now() >= endAt) {
      answer(selection(), true);
      return;
    }
    g.answers.push({
      given,
      ms: Math.min(3600000, Math.round(performance.now() - stamp)),
      expired,
      fraction: fraction(),
    });
    stop();
    if (g.answers.length < g.scene.questions.length) {
      S.play('select');
      paint('mask', '<div class="veil"></div>');
      clock(0.22, ask);
      return;
    }

    const { scene, answers, marked } = g;
    const grade = S.evaluate(scene, answers, [...marked], g.fraction, g.directions);
    const gain = S.update(db.player, scene.opts, grade.score, grade.speed);
    const record = { scene, answers, marked: [...marked], grade, progress: gain };
    record.entry = S.record(g, record);
    g.prev = { kind: scene.questions[0].kind, rule: scene.rule?.key };
    g.results.push(record);
    if (g.mode === 'trail' && g.results.length === g.total) {
      g.stageResult = S.finishStage(g.stage, g.results);
    }
    if (!S.save()) say('Progress is in memory only. Export it in Settings.');
    g.show = 'after';
    g.feedbackIndex =
      grade.scan != null && grade.scan < 1
        ? -1
        : Math.max(
            0,
            grade.recall.findIndex((t) => t !== 1)
          );
    g.review = null;
    paint('result', S.result(g), 250);
    S.roundFeedback(root, g);
    if (
      db.options.autoNext &&
      grade.score === 1 &&
      g.results.length < g.total &&
      (!gain || gain.prev === gain.level)
    ) {
      const revision = epoch;
      setTimeout(() => {
        if (revision === epoch && !document.hidden) next();
      }, 1900);
    }
  }

  function feedback() {
    const view = g.review != null;
    paint(view ? 'review' : 'result', S.result(g, view ? g.results[g.review] : null));
  }
  function openRecord(i, kind) {
    const row = db.journal[i];
    const rec = row && S.reconstruct(row);
    if (!rec) return say('This board is no longer available.');
    const savedScroll = window.scrollY;
    if (modal.open) modal.close();
    g = {
      review: 0,
      results: [rec],
      show: 'after',
      feedbackIndex:
        rec.grade.scan != null && rec.grade.scan < 1
          ? -1
          : Math.max(
              0,
              rec.grade.recall.findIndex((t) => t !== 1)
            ),
      archive: true,
      savedScroll,
      mode: row.mode,
    };
    if (kind === 'scan' && rec.grade.scan != null) g.feedbackIndex = -1;
    else if (
      kind &&
      rec.scene.questions[g.feedbackIndex]?.kind !== kind &&
      rec.scene.questions.some((q) => q.kind === kind)
    )
      g.feedbackIndex = rec.scene.questions.findIndex((q) => q.kind === kind);
    feedback();
  }
  function returnReview() {
    if (g.archive) {
      progress(tab, false);
      window.scrollTo(0, g.savedScroll);
    } else summary();
  }

  function summary(celebrate = false) {
    g.review = null;
    paint('summary', S.summary(g));
    if (celebrate === true) S.finishFeedback(root, g);
  }
  function next() {
    S.hush();
    if (g.results.length >= g.total) summary(true);
    else {
      S.play('deal');
      begin();
    }
  }
  const flight = S.flightController({
    root,
    modal,
    home,
    loaded,
    say,
    seed: randomSeed,
    mount(view, html) {
      paint('flight', html);
      root.className = 'airspace ' + view;
    },
  });
  function pause() {
    if (state === 'flight') return flight.pause();
    if (['study', 'ask', 'mask', 'shift', 'lesson', 'arrows', 'arrowDemo'].includes(state)) {
      S.hush();
      g.from = state;
      paint('pause', S.pause(g), 150);
    }
  }
  function sound() {
    db.options.sound = !db.options.sound;
    S.volume();
    S.unlock();
    S.save();
    S.play('nav');
    const el = root.querySelector('[data-action=audio]');
    if (el) {
      el.innerHTML = icon(db.options.sound ? 'sound' : 'muted', 23);
      el.title = db.options.sound ? 'Mute sound' : 'Enable sound';
      el.setAttribute('aria-label', el.title);
    }
  }
  function exportSave() {
    const data = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = data;
    link.download = S.brand + '-save.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(data), 2000);
  }
  function refresh() {
    options();
    S.save(true);
    if (state === 'progress') progress(tab);
    else if (state === 'trail') showTrail();
    else home();
    if (modal.open) modal.close();
  }
  function redraw() {
    const focused = modal.querySelector(':focus');
    const target = focused?.dataset.choice;
    const open = modal.querySelector('details')?.open,
      scroll = modal.scrollTop;
    S.custom(open);
    modal.scrollTop = scroll;
    if (target)
      modal
        .querySelector('[data-choice="' + target + '"][aria-pressed="true"]')
        ?.focus({ preventScroll: true });
  }
  const actions = {
    home,
    sky: () => flight.lobby(),
    skyHistory: () => flight.history(),
    trail: () => showTrail(),
    setSky: (b, i) => {
      if (!Number.isInteger(i) || i < 0 || i * S.perWorld > S.trailStatus().cleared) return;
      db.scenery = i;
      S.play('nav');
      if (!S.save()) say('This choice is in memory only.');
      if (modal.open) {
        const group = modal.querySelector('.skyPicker');
        group?.querySelectorAll('button').forEach((el) => el.setAttribute('aria-pressed', String(el === b)));
        if (state === 'home') root.querySelector('.homeBackdrop').outerHTML = S.homeBackdrop();
      } else {
        b.innerHTML = icon('tick', 18) + 'Home scenery set';
        b.disabled = true;
      }
    },
    chooseStage: (b, i) => {
      if (b?.getAttribute('aria-pressed') === 'true' && i <= S.trailStatus().current)
        return playStage(i, true);
      S.play('nav');
      showTrail(i, '[data-action=chooseStage][aria-pressed=true]');
    },
    chapter: (b, i) => {
      if (!S.worlds[i]) return;
      const index = Math.max(i * S.perWorld, Math.min((i + 1) * S.perWorld - 1, S.trailStatus().current));
      S.play('nav');
      showTrail(index, '[data-action=chooseStage][aria-pressed=true]');
    },
    stageMap: () => showTrail(g.stage),
    launchStage: () => playStage(selectedStage, true),
    restartStage: () => playStage(selectedStage),
    nextStage: () => playStage(g.stage + 1),
    tryPairs: () => start('focus', S.previewPlan(18)),
    tryTurns: () => start('focus', S.previewPlan(16)),
    tryMirrors: () => start('focus', S.previewPlan(17)),
    start: () => start(),
    again: () => {
      if (g.mode === 'daily') return start();
      if (!g.match) return start(g.mode, g.plan);
      start('custom', [], null, g.match.scores ? g.match : S.matchPlan(g.match.options, randomSeed()));
    },
    freshBoards: (b, i) => {
      const source = S.parseMatch(db.journal[i]?.challenge);
      if (source) start('custom', [], null, S.matchPlan(source.options, randomSeed()));
    },
    acceptChallenge: () => {
      const invite = S.parseMatch(location.hash);
      if (invite) start('custom', [], null, invite);
      else say('This challenge link is incomplete.');
    },
    shareChallenge: (b, i) => S.copyChallenge(b, db.journal[i]),
    daily: () => S.dailyInfo(),
    calendar: (b) => S.showCalendar(b.dataset.day),
    pickDay: (b) => S.dailyInfo(b.dataset.day),
    runDaily,
    copyDaily,
    unlocks: () => progress('unlocks'),
    preview: (b, i) => start('focus', S.previewPlan(i)),
    chartPoint: (b, i) => S.chartPoint(i, openRecord),
    positionDrill: (b, i) => {
      const plan = S.positionPlan(Number(b.dataset.size), i);
      if (plan.length) start('focus', plan);
    },
    pairDrill: (b, i) => {
      const row = db.journal[i];
      if (row?.replay?.opts.target === 'pairs')
        start(
          'focus',
          S.seq(4).map(() => S.drill(row))
        );
    },
    mapCell: (b, i) => S.selectCell(i),
    practicePoint: (b, i) => focused(S.pointRows(i)),
    practice: () => start('custom'),
    benchmark: S.benchmarkInfo,
    test: () => start('test'),
    focusMistakes: () => focused(g.results.map((r) => r.entry)),
    drill: (b) => start('focus', S.skillPlan(b.dataset.skill)),
    retryOne: (b, i) => focused([db.journal[i]]),
    details: (b, i) => S.sessionDetails(i),
    retrySet: (b, i) => focused(db.journal.filter((x) => x.session === i)),
    archive: (b, i) => openRecord(i, b.dataset.kind),
    topic: (b) => S.topicInfo(b.dataset.kind),
    topicDrill: (b) => {
      const plan = S.topicPlan(b.dataset.kind);
      if (plan.length) start('focus', plan);
    },
    watch: () => {
      const rec = g.results[g.review ?? g.results.length - 1];
      stop();
      const question = rec.scene.questions[g.feedbackIndex];
      if (rec.scene.pairs) S.watchPairs(root, rec.scene);
      else if (rec.scene.moves) S.replayMoves(root, rec.scene, question);
      else S.watchBoard(root, rec.scene, question?.format === 'order' ? question.answer : null);
    },
    exportStats: () => S.downloadCSV(),
    returnReview,
    previousPage: () => {
      S.filters.page = Math.max(0, S.filters.page - 1);
      progress(tab, false);
    },
    morePage: () => {
      S.filters.page++;
      progress(tab, false);
    },
    undo: () => {
      const last = [...g.selected].at(-1);
      if (last != null) root.querySelector('[data-action=pick][data-index="' + last + '"]')?.click();
    },
    study,
    turnLeft: () => direction(-1),
    turnRight: () => direction(1),
    tryArrows: () => start('focus', S.interferencePlan()),
    ready: () => {
      if (!g.scene.path && !g.scene.pairs) hide();
    },
    swapped,
    pause,
    resume: () =>
      g.from === 'arrowDemo'
        ? arrowDemo()
        : g.from === 'lesson'
          ? paint('lesson', S.lesson(g), 180)
          : begin(true),
    next,
    summary,
    pick: toggle,
    place: (b, i) => answer([i]),
    answer: (b, i) => answer(g.scene.questions[g.answers.length].options[i]),
    submit: () => answer(g.placement ? g.placement.answer : [...g.selected]),
    progress: () => progress(),
    audio: sound,
    settings: S.settings,
    listen: () => {
      S.hush();
      S.play('start');
    },
    help: S.help,
    custom: () => S.custom(),
    defaults: () => {
      db.custom = S.defaultCustom();
      S.save();
      redraw();
    },
    close: () => modal.close(),
    backup: exportSave,
    import: () => document.querySelector('#loadfile').click(),
    reset: S.confirmReset,
    confirmReset: () => {
      db.player = S.fresh();
      db.journal = [];
      db.trail = [];
      db.scenery = 0;
      db.sky = S.emptyFlight();
      refresh();
    },
    confirmLoad: () => {
      if (loadCandidate) {
        Object.assign(db, loadCandidate);
        loadCandidate = null;
        refresh();
      }
    },
    sample: (b, i) => {
      S.play('tap', [0, 2, 4, 5, 7, 9, 11, 12, 16][i] - 5);
      S.spark(b);
      b.classList.remove('tap');
      void b.offsetWidth;
      b.classList.add('tap');
      const cue = Object.keys(S.signals).find((key) => b.querySelector('.fx.' + key));
      root.querySelector('.cueName')?.remove();
      if (cue) {
        const name = document.createElement('span');
        name.className = 'cueName';
        name.textContent = S.signals[cue];
        b.append(name);
        setTimeout(() => name.remove(), 1500);
      }
    },
  };
  document.addEventListener('click', (event) => {
    const b = event.target.closest('button');
    if (!b || b.disabled) return;
    // Ignore duplicate taps across timed screens, but keep navigation available immediately.
    if (!modal.open && performance.now() < lock && !b.closest('.hud')) return;
    S.unlock();
    const d = b.dataset;
    if (state === 'flight' && d.air) return flight.action(b);
    if ((d.reviewq != null || d.replay || d.action === 'watch') && state === 'result') stop();
    if (['home', 'close', 'returnReview', 'stageMap'].includes(d.action)) {
      S.hush();
      S.play('back');
    } else if (
      d.tab ||
      d.length ||
      d.filter ||
      d.review != null ||
      d.reviewq != null ||
      d.replay ||
      [
        'settings',
        'custom',
        'benchmark',
        'trail',
        'sky',
        'skyHistory',
        'daily',
        'calendar',
        'pickDay',
        'help',
        'unlocks',
        'progress',
        'details',
        'archive',
        'watch',
        'mapCell',
        'swapped',
        'study',
        'pause',
        'resume',
      ].includes(d.action)
    )
      S.play('nav');
    if (d.tone && Object.hasOwn(S.profiles, d.tone)) {
      db.options.soundStyle = d.tone;
      S.save();
      for (const item of modal.querySelectorAll('[data-tone]'))
        item.setAttribute('aria-pressed', String(item === b));
      S.hush();
      S.play('preview');
    } else if (d.length) {
      db.options.length = +d.length;
      S.save();
      b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    } else if (d.filter) {
      const scroll = window.scrollY;
      S.filters[d.filter] = d.value;
      S.filters.page = 0;
      progress(d.to || tab, false);
      if (!d.to) {
        window.scrollTo(0, scroll);
        root
          .querySelector('[data-filter="' + d.filter + '"][data-value="' + d.value + '"]')
          ?.focus({ preventScroll: true });
      }
    } else if (d.choice) {
      const key = d.choice;
      db.custom[key] = key === 'mode' ? d.value : Number(d.value);
      S.play('nav');
      S.save();
      if (
        key === 'mode' ||
        (key === 'count' && ['mixed', 'sequence', 'pairs'].includes(db.custom.mode)) ||
        (key === 'steps' && db.custom.mode === 'pairs')
      )
        redraw();
      else
        b.parentNode
          .querySelectorAll('button')
          .forEach((button) => button.setAttribute('aria-pressed', String(b === button)));
    } else if (d.cue) {
      const arr = db.custom.cues,
        k = d.cue;
      if (arr.includes(k)) arr.splice(arr.indexOf(k), 1);
      else arr.push(k);
      b.setAttribute('aria-pressed', String(arr.includes(k)));
      S.play('nav');
      S.save();
    } else if (d.tab) {
      S.filters.page = 0;
      progress(d.tab, false);
    } else if (d.review != null) {
      g.review = +d.review;
      g.show = 'after';
      const grade = g.results[g.review].grade;
      g.feedbackIndex =
        grade.scan != null && grade.scan < 1
          ? -1
          : Math.max(
              0,
              grade.recall.findIndex((t) => t !== 1)
            );
      feedback();
    } else if (d.reviewq != null) {
      g.feedbackIndex = +d.reviewq;
      g.show = 'after';
      feedback();
    } else if (d.replay) {
      g.show = d.replay;
      feedback();
    } else if (d.action && Object.hasOwn(actions, d.action)) actions[d.action](b, Number(d.index));
  });
  document.addEventListener('submit', (e) => e.preventDefault());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      const r = modal.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        modal.close();
    }
  });
  modal.addEventListener('input', (e) => {
    const el = e.target,
      k = el.dataset.custom || el.dataset.pref;
    if (!k) return;
    const obj = el.dataset.custom ? db.custom : db.options;
    obj[k] = el.type === 'checkbox' ? el.checked : Number(el.value);
    if (el.type === 'range') {
      el.previousElementSibling.textContent = el.value + (el.dataset.unit || '');
      el.style.setProperty(
        '--pct',
        (100 * (Number(el.value) - Number(el.min))) / (Number(el.max) - Number(el.min)) + '%'
      );
    }
    options();
    S.save();
    if (k === 'volume' || k === 'sound')
      modal.querySelector('.listen').disabled = !db.options.sound || !db.options.volume;
    if (k === 'sound') {
      S.unlock();
      S.play('preview');
    }
  });
  modal.addEventListener('close', () => {
    const b = root.querySelector('[data-action=audio]');
    if (b) {
      b.innerHTML = icon(db.options.sound ? 'sound' : 'muted', 23);
      b.title = db.options.sound ? 'Mute sound' : 'Enable sound';
      b.setAttribute('aria-label', b.title);
    }
  });
  modal.addEventListener('change', async (e) => {
    if (e.target.dataset.pref === 'volume') {
      S.unlock();
      S.play('preview');
    }
    if (e.target.id !== 'loadfile' || !e.target.files?.length) return;
    try {
      const file = e.target.files[0];
      if (file.size > 5000000) throw Error();
      loadCandidate = S.normalize(JSON.parse(await file.text()));
      if (!e.target.isConnected || !modal.open) return;
      S.modal(
        'Load saved game?',
        `<p>Replace your current progress and settings with level ${S.levelOf(loadCandidate.player.points)} from this file?</p><div class="fileRow">${S.act('settings', 'Cancel', 'secondary small')}${S.act('confirmLoad', 'Load', 'primary small')}</div>`
      );
    } catch {
      const v = document.querySelector('#fileStatus');
      if (v) v.textContent = 'This file is not a valid save.';
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || modal.open) return;
    if (state === 'flight') return flight.key(e);
    if (e.key === 'Escape') {
      if (e.repeat) return;
      if ((state === 'result' || state === 'summary') && g.mode === 'trail') actions.stageMap();
      else if (['progress', 'summary', 'trail'].includes(state)) home();
      else if (state === 'review') returnReview();
      else if (state === 'pause') actions.resume();
      else if (state === 'result') home();
      else pause();
      return;
    }
    if (e.repeat || performance.now() < lock) return;
    if (e.target instanceof HTMLSelectElement) return;
    if (state === 'trail' && ['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault();
      actions.chooseStage(null, selectedStage + (e.key === 'ArrowRight' ? 1 : -1));
      return;
    }
    if (state === 'arrows' || state === 'arrowDemo') {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        S.unlock();
        direction(e.key === 'ArrowLeft' ? -1 : 1);
      }
      return;
    }
    if (state === 'ask' && g.placement) {
      g.placement.key(e);
      return;
    }
    if (e.key === 'Backspace') {
      if (state === 'ask' && g.scene.questions[g.answers.length].format === 'order') {
        e.preventDefault();
        actions.undo();
      }
      return;
    }
    if (e.key.startsWith('Arrow')) {
      const tiles = [...root.querySelectorAll('button.tile:not(.sample)')];
      if (!tiles.length) return;
      e.preventDefault();
      const w = S.geometry[tiles.length][0],
        pos = tiles.indexOf(document.activeElement);
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -w, ArrowDown: w }[e.key];
      let dest = pos;
      for (let j = 0; j < tiles.length; j++) {
        dest = dest < 0 ? 0 : (dest + step + tiles.length) % tiles.length;
        if (!tiles[dest].disabled) {
          tiles[dest].focus();
          return;
        }
      }
      tiles.find((t) => !t.disabled && t !== tiles[pos])?.focus();
      return;
    }
    if (/^[0-9]$/.test(e.key) && ['study', 'ask'].includes(state)) {
      const q = state === 'ask' ? g.scene.questions[g.answers.length] : null;
      let idx = +e.key - 1;
      if (q?.format === 'number') {
        const raw = (g.digits || '') + e.key;
        // The five adjacent options never contain both 1 and 10.
        const options = q.options.map(String);
        const digits = options.some((v) => v.startsWith(raw)) ? raw : e.key;
        idx = options.indexOf(digits);
        g.digits = idx < 0 && options.some((v) => v.startsWith(digits)) ? digits : '';
      }
      if (idx < 0 || (!q?.options && g.scene.opts.count > 9)) return;
      const b = root.querySelector('button[data-index="' + idx + '"]');
      b?.click();
      return;
    }
    if (!['Enter', ' '].includes(e.key)) return;
    if (e.target.tagName === 'BUTTON' && !(e.target.classList.contains('pick') && e.key === 'Enter')) return;
    e.preventDefault();
    S.unlock();
    const map = {
      home: 'start',
      trail: selectedStage > S.trailStatus().current ? 'trail' : 'launchStage',
      lesson: 'study',
      study: 'ready',
      shift: 'swapped',
      result: 'next',
      summary: g.mode === 'trail' && root.querySelector('[data-action=nextStage]') ? 'nextStage' : 'again',
      pause: 'resume',
      review: 'returnReview',
    };
    if (state === 'ask' && ['locations', 'order'].includes(g.scene.questions[g.answers.length].format))
      root.querySelector('[data-action=submit]')?.click();
    else if (map[state]) actions[map[state]]();
  });
  for (const name of ['pointerover', 'focusin'])
    root.addEventListener(name, (e) => {
      const dot = e.target.closest('[data-point]');
      if (dot) S.pointInfo(+dot.dataset.point);
    });
  root.addEventListener('change', (e) => {
    if (e.target.dataset.scope) {
      const scroll = window.scrollY;
      S.filters[e.target.dataset.scope] = e.target.value;
      if (e.target.dataset.scope === 'mapSize') S.filters.mapCell = null;
      S.filters.page = 0;
      const scope = e.target.dataset.scope;
      progress(tab, false);
      if (scope === 'mapSize' || scope === 'pairSize') {
        window.scrollTo(0, scroll);
        root.querySelector('[data-scope=' + scope + ']')?.focus({ preventScroll: true });
      }
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else if (state === 'home' && !modal.open) S.refreshDailyLink();
  });
  window.addEventListener('pagehide', pause);
  options();
  home();
  function openLink() {
    if (state !== 'home') return;
    if (location.hash === '#daily') S.dailyInfo();
    else if (location.hash === '#calendar') S.showCalendar();
    else if (location.hash.startsWith('#daily=')) {
      const day = location.hash.slice(7);
      if (S.dailyWindow().includes(day)) S.dailyInfo(day);
      else {
        S.showCalendar();
        say('Choose a day from the past four weeks.');
      }
    } else if (location.hash === '#sky') flight.lobby();
    else if (location.hash.startsWith('#sky=')) {
      const invite = S.readSky(location.hash);
      if (invite) flight.lobby(invite);
      else say('This flight link is incomplete or outdated.');
    } else if (location.hash === '#trail') showTrail();
    else if (location.hash === '#pairs') actions.tryPairs();
    else if (location.hash === '#turns') actions.tryTurns();
    else if (location.hash === '#mirrors') actions.tryMirrors();
    else if (location.hash === '#interference') actions.tryArrows();
    else if (location.hash === '#rebuild') start('focus', S.previewPlan(15));
    else if (location.hash.startsWith('#match=')) {
      const invite = S.parseMatch(location.hash);
      if (invite) S.friendInfo(invite);
      else {
        if (modal.open) modal.close();
        say('This challenge link is incomplete or outdated.');
      }
    }
  }
  window.addEventListener('hashchange', openLink);
  openLink();
})(Game);
