((S) => {
  const { icon, act } = S;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const animate = () => S.db.options.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFlip = (m) => m === 'across' || m === 'down';
  const moveSymbol = (
    m,
    n = 26
  ) => `<svg viewBox="0 0 32 32" width="${n}" height="${n}" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.3">
  ${isFlip(m) ? `<path transform="rotate(${m === 'down' ? 90 : 0} 16 16)" d="M3 16h26M9 10l-6 6 6 6m14-12 6 6-6 6M16 3v6m0 14v6"/>` : m === 'half' ? '<path d="M5 22v-6a11 11 0 1 1 22 0v7m-6-5 6 6 4-6"/>' : `<path transform="${m === 'ccw' ? 'translate(32 0) scale(-1 1)' : ''}" d="M5 25C5 7 11 7 26 7M21 2l6 5-6 6"/>`}
  </svg>`;
  function moveLine(scene) {
    return `<div class="moveLine">${scene.moves.map((m) => `<span>${moveSymbol(m, 17)}${S.moves[m]}</span>`).join(icon('next', 15))}</div>`;
  }
  function moveHint(scene, q, given) {
    const picked = given?.[0],
      n = scene.opts.count;
    if (picked == null || picked === q.answer[0]) return q.why;
    if (picked === q.origin) return 'That was the starting spot.';
    const [first, second] = scene.moves;
    if (second && picked === S.moveSpot(q.origin, n, first)) return 'That was the spot after the first move.';
    if (second && picked === S.moveSpot(q.origin, n, second)) return 'That spot uses only the second move.';
    const inverse = { cw: 'ccw', ccw: 'cw', across: 'down', down: 'across' }[first];
    if (!second && inverse && picked === S.moveSpot(q.origin, n, inverse))
      return isFlip(first) ? 'That flips the other way.' : 'That turns the other way.';
    return q.why;
  }
  function miniBoard(index) {
    return `<div class="miniMove" aria-hidden="true">${S.seq(4)
      .map((i) =>
        i === index ? `<span class="lit"><img src="${S.path('penguin')}" alt=""></span>` : '<span></span>'
      )
      .join('')}</div>`;
  }
  function moveLesson(scene) {
    const m = scene.moves[0];
    const start = 2;
    return `<section class="task lesson">
    <div class="moveExample">${miniBoard(start)}<b>${moveSymbol(m, 38)}${S.moves[m]}</b>${miniBoard(S.moveSpot(start, 4, m))}</div>
    <div class="eyebrow">Example</div><h2>${isFlip(m) ? 'Mirror the board' : 'Turn the board'}</h2>
    <p>Remember the pictures. ${isFlip(m) ? 'Flip the whole board' : 'Rotate the whole board'} after it hides. ${scene.moves.length > 1 ? 'Follow both moves in order. ' : ''}Tap the picture’s new spot.</p>
    ${act('study', 'Try it ' + icon('right'), 'primary advance')}</section>`;
  }
  // The covers carry only four fixed compass marks. No dealt object, color or answer appears here.
  function cover(n, moves) {
    const [w] = S.geometry[n];
    const slots = Array(n).fill('');
    [0, w - 1, n - 1, n - w].forEach((i, j) => {
      slots[moves.reduce((v, m) => S.moveSpot(v, n, m), i)] =
        `<em class="beacon b${j}">${[icon('star', 28), '<i></i>', icon('spark', 28), '<i></i>'][j]}</em>`;
    });
    return `<div class="covers" style="--width:${w}">${slots.map((s) => `<div>${s}</div>`).join('')}</div>`;
  }
  function moveCover(g) {
    const { moves, opts } = g.scene,
      i = g.turn,
      step = moves[i],
      n = opts.count;
    const label = moves.length === 1 ? 'Move the board' : 'Move ' + (i + 1) + ' of ' + moves.length;
    return `<section class="task study moveTask"><div class="roundLine"><b>${icon(isFlip(step) ? 'mirror' : 'turn', 19)}${label}</b><span id="seconds"></span></div>
      <div class="track"><i id="bar"></i></div>
      <h2>${moveSymbol(step, 32)}${S.moves[step]}</h2>
      <div class="coveredMove" aria-hidden="true">${cover(n, moves.slice(0, i))}${!animate() ? icon('right') + cover(n, moves.slice(0, i + 1)) : ''}</div>
      <p class="caption">${i ? 'Start from the last move.' : isFlip(step) ? (step === 'across' ? 'Left and right swap sides.' : 'Top and bottom swap sides.') : 'Keep the pictures upright.'}</p>
      ${act('swapped', (i + 1 < moves.length ? 'Next move' : 'Got it') + icon('right', 22), 'primary advance')}</section>`;
  }

  // Move the grid about its own center and counter-rotate its children to keep the art upright.
  // For reflections, squashing to the center line avoids crossing one card through another.
  function motion(board, m, delay = 0) {
    if (!board?.animate || !animate()) return Promise.resolve();
    const angle = m === 'cw' ? 90 : m === 'ccw' ? -90 : 180;
    const timing = { duration: 920, delay, easing: 'cubic-bezier(.39,0,.18,1)', fill: 'forwards' };
    const frames = (inverse) => {
      if (isFlip(m)) {
        const axis = m === 'across' ? 'X' : 'Y';
        return [1, 0.025, -0.025, -1].map((v, i) => ({
          transform: `scale${axis}(${inverse ? Math.sign(v) : v})`,
          offset: [0, 0.49, 0.51, 1][i],
        }));
      }
      return [0, 0.5, 1].map((t) => ({
        transform: `rotate(${angle * t * (inverse ? -1 : 1)}deg) scale(${!inverse && t === 0.5 ? 0.7 : 1})`,
      }));
    };
    const animations = [
      board.animate(frames(false), timing),
      ...[...board.children].map((c) => c.animate(frames(true), timing)),
    ];
    return Promise.allSettled(animations.map((a) => a.finished));
  }
  function animateCover(root, scene, turn) {
    const el = root.querySelector('.covers');
    if (el && !el.nextElementSibling) motion(el, scene.moves[turn], 350);
  }
  async function replayMoves(root, scene, q) {
    const area = root.querySelector('.evidence'),
      box = area?.querySelector('.gridBox'),
      button = area?.querySelector('[data-action=watch]');
    if (!box || !button || button.disabled) return;
    const initial = box.firstElementChild,
      caption = button.innerHTML;
    const n = scene.opts.count;
    let pos = q.origin,
      cards = scene.before.slice();
    const paint = () => {
      box.innerHTML = S.board(cards, {
        kind: 'reveal',
        labels: S.db.options.labels,
        marks: { [pos]: 'target' },
      });
    };
    button.disabled = true;
    paint();
    try {
      button.textContent = 'Start';
      await wait(600);
      for (const [i, m] of scene.moves.entries()) {
        if (!area.isConnected) return;
        button.textContent = 'Move ' + (i + 1);
        area
          .closest('.feedback')
          .querySelectorAll('.moveLine span')
          .forEach((el, j) => el.classList.toggle('active', i === j));
        S.play('swap');
        if (animate()) await motion(box.firstElementChild, m);
        else await wait(550);
        if (!area.isConnected) return;
        const next = [];
        cards.forEach((card, j) => (next[S.moveSpot(j, n, m)] = card));
        cards = next;
        pos = S.moveSpot(pos, n, m);
        paint();
        await wait(750);
      }
    } finally {
      if (area.isConnected) {
        box.replaceChildren(initial);
        button.innerHTML = caption;
        button.disabled = false;
        root.querySelectorAll('.moveLine .active').forEach((el) => el.classList.remove('active'));
      }
    }
  }

  function movePanel(rows) {
    const byMove = new Map();
    for (const row of rows) {
      if (!row.items.some((x) => x.kind === 'turn' || x.kind === 'mirror')) continue;
      const rec = S.reconstruct(row);
      if (!rec?.scene.moves) continue;
      const key = rec.scene.moves.join('/');
      if (!byMove.has(key)) byMove.set(key, { scene: rec.scene, hits: 0, tries: 0 });
      const group = byMove.get(key);
      for (const score of rec.grade.recall) {
        group.tries++;
        group.hits += Number(score === 1);
        group.latest = row;
        if (!score) group.miss = row;
      }
    }
    if (!byMove.size) return '';
    const data = [...byMove.values()].sort((a, b) => a.hits / a.tries - b.hits / b.tries);
    return `<section class="panel movePanel">
      <h3>Turns and Mirrors</h3><p class="fine">Correct spots by move in saved replays. Select a row to review it.</p>
      ${data
        .map(
          ({
            scene,
            hits,
            tries,
            latest,
            miss,
          }) => `<button data-action="archive" data-index="${S.db.journal.indexOf(miss || latest)}">
        ${moveLine(scene)}<span class="track" aria-hidden="true"><i style="width:${(100 * hits) / tries}%"></i></span><strong>${hits} / ${tries}</strong>${icon('next', 17)}</button>`
        )
        .join('')}
    </section>`;
  }
  Object.assign(S, { moveLesson, moveCover, moveLine, moveHint, animateCover, replayMoves, movePanel });
})(Game);
