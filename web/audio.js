/* CHELONIA PRIMUS IX — Procedural Web Audio "Symphony of Gravity" + Native Haptic Bridge
 * Zero external audio files. 100% real-time Web Audio synthesis:
 *  - 6-voice THX Deep-Note style pitch-converging harmonic drone
 *  - Watchmaker precision vernier degree ticks
 *  - Liquid bubble slosh bloops
 *  - 5-stage Ascension fanfare, cathedral choir bloom, fireworks pops, and turtle sneeze boing
 *  - Native Android Vibrator bridge (window.AndroidLevelBridge) + Web Vibration API fallback
 */
(function (global) {
  "use strict";

  // Target harmonic chords (Hz) per visual realm
  const REALM_CHORDS = [
    [130.81, 196.00, 246.94, 293.66, 369.99, 523.25], // 0: Cosmic C Lydian Maj9
    [138.59, 207.65, 261.63, 311.13, 415.30, 554.37], // 1: Vaporwave Db Synth9
    [110.00, 164.81, 220.00, 329.63, 440.00, 659.25], // 2: Tesla E Power Harmonics
    [98.00,  146.83, 196.00, 233.08, 293.66, 440.00], // 3: Abyssal G Minor 9
    [146.83, 196.00, 246.94, 293.66, 392.00, 587.33], // 4: Staszek Polish G Fanfare
    [130.81, 164.81, 196.00, 261.63, 329.63, 523.25], // 5: E-Ink -> Illegal Rave C Maj
    [110.00, 164.81, 220.00, 277.18, 369.99, 493.88], // 6: Ophanim Lydian Cathedral
    [130.81, 196.00, 261.63, 329.63, 392.00, 523.25]  // 7: Mega-Mind Pantheon Queen/Beatles Grand C Maj
  ];

  const DETUNE_DIRS = [-1.4, -0.85, -0.35, 0.42, 0.95, 1.55];

  class GravitySynth {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.master = null;
      this.droneFilter = null;
      this.droneGain = null;
      this.voices = [];
      this.realm = 0;
      this.lastTickMs = 0;
      this.lastBloopMs = 0;
      this.lastHapticMs = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        return true;
      }
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return false;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.0;
      master.connect(ctx.destination);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 420;
      filter.Q.value = 2.4;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.08;
      filter.connect(droneGain);
      droneGain.connect(master);

      const voices = [];
      for (let i = 0; i < 6; i++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i % 2 === 0 ? "sawtooth" : "triangle";
        osc.frequency.value = REALM_CHORDS[0][i];
        g.gain.value = i < 2 ? 0.14 : 0.085;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        voices.push({ osc, gain: g });
      }

      this.ctx = ctx;
      this.master = master;
      this.droneFilter = filter;
      this.droneGain = droneGain;
      this.voices = voices;
      return true;
    }

    setEnabled(on) {
      if (on) {
        if (!this.init()) return false;
        this.enabled = true;
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(0.32, now, 0.08);
      } else {
        this.enabled = false;
        if (this.ctx && this.master) {
          const now = this.ctx.currentTime;
          this.master.gain.cancelScheduledValues(now);
          this.master.gain.setTargetAtTime(0.0, now, 0.06);
        }
      }
      return this.enabled;
    }

    setRealm(idx) {
      this.realm = Math.max(0, Math.min(REALM_CHORDS.length - 1, idx | 0));
      if (this.enabled && this.voices.length) {
        // Adjust waveform flavor per realm
        for (let i = 0; i < this.voices.length; i++) {
          if (this.realm === 5) this.voices[i].osc.type = "square";
          else if (this.realm === 3) this.voices[i].osc.type = "sine";
          else if (this.realm === 2) this.voices[i].osc.type = "sawtooth";
          else this.voices[i].osc.type = i % 2 === 0 ? "sawtooth" : "triangle";
        }
      }
    }

    // Continuous THX Deep Note convergence driven by tilt magnitude (deg)
    updateDrone(tiltDeg, lockStrength, ascendStrength, overdrive) {
      if (!this.enabled || !this.ctx || !this.voices.length) return;
      const now = this.ctx.currentTime;
      const chord = REALM_CHORDS[this.realm] || REALM_CHORDS[0];

      // How close we are to 0.00° (0 = far, 1 = dead level)
      const prox = Math.max(0, 1 - Math.min(tiltDeg, 22) / 22);
      // Dissonance spread collapses exponentially to 0 as tilt approaches 0°
      const spread = Math.pow(1 - prox, 1.85) * 0.24;

      // E-Ink mode stays dead quiet until lock, then erupts!
      const isQuietEink = this.realm === 5 && lockStrength < 0.05;
      const targetDroneVol = isQuietEink
        ? 0.004
        : (0.04 + prox * 0.14 + lockStrength * 0.14 + ascendStrength * 0.09) * Math.min(1.5, 0.75 + overdrive * 0.12);

      const cutoff = isQuietEink
        ? 260
        : 240 + Math.pow(prox, 2.2) * 1900 + lockStrength * 2800 + ascendStrength * 2200;

      this.droneGain.gain.setTargetAtTime(Math.min(0.45, targetDroneVol), now, 0.06);
      this.droneFilter.frequency.setTargetAtTime(Math.min(7500, cutoff), now, 0.06);

      for (let i = 0; i < this.voices.length; i++) {
        const base = chord[i];
        const detuned = base * (1 + DETUNE_DIRS[i] * spread);
        this.voices[i].osc.frequency.setTargetAtTime(detuned, now, 0.055);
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
      const f0 = 260 + Math.min(400, intensity * 260);
      osc.type = "sine";
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.9, now + 0.075);
      g.gain.setValueAtTime(Math.min(0.16, 0.04 + intensity * 0.08), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.09);
    }

    playLockFanfare() {
      this.haptic("lock");
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const chord = REALM_CHORDS[this.realm] || REALM_CHORDS[0];

      // 1. Sub-bass gravitational impact drop
      const sub = this.ctx.createOscillator();
      const subG = this.ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(86, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.45);
      subG.gain.setValueAtTime(0.45, now);
      subG.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      sub.connect(subG);
      subG.connect(this.master);
      sub.start(now);
      sub.stop(now + 0.58);

      // 2. Shimmering ascending bell arpeggio
      chord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const t0 = now + idx * 0.055;
        osc.type = this.realm === 5 ? "square" : "sine";
        osc.frequency.setValueAtTime(freq * 2, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.18, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.72);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t0);
        osc.stop(t0 + 0.76);
      });
    }

    playTranscendChord() {
      this.haptic("ascend");
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const chord = REALM_CHORDS[this.realm] || REALM_CHORDS[0];
      chord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq * (idx > 2 ? 2 : 1), now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.12, now + 0.28);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 1.85);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 1.9);
      });
    }

    playFireworkPop() {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      // Short filtered noise burst + sparkle pitch
      const len = Math.floor(this.ctx.sampleRate * 0.14);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1100 + Math.random() * 1400;
      const g = this.ctx.createGain();
      g.gain.value = 0.2;
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(now);
    }

    playSabotage() {
      this.haptic("sabotage");
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    // QUEEN "We Will Level You" Stadium Stomp-Stomp-Clap + Bohemian Operatic 4-Part Harmony!
    playStadiumBeat(stepIdx) {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const beat = stepIdx % 4;
      if (beat === 0 || beat === 1) {
        // Massive Arena Sub-Bass STOMP!
        const kick = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        kick.type = "sine";
        kick.frequency.setValueAtTime(115, now);
        kick.frequency.exponentialRampToValueAtTime(36, now + 0.14);
        kg.gain.setValueAtTime(0.42, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        kick.connect(kg);
        kg.connect(this.master);
        kick.start(now);
        kick.stop(now + 0.2);
      } else if (beat === 2) {
        // Arena 80,000-Crowd CLAP!
        const len = Math.floor(this.ctx.sampleRate * 0.11);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1450;
        bp.Q.value = 1.4;
        const cg = this.ctx.createGain();
        cg.gain.value = 0.24;
        src.connect(bp);
        bp.connect(cg);
        cg.connect(this.master);
        src.start(now);
      }
    }

    // Bohemian Operatic 4-Part Choral Progression (F -> G -> Ab -> Bb -> C!)
    playBohemianEncore() {
      this.haptic("ascend");
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const prog = [
        [349.23, 440.00, 523.25, 698.46], // F
        [392.00, 493.88, 587.33, 783.99], // G
        [415.30, 523.25, 622.25, 830.61], // Ab
        [466.16, 587.33, 698.46, 932.33], // Bb
        [523.25, 659.25, 783.99, 1046.50] // C GRAND FINALE!
      ];
      prog.forEach((chord, ci) => {
        const t0 = now + ci * 0.36;
        const dur = ci === prog.length - 1 ? 1.55 : 0.34;
        chord.forEach((f) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(f, t0);
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.095, t0 + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
          osc.connect(g);
          g.connect(this.master);
          osc.start(t0);
          osc.stop(t0 + dur + 0.04);
        });
      });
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
          else if (kind === "lock") navigator.vibrate([40, 25, 90, 25, 55]);
          else if (kind === "ascend") navigator.vibrate([60, 30, 60, 30, 140]);
          else if (kind === "sabotage") navigator.vibrate([30, 20, 30]);
        }
      } catch (_) {}
    }
  }

  global.TurtleGravitySynth = GravitySynth;
})(window);
