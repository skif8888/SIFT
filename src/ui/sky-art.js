// Vector scenery for the flight deck. The passengers are the same illustrations as the cards.
((S) => {
  const star = 'M0-15 Q2-2 12 0 Q2 2 0 15 Q-2 2-12 0 Q-2-2 0-15Z';
  const badge = 'M0-17 5-6 17-5 8 4 11 16 0 10 -11 16 -8 4 -17-5 -5-6Z';
  const heart = (lit) =>
    `<svg class="heart ${lit ? 'full' : ''}" aria-hidden="true" viewBox="0 0 34 32"><path d="M17 29C15 29 2 18 2 10A8.5 8.5 0 0 1 17 5 8.5 8.5 0 0 1 32 10C32 18 19 29 17 29Z" fill="${lit ? '#ff648a' : '#5a507b'}" stroke="#29194b" stroke-width="2.7"/><path d="M7 11Q7 6 12 7" fill="none" stroke="#ffedf3" stroke-opacity="${lit ? 1 : 0.22}" stroke-width="3" stroke-linecap="round"/></svg>`;
  function aerostat(i = 0, compact = false) {
    const {
      card,
      colors: [main, light, dark],
    } = S.pilots[i];
    if (compact)
      return `<svg class="airIcon" viewBox="0 0 62 67" width="36" height="36" aria-hidden="true" stroke="#211941" stroke-linejoin="round" stroke-width="3"><path d="M19 41 25 56H37L43 41" fill="none"/><path d="M21 54H41L38 64H24Z" fill="#feb15a"/><path d="M20 46C10 38 5 31 5 24 5-5 57-5 57 24 57 32 51 39 42 46Z" fill="${main}"/><path d="M26 45C9 22 17 3 31 3S53 22 36 45Z" fill="${light}" stroke-width="2"/><path d="M10 25Q21 39 31 25 42 39 52 25" stroke="#7e395c" stroke-width="2" fill="none"/><path d="${badge}" transform="translate(31 26) scale(.5)" stroke-width="4" fill="#ffce4d"/></svg>`;
    return `<svg class="airship" viewBox="0 0 320 395" aria-hidden="true">
     <g stroke="#28193e" stroke-width="5.6" stroke-linejoin="round" stroke-linecap="round">
      <g fill="none"><path d="M72 201 118 337M247 201 202 337M114 227 131 321M206 227 189 321"/><path d="M75 201 120 337M246 201 200 337" stroke="#f49d50" stroke-width="2"/></g>
      <rect x="141" y="13" width="38" height="18" rx="8" fill="${dark}"/>
      <path d="M115 234C85 209 28 162 28 107 28 48 88 21 160 21S292 48 292 107C292 162 235 209 205 234Z" fill="${main}"/>
      <path d="M126 234C-2 80 89 21 160 21 92 44 120 182 144 234H126ZM194 234C322 80 231 21 160 21 228 44 200 182 176 234Z" fill="${light}" stroke-width="4.3"/>
      <path d="M33 95C48 32 168 5 247 47 142 30 88 50 33 95Z" stroke="none" fill="#fff9cd" opacity=".27"/>
      <path d="M45 155Q81 168 94 137 126 186 160 139 194 186 226 137 239 168 275 155Q252 198 205 234H115Q64 188 45 155Z" fill="${dark}" stroke-width="4.3"/>
      <path d="M83 183Q160 218 237 183L202 232H118Z" fill="#45204b" opacity=".2" stroke="none"/>
      <path d="M44 145Q86 157 93 125 124 173 160 125 196 173 227 125 234 157 276 145" fill="none" stroke="#432444" stroke-width="9"/>
      <path d="M44 145Q86 157 93 125 124 173 160 125 196 173 227 125 234 157 276 145" fill="none" stroke="#ffd573" stroke-width="4.2"/>
      <path d="M51 78Q61 57 93 46M108 41 120 38" stroke-width="9" stroke="#fff3cd" opacity=".82" fill="none"/>
      <g fill="#ffc650" stroke-width="3.7"><circle cx="92" cy="134" r="8"/><circle cx="228" cy="134" r="8"/><path transform="translate(160 131) scale(1.47)" d="${badge}" fill="#ffce44"/><path transform="translate(160 131) scale(.76)" d="${badge}" fill="#fff6ac" stroke="none"/></g>
      <path d="M116 230H204L192 248H128Z" fill="#fc9846"/><rect x="111" y="223" width="98" height="13" rx="6" fill="#ffcf72" stroke-width="4"/>
      <g class="silkPennant" stroke-width="3.6"><path d="M199 270Q224 272 241 260T278 251L265 265 280 273Q257 266 243 280T204 291Z" fill="${main}"/><path d="M216 279Q232 281 249 267" stroke="${light}" stroke-width="4" fill="none"/></g>
      <image x="108" y="244" width="104" height="104" href="${S.path(card)}"/>
      <path d="M108 320Q160 328 212 320L204 364Q160 383 116 364Z" fill="#e27b3e"/>
      <path d="M115 337Q160 348 205 337L202 351Q160 364 118 351Z" fill="#ffb452" stroke="none"/>
      <path d="M125 333 130 364M195 333 190 364" stroke-width="5" stroke="#ab4b38"/>
      <path d="M105 316Q160 325 215 316Q222 316 219 330Q160 345 101 330Q98 316 105 316Z" fill="#ffc969"/>
      <path d="M145 325H175L171 345 160 353 149 345Z" fill="${main}" stroke-width="4"/>
      <path d="${star}" fill="#fff4ba" transform="translate(160 338) scale(.55)" stroke="none"/>
     </g>
   </svg>`;
  }
  const skyColors = [
    ['#201946', '#674396', '#f49187', '#ffcc73', '#ae699f', '#453673'],
    ['#15285c', '#3d5bb0', '#86cfdd', '#ffdf8a', '#808fc8', '#343c80'],
    ['#19144a', '#4e329b', '#b378d2', '#ffb9cf', '#7953ae', '#392471'],
    ['#0d1943', '#205384', '#37b0ac', '#a6f1c7', '#417d9b', '#263561'],
    ['#101032', '#312069', '#675db7', '#a399fb', '#544998', '#271e59'],
  ];
  function horizon(region = 0, quiet = false) {
    const rng = S.seeded(615);
    const clouds = (layer) =>
      S.seq(10)
        .map((i) => {
          const x = Math.floor(i * 180 - 180 + rng() * 95),
            y = Math.floor(670 + 95 * layer + rng() * 60 - Math.abs(i - 5) * 19);
          return `<path transform="translate(${x} ${y}) scale(${(0.63 + rng() * 0.66).toFixed(2)})" d="M-182 33Q-190-6-147-17Q-131-65-84-57C-62-148 48-147 69-70Q127-87 152-29Q216-40 231 31V540H-182Z"/>`;
        })
        .join('');
    const lights = S.seq(68)
      .map(
        (i) =>
          `<path fill="${['#ffe68f', '#ffd4c5', '#aca6ff', '#fff9d1'][i % 4]}" opacity="${(0.38 + 0.6 * rng()).toFixed(2)}" transform="translate(${Math.floor(rng() * 1600)} ${Math.floor(rng() * 640)}) scale(${(0.12 + rng() ** 4 * 0.66).toFixed(2)})" d="${star}"/>`
      )
      .join('');
    const [top, mid, sky, sun, far, near] = skyColors[region];
    return `<div class="airScape ${quiet ? 'hushed' : ''}" aria-hidden="true" style="--sky-top:${top};--sky-mid:${mid};--sky-line:${sky};--sun:${sun}">
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
      <g>${lights}</g>
      <g fill="${sun}" transform="translate(1250 504)"><circle r="292" opacity=".08"/><circle r="213" opacity=".12"/><circle r="145" opacity=".24"/><circle r="102"/><circle fill="#fff1ba" r="87"/></g>
      <path fill="#fff2b6" opacity=".52" d="M0 450Q93 424 130 431Q174 399 271 428L484 441 180 446 0 468ZM994 478 1154 457Q1208 448 1267 462L1490 473ZM1129 493 1554 472 1600 490Z"/>
      <g fill="none" stroke="#382453" stroke-linecap="round" stroke-width="5"><path d="M1289 391q17-7 27 3 7-14 26-14M1358 360q15-9 24 1 5-13 18-14M1363 414q11-5 20 1 3-10 15-11"/></g>
      <path d="M0 475 110 526 292 347 518 589 700 442 869 613 1000 433 1101 530 1248 492 1357 569 1496 401 1600 505V900H0Z" fill="${far}" opacity=".72"/>
      <path d="M184 452 292 347 370 430 301 401 286 425 271 407ZM941 513 1000 433 1053 484 993 463ZM1427 486 1496 401 1578 483 1488 448Z" fill="#fff3d4" opacity=".54"/>
      <g fill="${far}">${clouds(0)}</g><g fill="${near}">${clouds(1)}</g>
      <g fill="${top}" opacity=".75">${clouds(2)}</g>
    </svg>
   </div>`;
  }
  Object.assign(S, { aerostat, horizon, skyHeart: heart });
})(Game);
