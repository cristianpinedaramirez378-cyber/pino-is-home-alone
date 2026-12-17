/* =========================================================================
   MI HABITACIÓN GAMER 3D — Audio ambiental procedural (WebAudio)
   Lluvia lejana, ciudad, un pad synth suave y pasos. Sin archivos externos.
   ========================================================================= */
(function () {
  'use strict';

  function GameAudio() {
    this.ctx = null;
    this.master = null;
    this.started = false;
    this.enabled = true;
    this.available = true;
    this.timer = null;
    this.pluckTimer = null;
    this.chordIndex = 0;
    this.noiseBuffer = null;
    this.pluckBus = null;
    this.stepFlip = false;
  }

  GameAudio.prototype.start = function () {
    if (this.started) { this.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { this.available = false; return; }
    try {
      const ctx = new AC();
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = this.enabled ? 0.9 : 0;
      master.connect(ctx.destination);
      this.master = master;

      // Buffer de ruido reutilizable
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.035 * white) / 1.035;
        data[i] = last * 3.2 + white * 0.35;
      }
      this.noiseBuffer = buf;

      // Ambiente: ciudad + lluvia
      const city = ctx.createBufferSource(); city.buffer = buf; city.loop = true;
      const cityLP = ctx.createBiquadFilter(); cityLP.type = 'lowpass'; cityLP.frequency.value = 340; cityLP.Q.value = 0.4;
      const cityGain = ctx.createGain(); cityGain.gain.value = 0.10;
      city.connect(cityLP); cityLP.connect(cityGain); cityGain.connect(master); city.start();

      const rain = ctx.createBufferSource(); rain.buffer = buf; rain.loop = true; rain.playbackRate.value = 1.37;
      const rainHP = ctx.createBiquadFilter(); rainHP.type = 'highpass'; rainHP.frequency.value = 1600;
      const rainLP = ctx.createBiquadFilter(); rainLP.type = 'lowpass'; rainLP.frequency.value = 5200;
      const rainGain = ctx.createGain(); rainGain.gain.value = 0.028;
      rain.connect(rainHP); rainHP.connect(rainLP); rainLP.connect(rainGain); rainGain.connect(master); rain.start();

      // LFO muy lento para la ciudad
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
      lfo.connect(lfoGain); lfoGain.connect(cityGain.gain); lfo.start();

      // Bus del pad
      const padFilter = ctx.createBiquadFilter(); padFilter.type = 'lowpass'; padFilter.frequency.value = 780; padFilter.Q.value = 0.3;
      const padGain = ctx.createGain(); padGain.gain.value = 0.9;
      padFilter.connect(padGain); padGain.connect(master);
      this.padFilter = padFilter;

      // Delay para el arpegio
      const delay = ctx.createDelay(1.0); delay.delayTime.value = 0.42;
      const fb = ctx.createGain(); fb.gain.value = 0.34;
      const wet = ctx.createGain(); wet.gain.value = 0.35;
      delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
      this.delay = delay;

      const pluckBus = ctx.createGain(); pluckBus.gain.value = 0.55; pluckBus.connect(master);
      this.pluckBus = pluckBus;

      this.started = true;
      this.playChord();
      const self = this;
      this.timer = setInterval(function () { self.playChord(); }, 8200);
      this.pluckTimer = setInterval(function () { self.playPluck(); }, 1950);
      this.resume();
    } catch (err) {
      console.warn('Audio no disponible:', err);
      this.available = false;
    }
  };

  GameAudio.prototype.resume = function () {
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { /* ignorar */ }
    }
  };

  GameAudio.prototype.suspend = function () {
    if (this.ctx && this.ctx.state === 'running') {
      try { this.ctx.suspend(); } catch (e) { /* ignorar */ }
    }
  };

  GameAudio.prototype.setEnabled = function (on) {
    this.enabled = !!on;
    if (this.master && this.ctx) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.enabled ? 0.9 : 0, t, 0.12);
    }
  };

  GameAudio.prototype.toggle = function () {
    this.setEnabled(!this.enabled);
    return this.enabled;
  };

  GameAudio.prototype.playChord = function () {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    // Progresión lo-fi: Am9 · Fmaj7 · Cmaj9 · G6/9
    const chords = [
      [110.00, 164.81, 261.63, 329.63, 493.88],
      [87.31, 130.81, 220.00, 329.63, 392.00],
      [130.81, 196.00, 246.94, 293.66, 440.00],
      [98.00, 146.83, 246.94, 293.66, 392.00]
    ];
    const notes = chords[this.chordIndex % chords.length];
    this.chordIndex++;
    const dur = 8.2;
    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, t);
    voiceGain.gain.exponentialRampToValueAtTime(0.075, t + 2.4);
    voiceGain.gain.setValueAtTime(0.075, t + dur - 2.8);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, t + dur + 2.0);
    voiceGain.connect(this.padFilter);
    notes.forEach(function (freq, i) {
      const osc = ctx.createOscillator();
      osc.type = i < 2 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.55 : (i < 2 ? 0.36 : 0.18);
      const det = ctx.createOscillator(); det.frequency.value = 0.11 + i * 0.07;
      const detG = ctx.createGain(); detG.gain.value = 1.8;
      det.connect(detG); detG.connect(osc.detune);
      osc.connect(g); g.connect(voiceGain);
      osc.start(t); det.start(t);
      osc.stop(t + dur + 2.2); det.stop(t + dur + 2.2);
    });
    // bajo suave
    const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = notes[0] / 2;
    const sg = ctx.createGain(); sg.gain.value = 0.22; sub.connect(sg); sg.connect(voiceGain);
    sub.start(t); sub.stop(t + dur + 2.2);
  };

  GameAudio.prototype.playPluck = function () {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime + Math.random() * 0.5;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66];
    if (Math.random() < 0.22) return;
    const freq = scale[Math.floor(Math.random() * scale.length)];
    const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = freq;
    const osc2 = ctx.createOscillator(); osc2.type = 'triangle'; osc2.frequency.value = freq * 2.003;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.055, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    const g2 = ctx.createGain(); g2.gain.value = 0.25;
    osc.connect(g); osc2.connect(g2); g2.connect(g); g.connect(this.pluckBus); g.connect(this.delay);
    osc.start(t); osc2.start(t); osc.stop(t + 1.5); osc2.stop(t + 1.5);
  };

  GameAudio.prototype.step = function (running) {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.8 + Math.random() * 0.35;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = running ? 170 : 140; bp.Q.value = 0.9;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    const g = ctx.createGain();
    this.stepFlip = !this.stepFlip;
    const vol = (running ? 0.12 : 0.075) * (this.stepFlip ? 1 : 0.82);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    src.connect(bp); bp.connect(lp); lp.connect(g); g.connect(this.master);
    src.start(t, Math.random() * 1.2, 0.16);
  };

  window.GameAudio = GameAudio;
})();
