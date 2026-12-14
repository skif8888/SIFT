((S) => {
  let audio, master;
  function unlock() {
    if (!S.db.options.sound || !globalThis.AudioContext) return;
    try {
      if (!audio) {
        audio = new AudioContext();
        master = audio.createGain();
        master.connect(audio.destination);
        master.gain.value = 0;
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch {
      audio = null;
    }
  }
  // Short plucks, paired with a quieter octave. Memory cues never encode the correct spot.
  const scales = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  const notes = {
    start: [392, 523.25, 659.26],
    tap: [493.88],
    select: [392],
    off: [329.63],
    go: [440, 329.63],
    correct: [523.25, 659.26, 783.99],
    partial: [392, 440],
    wrong: [329.63, 293.66],
    level: [440, 554.37, 659.26, 880, 1108.73],
    end: [392, 523.25, 659.26, 783.99, 1046.5],
    swap: [440, 587.33],
  };
  function pluck(hz, when, peak, sustain, bend = 1) {
    const tone = audio.createOscillator(),
      gain = audio.createGain();
    tone.frequency.setValueAtTime(hz, when);
    if (bend !== 1) tone.frequency.exponentialRampToValueAtTime(hz * bend, when + sustain * 0.65);
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(peak, when + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + sustain);
    tone.connect(gain);
    gain.connect(master);
    tone.onended = () => {
      tone.disconnect();
      gain.disconnect();
    };
    tone.start(when);
    tone.stop(when + sustain + 0.01);
  }
  function volume() {
    if (!audio || !master) return;
    const { sound, volume } = S.db.options;
    master.gain.setTargetAtTime(sound ? volume / 100 : 0, audio.currentTime, 0.012);
  }
  function play(key, offset = 0) {
    if (!S.db.options.sound || !audio || audio.state === 'closed' || !master) return;
    volume();
    const light = key === 'select' || key === 'off' || key === 'tap',
      chime = key === 'level' || key === 'end';
    const up = key === 'select' ? scales[Math.min(9, offset)] : offset;
    const len = light ? 0.157 : chime ? 0.48 : 0.31,
      step = chime ? 0.083 : 0.063;
    const slide = key === 'off' ? 0.86 : key === 'swap' ? 1.13 : 1;
    (notes[key] || []).forEach((frequency, i) => {
      const at = audio.currentTime + i * step,
        hz = frequency * 2 ** (up / 12);
      pluck(hz, at, light ? 0.105 : 0.135, len, slide);
      if (key !== 'wrong') pluck(hz * 2.002, at, 0.019, len * 0.64, slide);
      if (chime && i === 0) pluck(hz * 0.5, at, 0.11, 0.45);
    });
  }
  Object.assign(S, { unlock, play, volume });
})(Game);
