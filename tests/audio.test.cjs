const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { runInNewContext } = require('node:vm');
global.localStorage = { getItem: () => null, setItem: () => {} };
for (const name of ['cards', 'progression', 'rules', 'questions', 'scoring', 'training', 'journal', 'save'])
  require('../src/engine/' + name + '.js');
require('../assets/sounds.js');
const { samples, empty, normalize } = Game;

test('Sound preferences survive saves and older players retain mute and volume', () => {
  const save = empty();
  assert.equal(save.options.soundStyle, 'arcade');
  save.options.sound = false;
  save.options.volume = 0;
  for (const name of ['arcade', 'soft', 'cards', undefined, null, 42, 'constructor']) {
    save.options.soundStyle = name;
    const { options } = normalize(JSON.parse(JSON.stringify(save)));
    assert.equal(options.sound, false);
    assert.equal(options.volume, 0);
    assert.equal(options.soundStyle, ['arcade', 'soft', 'cards'].includes(name) ? name : 'arcade');
  }
});

test('Local samples have headroom, nonzero signal and faded ends', () => {
  assert.equal(samples.rate, 24000);
  assert.equal(Object.keys(samples.clips).length, 12);
  for (const [name, [root, raw]] of Object.entries(samples.clips)) {
    const pcm = Buffer.from(raw, 'base64');
    assert.equal(pcm.toString('base64'), raw);
    assert.equal(pcm.length % 2, 0);
    assert.ok(root === 0 || root > 0);
    let peak = 0;
    for (let i = 0; i < pcm.length; i += 2) peak = Math.max(peak, Math.abs(pcm.readInt16LE(i)));
    assert.ok(peak > 1000 && peak <= 29000, name);
    assert.ok(Math.abs(pcm.readInt16LE(pcm.length - 2)) <= 25, name);
  }
});

// Record scheduled notes without a speaker or a browser.
function player() {
  const notes = [],
    events = {},
    options = empty().options;
  const bind = (event, listener) => {
    events[event] = listener;
  };
  const link = () => ({ connect() {}, disconnect() {} });
  class Mixer {
    currentTime = 4;
    createGain() {
      return { ...link(), gain: { cancelScheduledValues() {}, setTargetAtTime() {} } };
    }
    createDynamicsCompressor() {
      return { ...link(), threshold: {}, knee: {}, ratio: {}, attack: {}, release: {} };
    }
    createWaveShaper() {
      return link();
    }
    createBuffer(channels, length, hz) {
      assert.equal(channels, 1);
      assert.equal(hz, samples.rate);
      return { length, getChannelData: () => new Float32Array(length) };
    }
    createBufferSource() {
      return {
        ...link(),
        playbackRate: {},
        start(t) {
          assert.ok(this.playbackRate.value > 0 && Number.isFinite(t));
          this.t = t;
          notes.push(this);
        },
        stop() {
          this.stopped = true;
        },
      };
    }
  }
  const doc = { hidden: false, addEventListener: bind };
  const sound = { samples, db: { options } };
  const src = fs.readFileSync(require.resolve('../src/ui/sound.js'), 'utf8');
  runInNewContext(src, {
    Game: sound,
    window: { addEventListener: bind },
    document: doc,
    atob,
    AudioContext: Mixer,
  });
  return { sound, options, notes, events, doc };
}

test('Cards excludes instruments, and backgrounding or muting stops scheduled notes', () => {
  const { sound, options, notes, events, doc } = player();
  sound.play('start');
  assert.equal(notes.length, 0);
  sound.unlock();
  options.soundStyle = 'cards';
  for (const key of [
    'start',
    'correct',
    'stars',
    'level',
    'tap',
    'piece',
    'link',
    'lift',
    'replace',
    'deal',
    'wrong',
    'partial',
    'swap',
    'select',
    'off',
    'go',
    'back',
    'nav',
    'end',
    'perfect',
  ]) {
    const before = notes.length;
    sound.play(key, 3);
    assert.ok(notes.length > before, key);
  }
  const fx = new Set(
    Object.values(samples.clips)
      .filter(([root]) => !root)
      .map(([, data]) => Buffer.from(data, 'base64').length / 2)
  );
  assert.ok(notes.every((n) => fx.has(n.buffer.length)));
  assert.ok(notes.filter((n) => !n.stopped).length <= 20);
  doc.hidden = true;
  events.visibilitychange();
  const total = notes.length;
  assert.ok(notes.every((n) => n.stopped));
  sound.play('nav');
  assert.equal(notes.length, total);
  doc.hidden = false;
  options.soundStyle = 'arcade';
  sound.play('level');
  assert.ok(notes.length > total);
  options.sound = false;
  sound.volume();
  assert.ok(notes.every((n) => n.stopped));
  const silent = notes.length;
  sound.play('tap');
  options.sound = true;
  options.volume = 0;
  sound.play('tap');
  assert.equal(notes.length, silent);
});

test('The three Trail star attacks share their timing with the animation', () => {
  const { sound, notes, options } = player();
  sound.unlock();
  options.soundStyle = 'cards';
  sound.play('stars', 3);
  const hits = notes.slice(1);
  assert.equal(hits.length, 3);
  for (const [i, n] of hits.entries()) assert.ok(Math.abs(n.t - hits[0].t - i * sound.starBeat) < 1e-6);
  options.soundStyle = 'soft';
  sound.play('select', 3);
  const soft = notes.at(-1);
  options.soundStyle = 'arcade';
  sound.play('select', 3);
  assert.notEqual(notes.at(-1).buffer, soft.buffer);
  const cached = notes.at(-1).buffer;
  sound.play('select', 4);
  assert.equal(notes.at(-1).buffer, cached);
});

test('Play and sound selection use pitched notes or a short dry click, without the fan shuffle', () => {
  const size = (name) => Buffer.from(samples.clips[name][1], 'base64').length / 2;
  for (const [mode, clip] of [
    ['arcade', 'marimba'],
    ['soft', 'harp'],
    ['cards', 'click'],
  ]) {
    const { sound, options, notes } = player();
    sound.unlock();
    options.soundStyle = mode;
    sound.play('start');
    assert.equal(notes.length, mode === 'cards' ? 1 : 2);
    if (mode !== 'cards') {
      assert.ok(notes[1].playbackRate.value > notes[0].playbackRate.value);
      assert.ok(notes[1].t > notes[0].t + 0.07);
    }
    const before = notes.length;
    sound.play('preview');
    assert.equal(notes.length, before + 1);
    assert.ok(notes.every((n) => n.buffer.length === size(clip)));
    sound.play('nav');
    assert.equal(notes.length, before + 2);
    assert.equal(notes.at(-1).buffer.length, size('click'));
  }
  assert.equal(samples.clips.deal, undefined);
});
