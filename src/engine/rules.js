// Rules use the illustrated object as the reference. No outside trivia or guessable labels.
((S) => {
  const categories = {
    animal: 'animals',
    fruit: 'fruits',
    vehicle: 'vehicles',
    instrument: 'musical instruments',
    clothing: 'clothing and eyewear',
    building: 'buildings',
    device: 'electronic devices',
    supply: 'school supplies',
  };
  const singular = {
    animal: 'Animal',
    fruit: 'Fruit',
    vehicle: 'Vehicle',
    instrument: 'Instrument',
    clothing: 'Clothing',
    building: 'Building',
    device: 'Device',
    supply: 'School supply',
  };
  const has = (s) => {
    const a = s.split(' ');
    return (x) => a.includes(x.id);
  };
  const group =
    (...values) =>
    (o) =>
      values.includes(o.group);
  const make = (key, text, ok, depth = 1) => ({ key, text, ok, depth });
  const rules = Object.entries(categories).map(([k, v]) => make(k, v, group(k)));
  const concepts = [
    ['strings', 'instruments played with a bow or by plucking', has('violin guitar harp')],
    ['wheels', 'land vehicles with wheels', has('car train bicycle')],
    ['wings', 'animals or vehicles with wings or flippers', has('penguin whale bee plane')],
    ['water', 'animals or vehicles commonly seen in water', has('penguin frog whale boat')],
    ['feet', 'things worn on your feet', has('socks boot')],
    ['legs', 'animals with legs', has('penguin fox frog bee cat')],
    ['flight', 'things that fly under their own power', has('plane rocket bee')],
    ['fur', 'animals with fur', has('cat fox')],
    ['pairs', 'clothes shown as a pair', has('socks gloves')],
    ['read', 'devices showing a screen in the drawing', has('tv phone laptop')],
    ['paper', 'objects made mainly of paper', has('book envelope')],
    ['marks', 'tools for drawing or painting', has('pencil brush')],
    ['ride', 'vehicles that travel on roads or rails', has('car train bicycle')],
    ['play', 'things you can play as musical instruments', group('instrument')],
    ['wear', 'things worn on your head or face', has('glasses headphones cap')],
    ['built', 'buildings for learning or medical care', has('school hospital')],
    ['nature', 'animals or fruit', group('animal', 'fruit')],
    ['music', 'instruments or headphones', (o) => o.group === 'instrument' || o.id === 'headphones'],
    ['travel', 'vehicles or buildings', group('vehicle', 'building')],
    ['small', 'objects much lighter than a car', (o) => o.kg < 400],
    ['bulky', 'things much heavier than a car', (o) => o.kg > 4000],
    ['sky', 'flying animals or aircraft, including rockets', has('plane rocket bee')],
  ];
  for (const [key, text, ok] of concepts) rules.push(make(key, text, ok, 2));
  const advanced = [
    ['nonair', 'vehicles that do not fly', (o) => o.group === 'vehicle' && !has('plane rocket')(o)],
    ['nowheel', 'vehicles for sea or space travel', has('boat rocket')],
    ['noStrings', 'instruments with keys or a drumhead', has('drum piano')],
    ['notfruit', 'animals or instruments', group('animal', 'instrument')],
    ['living', 'animals without a furry coat', has('penguin whale frog bee')],
    ['wire', 'electronics without a screen in the drawing', has('headphones camera radio')],
    ['notfeet', 'items worn on the hands or feet', has('socks gloves boot')],
    ['flyorfruit', 'fruit or things that fly', (o) => o.group === 'fruit' || has('plane rocket bee')(o)],
    [
      'instrumentorbird',
      'musical instruments or birds',
      (o) => o.group === 'instrument' || o.id === 'penguin',
    ],
    ['soft', 'animals with fur or clothing for your feet', has('fox cat socks boot')],
    ['carry', 'string instruments played without a keyboard', has('guitar violin harp')],
    ['pairs2', 'fruit or pairs of gloves or socks', (o) => has('gloves socks')(o) || o.group === 'fruit'],
  ];
  for (const args of advanced) rules.push(make(...args, 3));
  function similarity(a, b) {
    const overlap = a.traits.filter((t) => b.traits.includes(t)).length;
    return (
      (a.group === b.group ? 3 : 0) +
      overlap / Math.sqrt(a.traits.length * b.traits.length) +
      0.45 / (1 + Math.abs(Math.log(a.cm / b.cm)))
    );
  }
  function deals(pool, n, depth, rng, pick, mix, avoid = '') {
    // Draw viable predicates first. Harder boards favor distractors with traits like the targets'.
    const valid = rules
      .filter((r) => r.depth <= depth && r.key !== avoid)
      .map((r) => {
        const yes = pool.filter(r.ok);
        return { rule: r, yes, no: pool.filter((o) => !r.ok(o)) };
      })
      .filter(
        (x) =>
          x.yes.length >= Math.min(3, Math.floor(n / 3)) &&
          x.no.length >= n - Math.min(x.yes.length, Math.floor(n / 2))
      );
    const preferred = valid.filter((x) => x.rule.depth === depth);
    const { rule, yes, no } = pick(preferred.length && rng() < 0.85 ? preferred : valid);
    const min = Math.min(yes.length, Math.max(1, n - no.length, Math.ceil(n * 0.17)));
    const max = Math.min(yes.length, Math.ceil(n * 0.48));
    const targets = mix(yes).slice(0, min + Math.floor(rng() * (max - min + 1)));
    const sorted = no
      .map((o) => ({ o, d: Math.max(...targets.map((t) => similarity(t, o))) * (depth - 1) + rng() * 1.5 }))
      .sort((a, b) => b.d - a.d);
    return { rule, draw: mix([...targets, ...sorted.slice(0, n - targets.length).map((x) => x.o)]) };
  }
  Object.assign(S, { rules, categories, singular, similarity, deals });
})(Game);
