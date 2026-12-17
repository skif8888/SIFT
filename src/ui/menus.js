((S) => {
  const { db, icon, board, signals, skills, tile } = S;
  const act = (a, t, c = 'plain') => `<button class="${c}" data-action="${a}">${t}</button>`;
  const modes = {
    mixed: 'Mixed',
    classic: 'Classic',
    pairs: 'Pairs',
    restore: 'Rebuild',
    change: 'Changes',
    turn: 'Turns',
    mirror: 'Mirrors',
    ...skills,
  };
  const modeDesc = {
    pairs: 'Watch two pictures light up together, then reconnect the pairs.',
    turn: 'Rotate the hidden board and find a picture’s new spot.',
    mirror: 'Flip the hidden board and find a picture’s new spot.',
    restore: 'Fill the gaps with the pictures you remember.',
    change: 'Find the pictures that change when the board returns.',
    mixed: 'A changing mix of all six skills.',
    sequence: 'Watch a path of lit cards, then repeat it from memory.',
    classic: 'Alternate between the original recall and swap rounds.',
    recall: 'Recall objects, categories and real-world properties.',
    space: 'Remember positions and neighbors.',
    signal: 'Remember which objects had an effect.',
    swap: 'Trade cards in your head after the scene disappears.',
    hunt: 'Select cards that match a rule, then answer from memory.',
  };
  const previews = {
    pairs: [0, 4],
    turn: [0, 2],
    mirror: [4, 7],
    mixed: [0, 1, 4],
    classic: [0, 2, 1],
    restore: [2, 0, 4],
    change: [1, 6],
    recall: [1, 0, 2],
    space: [7, 0],
    signal: [4, 5],
    hunt: [0, 8, 7],
    swap: [2, 4],
    sequence: [5, 0, 3],
  };
  function modePreview(k) {
    const palette = ['Rose', 'Sky', 'Gold'];
    const set = previews[k].map((id, i) => {
      const card = S.sample[id];
      return tile({ ...card, color: palette[i], cue: k === 'signal' ? card.cue : '' }, i, { mini: true });
    });
    return `<div aria-hidden="true" class="modeArt count${set.length}">${set.join('')}</div>`;
  }
  function modePicker(mode) {
    return `<div class="gameChoice">
      <div class="modePreview">${modePreview(mode)}<div><h3>${modes[mode]}</h3><p class="fine">${modeDesc[mode]}</p></div></div>
      <div class="modeGrid" role="group" aria-label="Mode">${Object.entries(modes)
        .map(
          ([id, name]) =>
            `<button type="button" class="${id}" data-choice="mode" data-value="${id}" aria-pressed="${mode === id}">${icon(id, 19)}${name}</button>`
        )
        .join('')}</div>
      </div>`;
  }
  function modal(name, body) {
    const element = document.getElementById('modal');
    element.innerHTML = `<div class="modalTitle"><h2 id="modalName">${name}</h2><button class="tool" aria-label="Close" data-action="close">${icon('x')}</button></div><div class="inside">${body}</div>`;
    element.showModal();
    element.scrollTop = 0;
  }
  function slider(k, label, min, max, value, unit = '', pref = false) {
    return `<div class="slider"><label for="${k}">${label}</label><output for="${k}">${value}${unit}</output><input type="range" min="${min}" max="${max}" step="1" value="${value}" style="--pct:${(100 * (value - min)) / (max - min)}%" id="${k}" data-${pref ? 'pref' : 'custom'}="${k}" data-unit="${unit}"></div>`;
  }
  function switcher(k, label, value, custom = false) {
    return `<label class="switch"><span>${label}</span><input type="checkbox" ${value ? 'checked' : ''} data-${custom ? 'custom' : 'pref'}="${k}"><i></i></label>`;
  }
  function choice(key, vals, names = vals, wrap = '') {
    return `<div class="seg ${wrap}" role="group" aria-label="${key}">${vals.map((v, i) => `<button aria-pressed="${v === db.custom[key]}" data-choice="${key}" data-value="${v}">${names[i]}</button>`).join('')}</div>`;
  }
  function custom(expanded = false) {
    const c = db.custom,
      m = c.mode;
    const pairs = m === 'pairs',
      max = S.pairCount(c.count, 5),
      amount = S.pairCount(c.count, c.steps),
      min = pairs ? S.pairTime(amount, 0) : 2;
    const swap = ['mixed', 'classic', 'swap'].includes(m),
      hunt = ['mixed', 'hunt'].includes(m);
    modal(
      'Custom game',
      `<form id="customForm" method="dialog">
  ${modePicker(m)}
  <div class="customSetup">
  <h3>Cards</h3>${choice('count', S.scenes)}
  ${
    pairs
      ? `<div class="pair pairAmount"><span>Pairs</span><div class="seg" role="group" aria-label="Pairs">${S.seq(
          max - 1
        )
          .map(
            (i) =>
              `<button type="button" data-choice="steps" data-value="${i + 2}" aria-pressed="${i + 2 === amount}">${i + 2}</button>`
          )
          .join('')}</div></div>`
      : ''
  }
  ${slider('study', 'Study time', min, 30, Math.max(min, c.study), 's')}${slider('answer', 'Answer time', 3, 30, c.answer, 's')}${slider('rounds', 'Rounds', 1, 24, c.rounds)}
  <div class="pair arrowChoice"><span>Interference</span>${choice('interference', S.arrowCounts, ['Off', '1', '3', '5'])}</div>
  <p class="fine arrowHint">Follow the middle arrow before recall. Arrows count for 25% of the score.</p>
  ${
    pairs
      ? ''
      : `<details ${expanded ? 'open' : ''}><summary>Advanced ${icon('down', 18)}</summary>
  <h3>Question difficulty</h3>${choice('depth', [1, 2, 3], ['Basic', 'Varied', 'Complex'])}
  ${['turn', 'mirror'].includes(m) ? '<p class="fine">Basic uses one fixed move. Varied changes direction. Complex combines a turn and a flip. Rectangles turn 180°.</p>' : ''}
  ${m === 'restore' ? '<p class="fine">Fill 2, 3 or up to 5 gaps. Varied and Complex add one extra picture.</p>' : m === 'change' ? '<p class="fine">Harder boards change up to three pictures and use similar objects.</p>' : `<div class="pair"><span>Questions per scene</span>${choice('questions', [1, 2])}</div>`}
  ${swap ? `<div class="pair"><span>Swaps per turn</span>${choice('swaps', [1, 2])}</div>` : ''}
  ${hunt ? switcher('hidden', 'Reveal the Schulte rule after hiding', c.hidden, true) : ''}
  ${['mixed', 'sequence'].includes(m) ? slider('steps', 'Sequence length', 2, Math.min(8, c.count), Math.min(c.steps, c.count)) + switcher('reverse', 'Reverse order', c.reverse, true) : ''}
  ${
    m === 'sequence'
      ? '<p class="fine">Longer paths get at least half a second per step.</p>'
      : `<h3>Card effects</h3><div class="cueChoices">${Object.keys(signals)
          .map(
            (k) =>
              `<button data-cue="${k}" aria-pressed="${c.cues.includes(k)}">${icon('tick', 15)}${signals[k]}</button>`
          )
          .join('')}</div>
  ${['signal', 'mixed', 'classic'].includes(m) ? '<p class="fine">Signals always uses at least one effect.</p>' : ''}`
  }
  </details>`
  }
  </div>
  <div class="modalFoot"><p class="fine">${icon('share', 17)}Challenge a friend after you play.</p>${act('defaults', 'Reset')}${act('practice', 'Start game ' + icon('right'), 'primary')}</div>
  </form>`
    );
  }
  function help() {
    modal(
      'How to play',
      `<p class="fine">SIFT stands for Spatial Inference and Feature Tracking.</p><div class="guide">
   <div>${board(
     [S.sample[0], S.sample[1], S.sample[8], S.sample[2]].map((o) => ({ ...o, cue: '' })),
     { labels: false }
   )}<div><h3>Study the cards</h3><p>Remember the objects and where they sit. Tap Ready to hide them early.</p></div></div>
   <div>${board([null, null, null, null], { hints: [0] })}<div><h3>Answer from memory</h3><p>Tap an answer or a spot on the empty board. Neighbors share a side. Diagonals don’t count.</p></div></div>
   <div>${board([null, null, null, null], { marks: { 1: 'moving', 2: 'moving' } })}<div><h3>Swap when asked</h3><p>Trade the marked cards in your head. Each card takes its color and effect with it.</p></div></div>
   <div>${board(
     [S.sample[0], S.sample[1], S.sample[8], S.sample[2]].map((o) => ({ ...o, cue: '' })),
     { labels: false, marks: { 0: 'target', 2: 'target' } }
   )}<div><h3>Schulte rounds</h3><p>Tap every match, then press Done. Remember the whole board for a surprise question.</p></div></div>
  <div>${board([null, null, null, null], { kind: 'pathDemo', order: [1, 3, 2] })}<div><h3>Sequence</h3><p>Watch the order of the lights. Tap the spots in order or backwards, as shown. Backspace undoes a step.</p></div></div>
  </div>
  <details><summary>Sky Run ${icon('down', 18)}</summary><p>Find a hidden picture. A new picture takes its spot. Remember the change for later. You have three hearts and ten skies to climb.</p>${act('sky', 'Try Sky Run', 'secondary small')}</details>
  <details><summary>Trail ${icon('down', 18)}</summary><p>Play three boards per stage. Each perfect board earns a star. Get two in one run to move on. Your best stars stay saved, separate from your level.</p>${act('trail', 'Open Trail', 'secondary small')}</details>
  <details><summary>Pairs ${icon('down', 18)}</summary><p>Remember which pictures light up together. Tap one on each side or drag a line between partners. Use 1–5 for the left row, then the right. Backspace undoes a link.</p>${act('tryPairs', 'Try three boards', 'secondary small')}</details>
  <details><summary>Turns and Mirrors ${icon('down', 18)}</summary><p>Remember the cards, then turn or flip the hidden board. Choose where the picture landed. Replay the move with the pictures visible after you answer.</p><div class="fileRow">${act('tryTurns', 'Try turns', 'secondary small')}${act('tryMirrors', 'Try flips', 'secondary small')}</div></details>
  <details><summary>Spot the change ${icon('down', 18)}</summary><p>Study the pictures. When the board returns, pick the ones that changed. The colors and effects stay put. Try it in Custom game or unlock it in Recall at level 14.</p></details>
  <details><summary>Rebuild ${icon('down', 18)}</summary><p>Remember the pictures and their positions. Tap a picture to fill the gold spot, or drag it to a gap. Tap a filled spot to change it. You earn credit for each correct spot. Rebuild opens at level 15 or right away in Custom game.</p></details>
  <details><summary>Challenge a friend ${icon('down', 18)}</summary><p>Finish any Custom game and choose Challenge a friend. Send the copied link for the same boards and timers. It includes your scores and game settings. You can copy it again from Progress under History.</p></details>
  <details><summary>Interference ${icon('down', 18)}</summary><p>Choose 1, 3 or 5 arrows in Custom game. After each board disappears, follow the middle arrow. You have two seconds per choice. The board counts for 75% and arrows for 25%.</p>${act('tryArrows', 'Try three boards', 'secondary small')}</details>
  <details><summary>Scoring ${icon('down', 18)}</summary><p>Each perfect adaptive round earns 3 XP. Half credit or more earns 1 XP. A visible Schulte search and the follow-up questions each count for half. Extra marks reduce your score.</p><p>Two fast wins or three steady wins in the last four rounds can raise a skill’s rank. Each skill adjusts separately.</p></details>
  <details><summary>Seven visual effects ${icon('down', 18)}</summary>${cueList()}</details>
  <details><summary>Keyboard shortcuts ${icon('down', 18)}</summary><p>Space or Enter starts, hides or confirms. Use 1–9 for displayed choices or grid spots. For counts, type the answer. Use the arrow keys to move around a grid and Esc to pause.</p></details>
  ${act('close', 'Got it', 'primary')}`
    );
  }
  function cueList() {
    return `<div class="cueList">${Object.keys(signals)
      .map(
        (c, i) =>
          `<div>${tile({ ...S.sample[i], cue: c }, i, { mini: true })}<p><b>${signals[c]}</b><br>${S.descriptions[c]}</p></div>`
      )
      .join('')}</div>`;
  }
  function settings() {
    const o = db.options;
    modal(
      'Settings',
      `<h3>Adaptive rounds per session</h3><div class="seg prefLen">${[6, 10, 16, 24].map((n) => `<button data-length="${n}" aria-pressed="${n === o.length}">${n}</button>`).join('')}</div>
  ${switcher('autoNext', 'Auto-advance perfect rounds', o.autoNext)}
  <div class="soundPanel">
    ${switcher('sound', 'Sound effects', o.sound)}
    <div class="soundChoices">
      <div class="seg" role="group" aria-label="Sound style">${Object.entries(S.profiles)
        .map(
          ([id, title]) => `<button data-tone="${id}" aria-pressed="${id === o.soundStyle}">${title}</button>`
        )
        .join('')}</div>
      <button class="listen" data-action="listen" aria-label="Preview sound" title="Preview sound" ${o.sound && o.volume ? '' : 'disabled'}>${icon('play', 16)}</button>
    </div>
    ${slider('volume', 'Volume', 0, 100, o.volume, '%', true)}
  </div>
  ${switcher('motion', `Animate effects<span class="motionSample rocks" aria-hidden="true"><img src="${S.path('frog')}" alt="">${S.effect('wiggle')}</span>`, o.motion)}
  ${switcher('labels', 'Show object names', o.labels)}
  ${switcher('contrast', 'Label card colors', o.contrast)}
  <p class="fine">Turn motion off to use still symbols.</p>
  <details><summary>Home scenery ${icon('down', 18)}</summary>${S.sceneryPicker()}</details>
  <details><summary>Saved progress ${icon('down', 18)}</summary>
  <p class="fine">Your progress stays in this browser. Download a copy before moving the folder or changing devices.</p>
  <div class="fileRow">${act('backup', 'Export save', 'secondary small')}${act('import', 'Load save', 'secondary small')}</div>
  <input id="loadfile" type="file" accept=".json,application/json" hidden><p id="fileStatus" role="status"></p>
  <button class="plain danger" data-action="reset">Reset progress</button>
  </details>
  ${act('close', 'Done', 'primary')}`
    );
  }
  function confirmReset() {
    modal(
      'Start over?',
      `<p>This clears levels, Trail stars, Sky Run flights, skill ranks, benchmarks and saved rounds. Your settings stay the same.</p><div class="fileRow">${act('settings', 'Cancel', 'secondary small')}${act('confirmReset', 'Clear progress', 'primary small')}</div>`
    );
  }

  function benchmarkInfo() {
    const list = S.benchmarks(),
      last = list[0];
    modal(
      'Benchmark',
      `<div class="benchInfo">
   <div class="benchMarks">${Object.keys(S.skills)
     .map((k) => `<span class="tone ${k}">${icon(k, 24)}</span>`)
     .join('')}</div>
   <h3>12 rounds across 6 skills</h3>
   <p>Two rounds per skill with fresh boards. Card counts, time limits and question types stay fixed across runs.</p>
   <p>Your level and ranks stay the same. Only complete runs count toward your benchmark.</p>
   ${last ? `<div class="benchLast"><span>Last run</span><strong>${Math.round(S.stats(last).score * 100)}%</strong></div>` : ''}
   ${act('test', 'Start benchmark ' + icon('right'), 'primary')}</div>`
    );
  }
  Object.assign(S, {
    act,
    modal,
    custom,
    help,
    settings,
    confirmReset,
    benchmarkInfo,
    modePreview,
    modeNames: modes,
  });
})(Game);
