((S) => {
  const { icon } = S;
  const pct = (n) => Math.round(n * 100) + '%';
  function arrowStrip({ target, opposite }) {
    const outside = opposite ? -target : target;
    const strip = [outside, outside, target, outside, outside];
    return `<div class="arrowStrip" role="img" aria-label="${strip.map((x) => (x > 0 ? 'Right' : 'Left')).join(', ')}">
    ${strip.map((x, i) => `<span class="${i === 2 ? 'centerArrow' : ''}"><svg aria-hidden="true" viewBox="0 0 56 56" class="${x === 1 ? 'rightward' : 'leftward'}"><path fill="currentColor" d="M7 21h20l-7-7q-2-2 0-4l5-5q2-2 4 0l21 21q2 2 0 4L29 51q-2 2-4 0l-5-5q-2-2 0-4l7-7H7q-3 0-3-3v-8q0-3 3-3Z"/></svg></span>`).join('')}</div>`;
  }
  const dot = (hit) => `<i class="${hit ? 'hit' : 'miss'}">${icon(hit ? 'tick' : 'x', 14)}</i>`;
  function arrowView(g, demo = false) {
    const i = demo ? 0 : g.directions.length;
    const trial = demo ? { target: -1, opposite: true } : g.prompts[i];
    const status = demo ? 'Practice' : `Arrow ${i + 1} of ${g.prompts.length}`;
    const history = demo
      ? ''
      : g.prompts
          .map((p, j) =>
            j < i ? dot(g.directions[j].choice === p.target) : `<i class="${i === j ? 'current' : ''}"></i>`
          )
          .join('');
    return (
      S.roundHeader(g) +
      `<section class="task arrowTask">
      <div class="roundLine"><b>${status}</b><div class="arrowSteps">${history}</div><span id="seconds">${demo ? 'Untimed' : ''}</span></div>
      ${demo ? '' : '<div class="track"><i id="bar"></i></div>'}
      <h2>Follow the middle arrow</h2>
      ${arrowStrip(trial)}
      <div class="arrowButtons"><button data-action="turnLeft">${icon('back', 28)}Left</button><button data-action="turnRight">Right ${icon('right', 28)}</button></div>
      ${demo ? '<p role="status" class="arrowNote">Try it once to start. During play, you’ll have two seconds per arrow while you remember the cards.</p>' : '<p class="arrowNote">Tap a button or use the arrow keys.</p>'}
    </section>`
    );
  }
  function showDirection(root, i, correct, choice) {
    const dotEl = root.querySelector('.arrowSteps .current');
    dotEl.outerHTML = dot(correct);
    root.querySelector('.arrowStrip').classList.add(correct ? 'hit' : 'miss');
    root.querySelector('#seconds').textContent = choice === 0 ? 'Time’s up' : correct ? 'Correct' : 'Miss';
  }
  function arrowLine(rows) {
    const a = S.arrowStats(rows);
    return a
      ? `<div class="arrowSummary"><span>Board <b>${pct(a.board)}</b></span><span>Arrows <b>${a.hits} / ${a.count}</b></span></div>`
      : '';
  }
  function arrowPanel(rows) {
    const a = S.arrowStats(rows);
    if (!a) return '';
    const line = (name, group, opposite) =>
      `<div class="conflictRow">${arrowStrip({ target: 1, opposite })}<span>${name}</span><div class="track"><i style="width:${group.count ? pct(group.hits / group.count) : '0%'}"></i></div><b>${group.count ? group.hits + ' / ' + group.count : '—'}</b></div>`;
    return `<section class="panel arrowPanel">
      <div class="chartHead"><h3>Interference</h3><button data-action="tryArrows">Practice ${icon('next', 16)}</button></div>
      <div class="arrowStats">
        <div><b>${pct(a.board)}</b>Board score</div>
        <div><b>${pct(a.hits / a.count)}</b>Arrow accuracy</div>
        <div><b>${a.ms == null ? '—' : Math.round(a.ms) + ' ms'}</b>Median correct</div>
      </div>
      ${line('Same direction', a.same, false)}
      ${line('Opposite direction', a.opposite, true)}
    </section>`;
  }
  Object.assign(S, { arrowView, showDirection, arrowPanel, arrowLine });
})(Game);
