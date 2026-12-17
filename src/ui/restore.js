((S) => {
  const { icon, path } = S;
  const picture = (card) => `<img draggable="false" alt="" src="${path(card.id)}">`;
  function restoreView(scene, q) {
    const n = scene.before.length,
      [cols, rows] = S.geometry[n],
      extra = q.tray.length > q.focus.length;
    const squares = scene.before.map((card, pos) => {
      const i = q.focus.indexOf(pos);
      if (i < 0) return S.tile(card, pos, { mini: true, kind: 'anchorCard' });
      return `<button type="button" class="tile socket" data-slot="${i}" data-spot="${S.spot(pos, n)}"></button>`;
    });
    const choices = q.tray.map(
      (card, i) => `<button class="stock" data-piece="${i}" aria-label="${i + 1}, ${card.name}">
      ${picture(card)}<kbd>${i + 1}</kbd><span>${icon('tick', 15)}</span></button>`
    );
    return `<div class="puzzle" style="--ratio:${cols / rows};--pieces:${q.tray.length}">
      <div class="board restoreBoard n${n} nolabels" role="group" aria-label="Board with ${q.focus.length} gaps" style="--w:${cols}">${squares.join('')}</div>
      <div class="rack">
        <p>Pick a picture for the gold spot.${extra ? ' One is extra.' : ''}</p>
        <div class="pieceRow" role="group" aria-label="Available pictures">${choices.join('')}</div>
        <div class="placeFoot">
          <button data-undo-layout class="secondary small" disabled>${icon('reset', 18)}Undo</button>
          <button class="primary small" data-action="submit" disabled>Confirm <span id="placementCount">0 / ${q.focus.length}</span></button>
        </div>
      </div>
      <span class="srOnly" role="status"></span>
    </div>`;
  }

  // A move into an occupied spot either replaces the previous picture or trades two placed pictures.
  function placePiece(slots, slot, piece) {
    const next = slots.slice();
    const previous = slots.indexOf(piece);
    if (previous !== -1) next[previous] = next[slot];
    next[slot] = piece;
    return next;
  }

  function bindPlacement(root, q, ready) {
    const area = root.querySelector('.puzzle');
    const slots = [...area.querySelectorAll('[data-slot]')];
    const pieces = [...area.querySelectorAll('[data-piece]')];
    const undo = area.querySelector('[data-undo-layout]'),
      confirm = area.querySelector('[data-action=submit]');
    const status = area.querySelector('[role=status]');
    const hint = area.querySelector('.rack p'),
      instructions = hint.textContent;
    const history = [];
    let values = slots.map(() => null),
      active = 0,
      drag,
      skipClick = false;
    const filled = () => values.filter((v) => v != null).length;
    function draw(last = -1) {
      slots.forEach((el, i) => {
        const card = q.tray[values[i]];
        el.classList.toggle('filled', !!card);
        el.setAttribute('aria-pressed', String(i === active));
        el.setAttribute('aria-label', el.dataset.spot + ', ' + (card?.name || 'empty'));
        const value = String(values[i]);
        if (el.dataset.value !== value) {
          el.innerHTML = card ? picture(card) : '<span>?</span>';
          el.dataset.value = value;
          if (i === last) el.firstChild.classList.add('landed');
        }
      });
      pieces.forEach((el, i) => {
        const at = values.indexOf(i);
        el.classList.toggle('used', at >= 0);
        el.setAttribute(
          'aria-label',
          i + 1 + ', ' + q.tray[i].name + (at >= 0 ? ', placed at ' + slots[at].dataset.spot : '')
        );
      });
      const complete = filled() === slots.length;
      undo.disabled = !history.length;
      confirm.disabled = !complete;
      hint.textContent = complete ? 'Tap a spot to change it, or confirm.' : instructions;
      area.querySelector('#placementCount').textContent = filled() + ' / ' + slots.length;
      status.textContent = complete
        ? 'All spots filled. Confirm or change a picture.'
        : 'Choose for ' + slots[active].dataset.spot;
    }
    function select(i, focus = false) {
      active = i;
      draw();
      if (focus) slots[active].focus({ preventScroll: true });
    }
    function move(piece, slot = active) {
      if (!ready() || values[slot] === piece || !pieces[piece] || !slots[slot]) return;
      history.push({ values, active: slot });
      values = placePiece(values, slot, piece);
      active = slot;
      for (let d = 1; d <= slots.length; d++) {
        const i = (slot + d) % slots.length;
        if (values[i] == null) {
          active = i;
          break;
        }
      }
      S.play('piece', filled());
      draw(slot);
      S.spark(slots[slot], true);
    }
    function reverse() {
      const last = history.pop();
      if (!last) return;
      values = last.values;
      active = last.active;
      S.play('off');
      draw();
    }
    area.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || !ready() || b.disabled) return;
      if (skipClick && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        skipClick = false;
        return;
      }
      if (b.hasAttribute('data-slot')) select(+b.dataset.slot);
      if (b.hasAttribute('data-piece')) move(+b.dataset.piece);
      if (b === undo) reverse();
    });
    function clearDrag() {
      if (!drag) return;
      drag.ghost?.remove();
      drag.over?.classList.remove('landing');
      if (drag.from.hasPointerCapture(drag.id)) drag.from.releasePointerCapture(drag.id);
      drag = null;
    }
    area.addEventListener('pointerdown', (e) => {
      skipClick = false;
      const from = e.target.closest('[data-piece],.socket.filled');
      if (!from || !e.isPrimary || e.button !== 0 || !ready()) return;
      const piece = from.hasAttribute('data-piece') ? +from.dataset.piece : values[+from.dataset.slot];
      drag = { from, piece, id: e.pointerId, x: e.clientX, y: e.clientY };
      from.setPointerCapture(e.pointerId);
    });
    area.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
        drag.ghost = pieces[drag.piece].querySelector('img').cloneNode();
        drag.ghost.className = 'dragPiece';
        area.appendChild(drag.ghost);
      }
      drag.ghost.style.transform =
        'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0) translate(-50%,-55%) rotate(5deg)';
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]');
      if (drag.over !== over) {
        drag.over?.classList.remove('landing');
        drag.over = over;
        over?.classList.add('landing');
      }
    });
    area.addEventListener('pointerup', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (drag.ghost) {
        skipClick = true;
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]');
        if (el) move(drag.piece, +el.dataset.slot);
      }
      clearDrag();
    });
    for (const name of ['pointercancel', 'lostpointercapture']) area.addEventListener(name, clearDrag);
    draw();
    return {
      get answer() {
        return filled() ? values.slice() : null;
      },
      close: clearDrag,
      key(e) {
        if (!ready()) return;
        if (/^[1-6]$/.test(e.key)) move(Number(e.key) - 1);
        else if (e.key === 'Backspace') reverse();
        else if (e.key.startsWith('Arrow')) {
          const d = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1;
          select((active + d + slots.length) % slots.length, true);
        } else if (
          e.key === 'Enter' &&
          !confirm.disabled &&
          (e.target === root || (e.target.closest('.puzzle') && e.target !== undo))
        )
          confirm.click();
        else if (e.key === ' ' && e.target === root) confirm.click();
        else return;
        e.preventDefault();
      },
    };
  }
  function restoreReview(scene, q, given, yours) {
    const cards = scene.before.slice(),
      marks = {};
    const right = q.focus.filter((pos, i) => given?.[i] === q.answer[i]).length;
    q.focus.forEach((pos, i) => {
      const correct = given?.[i] === q.answer[i];
      marks[pos] = correct ? 'hit' : yours ? 'wrong' : 'miss';
      if (yours) {
        const card = q.tray[given?.[i]];
        cards[pos] = card ? { ...card, color: 'Lilac', cue: '' } : null;
      }
    });
    return { cards, marks, right };
  }
  function restoreDemo() {
    return `<div class="restoreDemo" aria-hidden="true">${S.board(
      [S.sample[0], null, S.sample[2], S.sample[1]].map((card) => (card ? { ...card, cue: '' } : null)),
      { labels: false }
    )}
      <div class="demoPiece">${S.tile({ ...S.sample[4], cue: '' }, 0, { mini: true })}</div></div>`;
  }
  Object.assign(S, { restoreView, bindPlacement, placePiece, restoreReview, restoreDemo });
})(Game);
