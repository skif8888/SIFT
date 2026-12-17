((S) => {
  const { icon } = S;
  const calendar = S.sticker('daily');
  function dailyLink() {
    const n = S.dailyRows().length;
    return (n === S.dailySkills.length ? icon('tick', 20) : calendar) + 'Daily';
  }
  function refreshDailyLink() {
    const link = document.querySelector('.home [data-action=daily]');
    if (link) link.innerHTML = dailyLink();
  }
  function effectPair() {
    return `<div class="effectPair">${['wave', 'wiggle']
      .map((cue, i) => {
        const o = { ...S.sample[i ? 4 : 5], color: i ? 'Mint' : 'Lilac', cue };
        return `<div>${S.tile(o, i, { mini: true })}<b>${S.signals[cue]}</b></div>`;
      })
      .join('')}</div>`;
  }
  function showCalendar(selected) {
    const days = S.dailyWindow(),
      today = days.at(-1);
    const date = (day, options) => new Date(day).toLocaleDateString('en', { ...options, timeZone: 'UTC' });
    const label = (day) => date(day, { month: 'short', day: 'numeric' });
    const offset = (new Date(days[0]).getUTCDay() + 6) % 7;
    const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span>${d}</span>`).join('');
    const content = days
      .map((day, i) => {
        const rows = S.dailyRows(day);
        const full = rows.length === S.dailySkills.length;
        const mark = full
          ? Math.round(S.stats(rows).score * 100) + '%'
          : rows.length
            ? rows.length + '/6'
            : '';
        const desc = day === today ? 'Today' : label(day);
        const monthChange = day.slice(-2) === '01';
        const status = mark || (day === today ? 'Today' : monthChange ? date(day, { month: 'short' }) : '');
        return `<button data-action="pickDay" data-day="${day}" class="${full ? 'solved' : rows.length ? 'begun' : ''}"
        ${day === today ? 'aria-current="date"' : ''} ${i === 0 ? 'style="grid-column:' + (offset + 1) + '"' : ''}
        aria-label="${desc}${mark ? ', ' + mark : ''}" title="${label(day)}">
        <b>${Number(day.slice(-2))}</b>${status ? '<small>' + status + '</small>' : ''}</button>`;
      })
      .join('');
    S.modal(
      'Daily calendar',
      `<section class="dayArchive">
        <div class="dateRange">${calendar}${label(days[0])} – ${label(today)}</div>
        <div class="dateGrid">${week}${content}</div>
        <div class="dateKey"><span>In progress</span><span>Complete</span></div>
        <button data-action="daily" class="primary">Today’s challenge ${icon('right', 19)}</button>
    </section>`
    );
    if (days.includes(selected))
      document.querySelector('.dateGrid [data-day="' + selected + '"]')?.focus({ preventScroll: true });
  }
  function dailyInfo(requested) {
    const today = S.dayKey();
    const day = S.dailyWindow(today).includes(requested) ? requested : today;
    const past = day !== today;
    const label = new Date(day).toLocaleDateString('en', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    });
    const rows = S.dailyRows(day);
    const count = rows.length;
    const complete = count === S.dailySkills.length;
    const headline = complete
      ? Math.round(S.stats(rows).score * 100) + '%'
      : count
        ? 'Round ' + (count + 1) + ' of 6'
        : 'One board per skill';
    const expired = rows.some((row) => !row.replay);
    const action = complete
      ? expired
        ? 'View history'
        : 'Review boards'
      : count
        ? expired
          ? 'Restart challenge'
          : 'Continue'
        : 'Start challenge';
    const trail = S.dailySkills
      .map((k, i) => {
        const row = rows[i],
          mark = row ? (row.score === 1 ? 'good' : row.score ? 'partial' : 'bad') : '';
        const caption = row ? Math.round(row.score * 100) + '%' : i + 1;
        return `<div class="dayStep ${mark} ${count === i ? 'current' : ''}" aria-label="${S.skills[k]}, ${caption}" title="${S.skills[k]}"><span class="tone ${k}">${icon(k)}</span><b>${caption}</b></div>`;
      })
      .join('');
    const content = complete
      ? '<p>Copy your score to compare with friends. The answers stay hidden.</p>'
      : `<p>Everyone gets the same six boards. Your level and skill ranks stay the same.</p>${count < 3 ? effectPair() : ''}`;
    S.modal(
      'Daily challenge',
      `<section class="dailyBrief">
      <div class="dayDate">${calendar}${label}</div>
      <h3 class="${complete ? 'dayScore' : ''}">${headline}</h3>
      <div class="dayTrail">${trail}</div>
      ${content}
      <div class="dayActions">
        ${complete ? `<button class="primary" data-action="copyDaily" data-day="${day}">${icon('copy', 19)}Copy result</button>` : ''}
        <button class="${complete ? 'plain' : 'primary'}" autofocus data-action="runDaily" data-day="${day}" data-archive="${past}">${action} ${icon('right', 20)}</button>
      </div>
      <button class="openDays" data-action="calendar" data-day="${day}">${calendar}Daily calendar ${icon('next', 16)}</button>
    </section>`
    );
  }
  Object.assign(S, { dailyInfo, showCalendar, dailyLink, refreshDailyLink, effectPair });
})(Game);
