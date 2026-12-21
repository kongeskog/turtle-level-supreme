/* CHELONIA PRIMUS IX — THE 5-TITAN SUB-BASS SYMPHONY ENGINE
 * Channels: SKRILLEX (FM YOY Wobble Growls & Laser Fills) + DEADMAU5 (128 BPM Plucks & Sidechained Kick)
 *         + NERO (Detuned Reese Bass & Cinematic Half-Time Snare) + MOZART (Harpsichord Counterpoint Runs)
 *         + HANS ZIMMER (Seismic Inception Brass BWAAAM & Sub Pipe Organ)
 * Features a full real-time Web Audio mastering chain:
 *   Sub-Bass Bus (+7dB @ 62Hz) + Foldback Waveshaper Growl Bus + 3.2s Procedural Cathedral Convolver
 *   + Brickwall DynamicsCompressor + Live FFT AnalyserNode for 360° Canvas Bass Reactivity!
 */
(function (global) {
  "use strict";

  // Target harmonic chords (Hz) per realm (low, rich, sub-friendly voicings!)
  const REALM_CHORDS = [
    [73.42, 110.00, 146.83, 174.61, 220.00, 293.66], // 0: Cosmic D Minor 9 (Zimmer/Deadmau5!)
    [69.30, 103.83, 138.59, 164.81, 207.65, 277.18], // 1: Vaporwave C#m9
    [55.00, 82.41,  110.00, 164.81, 220.00, 329.63], // 2: Tesla A Power Sub
    [65.41, 98.00,  130.81, 155.56, 196.00, 261.63], // 3: Abyssal C Minor 9
    [73.42, 110.00, 146.83, 185.00, 220.00, 293.66], // 4: Staszek Imperial D Major
    [65.41, 98.00,  130.81, 164.81, 196.00, 261.63], // 5: E-Ink -> Illegal Rave C Major
    [55.00, 82.41,  110.00, 130.81, 164.81, 246.94], // 6: Ophanim A Minor 9
    [73.42, 110.00, 146.83, 174.61, 220.00, 293.66]  // 7: Mega-Mind Pantheon D Minor Epic
  ];

  // Mozartian D-Minor / Harmonic Minor classical arpeggio notes (Hz)
  const MOZART_RUN = [
    293.66, 349.23, 440.00, 587.33, 523.25, 440.00, 349.23, 329.63,
    293.66, 349.23, 440.00, 659.25, 587.33, 554.37, 587.33, 880.00
  ];

  // Deadmau5 "Strobe"-style hypnotic progressive pluck arpeggio (D minor 9)
  const MAU5_ARP = [
    293.66, 349.23, 440.00, 523.25, 659.25, 523.25, 440.00, 349.23,
    261.63, 329.63, 392.00, 493.88, 587.33, 493.88, 392.00, 329.63
  ];

  const DETUNE_DIRS = [-1.4, -0.85, -0.35, 0.42, 0.95, 1.55];

  const AUDIO_STYLES = [
    { id: 0, name: "ALL 5 LEGENDS", label: "♫ ALL 5 BASS" },
    { id: 1, name: "SKRILLEX + NERO FILTH", label: "♫ SKRILLEX/NERO" },
    { id: 2, name: "DEADMAU5 128 BPM", label: "♫ DEADMAU5 PROG" },
    { id: 3, name: "ZIMMER + MOZART EPIC", label: "♫ ZIMMER/MOZART" }
  ];

  function makeDistortionCurve(amount) {
    const n = 2048;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      // Asymmetric warm analog-meets-digital foldback filth
      const s = Math.tanh(x * amount);
      curve[i] = Math.max(-1, Math.min(1, s + 0.14 * Math.sin(x * Math.PI * 3.0) * Math.abs(x)));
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
        // Smooth early reflections + lush hall tail
        const early = i < sr * 0.04 ? 0.55 : 1.0;
        d[i] = (Math.random() * 2 - 1) * env * early * 0.45;
      }
    }
    return buf;
  }

  class GravitySynth {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.realm = 0;
      this.style = 0; // 0=All5, 1=Skrillex/Nero, 2=Deadmau5, 3=Zimmer/Mozart

      // Buses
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

      // Continuous THX / Nero Reese Gravity Drone
      this.droneFilter = null;
      this.droneGain = null;
      this.subDroneOsc = null;
      this.subDroneGain = null;
      this.voices = [];

      // Sequencer timers
      this.lastTickMs = 0;
      this.lastBloopMs = 0;
      this.lastHapticMs = 0;
      this.seqStep = 0;
      this.mozartStep = 0;
      this.nextSeqTime = 0;
      this.nextMozartTime = 0;
      this.noiseBuf = null;
    }

    getStyleLabel() {
      return AUDIO_STYLES[this.style].label;
    }

    cycleStyle() {
      this.style = (this.style + 1) % AUDIO_STYLES.length;
      return AUDIO_STYLES[this.style];
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        return true;
      }
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return false;
      const ctx = new AC();

      // 1. Brickwall Master Limiter + Low-Shelf Sub-Bass Shelf (+7.5 dB @ 62 Hz!)
      const lowShelf = ctx.createBiquadFilter();
      lowShelf.type = "lowshelf";
      lowShelf.frequency.value = 64;
      lowShelf.gain.value = 7.5;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -8.0;
      limiter.knee.value = 6.0;
      limiter.ratio.value = 12.0;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.14;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128; // 64 crisp spectrum bins
      analyser.smoothingTimeConstant = 0.72;

      const master = ctx.createGain();
      master.gain.value = 0.0;

      // Signal flow: [subBus, sidechainBus, reverb] -> master -> lowShelf -> limiter -> analyser -> speakers!
      master.connect(lowShelf);
      lowShelf.connect(limiter);
      limiter.connect(analyser);
      analyser.connect(ctx.destination);

      // 2. Pure Sub-Bass Bus (clean seismic 28-110 Hz!)
      const subBus = ctx.createGain();
      subBus.gain.value = 0.95;
      subBus.connect(master);

      // 3. Sidechained Synth / Mid Bus (ducks dynamically on every Deadmau5 / Skrillex kick!)
      const sidechainBus = ctx.createGain();
      sidechainBus.gain.value = 1.0;
      sidechainBus.connect(master);

      // 4. Filthy Waveshaper Growl Bus (Skrillex / Nero saturation!)
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeDistortionCurve(5.5);
      shaper.oversample = "2x";
      const midBus = ctx.createGain();
      midBus.gain.value = 0.75;
      midBus.connect(shaper);
      shaper.connect(sidechainBus);

      // 5. 3.2-Second Cathedral Reverb (Hans Zimmer / Mozart / Deadmau5 space!)
      const reverb = ctx.createConvolver();
      reverb.buffer = makeHallImpulse(ctx, 2.8, 2.6);
      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.34;
      reverbSend.connect(reverb);
      reverb.connect(master);

      // 6. Reusable white noise buffer for snares, hi-hats, fireworks & sweeps
      const nLen = Math.floor(ctx.sampleRate * 1.0);
      const noiseBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) nd[i] = Math.random() * 2 - 1;

      // 7. Continuous 6-Voice Nero Reese + Zimmer Organ Gravity Drone + Pure Sub Sine!
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.value = 340;
      droneFilter.Q.value = 3.2;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.08;
      droneFilter.connect(droneGain);
      droneGain.connect(sidechainBus);
      droneGain.connect(reverbSend);

      const voices = [];
      for (let i = 0; i < 6; i++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.value = REALM_CHORDS[0][i];
        g.gain.value = i < 2 ? 0.16 : 0.09;
        osc.connect(g);
        g.connect(droneFilter);
        osc.start();
        voices.push({ osc, gain: g });
      }

      // Dedicated Pure Sub-Bass Foundation Sine (36.7 Hz D1!)
      const subDroneOsc = ctx.createOscillator();
      const subDroneGain = ctx.createGain();
      subDroneOsc.type = "sine";
      subDroneOsc.frequency.value = 36.71;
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
        this.master.gain.setTargetAtTime(0.72, now, 0.05);
      } else {
        this.enabled = false;
        if (this.ctx && this.master) {
          const now = this.ctx.currentTime;
          this.master.gain.cancelScheduledValues(now);
          this.master.gain.setTargetAtTime(0.0, now, 0.05);
        }
      }
      return this.enabled;
    }

    setRealm(idx) {
      this.realm = Math.max(0, Math.min(REALM_CHORDS.length - 1, idx | 0));
      if (this.enabled && this.voices.length) {
        const root = REALM_CHORDS[this.realm][0];
        this.subDroneOsc.frequency.setTargetAtTime(root * 0.5, this.ctx.currentTime, 0.08);
      }
    }

    // Live FFT spectrum & sub-bass energy (20-110 Hz) for 360° Canvas Audio Visualizer!
    sampleSpectrum() {
      if (!this.enabled || !this.analyser) {
        this.subEnergy *= 0.85;
        return { bins: this.fftBins, sub: this.subEnergy };
      }
      this.analyser.getByteFrequencyData(this.fftBins);
      // Average first 4 low bins (~0 - 170 Hz) for chest-thumping sub pump!
      const rawSub = (this.fftBins[0] + this.fftBins[1] + this.fftBins[2] + this.fftBins[3]) / (4 * 255);
      this.subEnergy = this.subEnergy * 0.55 + rawSub * 0.45;
      return { bins: this.fftBins, sub: this.subEnergy };
    }

    // Real sidechain compression ducking on every kick (Deadmau5 / Skrillex pump!)
    _triggerSidechain(t0, depth, releaseSec) {
      const sc = this.sidechainBus.gain;
      sc.cancelScheduledValues(t0);
      sc.setValueAtTime(1.0, t0);
      sc.linearRampToValueAtTime(depth, t0 + 0.012);
      sc.exponentialRampToValueAtTime(1.0, t0 + releaseSec);
    }

    // =========================================================================
    // 1. HANS ZIMMER — SEISMIC INCEPTION / INTERSTELLAR "BWAAAM" BRASS DROP!
    // =========================================================================
    playZimmerBwaaam(intensity) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const root = (REALM_CHORDS[this.realm] || REALM_CHORDS[0])[0]; // e.g. 73.42 Hz D2
      const gainBoost = Math.min(1.3, 0.85 + (intensity || 1) * 0.25);

      // Massive pure 36.7 Hz Sub-Sine Foundation (shakes walls!)
      const sub = this.ctx.createOscillator();
      const subG = this.ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(root * 0.55, now);
      sub.frequency.exponentialRampToValueAtTime(root * 0.5, now + 0.14);
      subG.gain.setValueAtTime(0.001, now);
      subG.gain.linearRampToValueAtTime(0.78 * gainBoost, now + 0.035);
      subG.gain.setValueAtTime(0.72 * gainBoost, now + 0.9);
      subG.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
      sub.connect(subG);
      subG.connect(this.subBus);
      sub.start(now);
      sub.stop(now + 2.45);

      // 6 Massively Detuned Horn / Trombone Sawtooth Stack through Sweeping Resonant Lowpass!
      const brassFilter = this.ctx.createBiquadFilter();
      brassFilter.type = "lowpass";
      brassFilter.Q.value = 2.6;
      brassFilter.frequency.setValueAtTime(160, now);
      brassFilter.frequency.exponentialRampToValueAtTime(2400, now + 0.12);
      brassFilter.frequency.exponentialRampToValueAtTime(480, now + 1.9);

      const brassGain = this.ctx.createGain();
      brassGain.gain.setValueAtTime(0.001, now);
      brassGain.gain.linearRampToValueAtTime(0.42 * gainBoost, now + 0.04);
      brassGain.gain.exponentialRampToValueAtTime(0.001, now + 2.35);

      brassFilter.connect(brassGain);
      brassGain.connect(this.midBus);
      brassGain.connect(this.reverbSend);

      const ratios = [0.5, 1.0, 1.006, 0.994, 1.5, 2.008];
      for (const r of ratios) {
        const osc = this.ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(root * r * 1.02, now);
        osc.frequency.exponentialRampToValueAtTime(root * r, now + 0.09);
        osc.connect(brassFilter);
        osc.start(now);
        osc.stop(now + 2.4);
      }
    }

    // =========================================================================
    // 2. SKRILLEX — FILTHY FM "YOY / YAI" VOWEL-FORMANT WOBBLE GROWL BASS!
    // =========================================================================
    playSkrillexGrowl(durationSec, wobbleHz, pitchMult) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const dur = durationSec || 0.72;
      const root = (REALM_CHORDS[this.realm] || REALM_CHORDS[0])[0] * (pitchMult || 1.0); // ~73 Hz

      // Dedicated Seismic Sub Sine underneath the growl so bass NEVER thins out!
      const sub = this.ctx.createOscillator();
      const subG = this.ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(root * 0.5, now);
      subG.gain.setValueAtTime(0.001, now);
      subG.gain.linearRampToValueAtTime(0.68, now + 0.02);
      subG.gain.exponentialRampToValueAtTime(0.001, now + dur);
      sub.connect(subG);
      subG.connect(this.subBus);
      sub.start(now);
      sub.stop(now + dur + 0.04);

      // 2-Operator FM Growl Carrier + Modulator (the iconic 2011 FM8 Scary Monsters growl!)
      const carrier = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      carrier.type = "sawtooth";
      mod.type = "sine";
      carrier.frequency.setValueAtTime(root, now);
      mod.frequency.setValueAtTime(root * 3.0, now);

      // LFO modulates BOTH FM depth AND dual vowel formant filters ("YOY-YOY-YOY!")
      const lfo = this.ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(wobbleHz || 6.4, now);

      const lfoToFm = this.ctx.createGain();
      lfoToFm.gain.value = 340;
      modGain.gain.setValueAtTime(420, now);
      lfo.connect(lfoToFm);
      lfoToFm.connect(modGain.gain);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);

      // Dual Vocal Formant Bandpass Filter (F1 420Hz + F2 1350Hz morphing!)
      const formant1 = this.ctx.createBiquadFilter();
      formant1.type = "bandpass";
      formant1.frequency.setValueAtTime(520, now);
      formant1.Q.value = 3.6;

      const formant2 = this.ctx.createBiquadFilter();
      formant2.type = "peaking";
      formant2.frequency.setValueAtTime(1450, now);
      formant2.Q.value = 4.2;
      formant2.gain.value = 12;

      const lfoToF1 = this.ctx.createGain();
      lfoToF1.gain.value = 360;
      const lfoToF2 = this.ctx.createGain();
      lfoToF2.gain.value = 820;
      lfo.connect(lfoToF1);
      lfoToF1.connect(formant1.frequency);
      lfo.connect(lfoToF2);
      lfoToF2.connect(formant2.frequency);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.62, now + 0.018);
      env.gain.setValueAtTime(0.56, now + dur * 0.78);
      env.gain.exponentialRampToValueAtTime(0.001, now + dur);

      carrier.connect(formant1);
      formant1.connect(formant2);
      formant2.connect(env);
      env.connect(this.midBus);

      carrier.start(now);
      mod.start(now);
      lfo.start(now);
      carrier.stop(now + dur + 0.04);
      mod.stop(now + dur + 0.04);
      lfo.stop(now + dur + 0.04);
    }

    // Skrillex high laser chirp / vocal fill
    playSkrillexLaser() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(1900, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(this.midBus);
      g.connect(this.reverbSend);
      osc.start(now);
      osc.stop(now + 0.18);
    }

    // =========================================================================
    // 3. NERO — DETUNED CINEMATIC REESE BASS + MASSIVE HALF-TIME DUBSTEP SNARE!
    // =========================================================================
    playNeroReese(durationSec, noteHz) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const dur = durationSec || 1.2;
      const f = noteHz || (REALM_CHORDS[this.realm] || REALM_CHORDS[0])[0];

      // Pure 36 Hz sub underneath
      const sub = this.ctx.createOscillator();
      const subG = this.ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(f * 0.5, now);
      subG.gain.setValueAtTime(0.001, now);
      subG.gain.linearRampToValueAtTime(0.65, now + 0.04);
      subG.gain.exponentialRampToValueAtTime(0.001, now + dur);
      sub.connect(subG);
      subG.connect(this.subBus);
      sub.start(now);
      sub.stop(now + dur + 0.05);

      const filt = this.ctx.createBiquadFilter();
      filt.type = "lowpass";
      filt.Q.value = 5.2;
      filt.frequency.setValueAtTime(220, now);
      filt.frequency.exponentialRampToValueAtTime(1850, now + dur * 0.42);
      filt.frequency.exponentialRampToValueAtTime(280, now + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.42, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      filt.connect(g);
      g.connect(this.midBus);
      g.connect(this.reverbSend);

      for (const cents of [-32, -14, 0, 15, 34]) {
        const osc = this.ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f, now);
        osc.detune.setValueAtTime(cents, now);
        osc.connect(filt);
        osc.start(now);
        osc.stop(now + dur + 0.05);
      }
    }

    playDubstepSnare() {
      if (!this.enabled || !this.ctx || !this.noiseBuf) return;
      const now = this.ctx.currentTime;
      // Punchy 210 Hz snare body
      const body = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      body.type = "triangle";
      body.frequency.setValueAtTime(240, now);
      body.frequency.exponentialRampToValueAtTime(120, now + 0.11);
      bg.gain.setValueAtTime(0.55, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      body.connect(bg);
      bg.connect(this.master);
      body.start(now);
      body.stop(now + 0.16);

      // Huge metallic bright noise crack into cathedral reverb
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 1100;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.48, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      src.connect(hp);
      hp.connect(ng);
      ng.connect(this.master);
      ng.connect(this.reverbSend);
      src.start(now);
      src.stop(now + 0.28);
    }

    // =========================================================================
    // 4. DEADMAU5 — PUNCHY 128 BPM SIDECHAINED KICK + PROGRESSIVE PLUCK ARP!
    // =========================================================================
    playMau5Kick(heavy) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      this._triggerSidechain(now, heavy ? 0.18 : 0.34, heavy ? 0.24 : 0.18);

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(heavy ? 185 : 155, now);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 36 : 44, now + 0.085);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.26);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(heavy ? 0.95 : 0.78, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.34 : 0.24));

      osc.connect(g);
      g.connect(this.subBus);
      osc.start(now);
      osc.stop(now + 0.36);

      // Crisp transient click punch (classic Deadmau5 mix cut-through!)
      const click = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      click.type = "triangle";
      click.frequency.setValueAtTime(1600, now);
      click.frequency.exponentialRampToValueAtTime(180, now + 0.018);
      cg.gain.setValueAtTime(0.28, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
      click.connect(cg);
      cg.connect(this.master);
      click.start(now);
      click.stop(now + 0.025);
    }

    playMau5Pluck(freq) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const filt = this.ctx.createBiquadFilter();
      filt.type = "lowpass";
      filt.Q.value = 2.0;
      filt.frequency.setValueAtTime(3400, now);
      filt.frequency.exponentialRampToValueAtTime(280, now + 0.11);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      filt.connect(g);
      g.connect(this.sidechainBus);
      g.connect(this.reverbSend);

      for (const det of [-9, 9]) {
        const osc = this.ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(det, now);
        osc.connect(filt);
        osc.start(now);
        osc.stop(now + 0.26);
      }
    }

    // =========================================================================
    // 5. MOZART — 18TH-CENTURY HARPSICHORD & CHAMBER COUNTERPOINT ARPEGGIO!
    // =========================================================================
    playMozartNote(freq) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 320;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = "sawtooth";
      osc2.type = "square";
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2.0, now); // crisp harpsichord 4' octave coupling!

      const g2 = this.ctx.createGain();
      g2.gain.value = 0.28;

      osc1.connect(hp);
      osc2.connect(g2);
      g2.connect(hp);
      hp.connect(g);
      g.connect(this.sidechainBus);
      g.connect(this.reverbSend);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.24);
      osc2.stop(now + 0.24);
    }

    // =========================================================================
    // NUCLEAR 0.00° BASS DROP (ZIMMER BWAAAM + SKRILLEX GROWL + NERO SUB!)
    // =========================================================================
    playNuclearBassDrop() {
      this.haptic("ascend");
      if (!this.enabled) this.setEnabled(true);
      if (!this.ctx) return;
      this.playMau5Kick(true);
      this.playZimmerBwaaam(1.3);
      this.playSkrillexGrowl(0.95, 7.5, 1.0);
      setTimeout(() => {
        if (this.enabled) {
          this.playDubstepSnare();
          this.playSkrillexGrowl(0.65, 11.5, 1.189);
        }
      }, 420);
      setTimeout(() => {
        if (this.enabled) {
          this.playSkrillexLaser();
          this.playNeroReese(1.1);
        }
      }, 860);
    }

    // =========================================================================
    // CONTINUOUS DRONE + LIVE SEQUENCER (DRIVEN EVERY FRAME BY ENGINE.JS!)
    // =========================================================================
    updateDrone(tiltDeg, lockStrength, ascendStrength, overdrive, stage) {
      if (!this.enabled || !this.ctx || !this.voices.length) return;
      const now = this.ctx.currentTime;
      const chord = REALM_CHORDS[this.realm] || REALM_CHORDS[0];

      // Proximity to 0.00° collapses THX dissonance into locked orchestral Reese harmony
      const prox = Math.max(0, 1 - Math.min(tiltDeg, 22) / 22);
      const spread = Math.pow(1 - prox, 1.8) * 0.22;
      const isQuietEink = this.realm === 5 && lockStrength < 0.05;

      const droneVol = isQuietEink
        ? 0.004
        : (0.05 + prox * 0.14 + lockStrength * 0.15 + ascendStrength * 0.1) * Math.min(1.5, 0.8 + overdrive * 0.1);
      const subVol = isQuietEink
        ? 0.0
        : (0.06 + prox * 0.26 + lockStrength * 0.34 + ascendStrength * 0.16);
      const cutoff = isQuietEink
        ? 240
        : 220 + Math.pow(prox, 2.0) * 1800 + lockStrength * 2600 + ascendStrength * 1800;

      this.droneGain.gain.setTargetAtTime(Math.min(0.45, droneVol), now, 0.06);
      this.subDroneGain.gain.setTargetAtTime(Math.min(0.72, subVol), now, 0.05);
      this.droneFilter.frequency.setTargetAtTime(Math.min(6800, cutoff), now, 0.06);
      this.subDroneOsc.frequency.setTargetAtTime(chord[0] * 0.5, now, 0.06);

      for (let i = 0; i < this.voices.length; i++) {
        this.voices[i].osc.frequency.setTargetAtTime(chord[i] * (1 + DETUNE_DIRS[i] * spread), now, 0.055);
      }

      if (isQuietEink) return;

      // STAGE 1-2 APPROACH (< 3.0°): MOZART CLASSICAL HARPSICHORD BUILD-UP!
      if ((stage === 1 || stage === 2) && (this.style === 0 || this.style === 3)) {
        const interval = stage === 2 ? 0.105 : 0.165;
        if (now >= this.nextMozartTime) {
          const note = MOZART_RUN[this.mozartStep % MOZART_RUN.length];
          this.playMozartNote(note);
          this.mozartStep += 1;
          this.nextMozartTime = now + interval;
        }
      }

      // STAGE 3-5 LOCKED AT 0.00°: LIVE 128 BPM / 140 BPM BASS GROOVE SEQUENCER!
      if (stage >= 3) {
        const stepSec = 0.117; // 128 BPM 16th-note pulse!
        if (now >= this.nextSeqTime) {
          const st = this.seqStep % 16;
          this.nextSeqTime = now + stepSec;
          this.seqStep += 1;

          // DEADMAU5 128 BPM Pluck Arpeggiator + Punchy 4-on-the-Floor Kick
          if (this.style === 2 || (this.style === 0 && stage === 3)) {
            this.playMau5Pluck(MAU5_ARP[st]);
            if (st % 4 === 0) this.playMau5Kick(false);
            if (st === 8) this.playNeroReese(0.6, chord[0]);
          }
          // SKRILLEX + NERO FILTHY HALF-TIME DUBSTEP DROP (Stage 4-5 in ALL 5, or Style 1!)
          else if (this.style === 1 || (this.style === 0 && stage >= 4)) {
            // Half-time kick on 0 & 10, massive Nero snare on 8!
            if (st === 0 || st === 10) this.playMau5Kick(true);
            if (st === 8) this.playDubstepSnare();
            // Filthy Skrillex FM YOY Wobble bursts on beats 0, 4, 12!
            if (st === 0) this.playSkrillexGrowl(0.45, 5.5, 1.0);
            if (st === 4) this.playSkrillexGrowl(0.42, 8.5, 1.189);
            if (st === 12) this.playSkrillexGrowl(0.44, 12.0, 0.891);
            if (st === 14) this.playSkrillexLaser();
            // Layer Mozart rapid counterpoint sparkle on top at Stage 5!
            if (stage === 5 && st % 2 === 0) {
              this.playMozartNote(MOZART_RUN[st] * 1.0);
            }
          }
          // HANS ZIMMER + MOZART SYMPHONIC MODE (Style 3!)
          else if (this.style === 3) {
            if (st % 2 === 0) this.playMozartNote(MOZART_RUN[st]);
            if (st === 0) {
              this.playMau5Kick(true);
              this.playZimmerBwaaam(1.0);
            }
            if (st === 8) this.playNeroReese(0.9, chord[0]);
          }
        }
      }
    }

    playTick(fine) {
      this.haptic(fine ? "fine" : "tick");
      if (!this.enabled || !this.ctx) return;
      const tMs = performance.now();
      if (tMs - this.lastTickMs < 38) return;
      this.lastTickMs = tMs;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = this.realm === 5 ? "square" : "triangle";
      osc.frequency.setValueAtTime(fine ? 1760 : 920, now);
      osc.frequency.exponentialRampToValueAtTime(fine ? 880 : 320, now + 0.025);
      g.gain.setValueAtTime(fine ? 0.14 : 0.09, now);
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
      const f0 = 220 + Math.min(360, intensity * 240);
      osc.type = "sine";
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.9, now + 0.075);
      g.gain.setValueAtTime(Math.min(0.2, 0.05 + intensity * 0.09), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.09);
    }

    playLockFanfare() {
      this.haptic("lock");
      if (!this.enabled || !this.ctx) return;
      this.seqStep = 0;
      this.nextSeqTime = this.ctx.currentTime + 0.02;
      // HANS ZIMMER SEISMIC BWAAAM + DEADMAU5 SUB-KICK IMPACT ON 0.00° LOCK!
      this.playMau5Kick(true);
      this.playZimmerBwaaam(1.15);
      // Classical Mozart triumphant flourish arpeggio on top!
      [587.33, 698.46, 880.0, 1174.66].forEach((f, idx) => {
        setTimeout(() => { if (this.enabled) this.playMozartNote(f); }, idx * 55);
      });
    }

    playTranscendChord() {
      this.haptic("ascend");
      if (!this.enabled || !this.ctx) return;
      this.playMau5Kick(true);
      this.playSkrillexGrowl(0.8, 7.0, 1.0);
      this.playNeroReese(1.2);
    }

    playBohemianEncore() {
      this.haptic("ascend");
      if (!this.enabled || !this.ctx) return;
      this.playZimmerBwaaam(1.3);
      this.playSkrillexGrowl(0.85, 8.0, 1.0);
      const now = this.ctx.currentTime;
      const prog = [
        [293.66, 349.23, 440.00, 587.33],
        [329.63, 392.00, 493.88, 659.25],
        [349.23, 440.00, 523.25, 698.46],
        [392.00, 493.88, 587.33, 783.99],
        [440.00, 554.37, 659.25, 880.00]
      ];
      prog.forEach((chord, ci) => {
        const t0 = now + ci * 0.34;
        const dur = ci === prog.length - 1 ? 1.5 : 0.32;
        chord.forEach((f) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(f, t0);
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.11, t0 + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
          osc.connect(g);
          g.connect(this.reverbSend);
          g.connect(this.sidechainBus);
          osc.start(t0);
          osc.stop(t0 + dur + 0.04);
        });
      });
    }

    playStadiumBeat(stepIdx) {
      if (!this.enabled || !this.ctx) return;
      const beat = stepIdx % 4;
      if (beat === 0 || beat === 1) this.playMau5Kick(true);
      else if (beat === 2) this.playDubstepSnare();
    }

    playFireworkPop() {
      if (!this.enabled || !this.ctx || !this.noiseBuf) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1100 + Math.random() * 1400;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      g.connect(this.reverbSend);
      src.start(now);
      src.stop(now + 0.18);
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
