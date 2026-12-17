((S) => {
  const { icon, path, geometry } = S;
  // The track and the satellite share one curve. Its origin is also the resting point.
  const orbitPath = 'M0 0 A41 28 0 1 1 -82 0 A41 28 0 1 1 0 0 Z';
  const shapes = {
    // Each ripple has its own silhouette, including when motion is turned off.
    wave: `<g class="waves">${[
      'M21 36Q16 43 21 50M79 36Q84 43 79 50',
      'M16 30Q7 43 16 56M84 30Q93 43 84 56',
      'M11 24Q-2 43 11 62M89 24Q102 43 89 62',
    ]
      .map(
        (d, i) =>
          `<g style="--i:${i}"><path d="${d}" stroke="#27326e" stroke-width="5.6"/><path d="${d}" stroke="#65f5ff" stroke-width="2.65"/></g>`
      )
      .join('')}</g>`,
    wiggle: `<g class="jolts" stroke="#57223f" stroke-width="2.2" fill="#ff873b">
      <path d="M7 17L13 11L24 28ZM6 32L8 25L19 33ZM20 7L27 6L27 20Z"/>
      <path d="M93 69L87 75L76 58ZM94 54L92 61L81 53ZM80 79L73 80L73 66Z"/>
    </g>`,
    star: `<g class="twinkle"><path d="M19 11Q20 23 30 24Q20 25 19 36Q18 25 8 24Q18 23 19 11ZM82 48Q83 58 92 59Q83 60 82 71Q81 60 72 59Q81 58 82 48Z" fill="#fff5a4" stroke-width="1.8"/><path d="M80 13V24M75 18H86" stroke-width="3"/></g>`,
    bubble: `<g class="bubbles" fill="#b9f4ff" stroke-width="1.9"><circle cx="14" cy="48" r="6"/><circle cx="21" cy="30" r="4"/><circle cx="82" cy="24" r="7"/><circle cx="88" cy="41" r="3.7"/></g>`,
    orbit: `<g transform="rotate(-18 50 43) translate(91 43)">
      <path d="${orbitPath}" pathLength="216" stroke-width="2.2" stroke-dasharray="6 6"/>
      <g class="satellite" style="offset-path:path('${orbitPath}')">
        <circle r="5.9" stroke="#3a2247" fill="#ff8a40" stroke-width="2.5"/>
        <circle cx="-1.6" cy="-2" r="2" fill="#fff1a7" stroke="none"/>
      </g>
    </g>`,
    heat: `<g class="heat">${[0, 1, 2].map((i) => `<path d="M${38 + i * 12} 22q4-5 0-9t0-9" style="--i:${i}"/>`).join('')}</g>`,
    bolt: `<g class="lightning" stroke-width="2" fill="#fff460"><path d="M18 22L5 43H14L11 56L26 35H16L22 22ZM84 29L73 50H81L78 62L95 40H85L90 29Z"/></g>`,
  };
  function effect(cue) {
    return cue
      ? `<svg class="fx ${cue}" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.1" aria-hidden="true">${shapes[cue] || ''}</svg>`
      : '';
  }
  function tile(
    it,
    i,
    {
      kind = '',
      mark = '',
      disabled = false,
      hint = false,
      button = false,
      selected = false,
      mini = false,
      tag = '',
      showName = true,
      shortcut,
      numbered,
    } = {}
  ) {
    const b = button ? 'button' : 'div',
      fx = it?.cue || '',
      attrs = button
        ? `data-action="${kind}" data-index="${i}" ${disabled ? 'disabled' : ''} ${kind === 'pick' ? `aria-pressed="${selected}"` : ''}`
        : '';
    const label = it
      ? it.name + (fx ? ', ' + S.signals[fx] : '') + (it.color ? ', ' + it.color + ' card' : '')
      : tag;
    const aria = kind === 'sample' ? `Play ${label}` : label;
    return (
      `<${b} class="tile ${kind} ${it ? 'painted' : 'empty'} ${it?.color || ''} ${hint ? 'hint' : ''} ${mark} ${fx === 'wiggle' ? 'rocks' : ''}" ${attrs} data-color="${it?.color || ''}" aria-label="${aria}" ${!button ? 'role="img"' : ''} style="--num:${i}">` +
      (it
        ? `<img class="art" src="${path(it.id)}" alt="" draggable="false">${effect(fx)}${showName && !mini ? `<span class="tileName">${it.name}</span>` : ''}`
        : mark === 'moving'
          ? icon('swap', 36)
          : `<span>${numbered !== undefined ? numbered : hint ? '?' : (shortcut ?? '')}</span>`) +
      (numbered !== undefined && it
        ? `<b class="pin numberPin">${numbered}</b>`
        : selected || ['hit', 'miss', 'wrong', 'target'].includes(mark)
          ? `<b class="pin">${icon(mark === 'wrong' ? 'x' : mark === 'miss' ? 'help' : 'tick', 17)}</b>`
          : '') +
      `</${b}>`
    );
  }
  function board(arr, options = {}) {
    const n = arr.length,
      [w, h] = geometry[n];
    const { kind = 'display', marks = {}, hints = [], allowed, selected = [], labels = true } = options;
    const button = ['sample', 'pick', 'place'].includes(kind);
    return `<div class="board ${kind} ${labels ? 'labels' : 'nolabels'} n${n}" style="--w:${w};--h:${h};--aspect:${w / h}" role="group" aria-label="${w} columns by ${h} rows">${arr
      .map((it, i) =>
        tile(it, i, {
          kind,
          mark: marks[i] || '',
          tag: S.spot(i, n) + (hints.includes(i) ? ', highlighted' : ''),
          hint: hints.includes(i),
          button,
          selected: selected.includes(i),
          disabled: allowed && !allowed.includes(i),
          showName: labels,
          numbered: options.order?.includes(i) ? options.order.indexOf(i) + 1 : undefined,
          shortcut: button && n <= 9 ? i + 1 : null,
        })
      )
      .join('')}</div>`;
  }
  function splash() {
    const ids = ['penguin', 'cherries', 'rocket', 'camera', 'frog', 'guitar', 'strawberry', 'whale', 'cat'];
    const palette = ['Sky', 'Rose', 'Gold', 'Lilac', 'Mint', 'Sky', 'Gold', 'Rose', 'Lilac'];
    const cues = ['', 'star', '', 'wave', 'wiggle', '', '', 'bubble', ''];
    return ids.map((id, i) => ({ ...S.cards.find((x) => x.id === id), color: palette[i], cue: cues[i] }));
  }
  const burst = (x, y, n, color) =>
    `<path transform="translate(${x} ${y}) scale(${n})" fill="${color}" d="M0-16Q1-2 12 0Q1 2 0 16Q-1 2-12 0Q-1-2 0-16"/>`;
  const starPair = `<svg class="starPair" viewBox="0 0 80 82" aria-hidden="true">${burst(29, 48, 2.1, '#ffcb5b') + burst(61, 16, 1.02, '#ff878d')}</svg>`;

  const sample = splash();
  const topTool = (action, label, name) =>
    `<button class="tool" aria-label="${label}" title="${label}" data-action="${action}">${icon(name, 22)}</button>`;
  function head(active = '') {
    const sound = S.db.options.sound;
    return `<header class="top ${active ? '' : 'alone'}">${active ? `<button class="wordback" data-action="home">${icon('back', 20)} Home</button>` : ''}<nav>${active === 'summary' ? `<button class="textTool" data-action="progress">${icon('graph', 18)}Progress</button>` : active ? '' : `<button class="textTool" data-action="help">${icon('help', 20)}How to play</button>`}${topTool('audio', sound ? 'Mute sound' : 'Enable sound', sound ? 'sound' : 'muted')}${topTool('settings', 'Settings', 'gear')}</nav></header>`;
  }
  function meter(p = S.db.player, link = false) {
    const l = S.levelOf(p.points),
      a = S.goal(l),
      b = S.goal(l + 1);
    const next =
      link && S.unlocks[l] ? `<span class="nextPrize">${icon('next', 14)}${S.unlocks[l]}</span>` : '';
    const tag = link ? 'button' : 'div';
    return `<${tag} class="levelMeter"${link ? ' data-action="unlocks" title="View unlocks"' : ''}><span class="levelLine"><strong>${icon('star', 18)}Level ${l}</strong>${next}<span>${p.points - a} / ${b - a} XP</span></span><span class="track"><i style="width:${((p.points - a) * 100) / (b - a)}%"></i></span></${tag}>`;
  }
  function sky() {
    const rng = S.seeded(861);
    return `<svg class="sky" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
     <g fill="#c6bcff">${S.seq(136)
       .map(
         () =>
           `<circle cx="${Math.round(rng() * 1600)}" cy="${Math.round(rng() * 1000)}" r="${Math.round(1 + rng() * 1.3)}" opacity="${(0.12 + rng() * 0.49).toFixed(2)}"/>`
       )
       .join('')}</g>
     ${S.seq(27)
       .map(() => {
         let x = Math.round(rng() * 1600);
         return x > 535 && x < 1065
           ? ''
           : burst(
               x,
               Math.round(rng() * 1000),
               (0.27 + 0.6 * rng()).toFixed(2),
               ['#bbb5ff', '#ffe48f', '#6c59ca', '#abf4ec'][Math.floor(rng() * 4)]
             );
       })
       .join('')}</svg>`;
  }
  function home() {
    const set = [
      ['penguin', 'Sky', ''],
      ['cherries', 'Rose', 'star'],
      ['guitar', 'Lilac', 'wave'],
      ['rocket', 'Gold', ''],
      ['frog', 'Mint', 'wiggle'],
      ['whale', 'Sky', 'bubble'],
    ];
    const wing = (arr, offset) =>
      `<div class="wing ${offset ? 'east' : 'west'}"><div class="sweep"><svg viewBox="0 0 380 520" fill="none" aria-hidden="true"><path d="M58 156 C-41 373 101 534 312 419" stroke="#9582e0" stroke-opacity=".46" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 14"/><path d="M251 43l9-24M266 54l23-12M284 68l14 3" stroke="${offset ? '#95ffe0' : '#ffb076'}" stroke-linecap="round" stroke-width="7"/>${burst(52, 266, 1.38, '#ffca65') + burst(301, 221, 0.91, '#b59bfd') + burst(276, 475, 1.15, '#99f5d0')}</svg></div>` +
      arr
        .map(
          ([id, color, cue], i) =>
            `<div class="drift drift${i}">${tile({ ...S.cards.find((x) => x.id === id), color, cue }, i + offset, { button: true, kind: 'sample', mini: true })}</div>`
        )
        .join('') +
      '</div>';
    return (
      S.homeBackdrop() +
      sky() +
      head() +
      `<section class="lobby">
    ${wing(set.slice(0, 3), 0)}${wing(set.slice(3), 3)}
    <div class="playMenu">
    <h1><img src="assets/sift.svg?v=3.1" alt="SIFT" draggable="false">${starPair}<svg class="speedLines" viewBox="0 0 72 76" aria-hidden="true"><path d="M64 16H8L58 23ZM51 35H20L48 42ZM48 53H1L54 61Z" fill="#b3a4ff"/></svg></h1>
    ${meter(S.db.player, true)}
    <button class="primary start" data-action="start"><span class="playShine" aria-hidden="true"></span>${icon('play', 25)}Play</button>
    <div class="shortcuts"><button data-action="custom" class="secondary">${icon('sliders', 21)}Custom game</button><button data-action="progress" class="secondary">${icon('graph', 21)}Progress</button></div>
    <div class="extras">
      <button class="plain testLink" data-action="sky">${S.aerostat(S.db.sky.pilot, true)}Sky Run</button>
      <button class="plain testLink" data-action="trail">${S.sticker('trail')}Trail</button>
      <button class="plain testLink" data-action="daily">${S.dailyLink()}</button>
      <button class="plain testLink" data-action="benchmark">${S.sticker('trophy')}Benchmark</button>
    </div>
    </div></section>`
    );
  }
  Object.assign(S, { tile, board, head, home, effect, starPair, sample, topTool, meter });
})(Game);
