// sound-engine.js — every sound synthesised with WebAudio: engine hum, drift screech,
// boost whoosh, pickup chime, spin wobble, countdown beeps and the finish fanfare. No files.

export function createSoundEngine() {
  let ctx = null, master = null, engineOsc = null, engineGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 70;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 620;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc.connect(filter).connect(engineGain).connect(master);
      engineOsc.start();
      return true;
    } catch { return false; }
  }

  function tone(freq, dur, type = 'sine', vol = 0.25, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, delay = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(master); src.start(t);
  }

  return {
    unlock: ensure,
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; },
    get muted() { return muted; },
    engine(speed01, drifting) {
      if (!ctx || !engineOsc) return;
      engineOsc.frequency.value = 65 + speed01 * 165 + (drifting ? 22 : 0);
      engineGain.gain.value = 0.028 + speed01 * 0.05;
    },
    engineOff() { if (engineGain) engineGain.gain.value = 0; },
    driftScreech() { noise(0.16, 0.05, 2400); },
    boost() { noise(0.55, 0.22, 900); tone(220, 0.5, 'sawtooth', 0.08, 660); },
    pickup() { tone(880, 0.12, 'sine', 0.22); tone(1320, 0.18, 'sine', 0.2, null, 0.09); },
    itemUse() { tone(520, 0.16, 'square', 0.12, 780); },
    spin() { tone(700, 0.7, 'triangle', 0.25, 140); noise(0.4, 0.1, 500); },
    bell() { tone(1568, 0.8, 'sine', 0.22); tone(2093, 0.7, 'sine', 0.14, null, 0.05); },
    star() { [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, null, i * 0.09)); },
    countdown(final) { tone(final ? 1046 : 523, final ? 0.55 : 0.22, 'square', 0.2); },
    lap() { tone(784, 0.15, 'triangle', 0.2); tone(1046, 0.25, 'triangle', 0.2, null, 0.12); },
    fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.24, null, i * 0.16)); },
  };
}
