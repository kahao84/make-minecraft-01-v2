// Every sound in Skyfall Isles is synthesised here with WebAudio: no files, no network.
// The context is only created after the first click or key, as browsers require.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.46;
    master.connect(ctx.destination);
    const length = Math.floor(ctx.sampleRate * 0.7);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return true;
  }

  function setMuted(value) {
    muted = value;
    if (master) master.gain.value = muted ? 0 : 0.46;
  }

  function tone(freq, endFreq, duration, type = 'sine', gain = 0.18, delay = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (endFreq && endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.02, duration * 0.3));
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(amp).connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function noise(duration, freq, gain = 0.2, type = 'lowpass', delay = 0) {
    if (!ctx || muted || !noiseBuffer) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.35), t + duration);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(amp).connect(master);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  return {
    ensure,
    setMuted,
    isMuted: () => muted,
    mineTick(soft) {
      tone(soft ? 300 : 190, soft ? 180 : 120, 0.055, 'triangle', 0.09);
      noise(0.045, soft ? 1600 : 900, 0.05, 'bandpass');
    },
    blockBreak(soft) {
      tone(soft ? 420 : 150, soft ? 160 : 70, 0.16, 'sawtooth', 0.09);
      noise(0.2, soft ? 2200 : 1200, 0.12, 'lowpass');
    },
    place() {
      tone(520, 300, 0.07, 'triangle', 0.11);
      noise(0.05, 1400, 0.05, 'highpass');
    },
    jump() {
      tone(240, 420, 0.09, 'sine', 0.06);
    },
    step() {
      noise(0.035, 500, 0.025, 'lowpass');
    },
    flip() {
      noise(0.9, 1800, 0.22, 'bandpass');
      tone(120, 34, 0.95, 'sawtooth', 0.1);
      tone(240, 60, 0.7, 'sine', 0.07, 0.05);
    },
    warn(second) {
      tone(600 + second * 55, 600 + second * 55, 0.09, 'square', 0.055);
    },
    gem() {
      [784, 1175, 1568].forEach((f, i) => tone(f, f, 0.22, 'sine', 0.12, i * 0.07));
      tone(2093, 2093, 0.4, 'triangle', 0.05, 0.21);
    },
    hurt() {
      tone(240, 60, 0.3, 'sawtooth', 0.16);
      noise(0.25, 900, 0.14, 'lowpass');
    },
    zap() {
      tone(900, 140, 0.28, 'square', 0.1);
      noise(0.2, 3200, 0.1, 'highpass');
    },
    voidFall() {
      tone(1100, 90, 0.85, 'sine', 0.1);
      noise(0.7, 600, 0.07, 'bandpass');
    },
    win() {
      const notes = [523, 659, 784, 1047, 1319];
      notes.forEach((f, i) => tone(f, f, 0.34, 'triangle', 0.13, i * 0.13));
      tone(1047, 1047, 1.1, 'sine', 0.08, 0.66);
    },
    lose() {
      [392, 349, 294, 196].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.11, i * 0.18));
    },
    click() {
      tone(700, 480, 0.045, 'sine', 0.06);
    },
    bounce() {
      tone(180, 420, 0.12, 'sine', 0.07);
    },
    anchor(ready) {
      const base = ready ? 660 : 330;
      tone(base, base, 0.5, 'sine', 0.055);
      tone(base * 1.5, base * 1.5, 0.6, 'triangle', 0.03, 0.06);
    },
  };
}
