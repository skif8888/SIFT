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
          const animated = S.db.options.motion && tiles[a].animate;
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
  function reward(anchor, large = false) {
    if (!anchor || !S.db.options.motion || !anchor.animate) return;
    const colors = ['#ffc659', '#8ef8da', '#ff93ab', '#d3c4ff', '#fff8c4'];
    const n = large ? 18 : 9;
    for (let i = 0; i < n; i++) {
      const star = document.createElement('i');
      const angle = Math.PI * (1.02 + (0.96 * i) / (n - 1)),
        size = (large ? 112 : 64) * (1.02 + 0.32 * Math.cos(i * 8));
      star.className = 'reward';
      star.setAttribute('aria-hidden', 'true');
      star.style.background = colors[i % colors.length];
      anchor.append(star);
      const x = Math.cos(angle) * size,
        y = Math.sin(angle) * size;
      const anim = star.animate(
        [
          { transform: 'scale(.1)', opacity: 0 },
          {
            offset: 0.24,
            opacity: 1,
            transform: `translate(${0.53 * x}px,${0.7 * y}px) rotate(45deg) scale(1.05)`,
          },
          { transform: `translate(${x}px,${y + 28}px) rotate(160deg) scale(.2)`, opacity: 0 },
        ],
        { duration: large ? 1020 : 690, delay: (i % 4) * 32, easing: 'ease-out', fill: 'both' }
      );
      anim.finished.then(
        () => star.remove(),
        () => star.remove()
      );
    }
  }
  Object.assign(S, { watchBoard, reward });
})(Game);
