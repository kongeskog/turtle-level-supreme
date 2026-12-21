/* CHELONIA PRIMUS IX — SAMPLE-ACCURATE 128.00 BPM 5-TITAN SUB-BASS SYMPHONY ENGINE
 * Channels: SKRILLEX + DEADMAU5 + NERO + MOZART + HANS ZIMMER
 * Architecture:
 *  - Single sample-accurate Web Audio 128.00 BPM lookahead master clock (zero rAF/setTimeout drift!)
 *  - 100% Realm-Key-Locked 4-Bar Harmonic Progression (i -> VI -> III -> VII minor / I -> V -> vi -> IV major)
 *  - Exact BPM-locked FM wobble LFO subdivisions (1/4, 1/8, 1/8T triplet, 1/16)
 *  - Mastering chain: Pure Sub Bus (+7.5dB @ 64Hz) + Foldback Waveshaper + Sidechain Bus + 2.8s Hall Convolver + Limiter
 */
(function (global) {
  "use strict";

  const BPM = 128.0;
  const BEAT_SEC = 60.0 / BPM;       // 0.46875 s per quarter note
  const STEP_SEC = BEAT_SEC / 4.0;   // 0.1171875 s per 16th note (exact grid!)
  const LOOKAHEAD_SEC = 0.11;        // Schedule 110ms ahead on AudioContext hardware clock

  // Exact BPM-locked LFO wobble rates (Hz)
  const WOBBLE_1_4  = BPM / 60.0;        // 2.1333 Hz
  const WOBBLE_1_8  = (BPM / 60.0) * 2;  // 4.2667 Hz
  const WOBBLE_1_8T = (BPM / 60.0) * 3;  // 6.4000 Hz (Skrillex triplet!)
  const WOBBLE_1_16 = (BPM / 60.0) * 4;  // 8.5333 Hz

  // Musical key per realm so EVERY bass, drone, pluck, growl, and Mozart run is 100% in key!
  const REALM_KEYS = [
    { root: 73.42, major: false }, // 0: Cosmic — D Minor (Zimmer / Deadmau5 classic!)
    { root: 69.30, major: false }, // 1: Vaporwave — C# Minor
    { root: 55.00, major: false }, // 2: Tesla — A Minor
    { root: 65.41, major: false }, // 3: Abyss — C Minor
    { root: 73.42, major: true  }, // 4: Staszek PL — D Major Heroic
    { root: 65.41, major: true  }, // 5: E-Ink -> Illegal Rave C Major
    { root: 55.00, major: false }, // 6: Ophanim — A Minor Cathedral
    { root: 73.42, major: false }  // 7: Mega-Mind Pantheon — D Minor Epic
  ];

  // 4-Bar Chord Progressions (semitone offsets from tonic)
  // Minor: i -> VI -> III -> VII (Hans Zimmer "Time" / Deadmau5 "Strobe" / Nero "Promises")
  // Major: I -> V -> vi -> IV (Stadium Anthem)
  const PROG_MINOR = [
    { off: 0,  triad: [0, 3, 7, 10, 12, 14] }, // i9
    { off: -4, triad: [0, 4, 7, 11, 12, 14] }, // VImaj9
    { off: 3,  triad: [0, 4, 7, 11, 12, 14] }, // IIImaj9
    { off: -2, triad: [0, 4, 7, 10, 12, 14] }  // VII9
  ];
  const PROG_MAJOR = [
    { off: 0,  triad: [0, 4, 7, 11, 12, 14] }, // Imaj9
    { off: -5, triad: [0, 4, 7, 10, 12, 14] }, // V9
    { off: -3, triad: [0, 3, 7, 10, 12, 14] }, // vi9
    { off: -7, triad: [0, 4, 7, 11, 12, 14] }  // IVmaj9
  ];

  // Classic 16-step chord-tone arpeggio pattern (indices into current chord's triad array!)
  const MAU5_PATTERN   = [0, 1, 2, 4, 5, 4, 2, 1, 0, 2, 3, 4, 5, 4, 3, 2];
  const MOZART_PATTERN = [0, 2, 4, 5, 4, 2, 1, 2, 0, 2, 4, 5, 4, 3, 2, 1];

  const DETUNE_DIRS = [-1.25, -0.75, -0.3, 0.35, 0.8, 1.35];

  const AUDIO_STYLES = [
    { id: 0, name: "ALL 5 LEGENDS (128 BPM)", label: "♫ ALL 5 BASS" },
    { id: 1, name: "SKRILLEX + NERO FILTH",   label: "♫ SKRILLEX/NERO" },
    { id: 2, name: "DEADMAU5 128 BPM PROG",   label: "♫ DEADMAU5 PROG" },
    { id: 3, name: "ZIMMER + MOZART EPIC",    label: "♫ ZIMMER/MOZART" }
  ];

  function semi(hz, semitones) {
    return hz * Math.pow(2, semitones / 12);
  }

  function makeDistortionCurve(amount) {
    const n = 2048;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      const s = Math.tanh(x * amount);
      curve[i] = Math.max(-1, Math.min(1, s + 0.12 * Math.sin(x * Math.PI * 3.0) * Math.abs(x)));
    }
    return curve;
  }

  function makeHallImpulse(ctx, seconds, decay) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        const early = i < sr * 0.035 ? 0.5 : 1.0;
        d[i] = (Math.random() * 2 - 1) * env * early * 0.42;
      }
    }
    return buf;
  }

  class GravitySynth {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.realm = 0;
      this.style = 0;

      // Audio graph buses
      this.master = null;
      this.subBus = null;
      this.midBus = null;
      this.sidechainBus = null;
      this.reverbSend = null;
      this.reverb = null;
      this.shaper = null;
      this.limiter = null;
      this.analyser = null;
      this.fftBins = new Uint8Array(64);
      this.subEnergy = 0;
      this.noiseBuf = null;

      // Continuous drone
      this.droneFilter = null;
      this.droneGain = null;
      this.subDroneOsc = null;
      this.subDroneGain = null;
      this.voices = [];

      // Single Sample-Accurate Master Clock (128.00 BPM)
      this.seqStep = 0;         // 0..63 across 4-bar phrase
      this.nextStepTime = 0;    // Exact AudioContext timestamp of next 16th note
      this.clockActive = false;
      this.pendingBeatPulse = 0;
      this.currentBarIdx = 0;
      this.barGroove = "mau5"; // Bar-quantized groove mode ("mau5" | "filth" | "zimmer") — only flips on st === 0!

      // One-shot rate limiters
      this.lastTickMs = 0;
      this.lastBloopMs = 0;
      this.lastHapticMs = 0;
    }

    getStyleLabel() { return AUDIO_STYLES[this.style].label; }
    cycleStyle() {
      this.style = (this.style + 1) % AUDIO_STYLES.length;
      return AUDIO_STYLES[this.style];
    }

    consumeBeatPulse() {
      const p = this.pendingBeatPulse;
      this.pendingBeatPulse = 0;
      return p;
    }

    _getChordForBar(barIdx) {
      const key = REALM_KEYS[this.realm] || REALM_KEYS[0];
      const prog = key.major ? PROG_MAJOR : PROG_MINOR;
      const entry = prog[((barIdx % 4) + 4) % 4];
      const barRoot = semi(key.root, entry.off);
      // Keep bass root comfortably in sweet sub range (48 Hz .. 95 Hz)
      const bassRoot = barRoot < 48 ? barRoot * 2 : (barRoot > 95 ? barRoot * 0.5 : barRoot);
      const notes = entry.triad.map((s) => semi(bassRoot, s));
      return { bassRoot, notes, key };
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        return true;
      }
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return false;
      const ctx = new AC();

      // Master Chain: Sub Boost (+7.5dB @ 64Hz) -> Brickwall Limiter -> Analyser -> Output
      const lowShelf = ctx.createBiquadFilter();
      lowShelf.type = "lowshelf";
      lowShelf.frequency.value = 64;
      lowShelf.gain.value = 7.5;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -7.5;
      limiter.knee.value = 6.0;
      limiter.ratio.value = 12.0;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.13;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.72;

      const master = ctx.createGain();
      master.gain.value = 0.0;
      master.connect(lowShelf);
      lowShelf.connect(limiter);
      limiter.connect(analyser);
      analyser.connect(ctx.destination);

      // Sub-Bass Bus (clean seismic sine & kick low-end!)
      const subBus = ctx.createGain();
      subBus.gain.value = 0.96;
      subBus.connect(master);

      // Sidechained Synth/Pad Bus (ducks cleanly on every kick!)
      const sidechainBus = ctx.createGain();
      sidechainBus.gain.value = 1.0;
      sidechainBus.connect(master);

      // Filthy Waveshaper Growl Bus (Skrillex / Nero saturation!)
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeDistortionCurve(5.2);
      shaper.oversample = "2x";
      const midBus = ctx.createGain();
      midBus.gain.value = 0.72;
      midBus.connect(shaper);
      shaper.connect(sidechainBus);

      // 2.6s Cathedral Convolver Reverb
      const reverb = ctx.createConvolver();
      reverb.buffer = makeHallImpulse(ctx, 2.6, 2.7);
      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.30;
      reverbSend.connect(reverb);
      reverb.connect(master);

      // Reusable white noise buffer
      const nLen = Math.floor(ctx.sampleRate * 1.0);
      const noiseBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) nd[i] = Math.random() * 2 - 1;

      // Continuous 6-Voice Reese/Organ Gravity Drone + Pure Sub Sine
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.value = 320;
      droneFilter.Q.value = 2.8;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.06;
      droneFilter.connect(droneGain);
      droneGain.connect(sidechainBus);
      droneGain.connect(reverbSend);

      const initChord = this._getChordForBar(0);
      const voices = [];
      for (let i = 0; i < 6; i++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.value = initChord.notes[i];
        g.gain.value = i < 2 ? 0.14 : 0.08;
        osc.connect(g);
        g.connect(droneFilter);
        osc.start();
        voices.push({ osc, gain: g });
      }

      const subDroneOsc = ctx.createOscillator();
      const subDroneGain = ctx.createGain();
      subDroneOsc.type = "sine";
      subDroneOsc.frequency.value = initChord.bassRoot * 0.5;
      subDroneGain.gain.value = 0.0;
      subDroneOsc.connect(subDroneGain);
      subDroneGain.connect(subBus);
      subDroneOsc.start();

      this.ctx = ctx;
      this.master = master;
      this.subBus = subBus;
      this.midBus = midBus;
      this.sidechainBus = sidechainBus;
      this.reverbSend = reverbSend;
      this.reverb = reverb;
      this.shaper = shaper;
      this.limiter = limiter;
      this.analyser = analyser;
      this.fftBins = new Uint8Array(analyser.frequencyBinCount);
      this.droneFilter = droneFilter;
      this.droneGain = droneGain;
      this.subDroneOsc = subDroneOsc;
      this.subDroneGain = subDroneGain;
      this.voices = voices;
      this.noiseBuf = noiseBuf;
      return true;
    }

    setEnabled(on) {
      if (on) {
        if (!this.init()) return false;
        this.enabled = true;
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(0.74, now, 0.04);
      } else {
        this.enabled = false;
        this.clockActive = false;
        if (this.ctx && this.master) {
          const now = this.ctx.currentTime;
          this.master.gain.cancelScheduledValues(now);
          this.master.gain.setTargetAtTime(0.0, now, 0.05);
        }
      }
      return this.enabled;
    }

    setRealm(idx) {
      this.realm = Math.max(0, Math.min(REALM_KEYS.length - 1, idx | 0));
    }

    sampleSpectrum() {
      if (!this.enabled || !this.analyser) {
        this.subEnergy *= 0.85;
        return { bins: this.fftBins, sub: this.subEnergy };
      }
      this.analyser.getByteFrequencyData(this.fftBins);
      const rawSub = (this.fftBins[0] + this.fftBins[1] + this.fftBins[2] + this.fftBins[3]) / (4 * 255);
      this.subEnergy = this.subEnergy * 0.55 + rawSub * 0.45;
      return { bins: this.fftBins, sub: this.subEnergy };
    }

    // Exact sample-accurate sidechain pump locked to kick timestamp t0!
    _triggerSidechain(t0, depth, releaseSec) {
      const sc = this.sidechainBus.gain;
      sc.setValueAtTime(1.0, t0);
      sc.linearRampToValueAtTime(depth, t0 + 0.01);
      sc.exponentialRampToValueAtTime(1.0, t0 + releaseSec);
    }

    // =========================================================================
    // SAMPLE-ACCURATE INSTRUMENTS (ALL ACCEPT EXACT TIMESTAMP t0!)
    // =========================================================================

    // 1. HANS ZIMMER — SEISMIC INCEPTION BRASS BWAAAM (exact length: 1 bar = 1.875s)
    playZimmerBwaaam(intensity, t0) {
      if (!this.enabled || !this.ctx) return;
      const now = t0 !== undefined ? t0 : this.ctx.currentTime;
      const chord = this._getChordForBar(this.currentBarIdx);
      const root = chord.bassRoot;
      const boost = Math.min(1.25, 0.82 + (intensity || 1) * 0.22);
      const dur = BEAT_SEC * 3.8; // cleanly clears before next bar downbeat!

      // Pure seismic sub-sine foundation (~36–48 Hz)
      const sub = this.ctx.createOscillator();
      const subG = this.ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(root * 0.54, now);
      sub.frequency.exponentialRampToValueAtTime(root * 0.5, now + 0.11);
      subG.gain.setValueAtTime(0.001, now);
      subG.gain.linearRampToValueAtTime(0.72 * boost, now + 0.025);
      subG.gain.setValueAtTime(0.64 * boost, now + BEAT_SEC * 1.5);
      subG.gain.exponentialRampToValueAtTime(0.001, now + dur);
      sub.connect(subG);
      subG.connect(this.subBus);
      sub.start(now);
      sub.stop(now + dur + 0.04);

      const brassFilter = this.ctx.createBiquadFilter();
      brassFilter.type = "lowpass";
      brassFilter.Q.value = 2.4;
      brassFilter.frequency.setValueAtTime(170, now);
      brassFilter.frequency.exponentialRampToValueAtTime(2200, now + 0.11);
      brassFilter.frequency.exponentialRampToValueAtTime(420, now + dur * 0.85);

      const brassGain = this.ctx.createGain();
      brassGain.gain.setValueAtTime(0.001, now);
      brassGain.gain.linearRampToValueAtTime(0.36 * boost, now + 0.03);
      brassGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      brassFilter.connect(brassGain);
      brassGain.connect(this.midBus);
      brassGain.connect(this.reverbSend);

      for (const r of [0.5, 1.0, 1.005, 0.995, 1.5, 2.006]) {
        const osc = this.ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(root * r * 1.015, now);
        osc.frequency.exponentialRampToValueAtTime(root * r, now + 0.08);
        osc.connect(brassFilter);
        osc.start(now);
        osc.stop(now + dur + 0.04);
      }
    }

    // 2. SKRILLEX — BPM-LOCKED FM "YOY / YAI" VOWEL-FORMANT WOBBLE GROWL!
    playSkrillexGrowl(durationSec, wobbleHz, rootHz, t0) {
      if (!this.enabled || !this.ctx) return;
      const now = t0 !== undefined ? t0 : this.ctx.currentTime;
      const dur = durationSec || (STEP_SEC * 4);
      const root = rootHz || this._getChordForBar(this.currentBarIdx).bassRoot;

      // Pure locked sub-sine underneath so the bass hits in the chest
      const sub = this.ctx.createOscillator();
      const subG = this.ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(root * 0.5, now);
      subG.gain.setValueAtTime(0.001, now);
      subG.gain.linearRampToValueAtTime(0.62, now + 0.015);
      subG.gain.setValueAtTime(0.56, now + dur * 0.78);
      subG.gain.exponentialRampToValueAtTime(0.001, now + dur);
      sub.connect(subG);
      subG.connect(this.subBus);
      sub.start(now);
      sub.stop(now + dur + 0.03);

      // 2-Op FM Growl synced to exact BPM wobble subdivision!
      const carrier = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      carrier.type = "sawtooth";
      mod.type = "sine";
      carrier.frequency.setValueAtTime(root, now);
      mod.frequency.setValueAtTime(root * 3.0, now);

      const lfo = this.ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(wobbleHz || WOBBLE_1_8T, now);

      const lfoToFm = this.ctx.createGain();
      lfoToFm.gain.value = 310;
      modGain.gain.setValueAtTime(380, now);
      lfo.connect(lfoToFm);
      lfoToFm.connect(modGain.gain);
      mod.connect(modGain);
      modGain.connect(carrier.frequency);

      const f1 = this.ctx.createBiquadFilter();
      f1.type = "bandpass";
      f1.frequency.setValueAtTime(520, now);
      f1.Q.value = 3.5;

      const f2 = this.ctx.createBiquadFilter();
      f2.type = "peaking";
      f2.frequency.setValueAtTime(1400, now);
      f2.Q.value = 4.0;
      f2.gain.value = 11;

      const lfoF1 = this.ctx.createGain(); lfoF1.gain.value = 340;
      const lfoF2 = this.ctx.createGain(); lfoF2.gain.value = 780;
      lfo.connect(lfoF1); lfoF1.connect(f1.frequency);
      lfo.connect(lfoF2); lfoF2.connect(f2.frequency);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.56, now + 0.014);
      env.gain.setValueAtTime(0.50, now + dur * 0.8);
      env.gain.exponentialRampToValueAtTime(0.001, now + dur);

      carrier.connect(f1);
      f1.connect(f2);
      f2.connect(env);
      env.connect(this.midBus);

      carrier.start(now); mod.start(now); lfo.start(now);
      carrier.stop(now + dur + 0.03);
      mod.stop(now + dur + 0.03);
      lfo.stop(now + dur + 0.03);
    }

    playSkrillexLaser(t0) {
      if (!this.enabled || !this.ctx) return;
      const now = t0 !== undefined ? t0 : this.ctx.currentTime;
      const chord = this._getChordForBar(this.currentBarIdx);
      const startF = chord.notes[4] * 4;
      const endF = chord.notes[0] * 2;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(endF, now + STEP_SEC * 1.6);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + STEP_SEC * 1.8);
      osc.connect(g);
      g.connect(this.midBus);
      g.connect(this.reverbSend);
      osc.start(now);
      osc.stop(now + STEP_SEC * 1.9);
    }

    // 3. NERO — IN-KEY CINEMATIC DETUNED REESE BASS + HALF-TIME DUBSTEP SNARE
    playNeroReese(durationSec, noteHz, t0) {
      if (!this.enabled || !this.ctx) return;
      const now = t0 !== undefined ? t0 : this.ctx.currentTime;
      const dur = durationSec || (STEP_SEC * 4);
      const f = noteHz || this._getChordForBar(this.currentBarIdx).bassRoot;

      const sub = this.ctx.createOscillator();
      const subG = this.ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(f * 0.5, now);
      subG.gain.setValueAtTime(0.001, now);
      subG.gain.linearRampToValueAtTime(0.58, now + 0.025);
      subG.gain.exponentialRampToValueAtTime(0.001, now + dur);
      sub.connect(subG);
      subG.connect(this.subBus);
      sub.start(now);
      sub.stop(now + dur + 0.03);

      const filt = this.ctx.createBiquadFilter();
      filt.type = "lowpass";
      filt.Q.value = 4.6;
      filt.frequency.setValueAtTime(220, now);
      filt.frequency.exponentialRampToValueAtTime(1650, now + dur * 0.45);
      filt.frequency.exponentialRampToValueAtTime(260, now + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.36, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      filt.connect(g);
      g.connect(this.midBus);
      g.connect(this.reverbSend);

      for (const cents of [-28, -12, 0, 13, 30]) {
        const osc = this.ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f, now);
        osc.detune.setValueAtTime(cents, now);
        osc.connect(filt);
        osc.start(now);
        osc.stop(now + dur + 0.03);
      }
    }

    playDubstepSnare(t0) {
      if (!this.enabled || !this.ctx || !this.noiseBuf) return;
      const now = t0 !== undefined ? t0 : this.ctx.currentTime;
      const body = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      body.type = "triangle";
      body.frequency.setValueAtTime(235, now);
      body.frequency.exponentialRampToValueAtTime(118, now + 0.095);
      bg.gain.setValueAtTime(0.54, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      body.connect(bg);
      bg.connect(this.master);
      body.start(now);
      body.stop(now + 0.15);

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 1150;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.45, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      src.connect(hp);
      hp.connect(ng);
      ng.connect(this.master);
      ng.connect(this.reverbSend);
      src.start(now);
      src.stop(now + 0.26);
    }

    // 4. DEADMAU5 — PUNCHY SIDECHAINED KICK, CRISP 909 HI-HAT, & STROBE PLUCK!
    playMau5Kick(heavy, t0) {
      if (!this.enabled || !this.ctx) return;
      const now = t0 !== undefined ? t0 : this.ctx.currentTime;
      this._triggerSidechain(now, heavy ? 0.22 : 0.36, BEAT_SEC * 0.55);

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(heavy ? 180 : 155, now);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 38 : 45, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.24);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(heavy ? 0.94 : 0.80, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.30 : 0.22));
      osc.connect(g);
      g.connect(this.subBus);
      osc.start(now);
      osc.stop(now + 0.32);

      const click = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      click.type = "triangle";
      click.frequency.setValueAtTime(1600, now);
      click.frequency.exponentialRampToValueAtTime(180, now + 0.016);
      cg.gain.setValueAtTime(0.28, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
      click.connect(cg);
      cg.connect(this.master);
      click.start(now);
      click.stop(now + 0.022);
    }

    playHiHat(open, t0) {
      if (!this.enabled || !this.ctx || !this.noiseBuf) return;
      const now = t0 !== undefined ? t0 : this.ctx.currentTime;
      const dur = open ? 0.12 : 0.042;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 6800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(open ? 0.14 : 0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + dur + 0.01);
    }

    playMau5Pluck(freq, t0) {
      if (!this.enabled || !this.ctx) return;
      const now = t0 !== undefined ? t0 : this.ctx.currentTime;
      const filt = this.ctx.createBiquadFilter();
      filt.type = "lowpass";
      filt.Q.value = 2.0;
      filt.frequency.setValueAtTime(3200, now);
      filt.frequency.exponentialRampToValueAtTime(280, now + 0.10);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      filt.connect(g);
      g.connect(this.sidechainBus);
      g.connect(this.reverbSend);

      for (const det of [-8, 8]) {
        const osc = this.ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(det, now);
        osc.connect(filt);
        osc.start(now);
        osc.stop(now + 0.24);
      }
    }

    // 5. MOZART — IN-KEY 18TH-CENTURY HARPSICHORD COUNTERPOINT!
    playMozartNote(freq, t0) {
      if (!this.enabled || !this.ctx) return;
      const now = t0 !== undefined ? t0 : this.ctx.currentTime;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 380;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.15, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = "sawtooth";
      osc2.type = "square";
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2.0, now);

      const g2 = this.ctx.createGain();
      g2.gain.value = 0.24;

      osc1.connect(hp);
      osc2.connect(g2);
      g2.connect(hp);
      hp.connect(g);
      g.connect(this.sidechainBus);
      g.connect(this.reverbSend);

      osc1.start(now); osc2.start(now);
      osc1.stop(now + 0.21); osc2.stop(now + 0.21);
    }

    // =========================================================================
    // SINGLE SAMPLE-ACCURATE 128.00 BPM STEP DISPATCHER (ZERO DRIFT, ZERO CLASH!)
    // =========================================================================
    _scheduleStep(stepIndex, t0, stage) {
      const bar = Math.floor((stepIndex % 64) / 16); // 0..3 across 4-bar phrase
      const st = stepIndex % 16;                     // 0..15 within bar
      this.currentBarIdx = bar;
      const chord = this._getChordForBar(bar);

      // STAGE 1-2 APPROACH (< 3°): Mozart Classical 16th-Note Counterpoint Build-Up (NO drums!)
      if (stage === 1 || stage === 2) {
        if (this.style === 0 || this.style === 3) {
          if (stage === 2 || st % 2 === 0) {
            const note = chord.notes[MOZART_PATTERN[st]] * 4;
            this.playMozartNote(note, t0);
          }
        } else if (this.style === 2 && st % 2 === 0) {
          this.playMau5Pluck(chord.notes[MAU5_PATTERN[st]] * 4, t0);
        }
        return;
      }

      if (stage < 3) return;

      // STAGE 3-5 LOCKED AT 0.00° — ABLETON-QUANTIZED BAR-BOUNDARY GROOVE SWITCHING!
      if (st === 0) {
        if (this.style === 1) this.barGroove = "filth";
        else if (this.style === 2) this.barGroove = "mau5";
        else if (this.style === 3) this.barGroove = "zimmer";
        else this.barGroove = stage >= 4 ? "filth" : "mau5";
      }
      const isMau5Mode = this.barGroove === "mau5";
      const isFilthMode = this.barGroove === "filth";
      const isZimmerMode = this.barGroove === "zimmer";

      // 1. DEADMAU5 128 BPM PROGRESSIVE HOUSE (Stage 3 in All-5, or Style 2)
      if (isMau5Mode) {
        if (bar === 0 && st === 0) this.playZimmerBwaaam(1.0, t0);
        if (st % 4 === 0) {
          this.playMau5Kick(st === 0, t0);
          this.pendingBeatPulse = Math.max(this.pendingBeatPulse, st === 0 ? 1.0 : 0.72);
        }
        if (st % 4 === 2) this.playHiHat(st === 10 || st === 14, t0);
        if (st === 4 || st === 12) this.playHiHat(false, t0);
        // Classic hypnotic Strobe 16th-note pluck following the exact 4-bar chord progression!
        const pluckFreq = chord.notes[MAU5_PATTERN[st]] * 4;
        this.playMau5Pluck(pluckFreq, t0);
        if (st === 0) this.playNeroReese(STEP_SEC * 8, chord.bassRoot, t0);
        return;
      }

      // 2. SKRILLEX + NERO HALF-TIME DUBSTEP DROP (Stage 4-5 in All-5, or Style 1)
      if (isFilthMode) {
        // Bar 0 Beat 1: Seismic Hans Zimmer BWAAAM!
        if (bar === 0 && st === 0) this.playZimmerBwaaam(1.15, t0);

        // Tight Half-Time Dubstep Drum Pocket (128 BPM = 64 BPM half-time headbang!)
        if (st === 0 || st === 10) {
          this.playMau5Kick(true, t0);
          this.pendingBeatPulse = Math.max(this.pendingBeatPulse, 1.0);
        }
        if (st === 8) {
          this.playDubstepSnare(t0);
          this.pendingBeatPulse = Math.max(this.pendingBeatPulse, 0.9);
        }
        if (st % 2 === 0 && st !== 8) {
          this.playHiHat(st === 6 || st === 14, t0);
        }

        // Exact BPM-Synced Skrillex FM YOY Wobble & Nero Reese Call-and-Response!
        if (st === 0) {
          this.playSkrillexGrowl(STEP_SEC * 3.8, WOBBLE_1_8, chord.bassRoot, t0);
        } else if (st === 4) {
          // Triplet 1/8T wobble on the fifth/third of the current bar's chord!
          const note4 = bar % 2 === 0 ? chord.notes[2] : chord.notes[1];
          this.playSkrillexGrowl(STEP_SEC * 3.8, WOBBLE_1_8T, note4, t0);
        } else if (st === 8) {
          // Nero Reese bass blooms right off the Beat-3 snare!
          this.playNeroReese(STEP_SEC * 3.8, chord.bassRoot, t0);
        } else if (st === 12) {
          // Rapid 1/16 Skrillex wobble turnaround!
          this.playSkrillexGrowl(STEP_SEC * 1.9, WOBBLE_1_16, chord.notes[3], t0);
        } else if (st === 14) {
          this.playSkrillexLaser(t0);
        }

        // Stage 5 layers shimmering in-key Mozart 8th-note harpsichord counterpoint right on top!
        if (stage === 5 && st % 2 === 0) {
          this.playMozartNote(chord.notes[MOZART_PATTERN[st]] * 4, t0);
        }
        return;
      }

      // 3. HANS ZIMMER + MOZART SYMPHONIC MODE (Style 3)
      if (isZimmerMode) {
        if (st === 0) {
          this.playMau5Kick(true, t0);
          this.playZimmerBwaaam(1.05, t0);
          this.pendingBeatPulse = 1.0;
        }
        if (st === 8) {
          this.playMau5Kick(false, t0);
          this.playNeroReese(STEP_SEC * 7.5, chord.bassRoot, t0);
          this.pendingBeatPulse = 0.75;
        }
        // Full rapid Mozart 16th-note classical harpsichord arpeggio locked to chord!
        this.playMozartNote(chord.notes[MOZART_PATTERN[st]] * 4, t0);
      }
    }

    // Resets the master 128 BPM grid cleanly onto Beat 1 of Bar 1 (used on 0.00° Lock & Bass Drop!)
    _alignClockToDownbeat() {
      if (!this.ctx) return;
      this.seqStep = 0;
      this.currentBarIdx = 0;
      this.nextStepTime = this.ctx.currentTime + 0.02;
      this.clockActive = true;
    }

    // =========================================================================
    // FRAME UPDATE: CONTINUOUS DRONE + LOOKAHEAD 128 BPM MASTER CLOCK
    // =========================================================================
    updateDrone(tiltDeg, lockStrength, ascendStrength, overdrive, stage) {
      if (!this.enabled || !this.ctx || !this.voices.length) return;
      const now = this.ctx.currentTime;
      const isQuietEink = this.realm === 5 && lockStrength < 0.05;

      // Active chord follows the 4-bar progression when locked, or tonic when tilted!
      const bar = stage >= 3 ? this.currentBarIdx : 0;
      const chord = this._getChordForBar(bar);

      const prox = Math.max(0, 1 - Math.min(tiltDeg, 22) / 22);
      const spread = Math.pow(1 - prox, 1.8) * 0.22;

      const droneVol = isQuietEink
        ? 0.004
        : (0.04 + prox * 0.12 + lockStrength * 0.11 + ascendStrength * 0.07) * Math.min(1.4, 0.8 + overdrive * 0.08);
      const subVol = isQuietEink
        ? 0.0
        : (0.05 + prox * 0.22 + lockStrength * 0.24);
      const cutoff = isQuietEink
        ? 240
        : 220 + Math.pow(prox, 2.0) * 1600 + lockStrength * 2200;

      this.droneGain.gain.setTargetAtTime(Math.min(0.38, droneVol), now, 0.06);
      this.subDroneGain.gain.setTargetAtTime(Math.min(0.55, subVol), now, 0.05);
      this.droneFilter.frequency.setTargetAtTime(Math.min(5800, cutoff), now, 0.06);
      this.subDroneOsc.frequency.setTargetAtTime(chord.bassRoot * 0.5, now, 0.05);

      for (let i = 0; i < this.voices.length; i++) {
        this.voices[i].osc.frequency.setTargetAtTime(chord.notes[i] * (1 + DETUNE_DIRS[i] * spread), now, 0.05);
      }

      if (isQuietEink || stage < 1) {
        this.clockActive = false;
        return;
      }

      // Start or recover sample-accurate lookahead master clock cleanly!
      if (!this.clockActive || this.nextStepTime < now - 0.15) {
        this.nextStepTime = now + 0.025;
        this.clockActive = true;
      }

      // Schedule every exact 16th note inside the 110ms hardware lookahead window!
      while (this.nextStepTime < now + LOOKAHEAD_SEC) {
        this._scheduleStep(this.seqStep, this.nextStepTime, stage);
        this.seqStep = (this.seqStep + 1) % 64;
        this.nextStepTime += STEP_SEC;
      }
    }

    // =========================================================================
    // EVENT TRIGGERS (QUANTIZED TO MASTER CLOCK — ZERO COLLIDING BEATS!)
    // =========================================================================
    playLockFanfare() {
      this.haptic("lock");
      if (!this.enabled || !this.ctx) return;
      // Snaps cleanly onto Bar 0 Beat 1 so Zimmer BWAAAM + Kick + Arp start in exact unison!
      this._alignClockToDownbeat();
    }

    playTranscendChord() {
      this.haptic("ascend");
      // No unquantized mid-bar blast — let the locked 128 BPM grid seamlessly switch into Skrillex/Nero filth!
    }

    playBohemianEncore() {
      this.haptic("ascend");
      // Quantized cleanly — triggers a bright in-key orchestral shimmer without clashing with the 128 BPM groove!
      if (!this.enabled || !this.ctx) return;
      const now = this.nextStepTime > this.ctx.currentTime ? this.nextStepTime : this.ctx.currentTime + 0.02;
      const chord = this._getChordForBar(this.currentBarIdx);
      chord.notes.slice(0, 4).forEach((f) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f * 4, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.085, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0008, now + BEAT_SEC * 2);
        osc.connect(g);
        g.connect(this.reverbSend);
        g.connect(this.sidechainBus);
        osc.start(now);
        osc.stop(now + BEAT_SEC * 2 + 0.05);
      });
    }

    // Instant manual Nuclear Bass Drop (for ▼ BASS DROP button or ★ ONE MORE THING!)
    // Quantizes cleanly to a fresh Bar 0 Beat 1 in Filth mode so Step 1..15 stay 100% locked!
    playNuclearBassDrop() {
      this.haptic("ascend");
      if (!this.enabled) this.setEnabled(true);
      if (!this.ctx) return;
      const t0 = this.ctx.currentTime + 0.02;
      this.currentBarIdx = 0;
      this.barGroove = this.style === 2 ? "mau5" : (this.style === 3 ? "zimmer" : "filth");
      const chord = this._getChordForBar(0);
      this.playMau5Kick(true, t0);
      this.playZimmerBwaaam(1.25, t0);
      this.playSkrillexGrowl(STEP_SEC * 3.8, WOBBLE_1_8T, chord.bassRoot, t0);
      this.seqStep = 1;
      this.nextStepTime = t0 + STEP_SEC;
      this.clockActive = true;
      this.pendingBeatPulse = 1.0;
    }

    playTick(fine) {
      this.haptic(fine ? "fine" : "tick");
      if (!this.enabled || !this.ctx) return;
      const tMs = performance.now();
      if (tMs - this.lastTickMs < 40) return;
      this.lastTickMs = tMs;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = this.realm === 5 ? "square" : "triangle";
      osc.frequency.setValueAtTime(fine ? 1760 : 920, now);
      osc.frequency.exponentialRampToValueAtTime(fine ? 880 : 320, now + 0.024);
      g.gain.setValueAtTime(fine ? 0.13 : 0.08, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.032);
    }

    playBloop(intensity) {
      if (!this.enabled || !this.ctx) return;
      const tMs = performance.now();
      if (tMs - this.lastBloopMs < 130) return;
      this.lastBloopMs = tMs;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const f0 = 220 + Math.min(340, intensity * 220);
      osc.type = "sine";
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.85, now + 0.075);
      g.gain.setValueAtTime(Math.min(0.18, 0.04 + intensity * 0.08), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.09);
    }

    playFireworkPop() {
      if (!this.enabled || !this.ctx || !this.noiseBuf) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1200 + Math.random() * 1400;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      g.connect(this.reverbSend);
      src.start(now);
      src.stop(now + 0.16);
    }

    playSabotage() {
      this.haptic("sabotage");
      if (!this.enabled || !this.ctx) return;
      this.playSkrillexLaser();
    }

    haptic(kind) {
      const now = performance.now();
      if (kind === "tick" && now - this.lastHapticMs < 45) return;
      this.lastHapticMs = now;
      try {
        if (global.AndroidLevelBridge && typeof global.AndroidLevelBridge.haptic === "function") {
          global.AndroidLevelBridge.haptic(kind);
          return;
        }
        if (navigator.vibrate) {
          if (kind === "tick") navigator.vibrate(8);
          else if (kind === "fine") navigator.vibrate(14);
          else if (kind === "lock") navigator.vibrate([50, 22, 110, 22, 70]);
          else if (kind === "ascend") navigator.vibrate([70, 28, 85, 28, 160]);
          else if (kind === "sabotage") navigator.vibrate([30, 20, 30]);
        }
      } catch (_) {}
    }
  }

  global.TurtleGravitySynth = GravitySynth;
})(window);
