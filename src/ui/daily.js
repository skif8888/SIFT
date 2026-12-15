((S) => {
  const { icon } = S;
  const calendar = '<img src="assets/calendar.svg" alt="" width="23" height="23">';
  function dailyLink() {
    const n = S.dailyRows().length;
    return (n === S.dailySkills.length ? icon('tick', 20) : calendar) + 'Daily challenge';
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
  function dailyInfo() {
    const day = S.dayKey();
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
    const action = complete ? 'Review boards' : count ? 'Continue' : 'Start challenge';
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
        <button class="${complete ? 'plain' : 'primary'}" autofocus data-action="runDaily" data-day="${day}">${action} ${icon('right', 20)}</button>
      </div>
      <small>New boards at 00:00 UTC</small>
    </section>`
    );
  }
  Object.assign(S, { dailyInfo, dailyLink, refreshDailyLink, effectPair });
})(Game);
