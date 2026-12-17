((S) => {
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  // Replays replace just the evidence board. Navigating away cancels the animation.
  async function watchBoard(root, scene, solution) {
    const area = root.querySelector('.evidence'),
      box = area?.querySelector('.gridBox'),
      button = area?.querySelector('[data-action=watch]');
    if (!button || button.disabled) return;
    const original = box.firstElementChild,
      caption = button.innerHTML;
    button.disabled = true;
    const draw = (items) => {
      box.innerHTML = S.board(items, { kind: 'display', labels: S.db.options.labels });
      return [...box.querySelectorAll('.tile')];
    };
    const stillHere = () => area.isConnected && button.isConnected;
    const cards = [...scene.before];
    let tiles = draw(cards);
    try {
      if (scene.path) {
        box.classList.add('pathway');
        const order = solution || scene.path;
        for (const [i, idx] of order.entries()) {
          if (!stillHere()) return;
          const tile = tiles[idx];
          button.textContent = `Step ${i + 1} of ${order.length}`;
          tile.classList.add('lit');
          tile.insertAdjacentHTML('beforeend', `<b class="pulseMark">${i + 1}</b>`);
          S.play('select', i);
          await pause(685);
          tile.querySelector('.pulseMark')?.remove();
          tile.classList.remove('lit');
        }
      } else {
        for (const [turn, [a, b]] of scene.swaps.entries()) {
          if (!stillHere()) return;
          button.textContent = 'Swap ' + (turn + 1);
          tiles[a].classList.add('trade');
          tiles[b].classList.add('trade');
          await pause(490);
          if (!stillHere()) return;
          S.play('swap');
          const animated = motionEnabled() && tiles[a].animate;
          if (animated) {
            const arcs = [a, b].map((x, i) => {
              const u = tiles[x],
                v = tiles[i ? a : b],
                dx = v.offsetLeft - u.offsetLeft,
                dy = v.offsetTop - u.offsetTop;
              const bend = Math.min(u.offsetWidth * 0.32, 42) / Math.max(1, Math.hypot(dx, dy));
              return u.animate(
                [
                  { transform: 'none' },
                  { transform: `translate(${dx / 2 + dy * bend}px,${dy / 2 - dx * bend}px) scale(.8)` },
                  { transform: `translate(${dx}px,${dy}px)` },
                ],
                { duration: 760, easing: 'cubic-bezier(.36,.02,.2,1)', fill: 'forwards' }
              );
            });
            await Promise.allSettled(arcs.map((a) => a.finished));
          }
          if (!stillHere()) return;
          [cards[a], cards[b]] = [cards[b], cards[a]];
          tiles = draw(cards);
          await pause(450);
        }
      }
    } finally {
      if (stillHere()) {
        box.classList.remove('pathway');
        box.replaceChildren(original);
        button.innerHTML = caption;
        button.disabled = false;
      }
    }
  }
  // The same switch controls card cues, CSS motion, turns and feedback.
  const motionEnabled = () => S.db.options.motion;
  const colors = ['#ffc659', '#8ef8da', '#ff93ab', '#d3c4ff', '#fff8c4', '#9dd6ff'];

  // Only measure the board box. Never carry the answers or the source pictures into the mask.
  function coverCards(root) {
    const board = root.querySelector('.board');
    if (!motionEnabled() || !board) return '<div class="veil"></div>';
    const { x, y, width, height } = board.getBoundingClientRect();
    const [cols, rows] = S.geometry[board.children.length];
    const gap = parseFloat(getComputedStyle(board).columnGap) || 9;
    const tokens = S.seq(cols * rows)
      .map((i) => {
        const dx = (((cols - 1) / 2 - (i % cols)) * (width + gap)) / cols;
        const dy = (((rows - 1) / 2 - Math.floor(i / cols)) * (height + gap)) / rows;
        return `<i style="--dx:${dx}px;--dy:${dy}px;--wait:${(i % cols) * 9}ms">${S.icon('spark', 26)}</i>`;
      })
      .join('');
    return `<div class="veil hideBoard" aria-hidden="true"><div style="left:${x}px;top:${y}px;width:${width}px;height:${height}px;gap:${gap}px;grid-template-columns:repeat(${cols},1fr)">${tokens}</div></div>`;
  }

  function scatter(anchor, kind, delay = 0) {
    if (!anchor || !motionEnabled() || !anchor.animate) return;
    const { x, y, width, height } = anchor.getBoundingClientRect();
    const tiny = kind === 'tick',
      big = kind === 'win',
      small = kind === 'touch';
    const layer = document.createElement('span');
    const cx = x + width / 2,
      cy = big ? y - 11 : y + height / 2;
    layer.className = 'sparks';
    layer.setAttribute('aria-hidden', 'true');
    const rng = S.seeded(Math.round(100 * cx + cy));
    const count = tiny ? 6 : small ? 11 : big ? 27 : 14;
    const animations = [];
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('i');
      const hue = colors[i % colors.length],
        flip = i % 2 ? 1 : -1;
      const spin = flip * (0.6 + rng() * 1.45),
        toss = big && i % 3 !== 0;
      const angle = Math.PI * (small || tiny ? (i * 2) / count : 1.09 + (0.82 * i) / (count - 1));
      const radius = tiny ? Math.min(width * 0.4, 33) : small ? width * 0.53 : Math.min(100, width * 0.46);
      const power = (tiny ? 17 : small ? 42 : big ? 138 : 67) * (0.7 + rng() * 0.52);
      const size = (tiny ? 5 : big ? 9 : 8) * (rng() * 0.68 + 0.6);
      piece.className = toss ? 'paper' : i % 3 === 0 ? 'crumb' : 'glint';
      piece.style.cssText = `--hue:${hue};width:${size}px;height:${size * (toss ? 1.5 : 1)}px`;
      layer.append(piece);
      const fall = big ? 110 : small ? 55 : tiny ? 9 : 60;
      const keys = S.seq(11).map((k) => {
        const t = k / 10,
          d = radius + (1 - (1 - t) ** 2) * power;
        const left = Math.cos(angle) * d;
        const top =
          Math.sin(angle) * (d - (big ? radius * 0.17 : !small && !tiny ? radius * 0.6 : 0)) + fall * t * t;
        return {
          transform: `translate(${left}px,${top}px) rotate(${spin * t}turn) scale(${Math.min(1, 0.34 + 6 * t, 3 * (1 - t))})`,
          opacity: Math.min(1, t * 8, (1 - t) * 3),
        };
      });
      animations.push(
        piece.animate(keys, {
          duration: (tiny ? 250 : small ? 540 : big ? 910 : 635) * (0.84 + rng() * 0.3),
          delay: delay + (tiny ? 0 : rng() * 55),
          fill: 'both',
        }).finished
      );
    }
    layer.style.cssText = `--x:${cx}px;--y:${cy}px`;
    // Remove even scheduled particles as soon as the screen changes.
    document.getElementById('root').append(layer);
    Promise.allSettled(animations).then(() => layer.remove());
  }
  function spark(el, tiny = false) {
    scatter(el, tiny ? 'tick' : 'touch');
  }

  function roundFeedback(root, g) {
    const { grade, progress } = g.results.at(-1),
      passed = grade.score === 1;
    const up = progress?.level > progress?.prev;
    const count = S.runCount(g.results);
    S.play(up ? 'level' : passed ? 'correct' : grade.score ? 'partial' : 'wrong', count);
    if (!motionEnabled() || !root.animate) return;
    const heading = root.querySelector('.outcome h2');
    const meter = root.querySelector('.roundXP i');
    const impact = root.querySelector('.sticker.medal');
    if (meter && progress.gain) {
      const { start, end } = meter.dataset;
      const frames = [+start, ...(up ? [1, 1, 0] : []), +end].map((v, i) => ({
        transform: 'scaleX(' + v + ')',
        offset: up ? [0, 0.46, 0.54, 0.55, 1][i] : i,
      }));
      meter.animate(frames, { duration: up ? 820 : 415, easing: 'ease-out', fill: 'backwards', delay: 85 });
    }
    if (passed || up) {
      const anchor = up ? heading : impact || heading;
      scatter(anchor, up ? 'win' : 'round');
      impact?.animate(
        [
          { transform: 'scale(.42) rotate(-35deg)' },
          { transform: 'scale(1.17) rotate(11deg)', offset: 0.47 },
          { transform: 'scale(1) rotate(-8deg)' },
        ],
        { duration: 420, easing: 'ease-out' }
      );
      if (count > 1) scatter(root.querySelector('.chain'), 'tick', 140);
    }
    const marks = root.querySelectorAll('.reveal .tile:is(.hit,.miss,.wrong,.target) .pin');
    marks.forEach((pin, i) =>
      pin.animate([{ transform: 'scale(.4)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], {
        duration: 255,
        delay: Math.min(150, i * 45),
        easing: 'ease-out',
      })
    );
  }
  function finishFeedback(root, g) {
    const perfect = g.results.every((r) => r.grade.score === 1);
    const trail = g.mode === 'trail';
    S.play(trail ? 'stars' : perfect ? 'perfect' : 'end', g.stageResult?.stars || 0);
    if (!motionEnabled() || !root.animate) return;
    const stars = root.querySelectorAll('.trailFinish .starStrip i.lit');
    stars.forEach((el, i) => {
      const delay = i * S.starBeat * 1000;
      scatter(el, 'tick', delay);
      el.animate(
        [
          { scale: '.38', rotate: '-19deg', opacity: 0 },
          { scale: '1.21', rotate: '5deg', opacity: 1, offset: 0.46 },
          { scale: '1', rotate: '0deg', opacity: 1 },
        ],
        { duration: 335, delay, fill: 'backwards', easing: 'ease-out' }
      );
    });
    if (perfect || stars.length > 1)
      scatter(root.querySelector('.finish h2'), perfect ? 'win' : 'round', trail ? stars.length * 110 : 0);
  }
  Object.assign(S, { motionEnabled, watchBoard, coverCards, spark, roundFeedback, finishFeedback });
})(Game);
