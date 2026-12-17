((S) => {
  const { db, skills, icon, act, stats } = S;
  const keys = Object.keys(skills),
    tabs = {
      overview: 'Overview',
      skills: 'Skills',
      history: 'History',
      benchmarks: 'Benchmark',
      unlocks: 'Unlocks',
    };
  const filters = {};
  function resetReport(tab = 'overview', sessionMode) {
    Object.assign(filters, {
      tab,
      days: '30',
      key: 'all',
      mode: sessionMode || (db.journal.length && !db.journal.some((r) => r.mode === 'play') ? 'all' : 'play'),
      metric: 'score',
      page: 0,
      skill: 'recall',
      view: 'sessions',
      outcome: 'any',
      historyMode: sessionMode || 'all',
      historySkill: 'all',
      mapSize: '',
      pairSize: '',
      mapCell: null,
    });
  }
  resetReport();
  const percent = (v) => (v == null ? '—' : Math.round(v * 100) + '%');
  const seconds = (ms) => (ms == null ? '—' : (ms / 1000).toFixed(ms < 10000 ? 2 : 1) + ' s');
  const duration = (ms) =>
    ms < 60000
      ? Math.round(ms / 1000) + ' s'
      : ms >= 3600000
        ? Math.floor(ms / 3600000) + ' h ' + Math.floor((ms % 3600000) / 60000) + ' m'
        : Math.floor(ms / 60000) + 'm ' + Math.floor((ms % 60000) / 1000) + 's';
  const date = (n, year = false) =>
    new Date(n).toLocaleDateString('en', {
      month: 'short',
      day: 'numeric',
      ...(year ? { year: 'numeric' } : {}),
    });
  const time = (n) =>
    new Date(n).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const metricName = { score: 'Score', speed: 'Response', cards: 'Cards' };
  const fmt = (n, key) =>
    n == null ? '—' : key === 'score' ? percent(n) : key === 'speed' ? seconds(n) : Number(n.toFixed(1)) + '';
  const iconFor = (k) => `<span class="tone ${k}">${icon(k, 22)}</span>`;
  const seg = (key, values, extra = '') =>
    `<div class="seg ${extra}">${Object.entries(values)
      .map(
        ([v, t]) =>
          `<button data-filter="${key}" data-value="${v}" aria-pressed="${v === filters[key]}">${t}</button>`
      )
      .join('')}</div>`;
  const options = (key, name, labels) =>
    `<label class="picker"><select aria-label="${name}" data-scope="${key}">${Object.entries(labels)
      .map(([k, v]) => `<option value="${k}" ${filters[key] === k ? 'selected' : ''}>${v}</option>`)
      .join('')}</select>${icon('down', 15)}</label>`;
  const range = () => seg('days', { 7: '7 days', 30: '30 days', 90: '90 days', all: 'All time' }, 'ranges');
  function since(rows) {
    const first = new Date();
    first.setHours(0, 0, 0, 0);
    if (filters.days === 'all') return rows;
    first.setDate(first.getDate() - Number(filters.days) + 1);
    return rows.filter((r) => r.time >= first.getTime());
  }
  function scope(rows, key, mode) {
    return rows.filter((r) => (key === 'all' || key === r.key) && (mode === 'all' || mode === r.mode));
  }
  const drillButton = (key, title = 'Practice') =>
    `<button class="secondary small" data-action="drill" data-skill="${key}">${icon('focus', 18)}${title}</button>`;
  const showSkill = (k) => `data-filter="skill" data-to="skills" data-value="${k}"`;
  function metric(label, value, tip = '') {
    return `<div class="metric"><span>${label}</span><b>${value}</b>${tip ? `<small>${tip}</small>` : ''}</div>`;
  }
  function empty(title, body, btn = 'start', label = 'Play now') {
    return `<div class="blank"><h3>${title}</h3><p>${body}</p>${btn ? act(btn, label + icon('right', 17), 'primary small') : ''}</div>`;
  }
  const helpFor = {
    score: 'Mean round score, including partial credit.',
    speed: 'Median answer time for correct, on-time answers.',
    cards: 'Average number of cards per board.',
  };
  let dots = [],
    selectedMetric = '';
  function pointText(i) {
    const b = dots[i];
    if (!b) return '';
    return `<span>${b.caption}</span><b>${fmt(b.value, selectedMetric)}</b><span>${b.label}</span>${icon('next', 16)}`;
  }
  function pointInfo(i) {
    const label = document.getElementById('pointLabel');
    if (!label || !dots[i]) return;
    label.innerHTML = pointText(i);
    label.dataset.index = i;
    document.querySelectorAll('[data-point]').forEach((el, j) => el.classList.toggle('chosen', j === i));
  }
  // Aggregate on local calendar dates. For a single date, show rounds rather than a lone point.
  function points(rows, key, testSets) {
    let buckets = [],
      piece = 'rounds';
    if (testSets) {
      buckets = [...testSets].reverse().slice(-24);
      piece = 'runs';
    } else {
      const groups = new Map();
      for (const r of rows) {
        const day = new Date(r.time).toDateString();
        if (!groups.has(day)) groups.set(day, []);
        groups.get(day).push(r);
      }
      if (groups.size > 1) {
        buckets = [...groups.values()];
        piece = 'days';
      } else buckets = rows.map((r) => [r]);
      if (buckets.length > 24) {
        const grouped = [];
        for (let i = 0; i < 24; i++)
          grouped.push(
            buckets
              .slice(Math.floor((buckets.length * i) / 24), Math.floor((buckets.length * (i + 1)) / 24))
              .flat()
          );
        buckets = grouped;
      }
    }
    return buckets.map((a, i) => {
      const from = a[0].time,
        to = a.at(-1).time;
      const caption =
        piece === 'runs'
          ? date(to) + ' ' + time(to)
          : piece === 'days'
            ? date(from) + (date(to, true) !== date(from, true) ? ' – ' + date(to) : '')
            : a.length > 1
              ? time(from) + ' – ' + time(to)
              : time(from);
      return {
        caption,
        rows: a,
        value: stats(a)[key],
        tick:
          piece === 'days'
            ? date(from)
            : piece === 'runs'
              ? '#' + (i + 1 + Math.max(0, testSets.length - 24))
              : a.length === 1
                ? '#' + (i + 1)
                : time(to),
        label: a.length === 1 ? skills[a[0].key] : a.length + ' rounds',
      };
    });
  }
  function chart(rows, testSets = null) {
    const key = testSets ? 'score' : filters.metric;
    selectedMetric = key;
    dots = points(rows, key, testSets);
    const max =
      key === 'score'
        ? 1
        : key === 'cards'
          ? Math.max(6, Math.ceil(Math.max(0, ...dots.map((x) => x.value || 0)) / 3) * 3)
          : Math.max(1500, Math.ceil(Math.max(0, ...dots.map((x) => x.value || 0)) / 1500) * 1500);
    const indexes = dots.map((_, i) => i).filter((i) => dots[i].value != null);
    if (!indexes.length) return `<p class="noTrend">Correct responses will appear here.</p>`;
    const xpos = (i) => (dots.length === 1 ? 50 : 3 + (94 * i) / (dots.length - 1));
    const ypos = (i) => 100 - (dots[i].value / max) * 100;
    const coords = indexes.map((i) => xpos(i) * 6 + ',' + ypos(i) * 1.6).join(' ');
    const first = indexes[0],
      last = indexes.at(-1);
    const axis = key === 'score' ? 4 : 3;
    const ticks = S.seq(axis + 1)
      .map(
        (i) =>
          `<div class="yTick" style="top:${(i / axis) * 100}%"><span>${key === 'speed' ? Number(((max * (1 - i / axis)) / 1000).toFixed(1)) + 's' : fmt(max * (1 - i / axis), key)}</span></div>`
      )
      .join('');
    const labelIndices = [...new Set(S.seq(4).map((n) => Math.round(((dots.length - 1) * n) / 3)))];
    return `<div class="plot ${key}">
    <div class="plotArea">${ticks}<svg aria-hidden="true" viewBox="0 0 600 160" preserveAspectRatio="none"><defs><linearGradient id="wash" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".33"/><stop offset="1" stop-color="currentColor" stop-opacity=".015"/></linearGradient></defs>${indexes.length > 1 ? `<polygon points="${xpos(first) * 6},160 ${coords} ${xpos(last) * 6},160" fill="url(#wash)"/><polyline points="${coords}" fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</svg>
    ${dots.map((p, i) => `<button type="button" class="point ${p.value == null ? 'noData' : ''} ${i === last ? 'chosen' : ''}" aria-label="${p.caption}, ${p.label}, ${fmt(p.value, key)}" data-point="${i}" data-action="chartPoint" data-index="${i}" style="left:${xpos(i)}%;width:${Math.min(16, 94 / dots.length)}%;--y:${ypos(i)}%"></button>`).join('')}
    ${labelIndices.map((i) => `<label style="left:${xpos(i)}%">${dots[i].tick}</label>`).join('')}</div>
    </div><button class="pointLabel" id="pointLabel" data-action="chartPoint" data-index="${last}" aria-live="polite">${pointText(last)}</button>`;
  }
  function chartPoint(i, openRecord) {
    const point = dots[i];
    if (!point) return;
    const rows = point.rows;
    if (rows.length === 1 && rows[0].replay) return openRecord(db.journal.indexOf(rows[0]));
    const a = stats(rows);
    const latest = rows.slice(-12).reverse();
    S.modal(
      point.caption,
      `<div class="smallStats">${metric('Score', percent(a.score))}${metric('Response', seconds(a.speed))}${metric('Perfect', a.perfect + ' / ' + a.n)}</div>
       ${rows.length > latest.length ? '<p class="fine">Latest 12 rounds</p>' : ''}
       <div class="historyList">${latest.map(roundRow).join('')}</div>
       ${a.perfect < a.n ? `<button class="primary" data-action="practicePoint" data-index="${i}">Practice mistakes ${icon('right', 19)}</button>` : ''}`
    );
  }
  const pointRows = (i) => dots[i]?.rows || [];
  let spotMap;
  function cellDetails(i) {
    const cell = spotMap.cells[i];
    const { row, kind } = cell.miss || cell.latest;
    return `<h3>${S.title(S.spot(i, spotMap.count))}</h3>
      <p class="placeStats"><strong>${cell.hits} / ${cell.tries}</strong> correct</p>
      <div class="positionActions">
        <button class="secondary small" data-action="archive" data-kind="${kind}" data-index="${db.journal.indexOf(row)}">${icon('redo', 17)}${cell.miss ? 'Review miss' : 'Review latest'}</button>
        <button class="secondary small" data-action="positionDrill" data-size="${spotMap.count}" data-index="${i}">${icon('focus', 17)}Practice</button>
      </div>`;
  }
  function selectCell(i) {
    const cell = spotMap?.cells[i];
    if (!cell?.tries) return;
    filters.mapCell = i;
    document
      .querySelectorAll('[data-action=mapCell]')
      .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.index === i)));
    document.getElementById('cellDetails').innerHTML = cellDetails(i);
  }
  function positionPanel(rows) {
    const maps = S.positionMaps(rows);
    if (!maps.length) return '';
    const sizes = Object.fromEntries(maps.map((m) => [m.count, m.count + ' cards']));
    spotMap =
      maps.find((m) => m.count === Number(filters.mapSize)) ||
      maps.reduce((a, b) => (a.tries >= b.tries ? a : b));
    if (filters.mapSize !== String(spotMap.count)) filters.mapCell = null;
    filters.mapSize = String(spotMap.count);
    const { cells, count } = spotMap;
    const [cols] = S.geometry[count];
    if (!cells[filters.mapCell]?.tries)
      filters.mapCell = cells.reduce((best, c) =>
        c.tries - c.hits > best.tries - best.hits ||
        (c.tries - c.hits === best.tries - best.hits && c.tries > best.tries)
          ? c
          : best
      ).pos;
    const buttons = cells
      .map(({ pos, hits, tries }) => {
        const rate = hits / tries;
        const label = tries ? hits + ' of ' + tries + ' correct' : 'No attempts';
        const color = tries ? (rate >= 0.8 ? 'highHit' : rate >= 0.5 ? 'midHit' : 'lowHit') : '';
        return `<button data-action="mapCell" data-index="${pos}" aria-pressed="${pos === filters.mapCell}" aria-label="${S.spot(pos, count)}, ${label}" class="${color}" ${tries ? '' : 'disabled'}>${tries ? percent(rate) : '–'}</button>`;
      })
      .join('');
    return `<section class="panel mapPanel">
      <div class="chartHead"><h3>Position map</h3>${options('mapSize', 'Board size', sizes)}</div>
      <div class="positionGrid" style="--width:${cols}">${buttons}</div>
      <div class="positionInfo"><p class="fine">Each spot shows how often you recalled it correctly. Based on saved replays of position questions, sequences and Rebuild.</p>
        <div id="cellDetails" aria-live="polite">${cellDetails(filters.mapCell)}</div>
      </div>
    </section>`;
  }
  function pairPanel(rows) {
    const sets = S.pairHistory(rows);
    if (!sets.length) return '';
    const data =
      sets.find((s) => s.count === Number(filters.pairSize)) ||
      sets.reduce((a, b) => (a.latest.time > b.latest.time ? a : b));
    const { count, rounds, slots, miss, latest } = data;
    filters.pairSize = String(count);
    const sizes = Object.fromEntries(sets.map((s) => [s.count, s.count + ' pairs']));
    const label = (i) =>
      i === 0
        ? 'First'
        : i === count - 1
          ? 'Last'
          : count === 3
            ? 'Middle'
            : ['', 'Second', 'Third', 'Fourth'][i];
    return `<section class="panel pairPanel">
      <div class="chartHead"><h3>Pairs</h3>${sets.length > 1 ? options('pairSize', 'Pairs per round', sizes) : `<strong>${count} pairs</strong>`}</div>
      <p class="fine">Correct matches in the order they lit up. Tap a row to replay.</p>
      ${slots
        .map(
          (
            { hits, miss },
            i
          ) => `<button class="flashStat" data-action="archive" data-index="${db.journal.indexOf(miss || latest)}">
        <span>${label(i)}</span><span class="track" aria-hidden="true"><i style="width:${(100 * hits) / rounds}%"></i></span>
        <strong>${hits} / ${rounds}</strong>${icon('next', 16)}
      </button>`
        )
        .join('')}
      <button class="secondary small" data-action="pairDrill" data-index="${db.journal.indexOf(miss || latest)}">${icon('focus', 18)}Practice ${count} pairs</button>
    </section>`;
  }
  function overview(rows) {
    const view = scope(rows, filters.key, filters.mode),
      a = stats(view),
      p = db.player;
    if (!db.journal.length)
      return `<article class="panel starter">
        <div class="benchMarks">${keys.map(iconFor).join('')}</div>
        <h2>Your first session</h2>
        <p>Play a few rounds to see your scores, response times and progress in each skill.</p>
        ${act('start', 'Play ' + icon('play', 17), 'primary small')}
        ${act('unlocks', 'Explore levels ' + icon('next', 16))}
      </article>`;
    const level = S.levelOf(p.points),
      weak = S.weakness(view);
    const recent = view.slice(-10);
    const previous = view.slice(-20, -10);
    const comparing = previous.length === 10;
    const delta = comparing ? Math.round((stats(recent).score - stats(previous).score) * 100) : 0;
    return `<div class="joinBar"><div>${options('mode', 'Training mode', { ...S.modes, all: 'All modes' })}${options('key', 'Select skill', { all: 'All skills', ...skills })}</div>${range()}</div>
    <div class="dashboard">
    <article class="panel trendPanel">
    ${
      a.n
        ? `<div class="metricBands">${Object.entries(metricName)
            .map(
              ([k, v]) =>
                `<button data-filter="metric" data-value="${k}" class="${k}" aria-pressed="${k === filters.metric}"><span>${v}</span><b>${fmt(a[k], k)}</b></button>`
            )
            .join('')}</div>
    ${chart(view)}
    <p class="fine metricNote">${helpFor[filters.metric]}</p>`
        : `<h2>Training trend</h2>${empty('No matching rounds', 'Try a different mode or time range.', '')}`
    }
    </article>
    <aside class="panel sidePanel">${S.meter()}<div class="nextUnlock">${S.unlocks[level] ? `Next up <b>${S.unlocks[level]}</b>` : 'All features unlocked'}</div>
    <div class="smallStats">${metric('Rounds', a.n)}${metric('Perfect', a.perfect)}${metric('Best streak', p.longest, 'All adaptive')}</div>
    <div class="focusTip">${weak ? `<p class="fine">Suggested practice</p><h3>${iconFor(weak.key)}${skills[weak.key]}</h3><p class="fine">${percent(weak.score)} in your last ${Math.min(8, weak.rows.length)} ${skills[weak.key].toLowerCase()} rounds.</p>${drillButton(weak.key, 'Practice now')}` : `<p class="fine">Fixed difficulty</p><h3>${icon('trophy', 22)}Benchmark</h3><p class="fine">Compare 12 rounds with the same limits each time.</p>${act('benchmark', 'Try benchmark', 'secondary small')}`}</div>
    </aside>
    </div>
    <div class="underStats">${metric('Study time', a.study == null ? '—' : seconds(a.study), 'Average per board')}${metric('Timed out', a.answers ? a.late + ' / ' + a.answers : '—', 'Answer deadlines')}${metric('Cards', a.max || '—', 'Largest board')}${metric('Score change', comparing ? (delta > 0 ? '+' : '') + delta + (Math.abs(delta) === 1 ? ' pt' : ' pts') : '—', 'Last 10 vs. prior 10')}</div>
    <div class="panel bottomPanel"><div class="chartHead"><h3>Skill breakdown</h3><button data-tab="skills">Details ${icon('next', 16)}</button></div>
    <div class="breakdown">${(filters.key === 'all' ? keys : [filters.key])
      .map((k) => {
        const x = stats(view.filter((r) => r.key === k));
        return `<button class="skillMini ${k}" ${showSkill(k)}>${iconFor(k)}<span>${skills[k]}</span><div class="track"><i style="width:${(x.score || 0) * 100}%"></i></div><b>${percent(x.score)}</b></button>`;
      })
      .join(
        ''
      )}</div></div>${S.arrowPanel(view)}${pairPanel(view)}${S.movePanel(view)}${positionPanel(view)}`;
  }
  function skillPlan(key) {
    const hits = db.journal.filter((x) => x.key === key).slice(-24),
      misses = hits
        .filter((r) => r.score < 1)
        .reverse()
        .slice(0, 4);
    return S.seq(6).map((i) =>
      S.drill(i % 3 === 2 || !misses.length ? { key } : misses[i % misses.length], i)
    );
  }

  function topicRows(kind) {
    return scope(since(db.journal), filters.skill, filters.mode).filter((r) =>
      r.items.some((item) => item.kind === kind)
    );
  }
  function topicPlan(kind) {
    const pool = topicRows(kind)
      .filter((r) => r.replay)
      .reverse()
      .slice(0, 6);
    if (!pool.length) return [];
    return S.seq(6).map((i) => S.drill({ ...pool[i % pool.length], items: [], target: kind }));
  }
  function topicInfo(kind) {
    const rows = topicRows(kind),
      recent = [...rows].reverse().filter((r) => r.replay);
    if (!rows.length) return;
    const items = rows.flatMap((r) =>
      r.items.filter((it) => it.kind === kind).map((it) => ({ ...it, count: r.count }))
    );
    const ok = items.filter((it) => it.score === 1 && !it.late);
    const sizes = [...new Set(rows.map((r) => r.count))].sort((a, b) => a - b);
    const misses = recent.filter((r) => r.items.some((it) => it.kind === kind && it.score < 1));
    const last = misses[0] || recent[0];
    const sizesText = sizes
      .map((n) => {
        const same = items.filter((it) => it.count === n),
          current = same.slice(-5),
          prev = same.slice(-10, -5);
        const ratio = (a) => percent(S.mean(a.map((it) => it.score)));
        return `<div class="cmp"><span>${n} cards</span><span>${prev.length === 5 ? ratio(prev) : '—'}</span><b>${ratio(current)} <small>(${current.length})</small></b></div>`;
      })
      .join('');
    S.modal(
      S.topics[kind],
      `<p class="fine">${skills[filters.skill]} across ${rows.length} ${rows.length === 1 ? 'round' : 'rounds'}</p>
  <div class="smallStats topicStats">${metric('Score', percent(S.mean(items.map((t) => t.score))))}${metric('Perfect', items.filter((t) => t.score === 1).length + ' / ' + items.length)}${metric('Response', seconds(S.median(ok.map((it) => it.ms))))}</div>
  <div class="cmpList"><div class="cmp"><span>Board</span><span>Prior 5</span><span>Latest</span></div>${sizesText}</div>
  <p class="fine">Compare up to five recent attempts with the five before them at each board size.</p>
  ${
    last
      ? `<button class="secondary small exampleRound" data-action="archive" data-index="${db.journal.indexOf(last)}" data-kind="${kind}">${icon('redo', 17)}${misses.length ? 'Review a miss' : 'Review latest'}</button>
  <button class="primary" data-action="topicDrill" data-kind="${kind}">${icon('focus', 20)}Practice 6 rounds</button>`
      : act('close', 'Done', 'primary')
  }`
    );
  }

  function skillPage(rows) {
    const key = filters.skill,
      l = db.player.skills[key],
      list = scope(rows, key, filters.mode),
      a = stats(list);
    const kinds = {},
      sizes = {};
    for (const r of list) {
      for (const item of r.items) (kinds[item.kind] ??= []).push(item.score);
      (sizes[r.count] ??= []).push(r.score);
    }
    const lines = (groups, names) =>
      Object.entries(groups)
        .sort((a, b) => (names ? S.mean(a[1]) - S.mean(b[1]) : +a[0] - b[0]))
        .map(
          ([k, scores]) =>
            `<${names ? 'button data-action="topic" data-kind="' + k + '"' : 'div'} class="breakRow"><span>${names ? names[k] : k + ' cards'}</span><small>${scores.length} tried</small><span class="track"><i style="width:${100 * S.mean(scores)}%"></i></span><b>${percent(S.mean(scores))}</b>${names ? icon('next', 16) : ''}</${names ? 'button' : 'div'}>`
        )
        .join('') || '<p class="noTrend">No results here yet.</p>';
    const listSelect = keys
      .map(
        (k) =>
          `<button class="skillPick ${k}" data-filter="skill" data-value="${k}" aria-pressed="${key === k}">${iconFor(k)}<div><strong>${skills[k]}</strong><small>${S.levelOf(db.player.points) < S.gates[k] ? 'Level ' + S.gates[k] : 'Rank ' + (db.player.skills[k].rank + 1)}</small></div>${icon('next', 17)}</button>`
      )
      .join('');
    return `<div class="joinBar"><div>${options('mode', 'Training mode', { ...S.modes, all: 'All modes' })}</div>${range()}</div><div class="skillLayout"><aside class="panel skillNav">${listSelect}</aside><article class="panel skillSheet ${key}">
   <div class="chartHead"><div><h2>${skills[key]}</h2><p class="fine">${l.attempts ? 'Adaptive rank ' + (l.rank + 1) + ' of 17. Best rank ' + (l.best + 1) + '.' : S.levelOf(db.player.points) < S.gates[key] ? 'Opens in adaptive play at level ' + S.gates[key] + '.' : 'Ready for adaptive play.'}</p></div>${drillButton(key)}</div>
   <div class="smallStats">${metric('Rounds', a.n)}${metric('Score', percent(a.score))}${metric('Response', seconds(a.speed))}${metric('Perfect', a.perfect)}</div>
   ${key === 'hunt' && a.n ? `<div class="fine">Search ${percent(a.scan)} &nbsp; Recall ${percent(a.recall)}</div>` : ''}
   <h3>By question</h3>${Object.keys(kinds).length ? '<p class="fine topicGuide">Select a question to compare scores or practice.</p>' : ''}${lines(kinds, S.topics)}
   <h3>By board size</h3>${lines(sizes)}
   <p class="fine note">Practice plays six fresh rounds, starting with recent misses. Ranks stay the same.</p></article></div>`;
  }
  Object.assign(S, {
    selectCell,
    seconds,
    resetReport,
    filters,
    skillPlan,
    pointInfo,
    chartPoint,
    pointRows,
    topicPlan,
    topicInfo,
  });

  const sessionRow = (rows) => {
    const r = rows.at(-1),
      a = stats(rows);
    return `<button class="logItem" data-action="details" data-index="${r.session}"><div class="dateTime"><b>${date(r.time)}</b><small>${time(r.time)}</small></div>
  <div class="logBody"><b>${S.sessionLabel(r)}</b><small>${rows.length} of ${r.total} rounds</small></div><b class="responseTime">${seconds(a.speed)}</b><strong>${percent(a.score)}</strong>${icon('next', 17)}</button>`;
  };
  function roundRow(r) {
    const live = !!r.replay,
      miss = r.items.find((i) => i.score < 1);
    return `<button class="logItem single" ${live ? 'data-action="archive" data-index="' + db.journal.indexOf(r) + '"' : 'disabled'}><div class="dateTime"><b>${date(r.time)}</b><small>${time(r.time)}</small></div>
   <div class="logBody"><b>${skills[r.key]}</b><small>${S.topics[miss?.kind || r.items[0]?.kind] || 'Earlier round'}</small></div><span class="responseTime">${r.count} cards</span><strong class="${r.score === 1 ? 'positive' : ''}">${percent(r.score)}</strong>${live ? icon('next', 17) : '<span></span>'}</button>`;
  }
  function sessionDetails(id) {
    const rows = db.journal.filter((x) => x.session === id);
    if (!rows.length) return;
    const a = stats(rows);
    const last = rows.at(-1),
      c = S.parseMatch(last.challenge)?.options;
    const label = c ? S.modeNames[c.mode] + ' with ' + c.count + ' cards' : S.sessionLabel(rows[0]);
    S.modal(
      label,
      `<p class="fine">${date(rows[0].time, true)} at ${time(rows[0].time)}</p><div class="smallStats">${metric('Score', percent(a.score))}${metric('Response', seconds(a.speed))}${metric('Perfect', a.perfect + ' / ' + a.n)}</div>
   ${S.arrowLine(rows)}
   <div class="historyList">${rows.map(roundRow).join('')}</div>
   ${S.stages[last.stage] ? `<button class="secondary small" data-action="chooseStage" data-index="${last.stage}">${icon('trail', 18)}View on Trail</button>` : ''}
   ${c ? `<div class="repeatActions"><button class="secondary small" data-action="freshBoards" data-index="${db.journal.indexOf(last)}">${icon('mixed', 18)}Play fresh boards</button>${S.challengeButton(last)}</div>` : ''}
   ${a.perfect < a.n ? `<button class="primary" data-action="retrySet" data-index="${id}">Practice mistakes ${icon('right', 19)}</button>` : ''}`
    );
  }
  function historyPage(rows) {
    const one = filters.view === 'rounds';
    const recent = scope(rows, one ? filters.historySkill : 'all', filters.historyMode);
    const items = one
      ? [...recent]
          .reverse()
          .filter(
            (r) =>
              filters.outcome === 'any' ||
              (filters.outcome === 'missed' ? r.score < 1 : r.items.some((x) => x.late))
          )
      : S.sessions(recent);
    const pages = Math.max(1, Math.ceil(items.length / 10)),
      page = Math.min(pages - 1, filters.page);
    return `<div class="joinBar">${seg('view', { sessions: 'Sessions', rounds: 'Rounds' })}${range()}</div>
    <div class="joinBar"><div>${options('historyMode', 'Mode', { all: 'All modes', ...S.modes })}${one ? options('historySkill', 'Skill', { all: 'All skills', ...skills }) + options('outcome', 'Outcome', { any: 'All results', missed: 'Imperfect', timeout: 'Timed out' }) : ''}</div>${db.journal.length ? act('exportStats', icon('download', 18) + 'Export CSV') : ''}</div>
    <article class="panel">${
      items.length
        ? `<div class="logHeader logItem"><span>Date</span><span>${one ? 'Skill' : 'Session'}</span><span class="responseTime">${one ? 'Board' : 'Response'}</span><span>Score</span></div>
    ${items
      .slice(page * 10, page * 10 + 10)
      .map(one ? roundRow : sessionRow)
      .join('')}
    ${pages > 1 ? `<div class="paging"><button class="tool" data-action="previousPage" aria-label="Previous page" ${page ? '' : 'disabled'}>${icon('back')}</button>Page ${page + 1} of ${pages}<button class="tool" aria-label="Next page" data-action="morePage" ${page < pages - 1 ? '' : 'disabled'}>${icon('right')}</button></div>` : ''}`
        : empty(
            'Nothing here yet',
            db.journal.length
              ? 'Try a different filter or open Rounds for older records.'
              : 'Your history starts after one round.',
            db.journal.length ? '' : 'start'
          )
    }
    </article><p class="fine note">Select an entry to review it. Boards are saved for the latest ${S.replayLimit} rounds. The CSV includes all retained rounds.</p>`;
  }
  function benchmarkPage() {
    const all = S.benchmarks(),
      set = all[0],
      prev = all[1];
    const header = `<div class="chartHead"><h2>Benchmark</h2>${act('benchmark', 'Start run ' + icon('right', 16), 'primary small')}</div>`;
    if (!set)
      return `<article class="panel starter">${header}<div class="benchMarks">${keys.map(iconFor).join('')}</div><h3>One run, six skills</h3><p>Finish 12 rounds to set your first score. Each run uses fresh boards with the same limits and question types.</p></article>`;
    const a = stats(set),
      b = prev && stats(prev);
    const comparison = prev ? Math.round((a.score - b.score) * 100) : null;
    return `<article class="panel benchChart">${header}
   <div class="smallStats">${metric('Latest', percent(a.score))}${metric('Personal best', percent(Math.max(...all.map((x) => stats(x).score))))}${metric('Last change', !prev ? '—' : (comparison > 0 ? '+' : '') + comparison + (Math.abs(comparison) === 1 ? ' pt' : ' pts'))}${metric('Response', seconds(a.speed))}</div>
   ${chart([], all)}
   <p class="fine note">Up to 24 complete runs. Same rules, new boards.</p></article>
   <div class="dashboard compareLayout"><article class="panel"><h3>Last two runs</h3><div class="cmpList"><div class="cmp"><span>Skill</span><span>Previous</span><span>Latest</span></div>${keys.map((k) => `<div class="cmp"><b>${iconFor(k)} ${skills[k]}</b><span>${percent(prev ? stats(prev.filter((x) => x.key === k)).score : null)}</span><b>${percent(stats(set.filter((x) => x.key === k)).score)}</b></div>`).join('')}</div></article>
   <aside class="panel"><h3>Recent runs</h3><div class="historyList">${all.slice(0, 5).map(sessionRow).join('')}</div></aside></div>`;
  }
  function unlocks() {
    const p = db.player,
      l = S.levelOf(p.points);
    return `<div class="panel unlockPanel">${S.meter()}<p class="fine">Tap a level to try three practice boards. Your rank stays the same.</p><div class="unlockList">${S.unlocks
      .map((title, i) => {
        const cue = Object.keys(S.signals).find((c, index) => S.cueAt[index] === i + 1);
        const k =
          keys.find((k) => S.gates[k] === i + 1) ||
          { 11: 'recall', 12: 'hunt', 13: 'swap', 14: 'recall', 18: 'pairs' }[i + 1] ||
          'space';
        return `<button class="unlockEntry ${l >= i + 1 ? 'open' : ''} ${l === i ? 'upNext' : ''}" data-action="preview" data-index="${i + 1}" aria-label="Try level ${i + 1}, ${title}${l < i + 1 ? ', preview' : ''}">${cue ? S.tile({ ...S.sample[i % 9], cue }, i, { mini: true }) : iconFor(k)}<div><small>Level ${i + 1}</small><b>${title}</b></div>${icon(l >= i + 1 ? 'tick' : 'lock', 20)}</button>`;
      })
      .join(
        ''
      )}</div><p class="fine note">Your level opens new tasks. Longer sequences, double moves and hidden searches also depend on skill rank.</p></div>`;
  }
  function progress() {
    const rows = since(db.journal);
    const flight =
      filters.tab === 'overview' && db.sky.flights
        ? `<button class="flightReport" data-action="skyHistory">${S.aerostat(db.sky.pilot, true)}<strong>Sky Run</strong><span>Best ${S.flightHeight(db.sky.best)}</span>${icon('next', 18)}</button>`
        : '';
    const content = { overview, skills: skillPage, history: historyPage, benchmarks: benchmarkPage, unlocks }[
      filters.tab
    ](rows);
    return (
      S.head('progress') +
      `<section class="report"><header class="reportHead"><h1>Progress</h1><nav aria-label="Progress sections">${Object.entries(
        tabs
      )
        .map(([v, t]) => `<button data-tab="${v}" aria-pressed="${v === filters.tab}">${t}</button>`)
        .join('')}</nav></header>${content}${flight}</section>`
    );
  }
  function downloadCSV() {
    const header =
      'Date UTC,Session,Mode,Round,Skill,Rank,Board size,Score percent,Study ms,Total answer ms,Correct answers,Recall questions,Answer deadlines,Questions,Daily date UTC,Board percent,Arrows correct,Arrow count,Median correct arrow ms,Trail stage';
    const body = db.journal.map((r) =>
      [
        new Date(r.time).toISOString(),
        r.session || '',
        S.modes[r.mode],
        r.number,
        skills[r.key],
        r.rank || '',
        r.count,
        +(r.score * 100).toFixed(2),
        r.study || '',
        r.ms,
        r.items.length ? r.items.filter((i) => i.kind !== 'scan' && i.score === 1).length : '',
        r.items.filter((i) => i.kind !== 'scan').length || '',
        r.items.length ? r.items.filter((i) => i.late).length : '',
        r.items.map((i) => S.topics[i.kind]).join(' / '),
        r.day || '',
        r.arrows ? +(r.boardScore * 100).toFixed(2) : '',
        r.arrows?.filter((a) => a.choice === a.target).length ?? '',
        r.arrows?.length ?? '',
        S.arrowStats([r])?.ms ?? '',
        r.stage == null ? '' : r.stage + 1,
      ].join(',')
    );
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(
      new Blob([[header, ...body].join('\r\n')], { type: 'text/csv;charset=utf-8' })
    );
    anchor.download = 'SIFT-progress.csv';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 1500);
  }
  Object.assign(S, { sessionDetails, progress, downloadCSV });
})(Game);
