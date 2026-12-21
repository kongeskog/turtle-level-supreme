/* CHELONIA PRIMUS IX — Turtle Level Supreme Engine (EIGHTH WONDER MEGA-MIND EDITION)
 * Dual-axis 0.01° precision inclinometer + 8 WebGL Realms + 3D World Turtle + 32-node liquid slosh vial
 * + Einstein Spacetime Grid + Newton Optical Prism & Vectors + Tesla 3-6-9 Polyphase + Elon Planetary Gravity
 * + Napoleon/Washington Laurels & Artillery Mils + Carnegie Stock Ticker + MJ 45° Lean + KISS Pyro Cannons
 * + Queen Bohemian Choir & Stadium Stomp + Beatles Musical Notes + Steve Jobs "One More Thing" Finale!
 */
(function (global) {
  "use strict";

  // Polyfill CanvasRenderingContext2D.roundRect for older Android 12 WebViews (< Chromium 99)
  if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii) {
      let r = Array.isArray(radii) ? radii[0] : (radii || 0);
      r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      this.closePath();
      return this;
    };
  }

  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;
  const DEG2RAD = Math.PI / 180;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

  const GRAVITIES = [
    { name: "EARTH",      g: 1.00,  label: "◎ EARTH 1.0g",     warp: 1.0, dilation: "0.00 ns/s" },
    { name: "MOON",       g: 0.165, label: "◎ MOON 0.16g",     warp: 0.5, dilation: "-0.06 ns/s" },
    { name: "MARS",       g: 0.38,  label: "◎ MARS 0.38g",     warp: 0.7, dilation: "-0.04 ns/s" },
    { name: "JUPITER",    g: 2.53,  label: "◎ JUPITER 2.5g",   warp: 2.0, dilation: "+18.4 ns/s" },
    { name: "BLACK HOLE", g: 9.80,  label: "◎ SINGULARITY 99g", warp: 3.8, dilation: "+42.0% γ" }
  ];

  const REALMS = [
    {
      id: 0,
      name: "REALM I · COSMIC WORLD TURTLE",
      accent: "#ffd046", accent2: "#00f7ff",
      shellA: "#163b47", shellB: "#0a1d2e",
      line: "#ffd046", bubble: "#39ff9c",
      latin: "AEQUILIBRIUM TESTUDINIS SUPREMUM · *B U Z Z*",
      quip: "THE GREAT A'TUIN APPROVES"
    },
    {
      id: 1,
      name: "REALM II · 1984 VAPORWAVE OUTRUN",
      accent: "#ff2a9d", accent2: "#05f7ff",
      shellA: "#3d0e66", shellB: "#180533",
      line: "#05f7ff", bubble: "#fff258",
      latin: "100% CALM · 100% LEVEL · 1984 SYNTH EQUILIBRIUM",
      quip: "MAXIMUM RADICAL HORIZONTALITY"
    },
    {
      id: 2,
      name: "REALM III · TESLA 3-6-9 POLYPHASE COIL",
      accent: "#7cf7ff", accent2: "#c27dff",
      shellA: "#15254d", shellB: "#090f24",
      line: "#7cf7ff", bubble: "#ffffff",
      latin: "3-6-9 HARMONIC RESONANCE · 1.21 GIGAWATTS OF LEVEL",
      quip: "TESLA POLYPHASE EQUILIBRIUM"
    },
    {
      id: 3,
      name: "REALM IV · ABYSSAL BIO-MERCURY",
      accent: "#39ffca", accent2: "#38b6ff",
      shellA: "#0c4b52", shellB: "#05222b",
      line: "#39ffca", bubble: "#b8fff0",
      latin: "HYDRODYNAMIC PERFECTION · DEPTH 10,994 METERS",
      quip: "PURE BUOYANT EQUILIBRIUM"
    },
    {
      id: 4,
      name: "REALM V · STASZEK IMPERIAL (PL)",
      accent: "#ffd447", accent2: "#ff4757",
      shellA: "#6e1320", shellB: "#360710",
      line: "#ffd447", bubble: "#ffffff",
      latin: "NIECH ŻYJE POZIOMICA · PIEROGI W PEŁNYM POZIOMIE",
      quip: "STASZEK CERTIFIES: IDEALNIE RÓWNO!"
    },
    {
      id: 5,
      name: "REALM VI · FORBIDDEN E-INK (RGB HAZARD)",
      accent: "#111111", accent2: "#111111",
      shellA: "#f4f3ec", shellB: "#e7e5dc",
      line: "#111111", bubble: "#111111",
      latin: "CALM BREACH · 16,777,216 ILLEGAL COLORS UNLEASHED",
      quip: "16.7 MILLION TIMES MORE COLOR THAN @WANDER"
    },
    {
      id: 6,
      name: "REALM VII · BIBLICALLY ACCURATE OPHANIM",
      accent: "#ffdf5d", accent2: "#ff2a7f",
      shellA: "#3a104f", shellB: "#180524",
      line: "#ffdf5d", bubble: "#ffdf5d",
      latin: "BE NOT AFRAID · BE 0.00° LEVEL · 24 EYES WITNESS YOU",
      quip: "EIGHTH WONDER OF THE WORLD"
    },
    {
      id: 7,
      name: "REALM VIII · MEGA-MIND PANTHEON",
      accent: "#ffe066", accent2: "#ff2e93",
      shellA: "#2a124a", shellB: "#110622",
      line: "#ffe066", bubble: "#39ff9c",
      latin: "E PLURIBUS LEVEL · GALILEO 0.00° · ALL YOU NEED IS LEVEL",
      quip: "ONE MORE THING: ABSOLUTE PERFECTION"
    }
  ];

  // --- DOM REFS ---
  const glCanvas = $("gl-canvas");
  const fxCanvas = $("fx-canvas");
  const fxCtx = fxCanvas.getContext("2d");
  const realmSubEl = $("realm-subtitle");
  const sensorLabelEl = $("sensor-label");
  const sensorDotEl = $("sensor-dot");
  const bestHoldEl = $("best-hold");
  const audioBtn = $("audio-btn");
  const audioIcOff = $("audio-ic-off");
  const audioIcOn = $("audio-ic-on");
  const hudToggleBtn = $("hud-toggle-btn");
  const gildedTicker = $("gilded-ticker");
  const ascBanner = $("ascension-banner");
  const ascKicker = $("asc-kicker");
  const ascTitle = $("asc-title");
  const ascLatin = $("asc-latin");
  const snapZeroBtn = $("snap-zero-btn");
  const oneMoreBtn = $("one-more-btn");
  const bassDropBtn = $("bass-drop-btn");
  const soundStyleBtn = $("sound-style-btn");
  const showcaseBtn = $("showcase-btn");
  const gravityBtn = $("gravity-btn");
  const scienceBtn = $("science-btn");
  const leanBtn = $("lean-btn");
  const sabotageBtn = $("sabotage-btn");
  const stormBtn = $("storm-btn");
  const gyroBtn = $("gyro-btn");
  const tareBtn = $("tare-btn");
  const holdBtn = $("hold-btn");
  const certBtn = $("cert-btn");
  const overdriveSlider = $("overdrive-slider");
  const overdriveVal = $("overdrive-val");
  const toastEl = $("toast");

  const backdrop = new global.TurtleShaderBackdrop(glCanvas);
  const synth = new global.TurtleGravitySynth();

  // --- STATE ---
  const isAndroid = !!(global.AndroidLevelBridge || /TurtleLevelAndroid/i.test(navigator.userAgent));
  if (isAndroid) document.body.classList.add("is-android");

  const state = {
    realm: 0,
    time: 0,
    overdrive: 2.2,
    cinemaMode: false,

    // Planetary Gravity (Elon Musk Engine)
    gravIdx: 0,

    // Relativity & Optical Prism Overlay (Einstein + Newton + Tesla)
    scienceMode: true,

    // Michael Jackson 45° Smooth Criminal Anti-Gravity Lean
    leanMode: false,
    leanVisual: 0, // 0..1 animated blend

    // True raw input angles (degrees)
    rawRoll: -11.4,
    rawPitch: 6.2,
    azimuth: 0,
    gMag: 1.0,

    // Tare calibration offset
    tareRoll: 0,
    tarePitch: 0,
    tared: false,

    // Filtered display angles (degrees)
    roll: -11.4,
    pitch: 6.2,
    prevRoll: -11.4,
    prevPitch: 6.2,
    angSpeed: 0,

    // Pointer drag tilt
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragOriginRoll: 0,
    dragOriginPitch: 0,

    // Input modes
    nativeSensorActive: false,
    webGyroActive: false,
    showcase: false,
    showcaseTimer: 0,
    storm: false,
    sabotage: false,
    nextSabotageAt: 2.2,
    sabotageImpulseR: 0,
    sabotageImpulseP: 0,
    sabotageQuip: "",
    sabotageQuipUntil: 0,
    holdFrozen: false,
    frozenRoll: 0,
    frozenPitch: 0,

    // 2D Bullseye bubble physics
    bx: -0.35,
    by: 0.2,
    bvx: 0,
    bvy: 0,

    // 1D Shallow-water slosh heightfield (32 nodes)
    sloshN: 32,
    sloshH: new Float32Array(32),
    sloshV: new Float32Array(32),

    // Seismograph history buffer
    histMax: 140,
    histR: new Float32Array(140),
    histP: new Float32Array(140),
    histPtr: 0,
    rmsMrad: 0,

    // Ascension state machine (0..5)
    lockStrength: 0,
    ascendStrength: 0,
    holdSec: 0,
    bestHoldSec: 0,
    stage: 0,
    prevStage: 0,
    lastIntDeg: -999,
    lastTenthDeg: -999,
    screenShake: 0,
    flashAlpha: 0,
    nextFireworkAt: 0,
    nextBeatAt: 0,
    beatStep: 0,
    beatPulse: 0,
    subPump: 0,
    fftBins: null,

    w: window.innerWidth,
    h: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2)
  };

  // --- PARTICLE & FX POOLS ---
  const particles = [];
  const shockwaves = [];
  const fireworks = [];
  const microBubbles = [];
  for (let i = 0; i < 18; i++) {
    microBubbles.push({
      x: (Math.random() - 0.5) * 1.4,
      y: (Math.random() - 0.5) * 1.4,
      r: 1.5 + Math.random() * 2.8,
      phase: Math.random() * TAU
    });
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3200);
  }

  function setRealm(idx) {
    const r = ((idx % REALMS.length) + REALMS.length) % REALMS.length;
    state.realm = r;
    document.body.className = document.body.className.replace(/\brealm-\d+\b/g, "").trim();
    document.body.classList.add(`realm-${r}`);
    if (isAndroid) document.body.classList.add("is-android");
    if (state.cinemaMode) document.body.classList.add("cinema-mode");
    if (state.stage >= 3) document.body.classList.add("level-locked");

    realmSubEl.textContent = REALMS[r].name;
    document.querySelectorAll(".realm-btn").forEach((b) => {
      const active = Number(b.dataset.realm) === r;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    synth.setRealm(r);
    spawnShockwave(0.95, REALMS[r].accent);
  }

  function updateSensorBadge() {
    if (state.holdFrozen) {
      sensorLabelEl.textContent = "FROZEN";
      sensorDotEl.style.background = "#38b6ff";
      sensorDotEl.style.boxShadow = "0 0 8px #38b6ff";
    } else if (state.showcase) {
      sensorLabelEl.textContent = "AUTO SHOWCASE";
      sensorDotEl.style.background = "#ffd046";
      sensorDotEl.style.boxShadow = "0 0 8px #ffd046";
    } else if (state.nativeSensorActive) {
      sensorLabelEl.textContent = "ANDROID IMU 100Hz";
      sensorDotEl.style.background = "#39ff88";
      sensorDotEl.style.boxShadow = "0 0 8px #39ff88";
    } else if (state.webGyroActive) {
      sensorLabelEl.textContent = "LIVE GYRO";
      sensorDotEl.style.background = "#39ff88";
      sensorDotEl.style.boxShadow = "0 0 8px #39ff88";
    } else {
      sensorLabelEl.textContent = "DRAG / KEYS";
      sensorDotEl.style.background = "#00f7ff";
      sensorDotEl.style.boxShadow = "0 0 8px #00f7ff";
    }
  }

  // --- NATIVE ANDROID IMU HOOK ---
  global.__onNativeSensor = function (rollDeg, pitchDeg, azimuthDeg, gMag) {
    if (!state.nativeSensorActive) {
      state.nativeSensorActive = true;
      updateSensorBadge();
    }
    if (state.showcase || state.dragging) return;
    state.rawRoll = clamp(rollDeg, -85, 85);
    state.rawPitch = clamp(pitchDeg, -85, 85);
    state.azimuth = azimuthDeg || 0;
    state.gMag = gMag || 1.0;
  };

  // --- WEB DEVICE ORIENTATION GYRO ---
  function onDeviceOrientation(e) {
    if (e.gamma === null || e.beta === null) return;
    if (state.nativeSensorActive || state.showcase || state.dragging) return;
    state.rawRoll = clamp(e.gamma, -85, 85);
    state.rawPitch = clamp(e.beta, -85, 85);
    if (typeof e.alpha === "number") state.azimuth = e.alpha;
  }

  async function toggleWebGyro() {
    if (state.nativeSensorActive) {
      showToast("Native Android IMU is already running at 100Hz!");
      return;
    }
    if (state.webGyroActive) {
      window.removeEventListener("deviceorientation", onDeviceOrientation);
      state.webGyroActive = false;
      gyroBtn.classList.remove("active");
      updateSensorBadge();
      showToast("Mobile Gyro paused — drag canvas or use arrow keys.");
      return;
    }
    if (typeof DeviceOrientationEvent === "undefined") {
      showToast("No gyro sensor in this browser — drag canvas to tilt!");
      return;
    }
    try {
      if (typeof DeviceOrientationEvent.requestPermission === "function") {
        const perm = await DeviceOrientationEvent.requestPermission();
        if (perm !== "granted") {
          showToast("Motion permission denied — drag canvas instead!");
          return;
        }
      }
      window.addEventListener("deviceorientation", onDeviceOrientation);
      state.webGyroActive = true;
      state.showcase = false;
      showcaseBtn.classList.remove("active");
      gyroBtn.classList.add("active");
      updateSensorBadge();
      showToast("Live gyroscope active! Hold phone flat for 0.00° Ascension.");
    } catch (_) {
      showToast("Gyro unavailable here — drag canvas to tilt!");
    }
  }

  // --- PARTICLE & FX SPAWNERS ---
  function spawnShockwave(maxScale, color) {
    shockwaves.push({
      r: 0.04,
      maxR: maxScale || 1.15,
      alpha: 0.95,
      color: color || REALMS[state.realm].accent,
      width: 5
    });
  }

  function spawnBurst(cx, cy, count, opts) {
    const o = opts || {};
    const odBoost = clamp(0.55 + state.overdrive * 0.3, 0.4, 2.4);
    const total = Math.min(200, Math.round(count * odBoost));
    for (let i = 0; i < total; i++) {
      if (particles.length > 520) particles.shift();
      const ang = Math.random() * TAU;
      const spd = (o.minSpd || 90) + Math.random() * (o.maxSpd || 380);
      const rollKind = Math.random();
      let kind = "spark";
      if (o.turtles && rollKind < 0.07) kind = "turtle";
      else if (o.notes && rollKind < 0.17) kind = "note";
      else if (o.confetti && rollKind < 0.45) kind = "confetti";

      const palette = o.colors || [
        REALMS[state.realm].accent,
        REALMS[state.realm].accent2,
        "#ffffff",
        "#39ff88",
        "#ff47a3"
      ];
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (o.lift || 40),
        size: kind === "turtle" ? 9 : (kind === "note" ? 9 : (kind === "confetti" ? 6 + Math.random() * 5 : 2 + Math.random() * 3.8)),
        life: 0,
        maxLife: (o.life || 1.15) * (0.65 + Math.random() * 0.7),
        rot: Math.random() * TAU,
        vrot: (Math.random() - 0.5) * 9,
        color: palette[i % palette.length],
        kind,
        gravity: o.gravity !== undefined ? o.gravity : 230
      });
    }
  }

  function launchFirework() {
    const x = state.w * (0.14 + Math.random() * 0.72);
    const targetY = state.h * (0.15 + Math.random() * 0.30);
    const hue = Math.floor(Math.random() * 360);
    fireworks.push({
      x, y: state.h * 0.86,
      vx: (Math.random() - 0.5) * 60,
      vy: -(520 + Math.random() * 220),
      targetY,
      color: `hsl(${hue}, 96%, 64%)`,
      color2: `hsl(${(hue + 55) % 360}, 98%, 72%)`
    });
  }

  // --- VECTOR MINI-TURTLE & VECTOR MUSICAL NOTE (ZERO TOFU!) ---
  function drawMiniVectorTurtle(ctx, s, col) {
    ctx.fillStyle = col;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.1;
    // Shell dome
    ctx.beginPath();
    ctx.ellipse(0, 0, s, s * 0.8, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Tiny head & flippers
    ctx.beginPath();
    ctx.arc(0, -s * 1.05, s * 0.38, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-s * 0.9, -s * 0.45, s * 0.3, 0, TAU);
    ctx.arc(s * 0.9, -s * 0.45, s * 0.3, 0, TAU);
    ctx.arc(-s * 0.85, s * 0.5, s * 0.28, 0, TAU);
    ctx.arc(s * 0.85, s * 0.5, s * 0.28, 0, TAU);
    ctx.fill();
  }

  function drawVectorNote(ctx, s, col) {
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-s * 0.25, s * 0.4, s * 0.42, s * 0.3, -0.35, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s * 0.1, s * 0.32);
    ctx.lineTo(s * 0.1, -s * 0.9);
    ctx.quadraticCurveTo(s * 0.8, -s * 0.6, s * 0.65, -s * 0.15);
    ctx.stroke();
  }

  // --- RECURSIVE LIGHTNING GENERATOR ---
  function drawLightning(ctx, x1, y1, x2, y2, disp, depth, color) {
    if (depth <= 0) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = color;
      ctx.stroke();
      return;
    }
    const mx = (x1 + x2) * 0.5 + (Math.random() - 0.5) * disp;
    const my = (y1 + y2) * 0.5 + (Math.random() - 0.5) * disp;
    drawLightning(ctx, x1, y1, mx, my, disp * 0.54, depth - 1, color);
    drawLightning(ctx, mx, my, x2, y2, disp * 0.54, depth - 1, color);
  }

  // --- EINSTEIN GENERAL RELATIVITY SPACETIME CURVATURE MESH ---
  function drawEinsteinGrid(ctx, cx, cy, R, rollRad, pitchRad, t) {
    const grav = GRAVITIES[state.gravIdx];
    const isCalmEink = state.realm === 5 && state.lockStrength < 0.05;
    if (isCalmEink) return;
    const cols = 15, rows = 11;
    const spanX = Math.min(state.w * 0.94, R * 6.4);
    const spanY = Math.min(state.h * 0.72, R * 4.4);
    const wellStrength = (0.28 + grav.warp * 0.24 + state.lockStrength * 0.18) * R * 1.15;

    function warpPt(gx, gy) {
      const dx = gx - cx;
      const dy = gy - cy;
      const dist = Math.hypot(dx, dy) + R * 0.52;
      const pull = wellStrength / dist;
      const twist = (state.gravIdx === 4 ? 0.35 : 0.0) * Math.exp(-dist / (R * 2.2));
      const wx = cx + dx * (1 - pull * 0.38) - dy * twist + Math.sin(rollRad) * 14 * (dy / spanY);
      const wy = cy + dy * (1 - pull * 0.38) + dx * twist + pull * 16 + Math.sin(pitchRad) * 12;
      return [wx, wy];
    }

    ctx.save();
    ctx.strokeStyle = state.realm === 7 ? "rgba(255, 224, 102, 0.22)" : (REALMS[state.realm].accent2 + "33");
    ctx.lineWidth = 1.05;

    for (let r = 0; r < rows; r++) {
      ctx.beginPath();
      const gy = cy - spanY * 0.5 + (r / (rows - 1)) * spanY;
      for (let c = 0; c <= 28; c++) {
        const gx = cx - spanX * 0.5 + (c / 28) * spanX;
        const [wx, wy] = warpPt(gx, gy);
        if (c === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
    for (let c = 0; c < cols; c++) {
      ctx.beginPath();
      const gx = cx - spanX * 0.5 + (c / (cols - 1)) * spanX;
      for (let r = 0; r <= 22; r++) {
        const gy = cy - spanY * 0.5 + (r / 22) * spanY;
        const [wx, wy] = warpPt(gx, gy);
        if (r === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- ISAAC NEWTON OPTICAL PRISM SPECTRAL DISPERSION + FREE-BODY VECTORS ---
  function drawNewtonPrismAndVectors(ctx, cx, cy, R, bubbleX, bubbleY, rollRad, t) {
    const isCalmEink = state.realm === 5 && state.lockStrength < 0.05;
    if (isCalmEink) return;
    ctx.save();

    // 1. White incident sunlight beam entering from left into the glass bubble
    const inX = 0;
    const inY = cy + (bubbleY - cy) * 0.35 - 32;
    const beamGrad = ctx.createLinearGradient(inX, inY, bubbleX, bubbleY);
    beamGrad.addColorStop(0, "rgba(255,255,255,0.03)");
    beamGrad.addColorStop(0.7, "rgba(255,255,255,0.35)");
    beamGrad.addColorStop(1, "rgba(255,255,255,0.85)");
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 3.5 + state.lockStrength * 2;
    ctx.beginPath();
    ctx.moveTo(inX, inY);
    ctx.lineTo(bubbleX, bubbleY);
    ctx.stroke();

    // 2. Refracted 7-band Newtonian Rainbow Prism Fan exiting to the right!
    const spectrum = [
      "rgba(255, 42, 66, 0.38)",
      "rgba(255, 146, 36, 0.36)",
      "rgba(255, 232, 56, 0.36)",
      "rgba(57, 255, 136, 0.36)",
      "rgba(0, 235, 255, 0.36)",
      "rgba(75, 115, 255, 0.38)",
      "rgba(182, 66, 255, 0.38)"
    ];
    const baseOutAng = clamp((bubbleY - cy) * 0.0055 + rollRad * 0.25, -0.55, 0.55);
    const fanLen = state.w * 0.65;
    for (let i = 0; i < spectrum.length; i++) {
      const a0 = baseOutAng + (i - 3) * 0.038;
      const a1 = a0 + 0.041;
      ctx.fillStyle = spectrum[i];
      ctx.beginPath();
      ctx.moveTo(bubbleX, bubbleY);
      ctx.lineTo(bubbleX + Math.cos(a0) * fanLen, bubbleY + Math.sin(a0) * fanLen);
      ctx.lineTo(bubbleX + Math.cos(a1) * fanLen, bubbleY + Math.sin(a1) * fanLen);
      ctx.closePath();
      ctx.fill();
    }

    // 3. Newtonian Free-Body Vector Arrows (Fg gravity down, Fb buoyancy opposing)
    const grav = GRAVITIES[state.gravIdx];
    const vecLen = clamp(R * 0.45 * Math.sqrt(grav.g), 28, R * 0.85);
    const drawArrow = (x0, y0, x1, y1, col, label) => {
      const ang = Math.atan2(y1 - y0, x1 - x0);
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - Math.cos(ang - 0.45) * 9, y1 - Math.sin(ang - 0.45) * 9);
      ctx.lineTo(x1 - Math.cos(ang + 0.45) * 9, y1 - Math.sin(ang + 0.45) * 9);
      ctx.closePath();
      ctx.fill();
      ctx.font = "800 10px ui-monospace, monospace";
      ctx.fillText(label, x1 + 6, y1 + 3);
    };
    drawArrow(bubbleX, bubbleY, bubbleX, bubbleY + vecLen, "#ff5c7c", `Fg (${grav.g.toFixed(2)}g)`);
    drawArrow(bubbleX, bubbleY, bubbleX + Math.sin(rollRad) * vecLen, bubbleY - Math.cos(rollRad) * vecLen, "#39ffca", "Fb");

    ctx.restore();
  }

  // --- NIKOLA TESLA 3-6-9 POLYPHASE AC ELECTROMAGNETIC FIELD LOOPS ---
  function drawTeslaPolyphase(ctx, cx, cy, R, t) {
    ctx.save();
    ctx.translate(cx, cy);
    const colors = ["#7cf7ff", "#c27dff", "#ffe066"];
    for (let ph = 0; ph < 3; ph++) {
      ctx.save();
      ctx.rotate((ph * TAU) / 3 + t * 0.35);
      ctx.strokeStyle = colors[ph];
      ctx.globalAlpha = 0.28 + state.lockStrength * 0.34;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const u = (i / 72) * TAU;
        const rr = R * (1.25 + 0.22 * Math.sin(u * 3 + t * 3.6 + ph * 2.09));
        const px = Math.cos(u) * rr;
        const py = Math.sin(u) * rr * 0.62;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // --- NAPOLEON & GEORGE WASHINGTON IMPERIAL VICTORY LAURELS ---
  function drawImperialLaurels(ctx, cx, cy, R, alpha) {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = alpha;
    for (const side of [-1, 1]) {
      const leaves = 11;
      for (let i = 0; i < leaves; i++) {
        const frac = i / (leaves - 1);
        const a = (Math.PI * 0.78 - frac * Math.PI * 1.15);
        const lx = side * Math.sin(a) * R * 1.56;
        const ly = Math.cos(a) * R * 1.44;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(side * (-a + Math.PI * 0.38));
        const g = ctx.createLinearGradient(-12, 0, 12, 0);
        g.addColorStop(0, "#b8860b");
        g.addColorStop(0.5, "#ffe680");
        g.addColorStop(1, "#d49b17");
        ctx.fillStyle = g;
        ctx.strokeStyle = "#fff6cc";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(0, 0, R * 0.13, R * 0.055, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // --- KISS TWIN STADIUM PYROTECHNIC FLAME CANNONS! ---
  function drawKissPyroCannons(ctx, w, h, intensity, t) {
    if (intensity <= 0.04) return;
    const compact = w < 680;
    const xs = compact ? [w * 0.09, w * 0.91] : [w * 0.13, w * 0.87];
    const baseY = h * 0.84;
    const maxH = h * (0.42 + intensity * 0.24) * clamp(0.65 + state.overdrive * 0.12, 0.55, 1.35);

    ctx.save();
    for (let s = 0; s < xs.length; s++) {
      const bx = xs[s];
      // Multi-layered roaring fire tongues
      const layers = [
        { width: 34, height: 1.0,  col0: "rgba(255,40,10,0.82)",  col1: "rgba(255,90,0,0)" },
        { width: 22, height: 0.78, col0: "rgba(255,155,15,0.9)",  col1: "rgba(255,160,0,0)" },
        { width: 11, height: 0.52, col0: "rgba(255,250,210,0.95)", col1: "rgba(255,220,100,0)" }
      ];
      for (const ly of layers) {
        const fh = maxH * ly.height * (0.85 + 0.18 * Math.sin(t * 17 + s * 2.1 + ly.width));
        const sway = Math.sin(t * 13 + s * 3.3) * 14;
        const grad = ctx.createLinearGradient(bx, baseY, bx + sway, baseY - fh);
        grad.addColorStop(0, ly.col0);
        grad.addColorStop(1, ly.col1);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(bx - ly.width, baseY);
        ctx.quadraticCurveTo(bx - ly.width * 0.75 + sway * 0.4, baseY - fh * 0.5, bx + sway, baseY - fh);
        ctx.quadraticCurveTo(bx + ly.width * 0.75 + sway * 0.4, baseY - fh * 0.5, bx + ly.width, baseY);
        ctx.closePath();
        ctx.fill();
      }
      // Cannon nozzle emitter glow
      ctx.fillStyle = "#fff4c2";
      ctx.shadowColor = "#ff6a00";
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.ellipse(bx, baseY, 18, 6, 0, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  // --- MICHAEL JACKSON SMOOTH CRIMINAL STAGE SPOTLIGHT CONE ---
  function drawSpotlightCone(ctx, cx, cy, R, t, strength) {
    if (strength <= 0.04) return;
    ctx.save();
    const topX = cx + Math.sin(t * 1.4) * 55;
    const grad = ctx.createLinearGradient(topX, 0, cx, cy + R * 1.4);
    grad.addColorStop(0, `rgba(255, 245, 200, ${0.34 * strength})`);
    grad.addColorStop(0.6, `rgba(255, 224, 120, ${0.14 * strength})`);
    grad.addColorStop(1, "rgba(255, 224, 120, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(topX - 36, 0);
    ctx.lineTo(topX + 36, 0);
    ctx.lineTo(cx + R * 1.65, cy + R * 1.4);
    ctx.lineTo(cx - R * 1.65, cy + R * 1.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // --- 3D PROJECTION & GIMBALS ---
  function project3D(x, y, z, rx, ry, rz, cx, cy, scale) {
    let cy1 = Math.cos(rx), sy1 = Math.sin(rx);
    let y1 = y * cy1 - z * sy1;
    let z1 = y * sy1 + z * cy1;
    let cy2 = Math.cos(ry), sy2 = Math.sin(ry);
    let x2 = x * cy2 + z1 * sy2;
    let z2 = -x * sy2 + z1 * cy2;
    let cy3 = Math.cos(rz), sy3 = Math.sin(rz);
    let x3 = x2 * cy3 - y1 * sy3;
    let y3 = x2 * sy3 + y1 * cy3;
    const fov = 4.2;
    const p = fov / (fov + z2 * 0.55);
    return { x: cx + x3 * scale * p, y: cy + y3 * scale * p, z: z2, p };
  }

  function drawGimbalRing(ctx, cx, cy, radius, rx, ry, rz, color, alpha, width, ticks, halfPass) {
    const segs = 64;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * TAU;
      const a1 = ((i + 1) / segs) * TAU;
      const p0 = project3D(Math.cos(a0), Math.sin(a0), 0, rx, ry, rz, cx, cy, radius);
      const p1 = project3D(Math.cos(a1), Math.sin(a1), 0, rx, ry, rz, cx, cy, radius);
      const zMid = (p0.z + p1.z) * 0.5;
      if ((halfPass === "back" && zMid < 0) || (halfPass === "front" && zMid >= 0)) continue;
      ctx.globalAlpha = alpha * clamp(0.45 + (1 - zMid * 0.4) * 0.55, 0.15, 1);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      if (ticks && i % 4 === 0) {
        const inner = project3D(Math.cos(a0) * 0.91, Math.sin(a0) * 0.91, 0, rx, ry, rz, cx, cy, radius);
        ctx.beginPath();
        ctx.moveTo(inner.x, inner.y);
        ctx.lineTo(p0.x, p0.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawOctahedron(ctx, cx, cy, r, rx, ry, color) {
    const verts = [
      [0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0], [0, 0, -1], [0, 0, 1]
    ].map(([x, y, z]) => project3D(x, y, z, rx, ry, rx * 0.6, cx, cy, r));
    const edges = [
      [0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5],
      [2, 4], [4, 3], [3, 5], [5, 2]
    ];
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    for (const [a, b] of edges) {
      ctx.moveTo(verts[a].x, verts[a].y);
      ctx.lineTo(verts[b].x, verts[b].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // --- BIBLICALLY ACCURATE OPHANIM 24-EYE RINGS ---
  function drawOphanimRings(ctx, cx, cy, R, targetX, targetY, t, lock) {
    const ringCount = 3;
    for (let ring = 0; ring < ringCount; ring++) {
      const rr = R * (1.28 + ring * 0.19);
      const speed = (ring % 2 === 0 ? 1 : -1) * (0.42 + ring * 0.14 + lock * 0.6);
      const angleOff = t * speed + ring * 1.1;
      const eyes = 8;
      ctx.save();
      ctx.strokeStyle = ring === 1 ? "#ff2a7f" : "#ffdf5d";
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.74 + lock * 0.24;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rr, rr * (0.58 + ring * 0.14), angleOff * 0.25, 0, TAU);
      ctx.stroke();

      for (let i = 0; i < eyes; i++) {
        const a = angleOff + (i / eyes) * TAU;
        const ex0 = Math.cos(a) * rr;
        const ey0 = Math.sin(a) * rr * (0.58 + ring * 0.14);
        const ca = Math.cos(angleOff * 0.25), sa = Math.sin(angleOff * 0.25);
        const ex = cx + ex0 * ca - ey0 * sa;
        const ey = cy + ex0 * sa + ey0 * ca;
        const blink = Math.sin(t * 2.4 + i * 1.9 + ring * 3.1) > 0.96 ? 0.15 : 1.0;
        const ew = 11, eh = 6.2 * blink;
        ctx.save();
        ctx.translate(ex, ey);
        ctx.fillStyle = "#fffdf0";
        ctx.strokeStyle = "#ffdf5d";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-ew, 0);
        ctx.quadraticCurveTo(0, -eh * 1.6, ew, 0);
        ctx.quadraticCurveTo(0, eh * 1.6, -ew, 0);
        ctx.fill();
        ctx.stroke();

        if (blink > 0.4) {
          const dx = targetX - ex, dy = targetY - ey;
          const d = Math.hypot(dx, dy) || 1;
          const px = (dx / d) * 3.6, py = (dy / d) * 2.0;
          ctx.fillStyle = lock > 0.3 ? "#ff006a" : "#1a0630";
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, TAU);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(px - 1, py - 1, 1.0, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // --- DRAW WORLD TURTLE + BULLSEYE SPIRIT VIAL ---
  function drawWorldTurtleAndVial(ctx, cx, cy, R, rollRad, pitchRad, t) {
    const rm = REALMS[state.realm];
    const isCalmEink = state.realm === 5 && state.lockStrength < 0.05;
    const isIllegalEink = state.realm === 5 && state.lockStrength >= 0.05;
    const isPantheon = state.realm === 7;

    // MJ 45° Smooth Criminal Anti-Gravity Lean visual angle!
    const turtleRot = rollRad * 0.45 + state.leanVisual * (45 * DEG2RAD);
    const vialR = R * 0.52;
    const tiltCos = Math.cos(turtleRot);
    const tiltSin = Math.sin(turtleRot);
    const bubbleLocalX = state.bx * (vialR * 0.72);
    const bubbleLocalY = state.by * (vialR * 0.72);
    const bubbleWorldX = cx + bubbleLocalX * tiltCos - bubbleLocalY * tiltSin;
    const bubbleWorldY = cy + bubbleLocalX * tiltSin + bubbleLocalY * tiltCos;

    // Einstein Spacetime Curvature Grid (behind everything!)
    if (state.scienceMode || isPantheon || state.gravIdx === 4) {
      drawEinsteinGrid(ctx, cx, cy, R, rollRad, pitchRad, t);
    }

    // Tesla 3-6-9 Polyphase AC Field Loops
    if (state.realm === 2 || isPantheon) {
      drawTeslaPolyphase(ctx, cx, cy, R, t);
    }

    // MJ / Queen Stage Spotlight Cone
    if (state.leanVisual > 0.05 || isPantheon || state.stage >= 4) {
      drawSpotlightCone(ctx, cx, cy, R, t, Math.max(state.leanVisual, isPantheon ? 0.75 : state.ascendStrength * 0.65));
    }

    // Back half of 3D Gyroscope Gimbal Rings
    const gimbalLock = 1 - state.lockStrength * 0.92;
    const g1rx = (0.65 + pitchRad * 0.85) * gimbalLock;
    const g1ry = (t * 0.55 + rollRad * 0.7) * gimbalLock;
    const g2rx = (-0.52 - rollRad * 0.7) * gimbalLock;
    const g2ry = (-t * 0.42 + pitchRad * 0.9) * gimbalLock;
    const g3rx = (0.32 * Math.sin(t * 0.7)) * gimbalLock;
    const g3ry = (t * 0.25) * gimbalLock;
    const ringCol1 = isCalmEink ? "#111111" : (isIllegalEink ? `hsl(${(t * 180) % 360}, 95%, 60%)` : rm.accent);
    const ringCol2 = isCalmEink ? "#333333" : (isIllegalEink ? `hsl(${(t * 180 + 120) % 360}, 95%, 60%)` : rm.accent2);

    drawGimbalRing(ctx, cx, cy, R * 1.30, g1rx, g1ry, rollRad * 0.3, ringCol1, 0.72, 2.2, true, "back");
    drawGimbalRing(ctx, cx, cy, R * 1.16, g2rx, g2ry, -rollRad * 0.25, ringCol2, 0.62, 1.7, false, "back");
    drawGimbalRing(ctx, cx, cy, R * 1.42, g3rx, g3ry, t * 0.18, ringCol1, 0.42, 1.3, true, "back");

    // Imperial Victory Laurels (Napoleon & Washington — bloom on Stage 3+ or Pantheon!)
    if ((state.stage >= 3 || isPantheon) && !isCalmEink) {
      drawImperialLaurels(ctx, cx, cy, R, isPantheon ? 0.82 : clamp(state.lockStrength * 0.9, 0, 0.9));
    }

    // Ophanim 24-eye angel rings (Realm 6 & Realm 7 Pantheon!)
    if (state.realm === 6 || isPantheon) {
      drawOphanimRings(ctx, cx, cy, R, bubbleWorldX, bubbleWorldY, t, state.lockStrength);
    }

    // Articulated World Turtle
    ctx.save();
    ctx.translate(cx, cy + Math.sin(t * 2.1) * 3.2);
    ctx.rotate(turtleRot);
    const beatBump = 1 + state.beatPulse * 0.045 + state.subPump * 0.095;
    const breathe = (1 + Math.sin(t * 2.4) * 0.015) * beatBump;
    ctx.scale(breathe, breathe);

    // 360° LIVE FFT RADIAL SUB-BASS SPECTRUM VISUALIZER RING (reacts to Skrillex/Zimmer/Deadmau5/Nero/Mozart!)
    if (state.fftBins && synth.enabled && !isCalmEink) {
      const bins = state.fftBins;
      const barCount = 48;
      ctx.save();
      for (let i = 0; i < barCount; i++) {
        const binIdx = Math.floor((i / barCount) * Math.min(40, bins.length));
        const val = bins[binIdx] / 255;
        if (val < 0.04) continue;
        const a = (i / barCount) * TAU - Math.PI * 0.5;
        const r0 = R * 1.01;
        const barLen = val * R * (0.48 + state.overdrive * 0.07);
        const r1 = r0 + barLen;
        ctx.strokeStyle = i < 12 ? rm.accent : (i % 2 === 0 ? rm.accent2 : "#ffffff");
        ctx.lineWidth = i < 10 ? 3.2 : 2.1;
        ctx.globalAlpha = 0.35 + val * 0.65;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (!isCalmEink) {
      const aura = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.25);
      aura.addColorStop(0, isIllegalEink ? `hsla(${(t * 210) % 360}, 100%, 55%, 0.42)` : rm.accent + "55");
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.25, 0, TAU);
      ctx.fill();
    }

    // 4 Articulated Flippers
    const paddle = Math.sin(t * (2.6 + state.angSpeed * 0.08)) * 0.16;
    const limbs = [
      { x: -R * 0.72, y: -R * 0.56, a: -0.68 + paddle - rollRad * 0.3, sx: R * 0.42, sy: R * 0.2 },
      { x: R * 0.72,  y: -R * 0.56, a: 0.68 - paddle - rollRad * 0.3,  sx: R * 0.42, sy: R * 0.2 },
      { x: -R * 0.68, y: R * 0.62,  a: -2.42 - paddle, sx: R * 0.36, sy: R * 0.17 },
      { x: R * 0.68,  y: R * 0.62,  a: 2.42 + paddle,  sx: R * 0.36, sy: R * 0.17 }
    ];
    for (const lb of limbs) {
      ctx.save();
      ctx.translate(lb.x, lb.y);
      ctx.rotate(lb.a);
      ctx.fillStyle = isCalmEink ? "#f4f3ec" : rm.shellA;
      ctx.strokeStyle = ringCol1;
      ctx.lineWidth = isCalmEink ? 2.8 : 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, lb.sx, lb.sy, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      if (state.realm === 3) {
        ctx.strokeStyle = "#39ffca88";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-lb.sx * 0.7, 0);
        ctx.quadraticCurveTo(-lb.sx * 1.3, Math.sin(t * 5 + lb.x) * 14, -lb.sx * 1.7, Math.cos(t * 4 + lb.y) * 10);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Tail + Polish Flag (Realm 4 & Pantheon!)
    ctx.save();
    ctx.translate(0, R * 0.94);
    ctx.fillStyle = isCalmEink ? "#f4f3ec" : rm.shellA;
    ctx.strokeStyle = ringCol1;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-R * 0.11, -R * 0.06);
    ctx.lineTo(0, R * 0.24);
    ctx.lineTo(R * 0.11, -R * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (state.realm === 4 || isPantheon) {
      const wave = Math.sin(t * 6.5) * 5;
      ctx.strokeStyle = "#ffd447";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, R * 0.1);
      ctx.lineTo(R * 0.32, R * 0.3);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(R * 0.32, R * 0.3);
      ctx.quadraticCurveTo(R * 0.48, R * 0.25 + wave, R * 0.64, R * 0.3);
      ctx.lineTo(R * 0.64, R * 0.39);
      ctx.quadraticCurveTo(R * 0.48, R * 0.34 + wave, R * 0.32, R * 0.39);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#dc143c";
      ctx.beginPath();
      ctx.moveTo(R * 0.32, R * 0.39);
      ctx.quadraticCurveTo(R * 0.48, R * 0.34 + wave, R * 0.64, R * 0.39);
      ctx.lineTo(R * 0.64, R * 0.48);
      ctx.quadraticCurveTo(R * 0.48, R * 0.43 + wave, R * 0.32, R * 0.48);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Articulated Head + Eyes + Crown/Fedora/Visor
    const headBob = Math.sin(t * 3.1) * 3.2;
    const headX = clamp(state.bx * R * 0.14, -R * 0.16, R * 0.16);
    const headY = -R * 1.05 + headBob;
    ctx.save();
    ctx.translate(headX, headY);
    ctx.fillStyle = isCalmEink ? "#f4f3ec" : rm.shellA;
    ctx.strokeStyle = ringCol1;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-R * 0.14, R * 0.04, R * 0.28, R * 0.24, 8);
    ctx.fill();
    ctx.stroke();

    if (state.realm === 4) {
      const scarfWave = Math.sin(t * 5.2) * 7;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-R * 0.18, R * 0.1, R * 0.36, R * 0.08);
      ctx.fillStyle = "#dc143c";
      ctx.fillRect(-R * 0.18, R * 0.18, R * 0.36, R * 0.08);
      ctx.beginPath();
      ctx.moveTo(R * 0.16, R * 0.12);
      ctx.quadraticCurveTo(R * 0.34, R * 0.16 + scarfWave, R * 0.44, R * 0.28 + scarfWave);
      ctx.lineTo(R * 0.40, R * 0.36 + scarfWave);
      ctx.quadraticCurveTo(R * 0.28, R * 0.24 + scarfWave, R * 0.14, R * 0.24);
      ctx.closePath();
      ctx.fill();
    }

    ctx.beginPath();
    ctx.ellipse(0, -R * 0.02, R * 0.23, R * 0.26, 0, 0, TAU);
    ctx.fillStyle = isCalmEink ? "#f4f3ec" : rm.shellA;
    ctx.fill();
    ctx.strokeStyle = ringCol1;
    ctx.lineWidth = isCalmEink ? 2.8 : 2.4;
    ctx.stroke();

    // Smooth Criminal Fedora when MJ 45° Lean is ON, or Royal Crown on Staszek / Cosmic / Pantheon!
    if (state.leanVisual > 0.35) {
      ctx.save();
      ctx.rotate(-0.18);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 1.8;
      // Fedora brim
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.2, R * 0.34, R * 0.08, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // Fedora dome + black ribbon
      ctx.beginPath();
      ctx.moveTo(-R * 0.2, -R * 0.2);
      ctx.lineTo(-R * 0.15, -R * 0.42);
      ctx.quadraticCurveTo(0, -R * 0.46, R * 0.15, -R * 0.42);
      ctx.lineTo(R * 0.2, -R * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#111111";
      ctx.fillRect(-R * 0.185, -R * 0.265, R * 0.37, R * 0.055);
      ctx.restore();
    } else if (state.realm === 4 || isPantheon || (state.realm === 0 && state.stage >= 3)) {
      ctx.fillStyle = "#ffd447";
      ctx.strokeStyle = "#8a5a00";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-R * 0.14, -R * 0.22);
      ctx.lineTo(-R * 0.16, -R * 0.37);
      ctx.lineTo(-R * 0.06, -R * 0.28);
      ctx.lineTo(0, -R * 0.41);
      ctx.lineTo(R * 0.06, -R * 0.28);
      ctx.lineTo(R * 0.16, -R * 0.37);
      ctx.lineTo(R * 0.14, -R * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const eyeOffX = R * 0.11;
    const eyeY = -R * 0.07;
    if (state.realm === 1) {
      const vg = ctx.createLinearGradient(-R * 0.22, eyeY - 9, R * 0.22, eyeY + 9);
      vg.addColorStop(0, "#05f7ff");
      vg.addColorStop(0.5, "#ff2a9d");
      vg.addColorStop(1, "#fff258");
      ctx.fillStyle = vg;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-R * 0.21, eyeY - R * 0.07, R * 0.42, R * 0.13, 5);
      ctx.fill();
      ctx.stroke();
    } else {
      for (const side of [-1, 1]) {
        const ex = side * eyeOffX;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = isCalmEink ? "#111111" : ringCol1;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ex, eyeY, R * 0.062, 0, TAU);
        ctx.fill();
        ctx.stroke();

        const dx = bubbleLocalX - (headX + ex);
        const dy = bubbleLocalY - (headY + eyeY);
        const d = Math.hypot(dx, dy) || 1;
        const px = ex + (dx / d) * R * 0.024;
        const py = eyeY + (dy / d) * R * 0.024;
        ctx.fillStyle = state.stage >= 4 ? "#ff2a7f" : "#111111";
        ctx.beginPath();
        ctx.arc(px, py, R * 0.03, 0, TAU);
        ctx.fill();
      }
    }

    // STAGE 4+ TWIN COSMIC EYE LASER BEAMS!
    if (state.stage >= 4 && !isCalmEink) {
      ctx.save();
      const beamLen = Math.max(state.w, state.h) * 0.9;
      for (const side of [-1, 1]) {
        const ex = side * eyeOffX;
        const beamAng = -Math.PI * 0.5 + side * 0.28 + Math.sin(t * 7 + side) * 0.05;
        const bx2 = ex + Math.cos(beamAng) * beamLen;
        const by2 = eyeY + Math.sin(beamAng) * beamLen;
        ctx.strokeStyle = side < 0 ? rm.accent : rm.accent2;
        ctx.lineWidth = 7 + state.overdrive * 1.3;
        ctx.globalAlpha = 0.34;
        ctx.beginPath();
        ctx.moveTo(ex, eyeY);
        ctx.lineTo(bx2, by2);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.4;
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.moveTo(ex, eyeY);
        ctx.lineTo(bx2, by2);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    // --- FACETED 3D SHELL CARAPACE ---
    const shellGrad = ctx.createRadialGradient(-R * 0.25, -R * 0.25, R * 0.1, 0, 0, R);
    if (isIllegalEink) {
      shellGrad.addColorStop(0, `hsl(${(t * 150) % 360}, 95%, 52%)`);
      shellGrad.addColorStop(1, `hsl(${(t * 150 + 130) % 360}, 95%, 36%)`);
    } else {
      shellGrad.addColorStop(0, rm.shellA);
      shellGrad.addColorStop(1, rm.shellB);
    }

    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.92, R * 0.98, 0, 0, TAU);
    ctx.fillStyle = shellGrad;
    ctx.fill();
    ctx.lineWidth = isCalmEink ? 3.5 : 3.0;
    ctx.strokeStyle = ringCol1;
    if (!isCalmEink) {
      ctx.shadowColor = ringCol1;
      ctx.shadowBlur = 14 + state.lockStrength * 18;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 12 Marginal Scute Facets
    ctx.save();
    ctx.strokeStyle = isCalmEink ? "#111111" : ringCol1;
    ctx.globalAlpha = isCalmEink ? 0.85 : 0.45 + state.lockStrength * 0.4;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * R * 0.56, Math.sin(a) * R * 0.56);
      ctx.lineTo(Math.cos(a) * R * 0.91, Math.sin(a) * R * 0.97);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.75, R * 0.8, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Tesla Coils + Live Midpoint-Displacement Lightning Arcs!
    if (state.realm === 2 || isPantheon || (state.stage >= 3 && state.overdrive >= 4.0 && !isCalmEink)) {
      const coils = [[-R * 0.72, -R * 0.12], [R * 0.72, -R * 0.12], [0, R * 0.78]];
      ctx.save();
      for (const [kx, ky] of coils) {
        ctx.fillStyle = "#c98542";
        ctx.strokeStyle = "#7cf7ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(kx, ky, R * 0.08, 0, TAU);
        ctx.fill();
        ctx.stroke();
        const arcProb = (state.realm === 2 || isPantheon) ? 0.65 + state.lockStrength * 0.35 : 0.45;
        if (Math.random() < arcProb) {
          ctx.lineWidth = 2.1;
          ctx.shadowColor = "#7cf7ff";
          ctx.shadowBlur = 14;
          drawLightning(ctx, kx, ky, bubbleLocalX, bubbleLocalY, 24, 4, "#ffffff");
          ctx.lineWidth = 1.1;
          drawLightning(ctx, kx, ky, bubbleLocalX, bubbleLocalY, 32, 4, "#7cf7ff");
        }
      }
      ctx.restore();
    }

    // Orbiting Golden Pierogi (Realm 4 Staszek & Realm 7 Pantheon!)
    if (state.realm === 4 || isPantheon) {
      for (let i = 0; i < 6; i++) {
        const a = t * (1.1 + state.lockStrength * 1.4) + (i / 6) * TAU;
        const px = Math.cos(a) * R * 1.12;
        const py = Math.sin(a) * R * 1.12;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a + Math.PI * 0.5);
        ctx.fillStyle = "#f4cb77";
        ctx.strokeStyle = "#a66314";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.1, Math.PI, 0);
        ctx.quadraticCurveTo(0, R * 0.05, -R * 0.1, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // --- PRIMARY 2D BULLSEYE TOROIDAL SPIRIT VIAL ---
    const bgVial = ctx.createRadialGradient(0, 0, 2, 0, 0, vialR);
    if (isCalmEink) {
      bgVial.addColorStop(0, "#ffffff");
      bgVial.addColorStop(1, "#e8e6dd");
    } else if (isIllegalEink) {
      bgVial.addColorStop(0, "#ffffff");
      bgVial.addColorStop(0.45, `hsl(${(t * 260) % 360}, 100%, 56%)`);
      bgVial.addColorStop(1, "#120424");
    } else {
      bgVial.addColorStop(0, state.lockStrength > 0.3 ? "#134736" : "#071b26");
      bgVial.addColorStop(0.75, "#040d17");
      bgVial.addColorStop(1, "#02060c");
    }
    ctx.beginPath();
    ctx.arc(0, 0, vialR, 0, TAU);
    ctx.fillStyle = bgVial;
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = state.lockStrength > 0.4 ? "#39ff88" : ringCol2;
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = isCalmEink ? "#111111" : "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1.1;
    for (const frac of [0.22, 0.46, 0.72]) {
      ctx.beginPath();
      ctx.arc(0, 0, vialR * frac, 0, TAU);
      ctx.stroke();
    }
    ctx.strokeStyle = isCalmEink ? "#111111" : (state.lockStrength > 0.35 ? "#39ff88" : ringCol1);
    ctx.lineWidth = state.lockStrength > 0.35 ? 2.2 : 1.3;
    ctx.beginPath();
    ctx.moveTo(-vialR * 0.92, 0); ctx.lineTo(vialR * 0.92, 0);
    ctx.moveTo(0, -vialR * 0.92); ctx.lineTo(0, vialR * 0.92);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, vialR - 2, 0, TAU);
    ctx.clip();
    for (const mb of microBubbles) {
      const mx = (mb.x * 0.4 + state.bx * 0.55) * vialR * 0.78 + Math.sin(t * 2 + mb.phase) * 3;
      const my = (mb.y * 0.4 + state.by * 0.55) * vialR * 0.78 + Math.cos(t * 1.7 + mb.phase) * 3;
      ctx.fillStyle = isCalmEink ? "rgba(17,17,17,0.35)" : "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.arc(mx, my, mb.r, 0, TAU);
      ctx.fill();
    }

    // MAIN VISCOUS SPIRIT BUBBLE
    const bSpeed = Math.hypot(state.bvx, state.bvy);
    const stretch = 1 + clamp(bSpeed * 0.22, 0, 0.36);
    const squash = 1 / Math.sqrt(stretch);
    const bAng = bSpeed > 0.02 ? Math.atan2(state.bvy, state.bvx) : 0;
    const bRad = vialR * 0.2;

    ctx.save();
    ctx.translate(bubbleLocalX, bubbleLocalY);
    ctx.rotate(bAng);
    ctx.scale(stretch, squash);

    const bCol = isCalmEink
      ? "#111111"
      : (isIllegalEink
          ? `hsl(${(t * 320) % 360}, 100%, 60%)`
          : (state.lockStrength > 0.35 ? "#39ff88" : rm.bubble));
    if (!isCalmEink) {
      ctx.shadowColor = bCol;
      ctx.shadowBlur = 18 + state.lockStrength * 22;
    }
    const bgB = ctx.createRadialGradient(-bRad * 0.3, -bRad * 0.3, 1, 0, 0, bRad);
    bgB.addColorStop(0, "#ffffff");
    bgB.addColorStop(0.35, bCol);
    bgB.addColorStop(1, isCalmEink ? "#000000" : rm.accent2);
    ctx.fillStyle = bgB;
    ctx.beginPath();
    ctx.arc(0, 0, bRad, 0, TAU);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.ellipse(-bRad * 0.28, -bRad * 0.28, bRad * 0.36, bRad * 0.18, -0.5, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Steve Jobs Liquid-Glass Specular Dome Sheen
    if (!isCalmEink) {
      const glass = ctx.createLinearGradient(-vialR, -vialR, vialR * 0.5, vialR * 0.5);
      glass.addColorStop(0, "rgba(255,255,255,0.36)");
      glass.addColorStop(0.35, "rgba(255,255,255,0.06)");
      glass.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glass;
      ctx.beginPath();
      ctx.arc(0, 0, vialR, 0, TAU);
      ctx.fill();
    }
    ctx.restore(); // end vial clip

    // Sabotage Speech Bubble
    if (state.time < state.sabotageQuipUntil && state.sabotageQuip) {
      ctx.save();
      ctx.rotate(-turtleRot);
      const qx = R * 0.72, qy = -R * 1.1;
      ctx.font = "800 11px ui-monospace, monospace";
      const tw = ctx.measureText(state.sabotageQuip).width;
      ctx.fillStyle = isCalmEink ? "#ffffff" : "rgba(8, 10, 24, 0.92)";
      ctx.strokeStyle = ringCol1;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(qx - tw * 0.5 - 10, qy - 13, tw + 20, 24, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isCalmEink ? "#111111" : "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.sabotageQuip, qx, qy - 1);
      ctx.restore();
    }

    ctx.restore(); // end turtle transform

    // Newton Optical Prism Rainbow Beam + Force Vectors (drawn cleanly over the bubble refraction point!)
    if (state.scienceMode || isPantheon) {
      drawNewtonPrismAndVectors(ctx, cx, cy, R, bubbleWorldX, bubbleWorldY, rollRad, t);
    }

    // Front half of 3D Gyroscope Gimbal Rings
    drawGimbalRing(ctx, cx, cy, R * 1.30, g1rx, g1ry, rollRad * 0.3, ringCol1, 0.85, 2.5, true, "front");
    drawGimbalRing(ctx, cx, cy, R * 1.16, g2rx, g2ry, -rollRad * 0.25, ringCol2, 0.78, 1.9, false, "front");
    drawGimbalRing(ctx, cx, cy, R * 1.42, g3rx, g3ry, t * 0.18, ringCol1, 0.52, 1.4, true, "front");

    // Stage 4+ Orbiting 3D Platonic Octahedrons
    if ((state.stage >= 4 || isPantheon) && !isCalmEink) {
      for (let i = 0; i < 4; i++) {
        const oa = t * 0.95 + (i / 4) * TAU;
        const ox = cx + Math.cos(oa) * R * 1.66;
        const oy = cy + Math.sin(oa) * R * 1.24;
        drawOctahedron(ctx, ox, oy, R * 0.15, t * 1.6 + i, t * 1.2, i % 2 === 0 ? rm.accent : rm.accent2);
      }
    }
  }

  // --- DRAW 1D SHALLOW-WATER LIQUID SLOSH TORPEDO VIAL ---
  function drawTorpedoSloshVial(ctx, cx, y, width, height, rollDeg, t) {
    const rm = REALMS[state.realm];
    const isCalmEink = state.realm === 5 && state.lockStrength < 0.05;
    const isIllegalEink = state.realm === 5 && state.lockStrength >= 0.05;
    const left = cx - width * 0.5;
    const rad = height * 0.5;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left, y, width, height, rad);
    ctx.fillStyle = isCalmEink ? "#ffffff" : "rgba(4, 12, 22, 0.86)";
    ctx.fill();
    ctx.clip();

    const N = state.sloshN;
    ctx.beginPath();
    ctx.moveTo(left, y + height);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const wx = left + u * width;
      const slopeTilt = (u - 0.5) * clamp(rollDeg, -35, 35) * 0.55;
      const wy = y + height * 0.44 + slopeTilt + state.sloshH[i] * height * 0.55;
      ctx.lineTo(wx, wy);
    }
    ctx.lineTo(left + width, y + height);
    ctx.closePath();

    const liqGrad = ctx.createLinearGradient(left, y, left + width, y + height);
    if (isCalmEink) {
      liqGrad.addColorStop(0, "rgba(17,17,17,0.16)");
      liqGrad.addColorStop(1, "rgba(17,17,17,0.26)");
    } else if (isIllegalEink) {
      liqGrad.addColorStop(0, `hsla(${(t * 200) % 360}, 95%, 55%, 0.6)`);
      liqGrad.addColorStop(0.5, `hsla(${(t * 200 + 120) % 360}, 95%, 55%, 0.6)`);
      liqGrad.addColorStop(1, `hsla(${(t * 200 + 240) % 360}, 95%, 55%, 0.6)`);
    } else {
      liqGrad.addColorStop(0, rm.accent2 + "55");
      liqGrad.addColorStop(0.5, (state.lockStrength > 0.35 ? "#39ff88" : rm.accent) + "66");
      liqGrad.addColorStop(1, rm.accent2 + "55");
    }
    ctx.fillStyle = liqGrad;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const wx = left + u * width;
      const slopeTilt = (u - 0.5) * clamp(rollDeg, -35, 35) * 0.55;
      const wy = y + height * 0.44 + slopeTilt + state.sloshH[i] * height * 0.55;
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.strokeStyle = isCalmEink ? "#111111" : "#ffffffbb";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const bx = cx + clamp(state.bx, -0.92, 0.92) * (width * 0.44);
    const by = y + height * 0.5;
    const bw = height * 0.62;
    const bh = height * 0.34;
    ctx.fillStyle = isCalmEink ? "#111111" : (state.lockStrength > 0.35 ? "#39ff88" : rm.bubble);
    if (!isCalmEink) {
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 12;
    }
    ctx.beginPath();
    ctx.ellipse(bx, by, bw, bh, 0, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.beginPath();
    ctx.ellipse(bx - bw * 0.22, by - bh * 0.25, bw * 0.42, bh * 0.24, 0, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = isCalmEink ? "#111111" : "rgba(255,255,255,0.42)";
    ctx.lineWidth = 1;
    for (let i = -10; i <= 10; i++) {
      const tx = cx + (i / 10) * (width * 0.44);
      const major = i % 5 === 0;
      ctx.beginPath();
      ctx.moveTo(tx, y); ctx.lineTo(tx, y + (major ? 10 : 5));
      ctx.moveTo(tx, y + height); ctx.lineTo(tx, y + height - (major ? 10 : 5));
      ctx.stroke();
    }
    ctx.strokeStyle = isCalmEink ? "#111111" : (state.lockStrength > 0.35 ? "#39ff88" : rm.accent);
    ctx.lineWidth = 2.2;
    const gap = bw + 3;
    ctx.beginPath();
    ctx.moveTo(cx - gap, y); ctx.lineTo(cx - gap, y + height);
    ctx.moveTo(cx + gap, y); ctx.lineTo(cx + gap, y + height);
    ctx.stroke();

    ctx.restore();

    ctx.beginPath();
    ctx.roundRect(left, y, width, height, rad);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = isCalmEink ? "#111111" : (state.lockStrength > 0.35 ? "#39ff88" : rm.accent);
    ctx.stroke();
  }

  // --- AVIATION HORIZON + FROSTED OBSIDIAN TELEMETRY CAPSULE + SEISMOGRAPH ---
  function drawAviationAndTelemetry(ctx, cx, cy, R, rollRad, pitchRad, totalDeg, t) {
    const rm = REALMS[state.realm];
    const grav = GRAVITIES[state.gravIdx];
    const isCalmEink = state.realm === 5 && state.lockStrength < 0.05;
    const ink = isCalmEink ? "#111111" : "#f7f4e9";
    const subInk = isCalmEink ? "#44433d" : "rgba(247,244,233,0.74)";
    const accent = isCalmEink ? "#111111" : (state.lockStrength > 0.35 ? "#39ff88" : rm.accent);
    const accent2 = isCalmEink ? "#333333" : rm.accent2;

    // 1. Aviation Artificial Horizon
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-rollRad);
    ctx.strokeStyle = isCalmEink ? "rgba(17,17,17,0.22)" : "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.2;
    const span = Math.min(state.w, state.h) * 0.45;
    ctx.beginPath();
    ctx.moveTo(-span, 0); ctx.lineTo(-R * 1.48, 0);
    ctx.moveTo(R * 1.48, 0); ctx.lineTo(span, 0);
    ctx.stroke();
    const pitchPx = clamp(state.pitch * 3.4, -R * 0.85, R * 0.85);
    for (const deg of [-20, -10, 10, 20]) {
      const py = pitchPx + deg * 3.4;
      if (Math.abs(py) > span * 0.82) continue;
      const hw = deg % 20 === 0 ? 26 : 15;
      ctx.beginPath();
      ctx.moveTo(-R * 1.56 - hw, py); ctx.lineTo(-R * 1.56, py);
      ctx.moveTo(R * 1.56, py); ctx.lineTo(R * 1.56 + hw, py);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Torpedo Slosh Vial + Steve-Jobs Frosted Obsidian Precision Readout Capsule
    const compact = state.w < 680;
    const vialW = Math.min(state.w - 30, compact ? 320 : 440);
    const vialH = compact ? 28 : 32;
    const dockReserve = state.cinemaMode ? 24 : (compact ? 168 : 154);
    const vialY = Math.min(state.h - dockReserve - vialH - 40, cy + R * 1.25);

    drawTorpedoSloshVial(ctx, cx, vialY, vialW, vialH, state.roll, t);

    const slopePct = Math.tan(totalDeg * DEG2RAD) * 100;
    const natoMils = totalDeg * (6400 / 360);
    const readoutY = vialY + vialH + 22;

    ctx.save();
    const degStr = `${totalDeg < 0.05 ? "0.00" : totalDeg.toFixed(2)}°`;
    const statLine = compact
      ? `${degStr}${state.leanMode ? " SMOOTH" : ""}  X:${state.roll >= 0 ? "+" : ""}${state.roll.toFixed(1)}°  Y:${state.pitch >= 0 ? "+" : ""}${state.pitch.toFixed(1)}°  ${natoMils.toFixed(0)}mil`
      : `${degStr}${state.leanMode ? " (45° SMOOTH)" : ""}  ·  ROLL ${state.roll >= 0 ? "+" : ""}${state.roll.toFixed(2)}°  ·  PITCH ${state.pitch >= 0 ? "+" : ""}${state.pitch.toFixed(2)}°  ·  SLOPE ${Math.min(999, slopePct).toFixed(1)}%  ·  ${natoMils.toFixed(1)} MILS`;

    ctx.font = `900 ${compact ? 13 : 16}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    const tw = ctx.measureText(statLine).width;
    const pillW = Math.min(state.w - 16, tw + 28);
    const pillH = compact ? 26 : 30;
    ctx.fillStyle = isCalmEink ? "rgba(244,243,236,0.95)" : "rgba(6, 8, 22, 0.84)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cx - pillW * 0.5, readoutY - pillH * 0.5, pillW, pillH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = accent;
    ctx.fillText(statLine, cx, readoutY + 0.5);

    // 3. Side Telemetry Cards (Desktop) or Compact Seismograph
    if (!compact) {
      // Right: Live CRT Seismograph + Relativistic Gravity Telemetry
      const oscW = 192, oscH = 92;
      const oscX = state.w - oscW - 16;
      const oscY = Math.max(96, cy - oscH * 0.5);

      ctx.fillStyle = isCalmEink ? "rgba(244,243,236,0.92)" : "rgba(6, 10, 22, 0.78)";
      ctx.strokeStyle = isCalmEink ? "#111111" : "rgba(255,255,255,0.24)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(oscX, oscY, oscW, oscH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = isCalmEink ? "rgba(17,17,17,0.18)" : "rgba(255,255,255,0.14)";
      ctx.beginPath();
      ctx.moveTo(oscX + 6, oscY + 46);
      ctx.lineTo(oscX + oscW - 6, oscY + 46);
      ctx.stroke();

      const plotTrace = (arr, color) => {
        ctx.beginPath();
        for (let i = 0; i < state.histMax; i++) {
          const idx = (state.histPtr + i) % state.histMax;
          const x = oscX + 6 + (i / (state.histMax - 1)) * (oscW - 12);
          const norm = clamp(arr[idx] / 25, -1, 1);
          const y = oscY + 46 - norm * 22;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      };
      plotTrace(state.histR, accent2);
      plotTrace(state.histP, accent);

      ctx.textAlign = "left";
      ctx.font = "800 10px ui-monospace, monospace";
      ctx.fillStyle = subInk;
      ctx.fillText(`SEISMOGRAPH · ${state.rmsMrad.toFixed(1)} mrad`, oscX + 9, oscY + 13);
      ctx.fillStyle = accent;
      ctx.fillText(`GRAV: ${grav.name} (${grav.g.toFixed(2)}g)`, oscX + 9, oscY + 78);

      // Left: Ascension + Einstein Time Dilation Card
      const lx = 16, lw = 192, lh = 92;
      const ly = Math.max(96, cy - lh * 0.5);
      ctx.fillStyle = isCalmEink ? "rgba(244,243,236,0.92)" : "rgba(6, 10, 22, 0.78)";
      ctx.strokeStyle = isCalmEink ? "#111111" : (state.stage >= 3 ? accent : "rgba(255,255,255,0.24)");
      ctx.lineWidth = state.stage >= 3 ? 2 : 1.3;
      ctx.beginPath();
      ctx.roundRect(lx, ly, lw, lh, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = subInk;
      ctx.fillText("ASCENSION & RELATIVITY", lx + 10, ly + 15);
      ctx.fillStyle = accent;
      ctx.font = "900 12.5px ui-monospace, monospace";
      const stageNames = ["SEEKING 0.00°", "I · APPROACH", "II · CONVERGE", "III · LOCKED!", "IV · TRANSCEND", "V · VIII WONDER"];
      ctx.fillText(stageNames[state.stage], lx + 10, ly + 35);
      ctx.fillStyle = ink;
      ctx.font = "700 10.5px ui-monospace, monospace";
      ctx.fillText(`HOLD: ${state.holdSec.toFixed(2)}s  BEST: ${state.bestHoldSec.toFixed(2)}s`, lx + 10, ly + 55);
      ctx.fillStyle = subInk;
      ctx.fillText(`TIME DIL: ${grav.dilation}  HDG:${Math.round(state.azimuth)}°`, lx + 10, ly + 75);
    }

    ctx.restore();
  }

  // --- STEP PHYSICS, SHOWCASE, SABOTAGE, ASCENSION ---
  function step(dt) {
    state.time += dt;
    const t = state.time;
    const grav = GRAVITIES[state.gravIdx];

    // Smoothly animate MJ 45° Smooth Criminal Lean
    const targetLean = state.leanMode ? 1.0 : 0.0;
    state.leanVisual += (targetLean - state.leanVisual) * (1 - Math.exp(-dt * 6.5));
    if (state.leanVisual > 0.35 && Math.random() < 0.35) {
      // Shimmering Moonwalk silver glitter trail!
      spawnBurst(state.w * 0.5 + (Math.random() - 0.5) * 140, state.h * 0.55 + (Math.random() - 0.5) * 60, 1, {
        minSpd: 15, maxSpd: 75, lift: 55, gravity: 40, life: 0.9, colors: ["#ffffff", "#d8ecff", "#ffe066"]
      });
    }

    // 1. Auto-Showcase Choreographed Demo
    if (state.showcase) {
      state.showcaseTimer += dt;
      const phase = state.showcaseTimer % 11.5;
      if (phase < 3.0) {
        const u = phase / 3.0;
        state.rawRoll = Math.sin(u * TAU * 1.25) * 26 * (1 - u * 0.55);
        state.rawPitch = Math.cos(u * TAU * 1.1) * 18 * (1 - u * 0.55);
      } else if (phase < 4.3) {
        const u = (phase - 3.0) / 1.3;
        const ease = Math.pow(1 - u, 3);
        state.rawRoll = state.rawRoll * ease;
        state.rawPitch = state.rawPitch * ease;
      } else if (phase < 9.6) {
        state.rawRoll = Math.sin(t * 9) * 0.03;
        state.rawPitch = Math.cos(t * 7) * 0.03;
      } else {
        const u = (phase - 9.6) / 1.9;
        state.rawRoll = Math.sin(u * Math.PI) * 24;
        state.rawPitch = -Math.sin(u * Math.PI) * 14;
      }
      if (Math.floor(state.showcaseTimer / 11.5) !== Math.floor((state.showcaseTimer - dt) / 11.5)) {
        setRealm(state.realm + 1);
      }
    }

    // 2. Ocean Storm Swell Perturbation
    let stormR = 0, stormP = 0;
    if (state.storm) {
      stormR = Math.sin(t * 1.65) * 9.5 + Math.sin(t * 3.7) * 3.4;
      stormP = Math.cos(t * 1.28) * 6.8 + Math.sin(t * 2.9) * 2.5;
    }

    // 3. Live Turtle Sabotage
    if (state.sabotage) {
      const dist = Math.hypot(state.roll, state.pitch);
      if (t >= state.nextSabotageAt) {
        const nearZero = dist < 2.2;
        const kick = nearZero ? (5.5 + Math.random() * 7.5) : (2.2 + Math.random() * 3.5);
        const dir = Math.random() < 0.5 ? -1 : 1;
        state.sabotageImpulseR += dir * kick;
        state.sabotageImpulseP += (Math.random() - 0.5) * kick * 0.8;
        state.nextSabotageAt = t + (nearZero ? 1.4 + Math.random() * 1.6 : 2.8 + Math.random() * 2.4);
        const quips = nearZero
          ? ["*ACHOO!*", "*wiggles flipper*", "almost had 0.00°!", "too calm!!", "slight shell itch..."]
          : ["*blinks slowly*", "*shifts foot*", "hmm, bubble!"];
        state.sabotageQuip = quips[Math.floor(Math.random() * quips.length)];
        state.sabotageQuipUntil = t + 1.5;
        synth.playSabotage();
      }
      state.sabotageImpulseR *= Math.exp(-dt * 2.1);
      state.sabotageImpulseP *= Math.exp(-dt * 2.1);
    } else {
      state.sabotageImpulseR = 0;
      state.sabotageImpulseP = 0;
    }

    // 4. Target & Filter
    const targetR = state.holdFrozen ? state.frozenRoll : (state.rawRoll - state.tareRoll + stormR + state.sabotageImpulseR);
    const targetP = state.holdFrozen ? state.frozenPitch : (state.rawPitch - state.tarePitch + stormP + state.sabotageImpulseP);
    const smooth = 1 - Math.exp(-dt * 15);
    state.prevRoll = state.roll;
    state.prevPitch = state.pitch;
    state.roll += (targetR - state.roll) * smooth;
    state.pitch += (targetP - state.pitch) * smooth;

    const dR = (state.roll - state.prevRoll) / Math.max(dt, 0.001);
    const dP = (state.pitch - state.prevPitch) / Math.max(dt, 0.001);
    state.angSpeed = Math.hypot(dR, dP);

    // 5. Planetary-Gravity Scaled 2D Spring-Fluid Bullseye Physics!
    const targetBx = clamp(state.roll / 22, -0.94, 0.94);
    const targetBy = clamp(state.pitch / 22, -0.94, 0.94);
    const gFactor = clamp(Math.sqrt(grav.g), 0.35, 2.8);
    const kSpring = 46 * gFactor;
    const damp = 8.4 * Math.sqrt(gFactor);
    state.bvx += ((targetBx - state.bx) * kSpring - state.bvx * damp) * dt;
    state.bvy += ((targetBy - state.by) * kSpring - state.bvy * damp) * dt;
    state.bx += state.bvx * dt;
    state.by += state.bvy * dt;
    const bLen = Math.hypot(state.bx, state.by);
    if (bLen > 0.94) {
      state.bx = (state.bx / bLen) * 0.94;
      state.by = (state.by / bLen) * 0.94;
      state.bvx *= -0.35;
      state.bvy *= -0.35;
      synth.playBloop(bLen);
    }

    // 6. Planetary-Gravity Scaled 1D Shallow-Water Wave Slosh Solver!
    const N = state.sloshN;
    const H = state.sloshH;
    const V = state.sloshV;
    const waveSpeed = 115 * clamp(grav.g, 0.2, 3.2);
    const drive = clamp(dR * 0.0032, -0.6, 0.6);
    for (let i = 1; i < N - 1; i++) {
      const lap = H[i - 1] - 2 * H[i] + H[i + 1];
      const u = (i / (N - 1)) - 0.5;
      V[i] += (lap * waveSpeed - H[i] * 8.5 + u * drive * 42) * dt;
      V[i] *= Math.exp(-dt * 2.6);
    }
    for (let i = 1; i < N - 1; i++) {
      H[i] = clamp(H[i] + V[i] * dt, -0.65, 0.65);
    }
    H[0] = H[1] * 0.7;
    H[N - 1] = H[N - 2] * 0.7;
    if (Math.abs(drive) > 0.14) synth.playBloop(Math.abs(drive) * 2.5);

    // 7. Seismograph History & Live RMS Jitter
    state.histR[state.histPtr] = state.roll;
    state.histP[state.histPtr] = state.pitch;
    state.histPtr = (state.histPtr + 1) % state.histMax;
    let sumSq = 0;
    for (let i = 0; i < 30; i++) {
      const idx = (state.histPtr - 1 - i + state.histMax) % state.histMax;
      const dr = state.histR[idx] - state.roll;
      const dp = state.histP[idx] - state.pitch;
      sumSq += dr * dr + dp * dp;
    }
    state.rmsMrad = Math.sqrt(sumSq / 30) * DEG2RAD * 1000;

    // 8. Watchmaker Precision Ticks
    const totalDeg = Math.hypot(state.roll, state.pitch);
    const curInt = Math.round(totalDeg);
    if (curInt !== state.lastIntDeg && curInt <= 30) {
      state.lastIntDeg = curInt;
      if (state.angSpeed > 2.5) synth.playTick(false);
    }
    if (totalDeg < 2.0) {
      const curTenth = Math.round(totalDeg * 5);
      if (curTenth !== state.lastTenthDeg) {
        state.lastTenthDeg = curTenth;
        synth.playTick(true);
      }
    }

    // 9. 5-STAGE 0.00° ASCENSION ENGINE
    const isLocked = totalDeg <= 0.18;
    if (isLocked) {
      state.holdSec += dt;
      if (state.holdSec > state.bestHoldSec) {
        state.bestHoldSec = state.holdSec;
        bestHoldEl.textContent = `${state.bestHoldSec.toFixed(2)}s`;
      }
    } else {
      state.holdSec = Math.max(0, state.holdSec - dt * 4.5);
    }

    let nextStage = 0;
    if (isLocked && state.holdSec >= 4.0) nextStage = 5;
    else if (isLocked && state.holdSec >= 1.5) nextStage = 4;
    else if (isLocked) nextStage = 3;
    else if (totalDeg <= 0.85) nextStage = 2;
    else if (totalDeg <= 3.0) nextStage = 1;

    state.prevStage = state.stage;
    state.stage = nextStage;

    const targetLock = isLocked ? 1.0 : (totalDeg < 2.2 ? (1 - totalDeg / 2.2) * 0.35 : 0);
    const targetAsc = state.stage >= 4 ? (state.stage === 5 ? 1.0 : 0.65) : 0;
    state.lockStrength += (targetLock - state.lockStrength) * (1 - Math.exp(-dt * 8));
    state.ascendStrength += (targetAsc - state.ascendStrength) * (1 - Math.exp(-dt * 4));

    const cx = state.w * 0.5;
    const cy = state.h * 0.5;
    const rm = REALMS[state.realm];

    // Gilded Age Stock Ticker visibility (Carnegie / Vanderbilt / Rockefeller)
    gildedTicker.classList.toggle("visible", state.stage >= 3 || state.realm === 7);

    // Stage transition explosions!
    if (state.stage >= 3 && state.prevStage < 3) {
      document.body.classList.add("level-locked");
      state.flashAlpha = Math.min(0.75, 0.25 + state.overdrive * 0.07);
      state.screenShake = Math.min(18, 5 + state.overdrive * 1.4);
      spawnShockwave(1.3, rm.accent);
      spawnShockwave(0.95, rm.accent2);
      spawnBurst(cx, cy, 95, { confetti: true, turtles: true, notes: true, maxSpd: 440, life: 1.5 });
      synth.playLockFanfare();
    } else if (state.stage < 3 && state.prevStage >= 3) {
      document.body.classList.remove("level-locked");
    }

    if (state.stage === 4 && state.prevStage < 4) {
      spawnShockwave(1.5, "#ffffff");
      spawnBurst(cx, cy, 120, { confetti: true, turtles: true, notes: true, maxSpd: 520, life: 1.8 });
      synth.playTranscendChord();
    }

    if (state.stage === 5 && state.prevStage < 5) {
      spawnShockwave(1.75, "#ffd046");
      spawnBurst(cx, cy, 160, { confetti: true, turtles: true, notes: true, maxSpd: 600, life: 2.1 });
      synth.playBohemianEncore();
      launchFirework();
      launchFirework();
      state.nextFireworkAt = t + 0.42;
    }

    // Visual beat pulse strictly driven by the single 128.00 BPM AudioContext master clock (zero competing drum timer!)
    state.beatPulse *= Math.exp(-dt * 9);
    const clockPulse = synth.consumeBeatPulse();
    if (clockPulse > 0) {
      state.beatPulse = Math.max(state.beatPulse, clockPulse);
    }

    // Continuous fountain & fireworks at Stage 4/5
    if (state.stage >= 4 && Math.random() < (0.28 + state.overdrive * 0.06)) {
      spawnBurst(cx + (Math.random() - 0.5) * 60, cy + (Math.random() - 0.5) * 60, 4, {
        minSpd: 40, maxSpd: 180, lift: 120, gravity: 110, life: 1.2,
        confetti: state.stage === 5, turtles: state.stage === 5, notes: true
      });
    }
    if (state.stage === 5 && t >= state.nextFireworkAt) {
      launchFirework();
      state.nextFireworkAt = t + Math.max(0.24, 0.68 - state.overdrive * 0.042);
    }

    // Ascension Banner copy
    if (state.stage >= 3) {
      ascBanner.classList.add("visible");
      if (state.stage === 3) {
        ascKicker.textContent = `STAGE III · HARMONIC LOCK (${state.holdSec.toFixed(2)}s)`;
        ascTitle.textContent = "ABSOLUTE LEVEL · 0.00°";
      } else if (state.stage === 4) {
        ascKicker.textContent = `STAGE IV · TRANSCENDENCE (${state.holdSec.toFixed(2)}s)`;
        ascTitle.textContent = rm.quip;
      } else {
        ascKicker.textContent = `STAGE V · EIGHTH WONDER OF THE WORLD (${state.holdSec.toFixed(2)}s)`;
        ascTitle.textContent = `★ ${rm.quip} ★`;
      }
      ascLatin.textContent = rm.latin;
    } else {
      ascBanner.classList.remove("visible");
    }

    synth.updateDrone(totalDeg, state.lockStrength, state.ascendStrength, state.overdrive, state.stage);
    const spec = synth.sampleSpectrum();
    state.fftBins = spec.bins;
    state.subPump = spec.sub;
    if (spec.sub > 0.68 && state.stage >= 3) {
      state.screenShake = Math.max(state.screenShake, spec.sub * (3.5 + state.overdrive * 0.65));
    }

    // 10. Step Fireworks, Particles, Shockwaves, Shake & Flash
    state.screenShake *= Math.exp(-dt * 11);
    state.flashAlpha *= Math.exp(-dt * 5.5);

    for (let i = fireworks.length - 1; i >= 0; i--) {
      const fw = fireworks[i];
      fw.x += fw.vx * dt;
      fw.y += fw.vy * dt;
      fw.vy += 320 * dt;
      if (fw.y <= fw.targetY || fw.vy >= -40) {
        spawnBurst(fw.x, fw.y, 46, {
          minSpd: 70, maxSpd: 310, lift: 0, gravity: 160, life: 1.35,
          colors: [fw.color, fw.color2, "#ffffff"],
          confetti: true, turtles: true, notes: true
        });
        synth.playFireworkPop();
        fireworks.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= 0.992;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += dt * 1.45;
      sw.alpha *= Math.exp(-dt * 3.1);
      if (sw.r >= sw.maxR || sw.alpha < 0.02) shockwaves.splice(i, 1);
    }
  }

  // --- MASTER RENDER LOOP ---
  function render() {
    const w = state.w, h = state.h;
    const rollRad = state.roll * DEG2RAD;
    const pitchRad = state.pitch * DEG2RAD;
    const totalDeg = Math.hypot(state.roll, state.pitch);
    const grav = GRAVITIES[state.gravIdx];

    backdrop.render({
      time: state.time,
      rollRad,
      pitchRad,
      speed: state.angSpeed + state.subPump * 4.5,
      lock: state.lockStrength,
      ascend: Math.min(1.0, state.ascendStrength + state.subPump * 0.45),
      overdrive: state.overdrive,
      realm: state.realm,
      grav: grav.warp
    });

    fxCtx.save();
    fxCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    fxCtx.clearRect(0, 0, w, h);

    if (state.screenShake > 0.25) {
      fxCtx.translate(
        (Math.random() - 0.5) * state.screenShake,
        (Math.random() - 0.5) * state.screenShake
      );
    }

    // Generous top & bottom clearance so Ascension Banner NEVER touches the turtle's head or crown!
    const compact = w < 680;
    const topSafe = (state.stage >= 3 || state.realm === 7) ? (compact ? 148 : 162) : (compact ? 74 : 84);
    const dockH = state.cinemaMode ? 26 : (compact ? 172 : 158);
    const usableH = Math.max(220, h - topSafe - dockH);
    const cx = w * 0.5;
    const cy = topSafe + usableH * 0.43;
    const R = clamp(Math.min(w * 0.27, usableH * 0.26), 54, 128);

    // KISS Twin Stadium Pyro Flame Cannons (Stage 3+ or Realm VIII Pantheon!)
    const pyroLevel = state.realm === 7
      ? Math.max(0.55, state.lockStrength)
      : (state.stage >= 3 ? clamp(state.lockStrength * 0.75 + state.ascendStrength * 0.45, 0, 1.2) : 0);
    if (pyroLevel > 0.04 && !(state.realm === 5 && state.lockStrength < 0.05)) {
      drawKissPyroCannons(fxCtx, w, h, pyroLevel, state.time);
    }

    // Radial Ascension God-Rays behind Turtle
    if (state.lockStrength > 0.08 && !(state.realm === 5 && state.lockStrength < 0.05)) {
      const rayCount = 18;
      const maxLen = Math.max(w, h) * 0.72;
      fxCtx.save();
      fxCtx.translate(cx, cy);
      fxCtx.rotate(state.time * 0.28);
      for (let i = 0; i < rayCount; i++) {
        const a = (i / rayCount) * TAU;
        const grad = fxCtx.createRadialGradient(0, 0, R * 0.4, 0, 0, maxLen);
        const col = state.realm === 5
          ? `hsla(${(i * 22 + state.time * 180) % 360}, 100%, 60%, ${0.34 * state.lockStrength})`
          : REALMS[state.realm].accent + Math.round(clamp(state.lockStrength * 88, 10, 95)).toString(16).padStart(2, "0");
        grad.addColorStop(0, col);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        fxCtx.fillStyle = grad;
        fxCtx.beginPath();
        fxCtx.moveTo(0, 0);
        fxCtx.arc(0, 0, maxLen, a - 0.06, a + 0.06);
        fxCtx.closePath();
        fxCtx.fill();
      }
      fxCtx.restore();
    }

    // Expanding Shockwave Rings
    const maxDim = Math.min(w, h);
    for (const sw of shockwaves) {
      fxCtx.save();
      fxCtx.strokeStyle = sw.color;
      fxCtx.globalAlpha = sw.alpha;
      fxCtx.lineWidth = sw.width * (1 - sw.r / sw.maxR) + 1;
      fxCtx.shadowColor = sw.color;
      fxCtx.shadowBlur = 18;
      fxCtx.beginPath();
      fxCtx.arc(cx, cy, sw.r * maxDim * 0.55, 0, TAU);
      fxCtx.stroke();
      fxCtx.restore();
    }

    // World Turtle + Einstein Grid + Newton Prism + Tesla + Laurels + Ophanim + Bullseye Vial
    drawWorldTurtleAndVial(fxCtx, cx, cy, R, rollRad, pitchRad, state.time);

    // Aviation Horizon + 1D Liquid Slosh Vial + Frosted Obsidian Readout + Seismograph
    drawAviationAndTelemetry(fxCtx, cx, cy, R, rollRad, pitchRad, totalDeg, state.time);

    // Fireworks Trails
    for (const fw of fireworks) {
      fxCtx.save();
      fxCtx.strokeStyle = fw.color;
      fxCtx.lineWidth = 3;
      fxCtx.shadowColor = fw.color;
      fxCtx.shadowBlur = 12;
      fxCtx.beginPath();
      fxCtx.moveTo(fw.x, fw.y);
      fxCtx.lineTo(fw.x - fw.vx * 0.04, fw.y - fw.vy * 0.04);
      fxCtx.stroke();
      fxCtx.restore();
    }

    // Pooled Vector Particles (Sparks, Confetti, Vector Mini-Turtles, Vector Eighth-Notes!)
    for (const p of particles) {
      const alpha = clamp(1 - p.life / p.maxLife, 0, 1);
      fxCtx.save();
      fxCtx.globalAlpha = alpha;
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      if (p.kind === "turtle") {
        drawMiniVectorTurtle(fxCtx, p.size, p.color);
      } else if (p.kind === "note") {
        drawVectorNote(fxCtx, p.size, p.color);
      } else if (p.kind === "confetti") {
        fxCtx.fillStyle = p.color;
        fxCtx.fillRect(-p.size * 0.5, -p.size * 0.25, p.size, p.size * 0.5);
      } else {
        fxCtx.fillStyle = p.color;
        fxCtx.shadowColor = p.color;
        fxCtx.shadowBlur = 10;
        fxCtx.beginPath();
        fxCtx.arc(0, 0, p.size, 0, TAU);
        fxCtx.fill();
      }
      fxCtx.restore();
    }

    if (state.flashAlpha > 0.01) {
      fxCtx.fillStyle = `rgba(255, 255, 255, ${state.flashAlpha})`;
      fxCtx.fillRect(0, 0, w, h);
    }

    fxCtx.restore();
  }

  // --- COMMEMORATIVE 1200x1200 LEVEL CERTIFICATE EXPORTER ---
  function exportCertificatePng() {
    const out = document.createElement("canvas");
    out.width = 1200;
    out.height = 1200;
    const c = out.getContext("2d");

    const srcW = glCanvas.width, srcH = glCanvas.height;
    const sSize = Math.min(srcW, srcH);
    c.drawImage(glCanvas, (srcW - sSize) * 0.5, (srcH - sSize) * 0.45, sSize, sSize, 0, 0, 1200, 1200);

    const fW = fxCanvas.width, fH = fxCanvas.height;
    const fSize = Math.min(fW, fH);
    c.drawImage(fxCanvas, (fW - fSize) * 0.5, (fH - fSize) * 0.45, fSize, fSize, 0, 0, 1200, 1200);

    c.strokeStyle = "#ffd046";
    c.lineWidth = 18;
    c.strokeRect(24, 24, 1152, 1152);
    c.strokeStyle = "#00f7ff";
    c.lineWidth = 4;
    c.strokeRect(46, 46, 1108, 1108);

    c.fillStyle = "rgba(6, 7, 20, 0.86)";
    c.fillRect(80, 64, 1040, 122);
    c.strokeStyle = "#ffd046";
    c.lineWidth = 3;
    c.strokeRect(80, 64, 1040, 122);

    c.textAlign = "center";
    c.fillStyle = "#ffd046";
    c.font = "900 36px ui-monospace, monospace";
    c.fillText("CHELONIA PRIMUS IX · LEVEL CERTIFICATE", 600, 116);
    c.fillStyle = "#ffffff";
    c.font = "700 21px ui-monospace, monospace";
    c.fillText(`${REALMS[state.realm].name}  ·  ${GRAVITIES[state.gravIdx].name} GRAVITY`, 600, 158);

    const totalDeg = Math.hypot(state.roll, state.pitch);
    c.fillStyle = "rgba(6, 7, 20, 0.88)";
    c.fillRect(80, 995, 1040, 136);
    c.strokeStyle = "#00f7ff";
    c.lineWidth = 3;
    c.strokeRect(80, 995, 1040, 136);

    c.fillStyle = "#39ff88";
    c.font = "900 32px ui-monospace, monospace";
    c.fillText(`TILT: ${totalDeg.toFixed(2)}°   ·   BEST 0.00° HOLD: ${state.bestHoldSec.toFixed(2)}s`, 600, 1046);
    c.fillStyle = "#ffd046";
    c.font = "700 18px ui-monospace, monospace";
    c.fillText(`ROLL ${state.roll.toFixed(2)}° · PITCH ${state.pitch.toFixed(2)}° · ${(totalDeg * 6400 / 360).toFixed(1)} MILS · CERTIFIED MORE LEVEL THAN @WANDER`, 600, 1096);

    try {
      const a = document.createElement("a");
      a.download = `chelonia-primus-level-${totalDeg.toFixed(2)}deg.png`;
      a.href = out.toDataURL("image/png");
      a.click();
      showToast("Exported 1200×1200 Commemorative Level Certificate PNG!");
    } catch (_) {
      showToast("Certificate snapshot rendered!");
    }
  }

  // --- RESIZE ---
  function onResize() {
    state.w = window.innerWidth;
    state.h = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    backdrop.resize(state.w, state.h, state.dpr);
    fxCanvas.width = Math.max(1, Math.floor(state.w * state.dpr));
    fxCanvas.height = Math.max(1, Math.floor(state.h * state.dpr));
  }
  window.addEventListener("resize", onResize);
  onResize();

  // --- POINTER DRAG TILT ---
  fxCanvas.addEventListener("pointerdown", (e) => {
    state.dragging = true;
    state.showcase = false;
    showcaseBtn.classList.remove("active");
    state.dragStartX = e.clientX;
    state.dragStartY = e.clientY;
    state.dragOriginRoll = state.rawRoll;
    state.dragOriginPitch = state.rawPitch;
    fxCanvas.setPointerCapture(e.pointerId);
    updateSensorBadge();
  });

  fxCanvas.addEventListener("pointermove", (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.dragStartX;
    const dy = e.clientY - state.dragStartY;
    state.rawRoll = clamp(state.dragOriginRoll + dx * 0.14, -45, 45);
    state.rawPitch = clamp(state.dragOriginPitch + dy * 0.14, -45, 45);
  });

  function endDrag() { state.dragging = false; }
  fxCanvas.addEventListener("pointerup", endDrag);
  fxCanvas.addEventListener("pointercancel", endDrag);
  fxCanvas.addEventListener("dblclick", () => snapToZero());

  function snapToZero() {
    state.showcase = false;
    showcaseBtn.classList.remove("active");
    state.rawRoll = state.tareRoll;
    state.rawPitch = state.tarePitch;
    state.sabotageImpulseR = 0;
    state.sabotageImpulseP = 0;
    showToast("Snapped to 0.00° — hold steady for 5-Stage Ascension!");
  }

  function syncAudioBtnUi() {
    const on = synth.enabled;
    audioIcOff.style.display = on ? "none" : "inline-block";
    audioIcOn.style.display = on ? "inline-block" : "none";
    audioBtn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function triggerBassDrop() {
    if (!synth.enabled) {
      synth.setEnabled(true);
      syncAudioBtnUi();
    }
    synth.playNuclearBassDrop();
    state.screenShake = Math.min(22, 10 + state.overdrive * 1.8);
    state.flashAlpha = 0.42;
    const cx = state.w * 0.5, cy = state.h * 0.48;
    spawnShockwave(1.65, REALMS[state.realm].accent);
    spawnShockwave(1.15, REALMS[state.realm].accent2);
    spawnBurst(cx, cy, 110, { confetti: true, turtles: true, notes: true, maxSpd: 540, life: 1.6 });
    showToast("▼ NUCLEAR SUB-BASS DROP: ZIMMER BWAAAM + SKRILLEX GROWL + NERO REESE!");
  }

  // --- STEVE JOBS "ONE MORE THING..." KEYNOTE FINALE! ---
  function triggerOneMoreThing() {
    if (!synth.enabled) {
      synth.setEnabled(true);
      syncAudioBtnUi();
    }
    setRealm(7); // Mega-Mind Pantheon!
    state.scienceMode = true;
    scienceBtn.classList.add("active");
    state.leanMode = true;
    leanBtn.classList.add("active");
    state.gravIdx = 4; // Singularity 99g!
    gravityBtn.textContent = GRAVITIES[4].label;
    gravityBtn.classList.add("active");
    state.overdrive = 6.5;
    overdriveSlider.value = 650;
    overdriveVal.textContent = "650%";
    state.rawRoll = state.tareRoll;
    state.rawPitch = state.tarePitch;
    state.roll = 0;
    state.pitch = 0;
    state.holdSec = Math.max(state.holdSec, 4.1);
    state.stage = 5;
    state.prevStage = 5;
    document.body.classList.add("level-locked");
    state.screenShake = 18;
    spawnShockwave(1.8, "#ffe066");
    spawnShockwave(1.3, "#ff2e93");
    spawnBurst(state.w * 0.5, state.h * 0.48, 170, { confetti: true, turtles: true, notes: true, maxSpd: 620, life: 2.2 });
    launchFirework();
    launchFirework();
    launchFirework();
    synth.playNuclearBassDrop();
    showToast("★ ONE MORE THING: FULL MEGA-MIND PANTHEON + 128 BPM SUB-BASS SYMPHONY! ★");
  }

  // --- KEYBOARD SHORTCUTS ---
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      state.rawRoll = clamp(state.rawRoll - (e.shiftKey ? 1.0 : 0.05), -45, 45);
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      state.rawRoll = clamp(state.rawRoll + (e.shiftKey ? 1.0 : 0.05), -45, 45);
    } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
      state.rawPitch = clamp(state.rawPitch - (e.shiftKey ? 1.0 : 0.05), -45, 45);
    } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
      state.rawPitch = clamp(state.rawPitch + (e.shiftKey ? 1.0 : 0.05), -45, 45);
    } else if (e.key === " ") {
      e.preventDefault();
      snapToZero();
    } else if (e.key === "b" || e.key === "B") {
      triggerBassDrop();
    } else if (e.key >= "1" && e.key <= "8") {
      setRealm(Number(e.key) - 1);
    } else if (e.key === "h" || e.key === "H") {
      toggleCinemaMode();
    }
  });

  function toggleCinemaMode() {
    state.cinemaMode = !state.cinemaMode;
    document.body.classList.toggle("cinema-mode", state.cinemaMode);
    showToast(state.cinemaMode ? "Cinema Mode ON — tap top-right menu button to restore dock" : "Controls dock restored");
  }

  // --- WIRE CONTROLS ---
  document.querySelectorAll(".realm-btn").forEach((btn) => {
    btn.onclick = () => setRealm(Number(btn.dataset.realm));
  });

  audioBtn.onclick = () => {
    const on = synth.setEnabled(!synth.enabled);
    syncAudioBtnUi();
    if (on) {
      synth.playZimmerBwaaam(0.95);
      showToast("SUB-BASS SYMPHONY ON: Skrillex · Deadmau5 · Nero · Mozart · Hans Zimmer!");
    } else {
      showToast("Audio muted");
    }
  };

  hudToggleBtn.onclick = toggleCinemaMode;
  snapZeroBtn.onclick = snapToZero;
  oneMoreBtn.onclick = triggerOneMoreThing;
  bassDropBtn.onclick = triggerBassDrop;

  soundStyleBtn.onclick = () => {
    const st = synth.cycleStyle();
    soundStyleBtn.textContent = st.label;
    if (!synth.enabled) {
      synth.setEnabled(true);
      syncAudioBtnUi();
    }
    if (state.stage < 3) {
      if (st.id === 1) synth.playSkrillexGrowl(0.46875, 6.4);
      else if (st.id === 2) { synth.playMau5Kick(true); synth.playMau5Pluck(293.66); }
      else if (st.id === 3) synth.playZimmerBwaaam(1.0);
      else synth.playNuclearBassDrop();
    }
    showToast(`Audio Engine: ${st.name} (switches cleanly on downbeat)`);
  };

  showcaseBtn.onclick = () => {
    state.showcase = !state.showcase;
    state.showcaseTimer = 2.6;
    showcaseBtn.classList.toggle("active", state.showcase);
    updateSensorBadge();
    showToast(state.showcase ? "Auto-Showcase ON — touring all 8 realms & 0.00° Ascensions!" : "Auto-Showcase paused");
  };

  gravityBtn.onclick = () => {
    state.gravIdx = (state.gravIdx + 1) % GRAVITIES.length;
    const g = GRAVITIES[state.gravIdx];
    gravityBtn.textContent = g.label;
    gravityBtn.classList.toggle("active", state.gravIdx !== 0);
    showToast(`Planetary Gravity: ${g.name} (${g.g}g) · Time Dilation ${g.dilation}`);
  };

  scienceBtn.classList.add("active");
  scienceBtn.onclick = () => {
    state.scienceMode = !state.scienceMode;
    scienceBtn.classList.toggle("active", state.scienceMode);
    showToast(state.scienceMode ? "Einstein Spacetime Grid + Newton Prism Beam ON" : "Relativity & Prism overlay OFF");
  };

  leanBtn.onclick = () => {
    state.leanMode = !state.leanMode;
    leanBtn.classList.toggle("active", state.leanMode);
    showToast(state.leanMode ? "45° Smooth Criminal Anti-Gravity Lean ENGAGED! (HEE-HEE!)" : "Normal vertical posture restored");
  };

  sabotageBtn.onclick = () => {
    state.sabotage = !state.sabotage;
    sabotageBtn.classList.toggle("active", state.sabotage);
    state.nextSabotageAt = state.time + 0.9;
    showToast(state.sabotage ? "LIVE TURTLE SABOTAGE ON — turtle now sneezes & wiggles!" : "Turtle calmed down");
  };

  stormBtn.onclick = () => {
    state.storm = !state.storm;
    stormBtn.classList.toggle("active", state.storm);
    showToast(state.storm ? "Ocean Swell Storm ON — fight the waves!" : "Calm seas restored");
  };

  gyroBtn.onclick = toggleWebGyro;

  tareBtn.onclick = () => {
    if (!state.tared) {
      state.tareRoll = state.rawRoll;
      state.tarePitch = state.rawPitch;
      state.tared = true;
      tareBtn.classList.add("active");
      tareBtn.textContent = "⊕ RESET ZERO";
      showToast(`Tared to relative 0.00° (R:${state.tareRoll.toFixed(1)}°, P:${state.tarePitch.toFixed(1)}°)`);
    } else {
      state.tareRoll = 0;
      state.tarePitch = 0;
      state.tared = false;
      tareBtn.classList.remove("active");
      tareBtn.textContent = "⊕ ZERO HERE";
      showToast("Calibration reset to true Earth gravity");
    }
  };

  holdBtn.onclick = () => {
    state.holdFrozen = !state.holdFrozen;
    if (state.holdFrozen) {
      state.frozenRoll = state.roll;
      state.frozenPitch = state.pitch;
    }
    holdBtn.classList.toggle("active", state.holdFrozen);
    updateSensorBadge();
    showToast(state.holdFrozen ? `Frozen at ${Math.hypot(state.roll, state.pitch).toFixed(2)}°` : "Reading unfrozen");
  };

  certBtn.onclick = exportCertificatePng;

  overdriveSlider.oninput = (e) => {
    const val = Number(e.target.value);
    state.overdrive = val / 100;
    overdriveVal.textContent = `${val}%`;
    if (val >= 900) showToast("OVERDRIVE >900% — GPU RESTRAINING ORDER IMMINENT");
  };

  // URL query param presets
  const qs = new URLSearchParams(window.location.search);
  if (qs.has("realm")) setRealm(Number(qs.get("realm")) || 0);
  else setRealm(0);
  if (qs.get("showcase") === "1") {
    state.showcase = true;
    state.showcaseTimer = 2.4;
    showcaseBtn.classList.add("active");
  }
  if (qs.get("encore") === "1") {
    triggerOneMoreThing();
  }
  updateSensorBadge();

  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    step(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})(window);
