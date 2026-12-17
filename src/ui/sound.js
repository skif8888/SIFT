// Sampled audio works offline, including file://. Notes never depend on a hidden card or answer.
((S) => {
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  const tracks = new Set(),
    buffers = new Map();
  let context, output;
  const profiles = { arcade: 'Arcade', soft: 'Soft', cards: 'Cards' };
  const enabled = () => S.db.options.sound && S.db.options.volume > 0 && !document.hidden;
  function fade(v) {
    const t = context.currentTime;
    v.level.gain.cancelScheduledValues(t);
    v.level.gain.setTargetAtTime(0, t, 0.004);
    v.source.stop(t + 0.024);
    tracks.delete(v);
  }
  function hush() {
    for (const v of tracks) fade(v);
  }
  function volume() {
    if (!output) return;
    if (!enabled()) hush();
    const t = context.currentTime;
    output.gain.cancelScheduledValues(t);
    output.gain.setTargetAtTime(enabled() ? S.db.options.volume / 100 : 0, t, 0.01);
  }
  function unlock() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!enabled() || !Context) return;
    try {
      if (!context || context.state === 'closed') {
        buffers.clear();
        tracks.clear();
        context = new Context({ latencyHint: 'interactive' });
        output = context.createGain();
        output.gain.value = S.db.options.volume / 100;
        // Leave headroom for several keys landing together during a level-up.
        const guard = context.createDynamicsCompressor();
        guard.threshold.value = -9;
        guard.knee.value = 6;
        guard.ratio.value = 8;
        guard.attack.value = 0.002;
        guard.release.value = 0.12;
        // Coincident taps can arrive within the compressor's attack. Keep normal
        // samples linear, then ease the loudest transients under full scale.
        const ceiling = context.createWaveShaper();
        ceiling.curve = Float32Array.from({ length: 2049 }, (_, i) => {
          const x = i / 1024 - 1;
          return Math.abs(x) <= 0.7 ? x : Math.sign(x) * (0.7 + 0.24 * Math.tanh((Math.abs(x) - 0.7) / 0.24));
        });
        output.connect(guard);
        guard.connect(ceiling);
        ceiling.connect(context.destination);
      }
      if (context.state === 'suspended' || context.state === 'interrupted') context.resume().catch(() => {});
    } catch {
      context = null;
      output = null;
    }
  }
  function buffer(name) {
    if (buffers.has(name)) return buffers.get(name);
    const [root, data] = S.samples.clips[name];
    const raw = atob(data),
      clip = context.createBuffer(1, raw.length / 2, S.samples.rate);
    const channel = clip.getChannelData(0);
    for (let i = 0; i < channel.length; i++) {
      const n = raw.charCodeAt(2 * i) | (raw.charCodeAt(2 * i + 1) << 8);
      channel[i] = ((n << 16) >> 16) / 32768;
    }
    const result = { root, clip };
    buffers.set(name, result);
    return result;
  }
  function voice(name, when, velocity, pitch, pan = 0) {
    if (tracks.size >= 20) fade(tracks.values().next().value);
    const { root, clip } = buffer(name);
    const source = context.createBufferSource(),
      level = context.createGain();
    source.buffer = clip;
    source.playbackRate.value = root ? (440 * 2 ** ((pitch - 69) / 12)) / root : pitch;
    level.gain.value = velocity;
    source.connect(level);
    const stereo = pan && context.createStereoPanner?.();
    if (stereo) {
      stereo.pan.value = pan;
      level.connect(stereo);
      stereo.connect(output);
    } else level.connect(output);
    const ref = { source, level };
    tracks.add(ref);
    source.onended = () => {
      source.disconnect();
      level.disconnect();
      if (stereo) stereo.disconnect();
      tracks.delete(ref);
    };
    source.start(when);
  }
  // Match the three Trail notes to the three star landings.
  const starBeat = 0.157;
  function play(key, step = 0) {
    if (!enabled() || !context || context.state === 'closed' || !S.samples) return;
    const mode = S.db.options.soundStyle,
      soft = mode === 'soft',
      cards = mode === 'cards';
    const at = context.currentTime + 0.004;
    const fx = (id, gain, rate = 1, delay = 0, pan = 0) =>
      voice(id, at + delay, gain * (soft ? 0.52 : 1), rate, pan);
    const note = (id, midi, gain, delay = 0, pan = 0) => {
      if (cards) return;
      const timbre = soft && id !== 'bass' ? 'harp' : id;
      voice(timbre, at + delay, gain * (soft ? 0.65 : 1), midi - (soft && midi > 78 ? 12 : 0), pan);
    };
    const phrase = (notes, beat, gain, id = 'marimba') =>
      notes.forEach((v, i) => note(id, v, gain, beat * i, i % 2 ? 0.13 : -0.13));
    const pitch = scale[Math.max(0, Math.min(9, step))];
    switch (key) {
      case 'nav':
        fx('click', 0.23, 1.12);
        break;
      case 'back':
        fx('click', 0.19);
        break;
      case 'select':
        fx('pop', 0.22, 0.93 + pitch * 0.012);
        note('marimba', 62 + pitch, 0.24);
        break;
      case 'lift': {
        const rise = [62, 66, 69, 71, 74, 78][Math.min(5, Math.max(0, step - 1))];
        if (cards) fx('place', 0.26, 1.08);
        else {
          note('marimba', rise, 0.25);
          note('kalimba', rise + 7, 0.14, 0.054, 0.1);
          if (step > 0 && step % 5 === 0) note('bell', 86, 0.08, 0.134);
        }
        break;
      }
      case 'replace':
        if (cards) fx('click', 0.17, 1.12);
        else note('harp', 67 + pitch, 0.17, 0.01, -0.1);
        break;
      case 'link':
        // Both notes mark the same flash. Only the step affects the interval.
        if (cards) fx('click', 0.21, 1.16);
        else {
          note('marimba', 62 + pitch, 0.21, 0, -0.16);
          note('kalimba', 69 + pitch, 0.15, 0.055, 0.16);
        }
        break;
      case 'piece':
        fx('place', 0.25, 1.08);
        note('kalimba', 66 + pitch, 0.32, 0.018);
        break;
      case 'off':
        fx('snap', 0.18, 1.08);
        break;
      case 'tap':
        fx('pop', 0.2, cards ? 1.08 + step * 0.024 : 1.08);
        note('kalimba', 71 + step, 0.45);
        note('harp', 59 + step, 0.16, 0.01);
        break;
      // Menu feedback stays separate from the physical card recordings.
      case 'preview':
        if (cards) fx('click', 0.27, 1.18);
        else note('marimba', 76, 0.25);
        break;
      case 'start':
        if (cards) fx('click', 0.27, 1.18);
        else {
          note('marimba', 69, 0.22);
          note('marimba', 76, 0.24, 0.097);
        }
        break;
      case 'deal':
        fx('slide', 0.22, 1.18);
        break;
      case 'go':
        fx('swish', 0.32, 1.16, 0, -0.16);
        fx('slide', 0.28, 1.12, 0.063, 0.17);
        break;
      case 'swap':
        fx('slide', 0.36, 0.98, 0, -0.25);
        fx('swish', 0.32, 0.89, 0.091, 0.25);
        note('kalimba', 69, 0.17, 0.028);
        break;
      case 'wrong':
        fx('wood', 0.34, 0.9);
        fx('snap', 0.19, 0.7, 0.042);
        note('bass', 50, 0.23);
        break;
      case 'partial':
        fx('place', 0.33);
        note('marimba', 62, 0.28);
        note('harp', 64, 0.2, 0.08);
        break;
      case 'correct': {
        const chord = [
          [66, 69, 74],
          [69, 74, 78],
          [71, 74, 81],
          [74, 78, 83],
        ][Math.min(3, Math.max(0, step - 1))];
        fx('place', 0.32);
        fx('pop', 0.28, 1.16, 0.068);
        note('bass', 50, 0.26);
        phrase(chord, 0.065, 0.285);
        note('kalimba', chord[2], 0.24, 0.131, 0.1);
        if (step >= 3) note('bell', 86, 0.105, 0.208);
        break;
      }
      case 'stars':
        fx('place', 0.32);
        if (step >= 2) note('bass', 50, 0.28);
        for (let i = 0; i < step; i++) {
          const delay = i * starBeat;
          fx('pop', 0.33, 1 + i * 0.12, delay);
          note('marimba', [66, 69, 74][i], 0.32, delay);
          note('bell', [78, 81, 86][i], 0.14, delay);
        }
        if (step === 3) note('harp', 81, 0.2, starBeat * 2 + 0.085);
        break;
      case 'level':
      case 'perfect':
      case 'end': {
        const major = key !== 'end';
        fx('click', 0.23, 1.18);
        fx('pop', 0.33, 1.22, 0.18);
        note('bass', 50, 0.32);
        phrase(major ? [62, 69, 74, 78, 81, 86] : [62, 66, 69, 74], major ? 0.083 : 0.076, 0.26);
        note('harp', major ? 74 : 69, 0.23, 0.22, -0.15);
        if (major) {
          note('bass', 57, 0.18, 0.33);
          note('bell', 86, 0.145, 0.42, 0.18);
        }
        break;
      }
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hush();
  });
  window.addEventListener('pagehide', hush);
  Object.assign(S, { unlock, play, hush, volume, profiles, starBeat });
})(Game);
