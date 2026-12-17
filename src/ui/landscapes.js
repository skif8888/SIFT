// Scenery has a single coordinate system. The path and buttons live on a separate
// flexible layer so their hit areas stay round when the sky crops on a phone.
((S) => {
  const path = (color, d) => `<path fill="${color}" d="${d}"/>`;
  const gradient = (id, a, b) =>
    `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const skyColors = [
    ['#353688', '#82c7ed'],
    ['#182d58', '#45948c'],
    ['#573998', '#ff9471'],
    ['#181945', '#6e4abe'],
  ];
  const waterColors = [
    ['#4397bc', '#273976'],
    ['#317583', '#142750'],
    ['#b75598', '#372a70'],
    ['#a06cc2', '#473677'],
  ];
  const stars = (rng, n) =>
    S.seq(n)
      .map((_, i) => {
        const x = rng() * 960,
          y = rng() * 218,
          size = 0.4 + rng() * 1.7;
        return i % 7 === 0
          ? `<path transform="translate(${x} ${y}) scale(${size * 0.5})" d="M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9Z" fill="${i % 2 ? '#ffeb9c' : '#d7faff'}"/>`
          : `<circle cx="${x}" cy="${y}" r="${size}" fill="#f3f5ff" opacity="${0.25 + rng() * 0.65}"/>`;
      })
      .join('');
  const light = (x, y, r, c) =>
    `<g fill="${c}"><circle cx="${x}" cy="${y}" r="${r * 1.6}" opacity=".085"/><circle cx="${x}" cy="${y}" r="${r * 1.21}" opacity=".14"/><circle cx="${x}" cy="${y}" r="${r}"/></g>`;
  function mountain(x, y, k) {
    return `<g transform="translate(${x} ${y}) scale(${k})">${path('#8bc3e6', 'M-160 142 -13 7Q0-8 13 7L154 142Z')}${path('#597eca', 'M0 0 16 32 10 48 52 85 43 90 91 142H154L13 7Q4-1 0 0Z')}${path('#e5faff', 'M-77 66 -13 7Q0-8 13 7L74 65 35 49 34 66 8 41 -31 71 -28 44Z')}${path('#b5dcf8', 'M0 0Q5 0 13 7L74 65 35 49 34 66 8 41 14 29Z')}</g>`;
  }
  const ice = () => `
  <path d="M-30 118Q163-59 426 83T995 15" fill="none" stroke="#69ecdb" opacity=".22" stroke-width="46"/>
  <path d="M-30 143Q163-34 426 108T995 40" fill="none" stroke="#8affdc" opacity=".36" stroke-width="7"/>
  ${light(690, 64, 29, '#fff5cf')}
  ${mountain(215, 102, 1)}${mountain(415, 129, 0.8)}${mountain(821, 91, 1.1)}
  ${mountain(39, 77, 1.35)}${mountain(537, 64, 1.25)}${mountain(927, 139, 0.8)}
  ${path('#4669af', 'M0 159 88 209 162 178 234 221 370 184 471 224 576 157 640 203 717 165 765 197 910 143 960 157V254H0Z')}
  ${path('#ceeefa', 'M0 196L143 216 202 209 257 229H0ZM960 155 769 216 638 212 627 231H960Z')}`;
  function trees(rng, offset, base, color) {
    return `<g fill="${color}">${S.seq(36)
      .map((_, i) => {
        const x = i * 29 - 19 + offset,
          y = base + Math.sin(x * 0.019) * 14;
        const k = 0.48 + rng() * 0.84;
        return `<path transform="translate(${x} ${y}) scale(${k})" d="M-4 0v-22h-26l17-28h-10l15-24h-8L0-108 16-74H8L23-50H13L30-22H4V0Z"/>`;
      })
      .join('')}</g>`;
  }
  function forest(rng) {
    return (
      light(536, 70, 37, '#ffffbc') +
      path('#3e7d8b', 'M0 100Q85 81 228 154T566 156T960 108V235H0Z') +
      trees(rng, 14, 227, '#286172') +
      trees(rng, 0, 248, '#1c475e') +
      path('#183e55', 'M0 175Q200 218 526 224T960 168V282H0Z')
    );
  }
  function palms(x, y, k) {
    return `<g transform="translate(${x} ${y}) scale(${k})" fill="#432960"><path d="M-5 0Q5-84-33-120Q15-88 6 0Z"/><path d="M-30-114Q-89-120-86-62Q-73-87-55-93L-51-101 -49-94 -30-108Q-58-78-30-58Q-37-82-18-109Q9-102 21-74Q30-105-16-116Q8-131 38-114Q20-150-24-128Q-20-147 5-161Q-22-164-30-128Q-65-162-96-126Q-60-139-30-114Z"/></g>`;
  }
  const beach =
    () => `<g fill="#ffc093" opacity=".38"><rect x="205" y="106" width="211" height="9" rx="5"/><rect x="581" y="139" width="150" height="8" rx="4"/><rect x="721" y="83" width="200" height="6" rx="3"/></g>
  ${light(479, 129, 69, '#ffe9a1')}
  ${path('#cf6892', 'M0 185Q34 75 188 130T381 190L557 210Q716 94 859 126L960 98V244H0Z')}
  ${path('#894886', 'M0 170Q101 131 166 169T352 193L433 223H0ZM960 140Q845 137 719 197L561 230H960Z')}
  ${palms(125, 231, 1.21)}${palms(180, 229, 0.75)}${palms(917, 230, 1)}
  ${path('#492a68', 'M0 196Q147 174 256 227H0ZM960 174L784 227H960Z')}
  <path d="M360 74q8-1 14 6 6-10 15-10M395 55q6 0 10 5 5-9 12-9" stroke="#58376f" stroke-linecap="round" stroke-width="4" fill="none"/>`;
  function space() {
    return `<g transform="rotate(-16 524 85)">
   <ellipse cx="524" cy="85" rx="111" ry="17" stroke="#ffc88a" stroke-width="8" fill="none"/>
   ${light(524, 85, 54, '#ec86a1')}
   ${path('#ffba8f', 'M470 82Q517 64 578 84Q574 47 542 34Q518 26 494 40Q475 53 470 82Z')}
   ${path('#b65eae', 'M496 131Q544 105 566 119Q540 154 496 131Z')}
   <path d="M413 85a111 17 0 1 0 222 0" stroke="#ffe0a2" stroke-width="9" fill="none"/></g>
   <path d="M262 15 174 76M816 44l-72 49M328 66l-39 26" stroke="#9e8ae0" stroke-linecap="round" stroke-width="3"/>
   ${light(174, 76, 5, '#fff4c4')}${light(744, 93, 4, '#fff4c4')}
   ${path('#573588', 'M0 130L121 190 288 148 433 208 792 166 960 99V246H0Z')}
   ${path('#342965', 'M0 165L163 219 323 170 470 232 660 189 770 212 914 157 960 152V237H0Z')}`;
  }
  function foreground(world, rng) {
    if (world === 0)
      return `${path('#5faada', 'M0 278 191 305 232 320 469 343 526 360H0ZM960 229 786 279 827 297 638 320 572 360H960Z')}
   ${path('#c3ebfa', 'M0 248 219 288 106 302 253 302 268 317 0 352ZM960 217 785 277 926 267 779 306 721 310 609 358H960Z')}
   ${path('#80c4ed', 'M0 300 120 291 29 311 60 313 0 326ZM960 248 843 274 925 267 850 297 960 285Z')}`;
    if (world === 1)
      return (
        path('#133449', 'M0 258Q217 260 423 360H0ZM960 244Q749 274 562 360H960Z') +
        trees(rng, 0, 424, '#102b40') +
        S.seq(46)
          .map(() => light(rng() * 960, 100 + rng() * 246, 1 + rng() * 2.2, '#effe99'))
          .join('')
      );
    if (world === 2)
      return (
        path('#392459', 'M0 227Q85 291 285 302T521 360H0ZM960 252Q817 259 783 298T634 360H960Z') +
        path('#231c48', 'M0 246Q87 315 220 335L274 360H0ZM960 282 903 294 856 325 770 360H960Z')
      );
    return (
      path('#513d89', 'M0 304 Q300 217 472 304T960 259V360H0Z') +
      path('#312556', 'M0 269Q265 375 600 320T960 295V360H0Z') +
      '<g fill="#211e47"><ellipse cx="152" cy="332" rx="43" ry="9"/><ellipse cx="208" cy="349" rx="18" ry="4"/><ellipse cx="765" cy="302" rx="41" ry="8"/></g>'
    );
  }
  function landscape(world, id = 'stage') {
    const rng = S.seeded(world + 182);
    const scene = [ice, forest, beach, space][world];
    return `<svg class="landscape" viewBox="0 0 960 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
   <defs>${gradient('horizon' + id, ...skyColors[world])}${gradient('lake' + id, ...waterColors[world])}</defs>
   <rect width="960" height="360" fill="url(#horizon${id})"/>
   ${stars(rng, world === 3 ? 152 : 66)}
   ${scene(rng)}
   <path d="M0 227H960V360H0Z" fill="url(#lake${id})"/>
   <g fill="#fffbea" opacity=".25">${S.seq(42)
     .map(
       () =>
         `<rect x="${rng() * 960}" y="${230 + rng() * 119}" width="${rng() * 56 + 11}" height="${rng() * 3 + 1.5}" rx="2"/>`
     )
     .join('')}</g>
   ${foreground(world, rng)}
  </svg>`;
  }
  S.landscape = landscape;
})(Game);
