// Pairs uses the existing study clock, placement lifecycle, and replay store.
((S) => {
  const { icon, path } = S;
  const hues = ['#7df1d1', '#ffbc72', '#ff93b9', '#92ceff', '#c4a0ff'];
  const picture = (card) => `<img draggable="false" alt="" src="${path(card.id)}">`;
  function pairLesson() {
    return `<section class="task lesson">
      <div class="linkDemo" aria-hidden="true">${S.tile({ ...S.sample[0], cue: '' }, 0, { mini: true })}<span>${icon('spark', 26)}</span>${S.tile({ ...S.sample[2], cue: '' }, 1, { mini: true })}</div>
      <div class="eyebrow">How to play</div><h2>Pairs</h2>
      <p>Remember which pictures light up together. After they shuffle, tap one on each side or drag a line between them.</p>
      ${S.act('study', 'Try it ' + icon('right'), 'primary')}</section>`;
  }
  function pairBoard(scene) {
    return `<div class="pairField">${S.board(scene.before, { labels: S.db.options.labels })}
     <svg class="beam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg></div>`;
  }
  function pairStep(scene, elapsed) {
    if (elapsed < 0.55) return -1;
    return Math.min(
      scene.pairs.length - 1,
      Math.floor(((elapsed - 0.55) * scene.pairs.length) / (scene.opts.study - 0.55))
    );
  }
  function pairCaption(scene, i) {
    return `<span>${i < 0 ? 'Get ready' : 'Pair ' + (i + 1) + ' of ' + scene.pairs.length}</span><span class="lightSteps" aria-hidden="true">${scene.pairs.map((_, j) => `<i class="${j === i ? 'now' : j < i ? 'done' : ''}"></i>`).join('')}</span>`;
  }
  function lightPair(root, scene, index) {
    const field = root.querySelector('.pairField');
    if (!field || !scene.pairs[index]) return;
    const board = field.querySelector('.board'),
      tiles = board.children;
    for (const tile of tiles) tile.classList.remove('lit');
    const [a, b] = scene.pairs[index];
    const xy = (tile) => [
      (100 * (tile.offsetLeft + tile.offsetWidth / 2)) / board.offsetWidth,
      (100 * (tile.offsetTop + tile.offsetHeight / 2)) / board.offsetHeight,
    ];
    const [x, y] = xy(tiles[a]),
      [u, v] = xy(tiles[b]);
    const d = `M${x} ${y}L${u} ${v}`;
    field.querySelector('.beam').innerHTML =
      `<path d="${d}"/><path d="${d}"/><path d="${d}" pathLength="100"/>`;
    for (const i of [a, b]) tiles[i].classList.add('lit');
    const caption = root.querySelector('.pairCount');
    if (caption) {
      caption.innerHTML = pairCaption(scene, index);
      caption.setAttribute(
        'aria-label',
        `Pair ${index + 1} of ${scene.pairs.length}, ${scene.before[a].name} and ${scene.before[b].name}`
      );
    }
    S.play('link', index);
  }
  function pairView(scene, q) {
    const n = q.answer.length;
    const button = (side, row) => {
      const card = scene.before[q[side][row]];
      return `<button type="button" class="linkCard ${side}" data-side="${side}" data-row="${row}" data-name="${card.name}">
       ${picture(card)}${S.db.options.labels ? `<span>${card.name}</span>` : ''}<i aria-hidden="true"></i></button>`;
    };
    return `<div class="pairPuzzle" style="--links:${n}">
      <div class="linkGrid" role="group" aria-label="Connect partners">
        ${S.seq(n)
          .map((i) => button('left', i) + button('right', i))
          .join('')}
        <svg class="wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g></g><path class="looseWire"/></svg>
      </div>
      <p class="linkPrompt" role="status"></p>
      <div class="seqFoot">
        <button data-undo-pair class="secondary small" disabled>${icon('reset', 18)}Undo</button>
        <button class="primary small" data-action="submit" disabled>Confirm <span id="pairTally">0 / ${n}</span></button>
      </div>
    </div>`;
  }
  const curve = (x, y, u, v) => `M${x} ${y} C${x + (u - x) * 0.46} ${y} ${u - (u - x) * 0.46} ${v} ${u} ${v}`;
  function bindPairs(root, q, ready) {
    const area = root.querySelector('.pairPuzzle'),
      wires = area.querySelector('.wires'),
      trace = wires.querySelector('.looseWire'),
      undo = area.querySelector('[data-undo-pair]'),
      submit = area.querySelector('[data-action=submit]'),
      prompt = area.querySelector('.linkPrompt');
    const left = [...area.querySelectorAll('.left')],
      right = [...area.querySelectorAll('.right')],
      n = left.length;
    // Keep answers independent of the grading key. Replacing two connected ends trades their partners.
    let values = Array(n).fill(null),
      active = null,
      drag = null,
      ignoreClick = false;
    const history = [];
    const row = (el) => +el.dataset.row;
    const same = (a, b) => a.dataset.side === b.dataset.side;
    const y = (i) => (100 * (i + 0.5)) / n;
    const count = () => values.filter((v) => v != null).length;
    function draw(last = -1) {
      const lines = [];
      function update(el, other, color, label) {
        el.classList.toggle('joined', !!other);
        el.style.setProperty('--wire', color || 'var(--gold)');
        el.setAttribute('aria-pressed', String(el === active));
        el.setAttribute(
          'aria-label',
          el.dataset.name +
            ', ' +
            el.dataset.side +
            ' row ' +
            (row(el) + 1) +
            (other ? ', linked to ' + other.dataset.name : '')
        );
        el.querySelector('i').textContent = other ? label : '';
      }
      left.forEach((card, i) => {
        const j = values[i];
        update(card, right[j], j == null ? null : hues[i], i + 1);
        if (j == null) return;
        const d = curve(0, y(i), 100, y(j));
        lines.push(
          `<g style="--wire:${hues[i]}" class="${last === i ? 'newLink' : ''}"><path d="${d}"/><path d="${d}" pathLength="100"/></g>`
        );
      });
      right.forEach((card, j) => {
        const i = values.indexOf(j);
        update(card, left[i], hues[i], i + 1);
      });
      wires.querySelector('g').innerHTML = lines.join('');
      undo.disabled = !history.length && !active;
      submit.disabled = count() !== n;
      area.querySelector('#pairTally').textContent = count() + ' / ' + n;
      prompt.textContent = active
        ? 'Pick a partner for the ' + active.dataset.name.toLowerCase() + '.'
        : count() === n
          ? 'All linked. Tap two pictures to switch partners.'
          : 'Tap one picture on each side or drag to connect.';
    }
    function join(a, b) {
      if (!ready() || same(a, b)) return;
      const [l, r] = a.dataset.side === 'left' ? [a, b] : [b, a],
        i = row(l),
        j = row(r);
      active = null;
      history.push(values);
      if (values[i] === j) {
        values = values.slice();
        values[i] = null;
        S.play('off');
        draw();
      } else {
        values = S.placePiece(values, i, j);
        S.play('piece', count() - 1);
        draw(i);
        S.spark(r, true);
      }
    }
    function choose(el) {
      if (active && !same(active, el)) return join(active, el);
      active = el === active ? null : el;
      S.play(active ? 'select' : 'off');
      draw();
    }
    function reverse() {
      if (active) active = null;
      else if (history.length) values = history.pop();
      else return;
      draw();
      S.play('off');
    }
    area.addEventListener('click', (e) => {
      if (!ready()) return;
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (ignoreClick && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        ignoreClick = false;
        return;
      }
      if (b === undo) reverse();
      else if (b.dataset.side) choose(b);
    });
    function clear() {
      if (!drag) return;
      const { from, over, id } = drag;
      drag = null;
      trace.removeAttribute('d');
      from.classList.remove('dragging');
      over?.classList.remove('landing');
      if (from.hasPointerCapture(id)) from.releasePointerCapture(id);
    }
    area.addEventListener('pointerdown', (e) => {
      ignoreClick = false;
      const from = e.target.closest('[data-side]');
      if (!from || !e.isPrimary || e.button !== 0 || !ready()) return;
      drag = { from, id: e.pointerId, x: e.clientX, y: e.clientY };
      from.setPointerCapture(e.pointerId);
    });
    const target = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-side]');
    area.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId || !ready()) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
      drag.moved = true;
      const { from } = drag,
        over = target(e),
        bounds = wires.getBoundingClientRect();
      from.classList.add('dragging');
      drag.over?.classList.remove('landing');
      drag.over = over && !same(from, over) ? over : null;
      drag.over?.classList.add('landing');
      const x = from.dataset.side === 'left' ? 0 : 100;
      trace.setAttribute(
        'd',
        curve(
          x,
          y(row(from)),
          drag.over ? 100 - x : (100 * (e.clientX - bounds.left)) / bounds.width,
          drag.over ? y(row(drag.over)) : (100 * (e.clientY - bounds.top)) / bounds.height
        )
      );
    });
    area.addEventListener('pointerup', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (drag.moved) {
        ignoreClick = true;
        const to = target(e);
        if (to) join(drag.from, to);
      }
      clear();
    });
    for (const name of ['pointercancel', 'lostpointercapture']) area.addEventListener(name, clear);
    draw();
    return {
      get answer() {
        return count() ? values.slice() : null;
      },
      close: clear,
      key(e) {
        if (!ready()) return;
        const current = e.target.closest('[data-side]') || active;
        if (e.key === 'Backspace') reverse();
        else if (e.key.startsWith('Arrow')) {
          const horizontal = ['ArrowLeft', 'ArrowRight'].includes(e.key);
          const column = horizontal
            ? e.key === 'ArrowRight'
              ? right
              : left
            : current?.dataset.side === 'right'
              ? right
              : left;
          const i = !current ? 0 : (row(current) + n + (horizontal ? 0 : e.key === 'ArrowUp' ? -1 : 1)) % n;
          column[i].focus({ preventScroll: true });
        } else if (/^[1-5]$/.test(e.key) && +e.key <= n) {
          root.focus({ preventScroll: true });
          choose((active?.dataset.side === 'left' ? right : left)[+e.key - 1]);
        } else if (['Enter', ' '].includes(e.key) && e.target === root && !submit.disabled) submit.click();
        else return;
        e.preventDefault();
      },
    };
  }
  // Partners are shown in presentation order. The score always compares with the original attempt.
  function pairReview(scene, given, yours) {
    const q = scene.questions[0];
    const correct = q.answer.every((j, i) => given?.[i] === j);
    const rows = scene.pairs
      .map(([a, b], index) => {
        const i = q.left.indexOf(a),
          j = given?.[i],
          hit = j === q.answer[i];
        const first = scene.before[a],
          second = scene.before[yours ? q.right[j] : b];
        const card = (it) => (it ? `<span>${picture(it)}${it.name}</span>` : '<span>—</span>');
        return `<div class="pairRec ${hit ? 'hit' : yours ? 'wrong' : 'miss'}">
        <small>${index + 1}</small>${card(first)}<i aria-label="${hit ? 'Matched' : yours ? 'Incorrect' : 'Missed'}">${icon(hit ? 'tick' : yours ? 'x' : 'pairs', 19)}</i>${card(second)}
      </div>`;
      })
      .join('');
    return `<div class="pairReview" style="--links:${q.answer.length}">${rows}</div>
      <div class="seg replaySwitch ${correct ? 'pathWatch' : ''}">
      <button data-action="watch">${icon('redo', 17)} Replay</button>
      ${correct ? '' : `<button data-replay="before" aria-pressed="${yours}">Yours</button><button data-replay="after" aria-pressed="${!yours}">Correct</button>`}</div>`;
  }
  async function watchPairs(root, scene) {
    const button = root.querySelector('[data-action=watch]'),
      area = root.querySelector('.pairReview');
    if (!area || !button || button.disabled) return;
    const old = area.innerHTML,
      label = button.innerHTML;
    const [w, h] = S.geometry[scene.opts.count];
    const field = document.createElement('div');
    field.className = 'pairReplay';
    field.style.setProperty('--ratio', w / h);
    field.innerHTML = pairBoard(scene);
    area.replaceChildren(field);
    button.disabled = true;
    for (let i = 0; i < scene.pairs.length; i++) {
      if (!area.isConnected) return;
      lightPair(field, scene, i);
      button.textContent = 'Pair ' + (i + 1) + ' / ' + scene.pairs.length;
      await new Promise((resolve) => setTimeout(resolve, 1150));
    }
    if (!area.isConnected) return;
    area.innerHTML = old;
    button.innerHTML = label;
    button.disabled = false;
  }
  Object.assign(S, {
    pairLesson,
    pairStep,
    pairBoard,
    pairCaption,
    lightPair,
    pairView,
    bindPairs,
    pairReview,
    watchPairs,
  });
})(Game);
