// Illustrated game controls and scenery. Decorative elements never enter a memory board.
((S) => {
  const star = 'M32 5 40 22 59 25 45 39 48 58 32 49 16 58 19 39 5 25 24 22Z';
  const art = {
    trail: `<path fill="#fff3ba" d="M5 18 23 11 41 18 57 11 60 49 42 57 22 50 4 57Z"/>
    <path fill="#75da9c" stroke="none" d="M7 36 23 29 43 40 57 21 58 47 42 55 22 48 6 55Z"/>
    <path d="M22 14V49M43 19 42 54" stroke="#29194b" opacity=".23"/>
    <path d="M11 45C9 35 25 45 27 36S18 32 18 25" fill="none" stroke-width="2.6" stroke-dasharray="3 5"/>
    <path fill="#ff747e" d="M42 40S28 26 28 17a14 14 0 0 1 28 0C56 26 42 40 42 40Z"/>
    <circle cx="42" cy="17" r="5.6" fill="#fff5c8"/><path d="M34 14Q35 10 39 9" fill="none" stroke="#ffe0bf" stroke-width="2.7"/>`,
    daily: `<rect x="7" y="12" width="50" height="48" rx="8" fill="#a791f9"/>
    <rect x="7" y="9" width="50" height="46" rx="8" fill="#fff7df"/>
    <path d="M7 24V17Q7 9 15 9H49Q57 9 57 17V24Z" fill="#ff7c91"/>
    <path d="M20 5V15M44 5V15" stroke-width="7"/><path d="M20 5V15M44 5V15" stroke="#ffda74" stroke-width="3"/>
    <path d="${star}" transform="translate(18 25) scale(.445)" stroke-width="6" fill="#ffc146"/>`,
    trophy: `<path d="M16 15H4Q4 35 23 36M48 15H60Q60 35 41 36" stroke-width="8" fill="none"/>
    <path d="M16 15H4Q4 35 23 36M48 15H60Q60 35 41 36" stroke="#ffb747" stroke-width="3" fill="none"/>
    <path fill="#ffae49" d="M28 34H36V42Q36 47 44 49H20Q28 47 28 42Z"/>
    <path fill="#ffdb58" d="M13 8H51Q51 40 32 40T13 8Z"/>
    <path d="M17 13Q18 32 29 36Q21 27 24 13Z" stroke="none" fill="#fff3a1"/>
    <path fill="#ff8943" stroke="#da7d36" d="${star}" transform="translate(21 12) scale(.35)"/>
    <rect x="11" y="5" width="42" height="8" rx="4" fill="#ffec86"/>
    <path fill="#ef8958" d="M17 59V52Q17 48 21 48H43Q47 48 47 52V59Z"/><path d="M26 54H38" stroke="#ffe48b"/>`,
    medal: `<path fill="#9675ff" d="M15 35 8 59 21 55 27 62 34 41 42 62 47 54 57 57 49 34"/>
    <circle cx="32" cy="26" r="24" fill="#f19244"/>
    <circle cx="32" cy="24" r="22.5" fill="#ffda62"/>
    <path fill="none" stroke="#fff4b1" stroke-width="4" d="M15 21Q18 9 28 8"/>
    <path d="${star}" transform="translate(14 6) scale(.565)" stroke="#ca712b" stroke-width="4" fill="#fff9bd"/>`,
    flame: `<path d="M35 3C36 17 14 19 20 34Q14 31 13 25C-7 76 74 68 51 24Q49 34 45 34C50 19 44 10 35 3Z" fill="#ff8956"/>
    <path stroke="none" fill="#ffdf68" d="M33 30C35 39 22 40 24 50C26 62 46 56 41 42Q40 45 38 46Q39 34 33 30Z"/>`,
  };
  const sticker = (name) =>
    `<svg class="sticker ${name}" aria-hidden="true" viewBox="0 0 64 64" width="36" height="36" stroke="#211938" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">${art[name]}</svg>`;
  function valley() {
    const rng = S.seeded(1834);
    // Draw the far and near shores separately so the small lights stay sharp.
    const tree = (x, y, n) =>
      `<path transform="translate(${x} ${y}) scale(${n})" d="M0 -100 -14 -66 -8 -68 -21 -42 -12 -44 -26 -13 -4 -16 -4 0 4 0 4 -16 26 -13 12 -44 21 -42 8 -68 14 -66Z"/>`;
    const forest = (side, amount, limit, height, base, fall) =>
      S.seq(amount)
        .map((i) => {
          const t = (i + rng()) / amount;
          return tree(
            Math.round(side ? 1600 - limit * t : limit * t),
            Math.round(base + t * fall),
            (0.12 + height * (0.45 + rng() * 0.75) * (1 - t)).toFixed(2)
          );
        })
        .join('');
    const cabin = (x, y, n) => `<g transform="translate(${x} ${y}) scale(${n})">
      <path d="M-39 0V-32L-9-67 25-32V0Z" fill="#3a2456"/><path fill="#1e1a3e" d="M19 0V-40L75-38V0Z"/>
      <path fill="#1f193c" d="M47-46V-84H58V-46Z"/>
      <path d="M-52 -30 -10 -78H46L85 -30 20 -30 -9 -62 -38 -30Z" fill="#261d49"/><path d="M-51 -31 -10-78H46L83-32 -42 -31" fill="none" stroke="#9283ed" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-22 -8V-30H1V-8ZM34-10V-27H53V-10Z" fill="#ffb460"/>
      <circle cx="-10" cy="-19" r="63" fill="url(#warm)"/><path d="M-10-30V-8M-22-20H1M44-27V-9" stroke="#813e48" stroke-width="3"/>
    </g>`;
    return `<div class="nightLake">
     <div class="moonArc"><svg viewBox="0 0 100 100" fill="none"><path fill="#ffe49b" d="M75 74A41 41 0 0 1 30 7 44 44 0 1 0 90 61Q84 70 75 74Z"/><path fill="#fff3bf" d="M30 7 Q-4 60 59 87A44 44 0 0 1 30 7Z"/><path fill="#ffefa5" d="M63 16Q64 29 75 30Q64 31 63 44Q62 31 51 30Q62 29 63 16M86 5 88 11 94 13 88 15 86 21 84 15 78 13 84 11Z"/></svg></div>
     <i class="meteor"></i><i class="meteor second"></i>
     <svg class="shore" viewBox="0 0 1600 440" preserveAspectRatio="none">
       <defs>
        <linearGradient id="lake" x2="0" y2="1"><stop stop-color="#7756aa"/><stop offset=".23" stop-color="#3d347f"/><stop offset="1" stop-color="#171a45"/></linearGradient>
        <radialGradient id="warm"><stop stop-color="#ffce6b" stop-opacity=".8"/><stop offset="1" stop-color="#ff8e58" stop-opacity="0"/></radialGradient>
       </defs>
       <path fill="#ac84ea" opacity=".23" d="M0 167H207Q220 152 255 155T326 158Q367 143 425 164H587L600 177H0ZM1600 91H1494Q1459 71 1402 89Q1373 84 1352 101H1132L1112 109H1600Z"/>
       <path d="M0 290V173L109 86 236 210 403 128 455 170 489 155 655 239 800 211 880 228 1002 185 1073 199 1186 120 1243 170 1280 143 1396 196 1521 108 1600 163V290Z" fill="#564492"/>
       <path fill="#8366b7" d="M109 86 97 147 133 131 201 212 236 210ZM403 128 363 191 419 172 455 170ZM1186 120 1141 205 1190 162 1229 179ZM1521 108 1412 214 1494 178 1519 149 1557 168Z"/>
       <path d="M0 282V195L152 160 296 219 367 195 460 219 515 210 716 270H925L1085 209 1175 227 1312 152 1432 205 1600 127V282Z" fill="#39346f"/>
       <path d="M0 264H1600V440H0Z" fill="url(#lake)"/>
       <g fill="#282456">${forest(false, 50, 612, 0.68, 219, 66)}${forest(true, 55, 600, 0.73, 209, 65)}
         <path d="M0 192Q213 251 390 244L655 284 0 310ZM1600 166Q1389 241 1230 231L935 276 1600 301Z"/>
       </g>
       <g fill="#1c1b42">${forest(false, 29, 387, 1.42, 246, 74)}${forest(true, 23, 450, 1.24, 240, 78)}
       <path d="M0 211Q145 270 299 288T458 318L0 336ZM1600 219Q1493 276 1325 273T1112 305L1600 337Z"/></g>
       ${cabin(1316, 282, 0.86)}${cabin(1219, 294, 0.46)}${cabin(239, 296, 0.48)}
       <g stroke-linecap="round">
        ${S.seq(56)
          .map(
            (i) =>
              `<path d="M${Math.round(290 + rng() * 1020)} ${Math.round(301 + rng() * 138)}h${Math.round(rng() * 86 + 8)}" stroke="${i % 4 ? '#b49aff' : '#f697c2'}" opacity="${(0.06 + rng() * 0.28).toFixed(2)}" stroke-width="${(i % 3) + 2}"/>`
          )
          .join('')}
        <path class="shimmer" stroke="#ffae6c" stroke-width="3" d="M1295 324h23m-37 8h11m7 4h21m-34 7h30m-11 8h-11m-2 12h8m-7 8h25M230 335h21m-13 9h9m-19 8h5"/>
       </g>
       <g fill="#131330">
         ${forest(false, 13, 204, 2.1, 395, 28)}${forest(true, 14, 223, 2.4, 350, 68)}
         <path d="M0 317Q98 395 234 403Q353 411 413 440H0ZM1600 303Q1465 387 1310 410Q1193 419 1164 440H1600Z"/>
       </g>
      </svg>
    </div>`;
  }
  function runCount(results) {
    let count = 0;
    for (let i = results.length - 1; i >= 0 && results[i].grade.score === 1; i--) count++;
    return count;
  }
  function roundPrize(g, progress) {
    const chain = runCount(g.results);
    const streak = chain > 1 ? `<span class="chain">${sticker('flame')}${chain} in a row</span>` : '';
    if (!progress) return streak ? `<div class="runPrize">${streak}</div>` : '';
    const { level, prev, gain } = progress,
      points = S.db.player.points;
    const from = S.goal(level),
      goal = S.goal(level + 1) - from,
      amount = points - from;
    const start = (points - gain - S.goal(prev)) / (S.goal(prev + 1) - S.goal(prev));
    const label = `Level ${level}, ${amount} of ${goal} XP`;
    return `<div class="runPrize">
    <div class="roundXP" role="img" aria-label="${label}">
     <b>Lv. ${level}</b><span><i data-start="${start}" data-end="${amount / goal}" data-level="${level > prev}" style="transform:scaleX(${amount / goal})"></i></span><b>${amount} / ${goal} XP</b>
    </div>${streak}</div>`;
  }
  Object.assign(S, { sticker, valley, runCount, roundPrize });
})(Game);
