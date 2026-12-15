((S) => {
  const { icon } = S;
  const percent = (n) => Math.round(n * 100) + '%';
  function challengeButton(row, returning = false) {
    return `<button class="sendMatch secondary" data-action="shareChallenge" data-index="${S.db.journal.indexOf(row)}">${icon('share', 18)}${returning ? 'Share my score' : 'Challenge a friend'}</button>`;
  }
  async function copyChallenge(b, row) {
    if (!row?.challenge || !S.parseMatch(row.challenge)) return;
    const url = 'https://skif8888.github.io/SIFT/' + row.challenge;
    try {
      await navigator.clipboard.writeText(url);
      if (!b.isConnected) return;
      const previous = b.innerHTML;
      b.innerHTML = icon('tick', 18) + 'Challenge link copied';
      b.disabled = true;
      setTimeout(() => {
        b.disabled = false;
        b.innerHTML = previous;
      }, 2200);
    } catch {
      S.modal(
        'Challenge a friend',
        '<p class="fine">Copy this link to share your score and the same boards.</p><textarea id="shareText" readonly rows="4" aria-label="Challenge link"></textarea>' +
          S.act('close', 'Done', 'primary')
      );
      const box = document.getElementById('shareText');
      box.value = url;
      box.focus();
      box.select();
    }
  }
  function friendInfo(match) {
    const c = match.options;
    S.modal(
      'Friend challenge',
      `<section class="invite">
      ${S.modePreview(c.mode)}
      <div class="targetScore"><span>Score to beat</span><strong>${percent(S.mean(match.scores))}</strong></div>
      <div class="inviteFacts"><b>${S.modeNames[c.mode]}</b><span>${c.count} cards</span><span>${c.rounds} ${c.rounds === 1 ? 'round' : 'rounds'}</span></div>
      <p>${c.interference ? c.interference + (c.interference === 1 ? ' arrow' : ' arrows') + ' before recall. Arrows count for 25%.' : 'Same boards, questions and timers.'} Your settings and ranks stay the same.</p>
      <button class="primary" data-action="acceptChallenge" autofocus>${icon('play', 18)}Play challenge</button>
    </section>`
    );
  }
  function scoreDuel(match, rows) {
    const my = rows.map((r) => r.score),
      other = match.scores;
    const you = Math.round(S.mean(my) * 100),
      friend = Math.round(S.mean(other) * 100);
    const title = you === friend ? 'Tie game' : you > friend ? 'You win!' : 'Friend wins';
    const side = (label, value, arr) =>
      `<div><span>${label}</span><b>${value}%</b><div class="matchTrail">${arr.map((n, i) => `<i title="Round ${i + 1}, ${percent(n)}" style="--score:${n * 100}%"></i>`).join('')}</div></div>`;
    return `<div class="duel ${rows.length === 1 ? 'single' : ''}"><h2>${title}</h2><div class="scores">${side('You', you, my)}<span>vs</span>${side('Friend', friend, other)}</div></div>`;
  }
  Object.assign(S, { challengeButton, copyChallenge, friendInfo, scoreDuel });
})(Game);
