/* CHELONIA PRIMUS IX — WebGL2 Multi-Realm GPU Shader Backdrop Engine
 * 7 full-screen procedural GLSL realms reacting live to (roll, pitch, velocity, lockStrength, ascension, overdrive).
 * Includes automatic WebGL1 / Canvas2D graceful fallback so it works on literally every GPU or E-Ink WebView.
 */
(function (global) {
  "use strict";

  const VERT_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    precision highp float;
    varying vec2 v_uv;

    uniform vec2 u_res;
    uniform float u_time;
    uniform vec2 u_tilt;      // roll, pitch in radians
    uniform float u_speed;    // angular speed
    uniform float u_lock;     // 0..1 level lock intensity
    uniform float u_ascend;   // 0..1 ascension glow intensity
    uniform float u_overdrive;// 0..11 overdrive factor (normalized /100)
    uniform float u_realm;    // 0..7
    uniform float u_grav;     // gravitational warp multiplier (1.0 = Earth, 4.0 = Black Hole)

    const float PI = 3.14159265359;

    mat2 rot(float a) {
      float c = cos(a), s = sin(a);
      return mat2(c, -s, s, c);
    }

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.52;
      mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
      for (int i = 0; i < 5; i++) {
        v += amp * noise(p);
        p = m * p;
        amp *= 0.5;
      }
      return v;
    }

    vec3 hsv2rgb(vec3 c) {
      vec4 K = vec4(1.0, 2.0/3.0, 1.0/3.0, 3.0);
      vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
      return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
    }

    // Voronoi for underwater bio-caustics
    float voronoi(vec2 x) {
      vec2 n = floor(x);
      vec2 f = fract(x);
      float md = 8.0;
      for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
          vec2 g = vec2(float(i), float(j));
          vec2 o = vec2(hash(n + g), hash(n + g + 17.3));
          o = 0.5 + 0.45 * sin(u_time * 1.15 + 6.2831 * o);
          vec2 r = g + o - f;
          float d = dot(r, r);
          md = min(md, d);
        }
      }
      return sqrt(md);
    }

    // 4x4 Bayer threshold for authentic E-Ink ordered dithering
    float bayer4(vec2 px) {
      vec2 p = mod(floor(px), 4.0);
      int idx = int(p.x) + int(p.y) * 4;
      if (idx == 0) return 0.0/16.0;
      if (idx == 1) return 8.0/16.0;
      if (idx == 2) return 2.0/16.0;
      if (idx == 3) return 10.0/16.0;
      if (idx == 4) return 12.0/16.0;
      if (idx == 5) return 4.0/16.0;
      if (idx == 6) return 14.0/16.0;
      if (idx == 7) return 6.0/16.0;
      if (idx == 8) return 3.0/16.0;
      if (idx == 9) return 11.0/16.0;
      if (idx == 10) return 1.0/16.0;
      if (idx == 11) return 9.0/16.0;
      if (idx == 12) return 15.0/16.0;
      if (idx == 13) return 7.0/16.0;
      if (idx == 14) return 13.0/16.0;
      return 5.0/16.0;
    }

    // REALM 0: COSMIC WORLD TURTLE
    vec3 realmCosmic(vec2 p, float r, float ang, float od) {
      vec2 q = rot(-u_tilt.x * 0.45) * (p + u_tilt * vec2(0.18, -0.18));
      // Gravitational lens pinch toward center when approaching level
      float lens = 1.0 - (0.24 * u_lock) * exp(-r * r * 5.0);
      vec2 lp = q * lens;

      float n1 = fbm(lp * 2.1 + vec2(u_time * 0.05, -u_time * 0.03));
      float n2 = fbm(lp * 3.8 + vec2(n1 * 2.2, u_time * 0.07));
      float nebula = smoothstep(0.18, 0.92, n2);

      vec3 col = mix(vec3(0.015, 0.014, 0.06), vec3(0.08, 0.04, 0.24), nebula);
      col += vec3(0.02, 0.28, 0.42) * pow(max(0.0, n1 * n2), 1.7) * (0.9 + od * 0.16);
      col += vec3(0.85, 0.56, 0.14) * pow(max(0.0, fbm(lp * 5.2 - u_time * 0.09)), 3.2) * (0.55 + u_lock * 1.1);

      // Multi-layer parallax twinkling starfield
      for (int layer = 0; layer < 2; layer++) {
        float sc = layer == 0 ? 19.0 : 37.0;
        vec2 sp = (lp + u_tilt * (layer == 0 ? 0.28 : 0.46)) * sc;
        vec2 id = floor(sp);
        vec2 gv = fract(sp) - 0.5;
        float h = hash(id + float(layer) * 91.7);
        if (h > 0.84) {
          vec2 off = vec2(fract(h * 19.3) - 0.5, fract(h * 47.1) - 0.5) * 0.65;
          float d = length(gv - off);
          float tw = 0.55 + 0.45 * sin(u_time * (2.5 + h * 5.0) + h * 60.0);
          float star = smoothstep(0.14, 0.0, d) * tw;
          vec3 scol = mix(vec3(0.75, 0.92, 1.0), vec3(1.0, 0.86, 0.52), fract(h * 13.1));
          col += scol * star * 1.4;
        }
      }

      // Sacred geometry astrolabe rays & golden halo
      float rays = pow(max(0.0, cos(ang * 12.0 + u_time * 0.45)), 8.0);
      float fineRays = pow(max(0.0, cos(ang * 24.0 - u_time * 0.7)), 14.0);
      float halo = exp(-abs(r - 0.42) * 14.0) * (0.28 + u_lock * 0.95);
      col += vec3(1.0, 0.82, 0.34) * (rays * 0.18 + fineRays * 0.12) * exp(-r * 1.65) * (0.4 + u_lock * 1.6 + u_ascend * 1.5);
      col += vec3(0.25, 0.92, 1.0) * halo * 0.55;
      col += vec3(1.0, 0.86, 0.42) * exp(-r * 3.1) * (0.16 + u_lock * 0.58 + u_ascend * 0.65);

      return col;
    }

    // REALM 1: 1984 VAPORWAVE OUTRUN
    vec3 realmVapor(vec2 p, float r, float ang, float od) {
      vec2 tp = rot(-u_tilt.x * 0.65) * p;
      float horizon = clamp(-0.08 + u_tilt.y * 0.42, -0.45, 0.35);

      // Sky gradient
      vec3 skyTop = vec3(0.06, 0.02, 0.22);
      vec3 skyMid = vec3(0.46, 0.07, 0.58);
      vec3 skyLow = vec3(1.0, 0.22, 0.56);
      float skyT = clamp((tp.y - horizon) * 1.45, 0.0, 1.0);
      vec3 col = mix(skyLow, mix(skyMid, skyTop, smoothstep(0.22, 0.95, skyT)), smoothstep(0.0, 0.5, skyT));

      // Retro banded synthwave sun
      vec2 sunPos = vec2(0.0, horizon + 0.27);
      float sd = length(tp - sunPos);
      if (sd < 0.29) {
        float sunGrad = clamp((tp.y - (sunPos.y - 0.29)) / 0.58, 0.0, 1.0);
        vec3 sunCol = mix(vec3(1.0, 0.16, 0.48), vec3(1.0, 0.95, 0.32), sunGrad);
        float cut = step(0.16 + (1.0 - sunGrad) * 0.42, fract((tp.y - horizon) * 26.0 - u_time * 0.55));
        float bandMask = tp.y < sunPos.y + 0.04 ? cut : 1.0;
        col = mix(col, sunCol, smoothstep(0.29, 0.282, sd) * bandMask);
      }
      col += vec3(1.0, 0.3, 0.65) * exp(-sd * 5.2) * (0.42 + u_lock * 0.65);

      // Perspective neon laser grid below horizon
      if (tp.y < horizon) {
        float depth = 0.24 / max(0.012, (horizon - tp.y));
        vec2 gridUv = vec2(tp.x * depth * 1.35, depth - u_time * (2.6 + od * 0.45));
        vec2 g = abs(fract(gridUv - 0.5) - 0.5) / max(vec2(0.02), AA_FWIDTH(gridUv));
        float line = 1.0 - min(min(g.x, g.y), 1.0);
        float fade = exp(-depth * 0.16);
        vec3 floorCol = vec3(0.05, 0.01, 0.14);
        vec3 gridCol = mix(vec3(0.02, 0.96, 1.0), vec3(1.0, 0.18, 0.72), 0.5 + 0.5 * sin(depth * 0.5 - u_time * 2.0));
        col = mix(floorCol, gridCol * (1.2 + u_lock * 0.8), clamp(line * fade * 1.35, 0.0, 1.0));
        col += vec3(1.0, 0.2, 0.65) * exp(-(horizon - tp.y) * 16.0) * 0.7;
      }

      // CRT scanlines
      float scan = 0.92 + 0.08 * sin(v_uv.y * u_res.y * 1.5);
      col *= scan;
      return col;
    }

    // REALM 2: PLASMA TESLA COIL
    vec3 realmTesla(vec2 p, float r, float ang, float od) {
      vec2 tp = rot(-u_tilt.x * 0.5) * p;
      vec2 q = vec2(fbm(tp * 2.4 + u_time * 0.25), fbm(tp * 2.4 + vec2(5.2, 1.3) - u_time * 0.22));
      vec2 w = vec2(fbm(tp * 3.1 + 3.0 * q + u_tilt * 0.8 + u_time * 0.35),
                    fbm(tp * 3.1 + 3.0 * q - u_time * 0.31));
      float f = fbm(tp * 2.8 + 2.4 * w);

      // Electric filament ridges
      float ridge = pow(1.0 - abs(f * 2.0 - 1.0), 4.5);
      vec3 col = mix(vec3(0.01, 0.02, 0.08), vec3(0.18, 0.06, 0.45), f);
      col += vec3(0.18, 0.85, 1.0) * ridge * (1.45 + od * 0.2 + u_lock * 1.6);
      col += vec3(0.85, 0.62, 1.0) * pow(ridge, 2.5) * 1.5;

      // Radial railgun discharge when approaching level
      float arc = exp(-abs(sin(ang * 6.0 + f * 6.5 - u_time * 4.0)) * 18.0) * exp(-r * 1.2);
      col += vec3(0.55, 0.96, 1.0) * arc * (0.28 + u_lock * 1.5 + u_ascend * 1.2);
      col += vec3(0.4, 0.95, 1.0) * exp(-r * 3.6) * (0.25 + u_lock * 0.9);
      return col;
    }

    // REALM 3: ABYSSAL MERCURY CAUSTICS
    vec3 realmAbyss(vec2 p, float r, float ang, float od) {
      vec2 tp = rot(-u_tilt.x * 0.55) * p;
      float depthGrad = clamp(0.5 - tp.y * 0.65, 0.0, 1.0);
      vec3 col = mix(vec3(0.02, 0.32, 0.46), vec3(0.01, 0.04, 0.12), depthGrad);

      float v1 = voronoi(tp * 4.4 + vec2(u_time * 0.12, -u_time * 0.16) + u_tilt * 0.6);
      float v2 = voronoi(tp * 6.8 - vec2(u_time * 0.18, u_time * 0.1));
      float caust = pow(clamp(v1 * 1.15, 0.0, 1.0), 3.4) + pow(clamp(v2 * 1.1, 0.0, 1.0), 4.2) * 0.7;
      col += vec3(0.12, 0.95, 0.82) * caust * (0.55 + od * 0.14 + u_lock * 0.7);

      // Sun shafts from above
      float shafts = pow(max(0.0, cos((tp.x * 4.5 + tp.y * 1.2) + sin(u_time * 0.4))), 6.0) * smoothstep(-0.6, 0.8, tp.y);
      col += vec3(0.32, 0.98, 0.92) * shafts * 0.22;
      col += vec3(0.2, 1.0, 0.75) * exp(-r * 2.8) * (0.18 + u_lock * 0.65);
      return col;
    }

    // REALM 4: STASZEK IMPERIAL POLISH BAROQUE
    vec3 realmPolish(vec2 p, float r, float ang, float od) {
      vec2 tp = rot(-u_tilt.x * 0.4) * p;
      float a = atan(tp.y, tp.x);
      float rays = 0.5 + 0.5 * sin(a * 16.0 + u_time * (0.45 + u_lock * 1.2));
      float stripe = smoothstep(0.35, 0.65, rays);

      // Polish heraldic crimson & alabaster sunburst + gold filigree
      vec3 alabaster = vec3(0.96, 0.94, 0.89);
      vec3 crimson = vec3(0.76, 0.06, 0.16);
      vec3 royalDark = vec3(0.24, 0.02, 0.07);
      vec3 bg = tp.y > 0.0 ? mix(alabaster * 0.42, crimson * 0.62, stripe) : mix(royalDark, crimson * 0.88, stripe);

      // Baroque gilded mandala ring
      float filigree = exp(-abs(r - (0.42 + 0.03 * cos(a * 12.0 - u_time))) * 28.0);
      vec3 col = bg;
      col += vec3(1.0, 0.84, 0.28) * filigree * (0.55 + u_lock * 1.1);
      col += vec3(1.0, 0.88, 0.45) * exp(-r * 2.9) * (0.25 + u_lock * 0.75 + u_ascend * 0.7);
      return col;
    }

    // REALM 5: FORBIDDEN E-INK MONOCHROME -> ILLEGAL 16.7M COLOR DETONATION AT 0.00°
    vec3 realmEink(vec2 p, float r, float ang, float od) {
      vec2 tp = rot(-u_tilt.x * 0.5) * p;
      // Subtle paper grain + radial contour lines
      float paper = 0.94 - 0.04 * noise(tp * 42.0);
      float rings = smoothstep(0.92, 0.98, abs(sin(r * 26.0 - u_time * 0.6)));
      float lum = clamp(paper - rings * 0.18 - r * 0.08, 0.0, 1.0);
      float dither = step(bayer4(gl_FragCoord.xy), lum);
      vec3 mono = mix(vec3(0.09, 0.09, 0.085), vec3(0.95, 0.945, 0.91), dither);

      if (u_lock > 0.01) {
        // ILLEGAL FULL-SPECTRUM PRISMATIC BREACH!
        float hue = fract(ang / (2.0 * PI) + r * 0.9 - u_time * 0.85);
        vec3 rainbow = hsv2rgb(vec3(hue, 0.95, 1.0));
        float wave = 0.5 + 0.5 * sin(r * 22.0 - u_time * 8.0);
        rainbow *= (0.72 + 0.38 * wave);
        return mix(mono, rainbow, smoothstep(0.0, 0.35, u_lock));
      }
      return mono;
    }

    // REALM 6: FEVER DREAM OPHANIM (MAXIMUM TERRIBLE & WONDER)
    vec3 realmOphanim(vec2 p, float r, float ang, float od) {
      // 8-fold kaleidoscope tunnel
      float folds = 8.0;
      float ka = mod(ang + u_time * (0.38 + u_lock * 0.9) - u_tilt.x, 2.0 * PI / folds);
      ka = abs(ka - PI / folds);
      vec2 kp = vec2(cos(ka), sin(ka)) * r;

      float tunnel = 0.55 / max(0.06, r) - u_time * (1.8 + od * 0.25);
      float pat = sin(tunnel * 5.0 + sin(ka * 16.0 + u_time * 2.0)) * cos(kp.x * 18.0 - kp.y * 14.0);
      float hue = fract(tunnel * 0.14 + ka * 0.6 + u_time * 0.18);
      vec3 col = hsv2rgb(vec3(hue, 0.82, 0.35 + 0.55 * abs(pat)));

      // Golden celestial rings & strobe flash on lock
      float ring = exp(-abs(fract(r * 4.5 - u_time * 0.8) - 0.5) * 16.0);
      col += vec3(1.0, 0.86, 0.3) * ring * (0.35 + u_lock * 1.1);
      col += vec3(1.0, 0.94, 0.72) * exp(-r * 2.4) * (0.28 + u_lock * 0.9 + u_ascend * 0.9);
      return col;
    }

    // REALM 7: MEGA-MIND PANTHEON (Einstein Black Hole + Stadium Spotlights + Beatles Sgt. Pepper + Golden Supernova!)
    vec3 realmPantheon(vec2 p, float r, float ang, float od) {
      // Einstein gravitational lensing event-horizon distortion
      float warp = 1.0 - clamp(0.18 * u_grav + 0.16 * u_lock, 0.0, 0.52) * exp(-r * r * 4.5);
      vec2 lp = rot(-u_tilt.x * 0.45) * p * warp;

      // Deep velvet arena night + sweeping Queen/MJ stage spotlights
      vec3 col = vec3(0.03, 0.015, 0.09);
      float spot1 = pow(max(0.0, cos((ang - 0.7) * 2.0 + sin(u_time * 1.1) * 1.4)), 14.0);
      float spot2 = pow(max(0.0, cos((ang + 2.3) * 2.0 - cos(u_time * 0.9) * 1.4)), 14.0);
      col += vec3(1.0, 0.85, 0.35) * spot1 * 0.42;
      col += vec3(0.08, 0.92, 1.0) * spot2 * 0.38;

      // Sgt. Pepper psychedelic petal kaleidoscope blooming gently behind
      float petals = 0.5 + 0.5 * sin(ang * 12.0 + r * 9.0 - u_time * 1.8);
      vec3 pepper = hsv2rgb(vec3(fract(ang / (2.0 * PI) + u_time * 0.12), 0.85, 0.32 + 0.25 * petals));
      col += pepper * (0.35 + u_lock * 0.48) * exp(-r * 0.85);

      // Golden Einstein ring + Tesla plasma veins
      float einsteinRing = exp(-abs(r - (0.39 + 0.02 * sin(u_time * 3.0))) * 22.0);
      col += vec3(1.0, 0.86, 0.36) * einsteinRing * (0.55 + u_grav * 0.22 + u_lock * 0.9);

      // Cathedral golden rays on lock
      float rays = pow(max(0.0, cos(ang * 16.0 - u_time * 0.65)), 10.0);
      col += vec3(1.0, 0.9, 0.48) * rays * exp(-r * 1.3) * (0.28 + u_lock * 1.15 + u_ascend * 0.8);
      return col;
    }

    vec3 evalRealm(int rm, vec2 p, float r, float ang, float od) {
      if (rm == 0) return realmCosmic(p, r, ang, od);
      if (rm == 1) return realmVapor(p, r, ang, od);
      if (rm == 2) return realmTesla(p, r, ang, od);
      if (rm == 3) return realmAbyss(p, r, ang, od);
      if (rm == 4) return realmPolish(p, r, ang, od);
      if (rm == 5) return realmEink(p, r, ang, od);
      if (rm == 6) return realmOphanim(p, r, ang, od);
      return realmPantheon(p, r, ang, od);
    }

    void main() {
      vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
      float r = length(p);
      float ang = atan(p.y, p.x);
      float od = u_overdrive;
      int rm = int(u_realm + 0.5);

      // Chromatic aberration split driven by tilt velocity, lock shock, and overdrive
      float ca = (0.002 + min(0.022, u_speed * 0.008) + u_ascend * 0.009) * clamp(od * 0.45, 0.0, 2.2);
      if (rm == 5 && u_lock < 0.02) ca = 0.0;

      vec3 col;
      if (ca > 0.0012) {
        vec2 off = normalize(p + vec2(0.0001)) * ca;
        col.r = evalRealm(rm, p + off, length(p + off), atan(p.y + off.y, p.x + off.x), od).r;
        col.g = evalRealm(rm, p, r, ang, od).g;
        col.b = evalRealm(rm, p - off, length(p - off), atan(p.y - off.y, p.x - off.x), od).b;
      } else {
        col = evalRealm(rm, p, r, ang, od);
      }

      // Vignette (disabled in calm monochrome E-Ink mode)
      if (!(rm == 5 && u_lock < 0.02)) {
        float vig = 1.0 - smoothstep(0.55, 1.38, r);
        col *= mix(0.62, 1.0, vig);
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("Shader compile error:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  class ShaderBackdrop {
    constructor(canvas) {
      this.canvas = canvas;
      this.gl = canvas.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: true })
             || canvas.getContext("experimental-webgl", { alpha: false, preserveDrawingBuffer: true });
      this.ready = false;
      this.fallbackCtx = null;
      if (this.gl) {
        this._initGL();
      }
      if (!this.ready) {
        this.fallbackCtx = canvas.getContext("2d");
      }
    }

    _initGL() {
      const gl = this.gl;
      // Enable standard derivatives for crisp perspective anti-aliased grid (fwidth)
      const hasDeriv = !!gl.getExtension("OES_standard_derivatives");
      const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fragHeader = hasDeriv
        ? "#extension GL_OES_standard_derivatives : enable\n#define AA_FWIDTH(x) fwidth(x)\n"
        : "#define AA_FWIDTH(x) vec2(0.055)\n";
      const fs = compile(gl, gl.FRAGMENT_SHADER, fragHeader + FRAG_SRC);
      if (!vs || !fs) return;
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.warn("Shader link error:", gl.getProgramInfoLog(prog));
        return;
      }
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(prog, "a_pos");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      this.prog = prog;
      this.u = {
        res: gl.getUniformLocation(prog, "u_res"),
        time: gl.getUniformLocation(prog, "u_time"),
        tilt: gl.getUniformLocation(prog, "u_tilt"),
        speed: gl.getUniformLocation(prog, "u_speed"),
        lock: gl.getUniformLocation(prog, "u_lock"),
        ascend: gl.getUniformLocation(prog, "u_ascend"),
        overdrive: gl.getUniformLocation(prog, "u_overdrive"),
        realm: gl.getUniformLocation(prog, "u_realm"),
        grav: gl.getUniformLocation(prog, "u_grav")
      };
      this.ready = true;
    }

    resize(cssW, cssH, dpr) {
      // Cap shader render scale at 1.5x for silky 60fps even on high-DPI phones
      const scale = Math.min(dpr, 1.5);
      const w = Math.max(1, Math.floor(cssW * scale));
      const h = Math.max(1, Math.floor(cssH * scale));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      if (this.ready) {
        this.gl.viewport(0, 0, w, h);
      }
    }

    render(params) {
      if (this.ready) {
        const gl = this.gl;
        gl.useProgram(this.prog);
        gl.uniform2f(this.u.res, this.canvas.width, this.canvas.height);
        gl.uniform1f(this.u.time, params.time);
        gl.uniform2f(this.u.tilt, params.rollRad, params.pitchRad);
        gl.uniform1f(this.u.speed, params.speed);
        gl.uniform1f(this.u.lock, params.lock);
        gl.uniform1f(this.u.ascend, params.ascend);
        gl.uniform1f(this.u.overdrive, params.overdrive);
        gl.uniform1f(this.u.realm, params.realm);
        gl.uniform1f(this.u.grav, params.grav || 1.0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else if (this.fallbackCtx) {
        const ctx = this.fallbackCtx;
        const w = this.canvas.width, h = this.canvas.height;
        const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
        if (params.realm === 5 && params.lock < 0.05) {
          g.addColorStop(0, "#f5f4ee");
          g.addColorStop(1, "#e6e4da");
        } else {
          g.addColorStop(0, "#1c1244");
          g.addColorStop(1, "#04030e");
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
    }
  }

  global.TurtleShaderBackdrop = ShaderBackdrop;
})(window);
