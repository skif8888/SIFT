((S) => {
  const { icon, act, db, perWorld, worlds, stages } = S;
  const pct = (score) => Math.round(score * 100) + '%';
  const stars = (n) =>
    `<span class="starStrip" role="img" aria-label="${n} of 3 stars">${S.seq(3)
      .map((i) => `<i class="${n > i ? 'lit' : ''}">${icon('star', 24)}</i>`)
      .join('')}</span>`;
  const sessionLabel = (r) =>
    r.mode === 'trail' && stages[r.stage]
      ? 'Trail ' + (r.stage + 1) + ' / ' + stages[r.stage].name
      : S.modes[r.mode];
  const coords = [
    [100, 235],
    [285, 154],
    [480, 241],
    [671, 153],
    [860, 225],
  ];
  function route(offset, cleared) {
    const lines = coords.slice(1).map(([x, y], j) => {
      const [a, b] = coords[j];
      return `<path d="M${a} ${b} C${a + 85} ${b} ${x - 85} ${y} ${x} ${y}" class="${offset + j < cleared ? 'passed' : ''}" vector-effect="non-scaling-stroke"/>`;
    });
    return `<svg class="trailRoute" viewBox="0 0 960 360" preserveAspectRatio="none" aria-hidden="true"><g class="road">${lines.join('')}</g><g class="trailDashes">${lines.join('')}</g></svg>`;
  }
  const times = (ms) => (ms / 1000).toFixed(1) + 's';
  function homeBackdrop(world) {
    return `<div class="homeBackdrop" aria-hidden="true">${world != null ? S.landscape(world, 'prize') : db.scenery ? S.landscape(db.scenery - 1, 'backdrop') : S.valley()}</div>`;
  }
  function sceneryPicker() {
    const { cleared } = S.trailStatus();
    return `<div class="skyPicker" role="group" aria-label="Home scenery">
   ${[{ name: 'Moonlit Lake' }, ...worlds]
     .map(({ name }, i) => {
       const locked = i * perWorld > cleared;
       return `<button type="button" data-action="setSky" data-index="${i}" aria-pressed="${db.scenery === i}" ${locked ? 'disabled' : ''}>
       <span class="swatchSky">${i ? S.landscape(i - 1, 'picker' + i) : icon('spark', 24)}</span>
       <b>${name}</b>${locked ? `<span class="skyLocked">${icon('lock', 15)}Clear stage ${i * perWorld}</span>` : icon('tick', 18)}
     </button>`;
     })
     .join('')}</div>`;
  }
  function trailView(index) {
    const world = Math.floor(index / perWorld),
      offset = world * perWorld;
    const { current, cleared, stars: sum } = S.trailStatus(),
      record = db.trail[index];
    const pending = S.trailResume(index);
    const locked = index > current;
    const stage = stages[index];
    const tabs = worlds
      .map(
        (
          { name, mascot },
          i
        ) => `<button data-action="chapter" title="${name}" data-index="${i}" aria-pressed="${i === world}" class="zone${i}">
    <img alt="" src="${S.path(mascot)}"><span>${name}</span></button>`
      )
      .join('');
    const nodes = coords
      .map(([x, y], i) => {
        const j = i + offset,
          entry = db.trail[j],
          active = j === index,
          done = j < cleared;
        return `<button data-action="chooseStage" data-index="${j}" aria-label="Stage ${j + 1}, ${stages[j].name}, ${j > current ? 'locked' : (entry?.stars || 0) + ' stars'}" aria-pressed="${active}" class="checkpoint ${done ? 'done' : j === current ? 'open' : 'locked'}" style="left:${x / 9.6}%;top:${y / 3.6}%">
     ${active ? `<img class="traveler" alt="" src="${S.path(worlds[world].mascot)}">` : ''}
     <span class="disk">${j > current ? icon('lock', 24) : j + 1}</span>${j <= current ? stars(entry?.stars || 0) : `<b class="lockedNum">${j + 1}</b>`}
    </button>`;
      })
      .join('');
    const status = pending.length
      ? 'Resume ' + (pending.length + 1) + ' / 3'
      : record
        ? 'Replay stage'
        : 'Play stage';
    const actions = locked
      ? `<button class="secondary" data-action="chooseStage" data-index="${current}">Go to stage ${current + 1} ${icon('right', 19)}</button>`
      : act('launchStage', icon('play', 18) + status, 'primary');
    return (
      S.head('trail') +
      `<section class="atlas zone${world}" aria-label="Trail">
   <div class="trailHead"><h1><span>Trail</span><span class="chapterName">${worlds[world].name}</span></h1><div class="trailTotal"><span>${cleared} / ${stages.length} cleared</span><strong>${icon('star', 22)}${sum} / ${stages.length * 3}</strong></div></div>
   <nav class="chapters" aria-label="Chapters">${tabs}</nav>
   <div class="trailSheet">
    <div class="trailMap">${S.landscape(world)}${route(offset, cleared)}${nodes}</div>
    <div class="stageBar">
     <div class="stageIntro" aria-live="polite">
      <div class="stageKicker">Stage ${index + 1}${locked ? ' ' + icon('lock', 15) : record ? stars(record.stars) : ''}</div>
      <h2>${stage.name}</h2><p>${stage.description}</p>
     </div>
     <div class="stageGo">${actions}
       ${pending.length ? act('restartStage', icon('reset', 16) + 'Start over', 'plain') : `<small>${locked ? 'Clear stage ' + index + ' to unlock' : record?.bestMs ? 'Best perfect run in ' + times(record.bestMs) : 'Two perfect boards out of three to clear'}</small>`}
     </div>
    </div>
   </div>
  </section>`
    );
  }
  function trailResult(g) {
    const {
      stage: i,
      stageResult: { stars: earned, firstClear, faster },
      results,
    } = g;
    const record = db.trail[i];
    const world = Math.floor(i / perWorld);
    const passed = earned >= 2,
      next = passed && i + 1 < stages.length;
    const prize = passed && (i + 1) % perWorld === 0;
    const text = passed
      ? next
        ? firstClear && (i + 1) % perWorld === 0
          ? worlds[world + 1].name + ' unlocked'
          : 'Stage cleared'
        : 'Trail complete'
      : 'Try again';
    const note = faster
      ? 'New best time of ' + times(record.bestMs)
      : earned === 3
        ? 'Perfect run in ' + times(S.stats(results.map((r) => r.entry)).ms)
        : passed
          ? 'One more perfect board for all three stars.'
          : 'Get two perfect boards in one run to clear this stage.';
    return (
      homeBackdrop(world) +
      S.head('summary') +
      `<section class="task finish trailFinish zone${world}">
      <div class="eyebrow">Stage ${i + 1} / ${stages[i].name}</div>
      ${stars(earned)}
      <h2>${text}</h2><p>${note}</p>
      ${prize ? `<button class="skyReward" data-action="setSky" data-index="${world + 1}" ${db.scenery === world + 1 ? 'disabled' : ''}><span class="swatchSky">${S.landscape(world, 'reward')}</span>${db.scenery === world + 1 ? icon('tick', 18) + 'Home scenery set' : 'Use ' + worlds[world].name + ' on Home'}</button>` : ''}
      <div class="stageReview">
       ${results
         .map(
           (
             { entry, scene, grade },
             j
           ) => `<button data-review="${j}" aria-label="Review board ${j + 1}, ${pct(grade.score)}">
        <span class="${grade.score === 1 ? 'won' : ''}">${icon(grade.score === 1 ? 'star' : 'redo', 21)}</span>
        <b>${scene.opts.interference ? 'Interference' : S.modeNames[scene.opts.target] || S.skills[entry.key]}</b><span>${entry.count} cards</span>
        <strong>${pct(grade.score)}</strong>${icon('next', 16)}
       </button>`
         )
         .join('')}
      </div>
      ${next ? act('nextStage', 'Stage ' + (i + 2) + icon('right', 20), 'primary advance') : act('again', icon('redo', 20) + 'Play again', 'primary advance')}
      <div class="trailReturn">${act('stageMap', icon('trail', 19) + 'Trail map')}${next ? act('again', icon('redo', 17) + 'Retry') : ''}${earned < 3 ? act('focusMistakes', icon('focus', 17) + 'Practice misses') : ''}</div>
    </section>`
    );
  }
  Object.assign(S, { trailView, trailResult, sessionLabel, homeBackdrop, sceneryPicker });
})(Game);
