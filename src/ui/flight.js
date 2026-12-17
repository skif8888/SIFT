((S) => {
  const { icon, db, skySizes, pilots } = S;
  const height = (score) => (score * 100).toLocaleString('en-US') + ' m';
  const airBtn = (key, text, cl = 'secondary', i) =>
    `<button class="${cl}" data-air="${key}" ${i == null ? '' : 'data-value="' + i + '"'}>${text}</button>`;
  const tool = (name, label, mark) =>
    `<button class="tool" aria-label="${label}" title="${label}" data-air="${name}">${icon(mark, 22)}</button>`;
  const audio = () =>
    S.topTool(
      'audio',
      db.options.sound ? 'Mute sound' : 'Enable sound',
      db.options.sound ? 'sound' : 'muted'
    );
  const top = (back, label, more = '') =>
    `<header class="top flightTop">${airBtn(back, icon('back', 20) + label, 'wordback')}<nav>${more}${audio()}</nav></header>`;
  const title = () => `<h1 class="runTitle">Sky Run</h1>`;
  const image = (card) => `<img draggable="false" alt="" src="${S.path(card.id)}">`;
  const arrow = (direction, label) =>
    `<button class="tool" data-air="${direction}" aria-label="${label}">${icon(direction === 'prev' ? 'back' : 'right', 23)}</button>`;
  function balloon(i) {
    const p = pilots[i],
      locked = db.sky.best < p.at;
    return `<div class="hangar">
      <div class="flyer ${locked ? 'locked' : ''}">${S.aerostat(i)}</div>
      <div class="choosePilot">${arrow('prev', 'Previous pilot')}<div aria-live="polite"><b>${p.name}</b>
      <small>${locked ? icon('lock', 13) + 'Reach ' + height(p.at) : icon('tick', 15) + 'Selected'}</small></div>${arrow('next', 'Next pilot')}</div>
    </div>`;
  }
  function launchLabel(challenge) {
    if (challenge) return 'Play challenge';
    const slot = db.sky.pending;
    return slot ? 'Continue to Sky ' + (slot.level + 1) : 'Take off';
  }
  function launchView(pilot, challenge) {
    const { flights, best, pending } = db.sky;
    return (
      S.horizon() +
      top('home', 'Home', tool('guide', 'How to play', 'help')) +
      `<section class="flightIntro">
      ${balloon(pilot)}
      <div class="startFlight">
       ${title()}
       <div class="flightBest">${S.sticker('trophy')} ${challenge ? (challenge.score === 100 ? 'Match ' : 'Beat ') + height(challenge.score) : pending ? height(pending.score) + ' saved' : flights ? 'Best ' + height(best) : '100 finds to the top'}</div>
       <p>Find the hidden picture.<br>Remember what takes its place.</p>
       ${airBtn('start', icon('play', 23) + launchLabel(challenge), 'primary')}
       <div class="airOptions">${challenge ? airBtn('lobby', icon('reset', 19) + 'New route') : airBtn('practice', icon('focus', 19) + 'Practice')}${airBtn('history', icon('graph', 18) + 'Records')}</div>
      </div>
    </section>`
    );
  }
  function guide() {
    S.modal(
      'Sky Run',
      `<div class="skyGuide">
    <div aria-hidden="true">${S.tile({ ...S.sample[0], cue: '' }, 0, { mini: true })}${icon('right', 30)}${S.tile({ ...S.sample[2], cue: '' }, 1, { mini: true })}</div>
    <p>Memorize the board. When it flips, tap where the picture was. Watch the gold tile for its replacement.</p>
    <p>Each hit lifts you 100 m. A miss or timeout costs a heart. Clear a sky without a miss to recover one.</p>
    <p>Reach the top in 10 skies. In Practice, take as long as you like.</p>
    <small>Tap a tile, press 1–9 on small boards, or use arrow keys and Enter.</small>
    ${S.act('close', 'Got it', 'primary')}</div>`
    );
  }
  function practiceMenu() {
    S.modal(
      'Practice',
      `<div class="skyGuide"><p>Choose a board. No timer or hearts.</p>
    <div class="practiceSizes">${skySizes
      .map((n) => {
        const [w, h] = S.geometry[n];
        return airBtn(
          'train',
          `<span class="miniCells" style="--width:${w}">${'<i></i>'.repeat(n)}</span>${w} × ${h}`,
          'plain',
          n
        );
      })
      .join('')}</div></div>`
    );
  }
  const altitude = (score) => `<span class="skyAltitude">${height(score)}</span>`;
  function playField(f, level) {
    return (
      S.horizon(Math.floor(level / 2), true) +
      `<header class="top flightTop">
      <div class="skyStatus"></div><nav>${audio()}${tool('pause', 'Pause', 'pause')}</nav>
    </header>
    <section class="skyPlay">
      <div class="airInfo">
        <div class="climb"></div>
        <div class="skyPrompt" aria-live="polite"></div>
        <div class="airClock"><div class="track"><i></i></div><b></b></div>
        <div class="airActions"></div>
      </div>
      <div class="memoryBox"></div>
    </section>`
    );
  }
  function skyHeader(f) {
    return f.practice
      ? `<b>Practice</b><span>${f.score} found</span>`
      : `${altitude(f.score)}<span class="lives" role="img" aria-label="${f.hearts} hearts">${S.seq(3)
          .map((i) => S.skyHeart(i < f.hearts))
          .join('')}</span>`;
  }
  function climb(f, leg, level, n, invite) {
    const dots = S.seq(leg.count)
      .map((i) => {
        const state =
          i < n
            ? f.picks[f.picks.length - n + i] === leg.turns[i].spot
              ? 'passed'
              : 'failed'
            : i === n
              ? 'current'
              : '';
        return `<i class="${state}"></i>`;
      })
      .join('');
    const caption = f.practice
      ? leg.size + ' cards'
      : invite
        ? 'Goal ' + height(invite.score)
        : 'Sky ' + (level + 1);
    return `<div class="airLine"><div class="skyLeg">${S.aerostat(db.sky.pilot, true)}${caption}</div><span>${n} / ${leg.count}</span></div><div class="skyDashes">${dots}</div>`;
  }
  function skyPrompt(turn, mode, answer, practice) {
    if (mode === 'study') return `<span class="airHint">Remember the pictures</span><h2>Study the board</h2>`;
    const updated = mode === 'change',
      feedback = mode === 'answer';
    const card = updated ? turn.update : turn.target;
    const label = updated
      ? 'New picture'
      : feedback
        ? answer.hit
          ? practice
            ? 'Found'
            : '+100 m'
          : answer.pick === -1
            ? 'Out of time'
            : 'Missed'
        : 'Find this picture';
    return `<div class="cuePicture ${updated ? 'appears' : ''}">${image(card)}</div><div class="airWords"><span class="airHint ${feedback && !answer.hit ? 'loss' : ''}">${label}</span><h2>${card.name}</h2></div>`;
  }
  function flightBoard(turn, phase, answer) {
    const count = turn.board.length;
    return turn.board
      .map((item, i) => {
        const isTarget = turn.spot === i;
        const hit = answer?.hit;
        const flipped =
          phase === 'study' ||
          ((phase === 'change' || phase === 'answer') && isTarget) ||
          (phase === 'answer' && i === answer.pick);
        if (flipped) {
          const card = phase === 'change' ? turn.update : item;
          const mark =
            phase === 'study'
              ? ''
              : phase === 'change'
                ? 'newOne'
                : isTarget
                  ? hit
                    ? 'gotIt'
                    : 'wanted'
                  : 'emptyPick';
          const result = phase === 'answer' ? (isTarget ? 'hit' : 'wrong') : '';
          return S.tile(card, i, { kind: 'skyFace ' + mark, mark: result, showName: db.options.labels });
        }
        const number = count <= 9 ? i + 1 : '';
        const attr = `class="skyBack" data-value="${i}"`;
        const inside = `<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 11Q43 37 63 40Q43 43 40 69Q36 43 17 40Q37 36 40 11Z"/><path d="M60 12Q61 20 67 21Q61 22 60 30Q59 22 53 21Q59 20 60 12Z"/></svg>${number ? `<small>${number}</small>` : ''}`;
        return phase === 'ask'
          ? `<button ${attr} data-air="pick" aria-label="${S.spot(i, count)}${number ? ', ' + number : ''}">${inside}</button>`
          : `<div ${attr}>${inside}</div>`;
      })
      .join('');
  }
  function flightEnd(f, record, challenge) {
    const last = f.picks.length,
      hits = f.score;
    const text = f.practice
      ? f.done
        ? 'Practice complete'
        : 'Practice ended'
      : challenge
        ? hits > challenge.score
          ? 'You won'
          : hits === challenge.score
            ? 'Tie game'
            : 'Flight over'
        : hits === 100
          ? 'Perfect flight'
          : last === 100 && f.hearts
            ? 'Sky Run complete'
            : record?.record
              ? 'New best'
              : 'Flight over';
    const next = pilots.find((p) => p.at > db.sky.best);
    const sub = f.practice
      ? 'Untimed practice'
      : challenge
        ? 'Target ' + height(challenge.score)
        : record?.unlocked?.length
          ? (record.unlocked.length === 1 ? record.unlocked[0].name : record.unlocked.length + ' pilots') +
            ' unlocked'
          : next
            ? next.name + ' joins at ' + height(next.at)
            : 'All pilots unlocked';
    const missed = last > hits;
    return (
      S.horizon(Math.floor(f.level / 2)) +
      top('lobby', 'Sky Run', !f.practice ? tool('history', 'Records', 'graph') : '') +
      `<section class="flightIntro endFlight">
      <div class="flyer">${S.aerostat(record?.unlocked?.at(-1) ? pilots.indexOf(record.unlocked.at(-1)) : db.sky.pilot)}</div>
      <div class="startFlight">
       <div class="flightBest">${S.sticker(record?.record ? 'trophy' : 'medal')} ${text}</div>
       <h1 class="runTitle">${f.practice ? hits + ' / ' + last : height(hits)}</h1>
       <div class="runNumbers"><div><b>${f.practice ? f.leg.size : hits + ' / ' + last}</b>${f.practice ? 'Cards' : 'Found'}</div><div><b>${f.longest}</b>Best streak</div><div><b>${(f.ms / last / 1000).toFixed(2)}s</b>Avg. pick</div></div>
       <p>${sub}</p>
       ${airBtn('again', icon('redo', 20) + (challenge ? 'Try again' : f.practice ? 'Practice again' : 'Fly again'), 'primary')}
       <div class="airOptions">${missed ? airBtn('review', icon('focus', 18) + 'Mistakes') : ''}${f.practice ? airBtn('practice', icon('sliders', 18) + 'Board size') : airBtn('share', icon('share', 18) + 'Challenge')}</div>
      </div>
    </section>`
    );
  }
  const pct = (hits, n) => (n ? Math.round((100 * hits) / n) + '%' : '—');
  function historyView() {
    const { log, flights, chain, best, grids } = db.sky;
    const bars = log
      .map(
        (flight, i) =>
          `<button data-air="inspect" data-value="${i}" title="${height(flight.score)}" aria-label="Flight ${flights - log.length + i + 1}, ${height(flight.score)}"><i style="height:${Math.max(4, (flight.score / Math.max(1, best)) * 100)}%"></i></button>`
      )
      .join('');
    return (
      S.horizon(4, true) +
      top('lobby', 'Sky Run') +
      `<section class="airLog">
      <h2>Flight records</h2>
      ${
        !log.length
          ? `<div class="emptyFlights">${S.aerostat(0)}<h3>Your first flight awaits</h3><p>Finish a run to see your personal best and review misses here.</p>${airBtn('start', launchLabel(), 'primary')}</div>`
          : `
      <div class="runNumbers"><div><b>${height(best)}</b>Personal best</div><div><b>${chain}</b>Best streak</div><div><b>${flights}</b>Flights</div></div>
      <div class="panel">
       <div class="airLine"><h3>Altitude</h3>${flights > log.length ? '<span>Last 24 flights</span>' : ''}</div>
       <div class="altBars">${bars}</div><div id="flightDetail"></div>
      </div>
      <div class="panel"><h3>Accuracy by board</h3><p class="fine">How often you found original pictures and their replacements. Pick a board to practice.</p>
       <div class="gridReport"><span>Cards</span><span>Original</span><span>New</span></div>
       ${grids.map(([a, b, c, d], i) => (b ? airBtn('train', `<b>${skySizes[i]}</b><span>${pct(a, b)} <small>${a}/${b}</small></span><span>${pct(c, d)} ${d ? `<small>${c}/${d}</small>` : ''}${icon('next', 16)}</span>`, 'gridReport', skySizes[i]) : '')).join('')}
      </div>`
      }
    </section>`
    );
  }
  function flightDetail(row) {
    const date = new Date(row.time).toLocaleDateString('en', { month: 'short', day: 'numeric' });
    return `<div><b>${height(row.score)}</b><span>${date} / ${row.score} of ${row.picks.length} found</span></div>
    ${row.score === row.picks.length ? airBtn('rematch', 'Fly route', 'secondary small') : airBtn('misses', 'Mistakes', 'secondary small')}`;
  }
  function rewind(step, frame) {
    const { index, leg, turn, pick } = step;
    const row = leg.turns[frame];
    const last = frame === index;
    const before = leg.turns[frame - 1];
    let description = '';
    const marks = {};
    if (last) {
      marks[turn.spot] = 'hit';
      if (pick >= 0) marks[pick] = 'wrong';
      const source = leg.turns
        .slice(0, index)
        .reverse()
        .find((t) => t.spot === turn.spot);
      description = source
        ? turn.target.name + ' replaced ' + source.target.name + '.'
        : turn.target.name + ' was on the original board.';
    } else if (before) {
      marks[before.spot] = 'changedSpot';
      description = before.update.name + ' replaced ' + before.target.name + '.';
    } else description = 'The starting board.';
    return `<div class="skyReview">${S.board(row.board, { kind: 'reveal', labels: db.options.labels, marks })}</div>
            <p class="fine" aria-live="polite">${description}</p>`;
  }
  function lookBack(step, i, count) {
    const t = step.turn;
    const trace = step.index
      ? `<div class="skyTrace"><span>Start</span><input type="range" min="0" max="${step.index}" step="1" value="${step.index}" data-trace aria-label="Rewind the board" style="--pct:100%"><span>At miss</span></div>`
      : '';
    const alt = step.pick === -1 ? 'Out of time' : 'You chose ' + t.board[step.pick].name;
    return `<div class="mistakeTitle">${arrow('prev', 'Previous miss')}<b>Miss ${i + 1} of ${count}</b>${arrow('next', 'Next miss')}</div>
      <div class="trueCard">${image(t.target)}<div><strong>${t.target.name}</strong><p>${alt}</p></div></div>
      <div class="skyReplay">${rewind(step, step.index)}</div>${trace}
      ${airBtn('train', 'Practice ' + t.board.length + ' cards', 'primary', t.board.length)}`;
  }
  Object.assign(S, {
    launchLabel,
    launchView,
    balloon,
    flightGuide: guide,
    practiceMenu,
    playField,
    flightBoard,
    skyPrompt,
    climb,
    skyHeader,
    flightEnd,
    historyView,
    flightDetail,
    lookBack,
    rewind,
    airBtn,
    flightHeight: height,
  });
})(Game);
