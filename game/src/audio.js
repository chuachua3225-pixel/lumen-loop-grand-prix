// audio.js - original sound made live with WebAudio: a two-oscillator engine
// whose pitch follows speed, a noise burst for tyre scrub, countdown beeps and
// a short finish jingle. No audio files, nothing loaded.

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.skidGain = null;
  }

  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    // Engine: a sawtooth through a low-pass, gain kept near silent at a standstill.
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 640;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(ctx.destination);
    this.engineOsc.start();
    // Skid: looped noise buffer, only heard while the tyres slide.
    const len = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const skidFilter = ctx.createBiquadFilter();
    skidFilter.type = 'bandpass';
    skidFilter.frequency.value = 900;
    this.skidGain = ctx.createGain();
    this.skidGain.gain.value = 0;
    noise.connect(skidFilter).connect(this.skidGain).connect(ctx.destination);
    noise.start();
  }

  setEngine(speedNorm, sliding) {
    if (!this.ctx || !this.engineOsc) return;
    const t = this.ctx.currentTime;
    const target = this.muted ? 0 : 0.028 + speedNorm * 0.05;
    this.engineGain.gain.setTargetAtTime(target, t, 0.08);
    this.engineOsc.frequency.setTargetAtTime(55 + speedNorm * 165, t, 0.06);
    this.skidGain.gain.setTargetAtTime(this.muted ? 0 : (sliding ? 0.05 : 0), t, 0.05);
  }

  beep(freq, seconds, when = 0, volume = 0.12) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    const at = ctx.currentTime + when;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + seconds + 0.02);
  }

  countdownBeep(final) {
    this.beep(final ? 880 : 440, final ? 0.34 : 0.14);
  }

  jingle() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => this.beep(f, 0.22, i * 0.13, 0.1));
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx && this.muted) this.setEngine(0, false);
    return this.muted;
  }
}
