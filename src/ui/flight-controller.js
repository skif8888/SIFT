// One clock for the active flight. Study, feedback and a change of cards never spend answer time.
((S) => {
  function flightController({ root, modal, mount, home, loaded, say, seed }) {
    let screen, phase, f, step, invite, preview, entry, reviewIndex, reviewSteps;
    let frame = 0,
      stamp = 0,
      elapsed = 0,
      limit = 0,
      guard = 0,
      paused = false;
    const $ = (selector) => root.querySelector(selector);
    const close = () => {
      if (modal.open) modal.close();
    };
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function show(view, content) {
      close();
      stop();
      screen = view;
      mount(view, content);
      guard = performance.now() + (['hold', 'skyStop', 'landed'].includes(view) ? 165 : 0);
    }
    function lobby(challenge = null) {
      invite = challenge;
      preview = S.db.sky.pilot;
      f = null;
      paused = false;
      show('launch', S.launchView(preview, invite));
    }
    function rotate(dir) {
      if (modal.open && modal.querySelector('.skyReview')) return review(reviewSteps, reviewIndex + dir);
      if (screen !== 'launch') return;
      preview = (preview + dir + S.pilots.length) % S.pilots.length;
      const locked = S.pilots[preview].at > S.db.sky.best;
      if (!locked) {
        S.db.sky.pilot = preview;
        S.save();
      }
      const sel = dir < 0 ? 'prev' : 'next';
      $('.hangar').outerHTML = S.balloon(preview);
      $('[data-air=' + sel + ']').focus({ preventScroll: true });
      const go = $('[data-air=start]');
      go.innerHTML =
        S.icon('play', 23) + (locked ? 'Fly with ' + S.pilots[S.db.sky.pilot].name : S.launchLabel(invite));
    }
    function start(practice = 0) {
      if (practice && !S.skySizes.includes(practice)) return;
      if (practice) invite = null;
      close();
      S.hush();
      S.play('start');
      const checkpoint = !practice && !invite && S.resumeFlight(S.db.sky.pending);
      f = checkpoint || S.newFlight(invite?.seed ?? seed(), practice);
      step = null;
      paused = false;
      show('skyGame', S.playField(f, f.level));
      phase = 'loading';
      const current = f;
      loaded.then(() => {
        if (screen === 'skyGame' && f === current && phase === 'loading') enter('study');
      });
    }
    const inReveal = () => phase === 'answer' || phase === 'change';
    function enter(next) {
      phase = next;
      elapsed = 0;
      limit =
        next === 'study'
          ? f.leg.study
          : next === 'ask'
            ? f.leg.limit
            : next === 'answer'
              ? step.hit
                ? 430
                : 900
              : f.practice
                ? 0
                : Math.max(900, 1300 - 45 * step.level);
      if (next === 'study' && document.hidden) paused = true;
      if (paused) return pauseView();
      render();
    }
    function render() {
      stop();
      const reveal = inReveal(),
        leg = reveal ? step.leg : f.leg,
        level = reveal ? step.level : f.level;
      const turn = reveal ? step.turn : leg.turns[f.index];
      const [cols, rows] = S.geometry[leg.size];
      const box = $('.memoryBox');
      const task = $('.skyPlay');
      task.dataset.phase = phase;
      task.classList.toggle('firstFlip', phase === 'ask' && !f.index && elapsed === 0);
      task.classList.toggle('gaining', phase === 'answer' && step.hit && elapsed === 0);
      task.classList.toggle('zen', !!f.practice);
      $('.skyStatus').innerHTML = S.skyHeader(f);
      $('.climb').innerHTML = S.climb(f, leg, level, reveal ? step.index + 1 : f.index, invite);
      $('.skyPrompt').innerHTML = S.skyPrompt(turn, phase, step, f.practice);
      const info = $('.airActions');
      let copy = '';
      if (phase === 'study') copy = S.airBtn('ready', 'Ready ' + S.icon('right', 20), 'primary');
      else if (phase === 'ask')
        copy =
          f.chain > 1
            ? `<span class="airCombo">${S.sticker('flame')}${f.chain} in a row</span>`
            : 'Tap its spot';
      else if (phase === 'change')
        copy = f.practice
          ? S.airBtn('continue', 'Next picture ' + S.icon('right', 18), 'primary')
          : 'Remember this spot';
      else if (step.hit)
        copy = step.heart
          ? 'Heart restored'
          : step.end
            ? 'Board clear'
            : f.chain > 1
              ? `<span class="airCombo">${S.sticker('flame')}${f.chain} in a row</span>`
              : '';
      else copy = f.practice ? 'Look for the gold card' : 'One heart lost';
      info.innerHTML = copy;
      box.style.setProperty('--ac', cols);
      box.style.setProperty('--ar', rows);
      box.classList.toggle('smallDeck', cols === 2);
      box.innerHTML = S.flightBoard(turn, phase, step);
      if (phase === 'ask' && f.index && elapsed === 0)
        box.children[step.turn.spot].classList.add('justHidden');
      const clock = $('.airClock');
      clock.classList.toggle('off', reveal || !limit);
      clock.classList.remove('low');
      if (phase === 'answer' && step.hit && elapsed === 0) S.spark(box.children[turn.spot], true);
      if (phase === 'change' && elapsed === 0) S.play('replace', level % 4);
      if (phase === 'ask' || phase === 'study' || phase === 'change') root.focus({ preventScroll: true });
      guard = performance.now() + (phase === 'ask' ? 100 : 170);
      stamp = performance.now();
      if (limit) tick();
    }
    const spent = () => elapsed + performance.now() - stamp;
    function tick() {
      if (paused || screen !== 'skyGame') return;
      const left = limit - spent();
      if (left <= 0) {
        if (phase === 'study') return hide();
        if (phase === 'ask') return answer(-1);
        return next();
      }
      if (!inReveal()) {
        const clock = $('.airClock');
        clock.querySelector('i').style.transform = 'scaleX(' + left / limit + ')';
        clock.classList.toggle('low', left < Math.min(1350, limit / 3));
        const b = clock.querySelector('b'),
          value = (Math.ceil(left / 100) / 10).toFixed(1) + 's';
        if (b.textContent !== value) b.textContent = value;
      }
      frame = requestAnimationFrame(tick);
    }
    function hide() {
      if (phase !== 'study' || screen !== 'skyGame' || paused) return;
      S.play('go');
      enter('ask');
    }
    function answer(i) {
      if (phase !== 'ask' || screen !== 'skyGame' || paused) return;
      const duration = spent();
      if (limit && duration >= limit) i = -1;
      const result = S.fly(f, i, duration);
      if (!result) return;
      step = result;
      if (step.end && !invite && !f.practice && !f.done) {
        S.db.sky.pending = S.checkpoint(f);
        if (!S.save()) say('This flight is in memory only.');
      }
      S.play(step.hit ? 'lift' : 'partial', f.chain);
      enter('answer');
    }
    function next() {
      if (screen !== 'skyGame' || paused || !inReveal()) return;
      if (f.done) return finish();
      if (step.end) {
        const recap = step.heart
          ? 'Perfect board. You earned a heart.'
          : step.leg.size !== f.leg.size
            ? f.leg.size + ' cards on the next board.'
            : 'Ready for the next board?';
        S.play('stars', step.heart ? 3 : 2);
        show(
          'skyStop',
          S.horizon(Math.floor(f.level / 2)) +
            `<section class="airMessage">
        ${S.aerostat(S.db.sky.pilot)}
        <div><span class="skyStatus">${S.skyHeader(f)}</span><h2>Sky ${f.level} clear</h2><p>${recap}</p>
        ${S.airBtn('up', 'Sky ' + (f.level + 1) + ' ' + S.icon('right', 20), 'primary')}
        <div class="skyStopActions">${!invite ? S.airBtn('home', 'Save &amp; exit', 'plain') : ''}${S.airBtn('end', 'End flight', 'plain')}</div></div></section>`
        );
        return;
      }
      if (phase === 'answer') enter('change');
      else enter('ask');
    }
    function pauseView() {
      const label = phase === 'loading' ? 'Preparing cards' : 'Paused';
      show(
        'hold',
        S.horizon(0, true) +
          `<section class="airMessage"><div>
       <span class="skyStatus">${S.skyHeader(f)}</span><h2>${label}</h2>
       ${S.airBtn('resume', S.icon('play', 20) + 'Resume', 'primary')}
       ${S.airBtn('end', f.practice ? 'End practice' : 'End flight', 'plain')}</div></section>`
      );
    }
    function pause() {
      if (screen !== 'skyGame' || paused) return;
      if (phase === 'loading') return;
      paused = true;
      elapsed = spent();
      stop();
      S.hush();
      pauseView();
    }
    function resume() {
      if (!paused || screen !== 'hold' || document.hidden) return;
      paused = false;
      show('skyGame', S.playField(f, inReveal() ? step.level : f.level));
      render();
    }
    function finish() {
      stop();
      paused = false;
      if (!f.picks.length) return lobby(invite);
      const record = invite || f.practice ? null : S.landFlight(S.db.sky, f);
      if (record && !S.save()) say('This flight is in memory only.');
      show('landed', S.flightEnd(f, record, invite));
      S.play(record?.record || record?.row.clear ? 'perfect' : 'end');
      if (record?.record) S.spark($('.runTitle'));
    }
    function review(steps, i = 0) {
      if (!steps.length) return;
      reviewSteps = steps;
      reviewIndex = (i + steps.length) % steps.length;
      S.modal('Mistakes', S.lookBack(steps[reviewIndex], reviewIndex, steps.length));
      const controls = modal.querySelectorAll('.mistakeTitle button');
      for (const el of controls) el.disabled = steps.length < 2;
    }
    modal.addEventListener('input', (event) => {
      const bar = event.target;
      if (!bar.hasAttribute('data-trace')) return;
      const step = reviewSteps[reviewIndex],
        frame = Number(bar.value);
      bar.style.setProperty('--pct', (frame / step.index) * 100 + '%');
      const view = modal.querySelector('.skyReplay');
      view.innerHTML = S.rewind(step, frame);
      bar.setAttribute('aria-valuetext', view.querySelector('p').textContent);
    });
    function history() {
      invite = null;
      f = null;
      show('records', S.historyView());
      inspect(S.db.sky.log.length - 1);
    }
    function inspect(i) {
      entry = S.db.sky.log[i];
      if (!entry) return;
      const plot = $('.altBars');
      if (i === S.db.sky.log.length - 1) plot.scrollLeft = plot.scrollWidth;
      $('#flightDetail').innerHTML = S.flightDetail(entry);
      root
        .querySelectorAll('.altBars button')
        .forEach((el, j) => el.setAttribute('aria-pressed', String(j === i)));
    }
    async function share(b) {
      const link = 'https://skif8888.github.io/SIFT/' + S.skyCode(f.seed, f.score);
      try {
        await navigator.clipboard.writeText(link);
        if (!b.isConnected) return;
        b.innerHTML = S.icon('tick', 18) + 'Copied';
      } catch {
        if (!b.isConnected) return;
        S.modal(
          'Challenge a friend',
          `<p>Same pictures, same route. Copy this link.</p><textarea id="shareText" readonly rows="4" aria-label="Challenge link"></textarea>`
        );
        const t = modal.querySelector('textarea');
        t.value = link;
        t.focus();
        t.select();
      }
    }
    function action(b) {
      const k = b.dataset.air,
        i = Number(b.dataset.value);
      if (!modal.open && performance.now() < guard && k !== 'pause') return;
      if (k !== 'pick' && k !== 'start' && k !== 'again') S.play('nav');
      switch (k) {
        case 'home':
          stop();
          S.hush();
          home();
          break;
        case 'lobby':
          lobby();
          break;
        case 'guide':
          S.flightGuide();
          break;
        case 'prev':
          rotate(-1);
          break;
        case 'next':
          rotate(1);
          break;
        case 'start':
          start();
          break;
        case 'practice':
          S.practiceMenu();
          break;
        case 'train':
          start(i);
          break;
        case 'ready':
          hide();
          break;
        case 'pause':
          pause();
          break;
        case 'resume':
          resume();
          break;
        case 'pick':
          answer(i);
          break;
        case 'continue':
          next();
          break;
        case 'up':
          show('skyGame', S.playField(f, f.level));
          enter('study');
          break;
        case 'end':
          finish();
          break;
        case 'again':
          start(f.practice);
          break;
        case 'review': {
          const r = S.newFlight(f.seed, f.practice);
          review(f.picks.map((p) => S.fly(r, p)).filter((x) => !x.hit));
          break;
        }
        case 'history':
          history();
          break;
        case 'inspect':
          inspect(i);
          break;
        case 'misses':
          review(S.replayFlight(entry).misses);
          break;
        case 'rematch':
          lobby({ seed: entry.seed, score: entry.score });
          break;
        case 'share':
          share(b);
          break;
      }
    }
    function key(e) {
      if (e.repeat) {
        if (e.key === ' ' || e.key === 'Enter') e.preventDefault();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (screen === 'skyGame') pause();
        else if (screen === 'hold') resume();
        else if (screen === 'launch') home();
        else if (screen === 'skyStop') {
          if (!invite) home();
        } else lobby();
        return;
      }
      if (performance.now() < guard) return;
      if (screen === 'skyGame' && phase === 'ask') {
        const keys = [...root.querySelectorAll('.skyBack')],
          n = keys.length,
          w = S.geometry[n][0];
        if (n <= 9 && /^[1-9]$/.test(e.key)) {
          e.preventDefault();
          keys[Number(e.key) - 1]?.click();
          return;
        }
        const jump = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: w, ArrowUp: -w }[e.key];
        if (jump) {
          e.preventDefault();
          const i = keys.indexOf(document.activeElement);
          keys[i < 0 ? 0 : (n + i + jump) % n].focus({ preventScroll: true });
          return;
        }
      }
      if (screen === 'launch' && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        rotate(e.key === 'ArrowLeft' ? -1 : 1);
        return;
      }
      if (e.target.tagName === 'BUTTON' || !['Enter', ' '].includes(e.key)) return;
      e.preventDefault();
      S.unlock();
      $('.primary')?.click();
    }
    return { lobby, history, action, key, pause };
  }
  Object.assign(S, { flightController });
})(Game);
