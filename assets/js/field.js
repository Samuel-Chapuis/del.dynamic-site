/**
 * 2D Advection-Diffusion Scalar Field — Ghostty-style Colored ASCII Renderer
 * Preserves semi-Lagrangian advection + explicit diffusion + rotating source/sink dipole,
 * rendered as a real-time monospace ASCII field with Mistral fire-ramp colors.
 */
(() => {
  const canvas = document.getElementById('flowCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d', { alpha: false });
  const statusEl = document.getElementById('simStatus');
  const gridEl = document.getElementById('simGrid');
  const timeEl = document.getElementById('simTime');

  const DIFFUSION = 0.0009;
  const DAMPING = 0.9975;
  const SWIRL_STRENGTH = 0.36;
  const CORE_SIZE = 0.018;
  const ORBIT_RADIUS = 0.20;
  const ANGULAR_SPEED = 0.44;
  const SOURCE_WIDTH = 0.042;
  const SINK_WIDTH = 0.045;

  // ASCII luminance ramp (Ghostty / terminal density ladder)
  const CHARS = ' .,:;-=+*#%@';
  const CHAR_MAX = CHARS.length - 1;

  // Jade / Mint green ramp LUT (#1F7A4D -> #3CB67A -> #6AD1A7 -> #92E9CC)
  const PALETTE_STOPS = [
    { t: 0.00, r: 24,  g: 28,  b: 25  }, // faint obsidian dot
    { t: 0.18, r: 24,  g: 68,  b: 48  }, // deep pine
    { t: 0.38, r: 31,  g: 122, b: 77  }, // forest emerald (#1F7A4D)
    { t: 0.58, r: 60,  g: 182, b: 122 }, // jade (#3CB67A)
    { t: 0.78, r: 106, g: 209, b: 167 }, // fresh mint (#6AD1A7)
    { t: 0.92, r: 146, g: 233, b: 204 }, // seafoam mint (#92E9CC)
    { t: 1.00, r: 226, g: 252, b: 243 }  // bright mint core
  ];

  const COLOR_LUT = new Array(256);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let s0 = PALETTE_STOPS[0];
    let s1 = PALETTE_STOPS[PALETTE_STOPS.length - 1];
    for (let k = 0; k < PALETTE_STOPS.length - 1; k++) {
      if (t >= PALETTE_STOPS[k].t && t <= PALETTE_STOPS[k + 1].t) {
        s0 = PALETTE_STOPS[k];
        s1 = PALETTE_STOPS[k + 1];
        break;
      }
    }
    const localT = s1.t === s0.t ? 0 : (t - s0.t) / (s1.t - s0.t);
    const r = Math.round(s0.r + (s1.r - s0.r) * localT);
    const g = Math.round(s0.g + (s1.g - s0.g) * localT);
    const b = Math.round(s0.b + (s1.b - s0.b) * localT);
    COLOR_LUT[i] = `rgb(${r},${g},${b})`;
  }

  let w = 0;
  let h = 0;
  let ratio = 1;

  // Simulation grid resolution
  let nx = 96;
  let ny = 64;

  // ASCII render grid resolution
  let cols = 56;
  let rows = 26;
  let cellW = 10;
  let cellH = 14;
  let fontSize = 12;

  let dye = null;
  let dyeNext = null;
  let velX = null;
  let velY = null;

  let sourceX = 0.5;
  let sourceY = 0.5;
  let sinkX = 0.5;
  let sinkY = 0.5;

  let lastTime = performance.now();
  let simTime = 0;
  let isRunning = true;
  let frameCount = 0;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function idx(i, j) {
    return i + j * nx;
  }

  function bilinearSample(field, x, y) {
    x = clamp(x, 0, nx - 1.001);
    y = clamp(y, 0, ny - 1.001);

    const x0 = x | 0;
    const y0 = y | 0;
    const x1 = Math.min(x0 + 1, nx - 1);
    const y1 = Math.min(y0 + 1, ny - 1);

    const tx = x - x0;
    const ty = y - y0;

    const f00 = field[idx(x0, y0)];
    const f10 = field[idx(x1, y0)];
    const f01 = field[idx(x0, y1)];
    const f11 = field[idx(x1, y1)];

    return (
      f00 * (1 - tx) * (1 - ty) +
      f10 * tx * (1 - ty) +
      f01 * (1 - tx) * ty +
      f11 * tx * ty
    );
  }

  function gaussian(x, y, cx, cy, sigma) {
    const dx = x - cx;
    const dy = y - cy;
    return Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
  }

  function initFields() {
    dye = new Float32Array(nx * ny);
    dyeNext = new Float32Array(nx * ny);
    velX = new Float32Array(nx * ny);
    velY = new Float32Array(nx * ny);
    simTime = 0;

    // Pre-warm a few steps so the ASCII field is already lively on first paint
    for (let k = 0; k < 28; k++) {
      simTime += 0.04;
      step(0.04);
    }
  }

  function resizeCanvas() {
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(200, canvas.clientWidth);
    h = Math.max(180, canvas.clientHeight);

    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    // Compute crisp monospace character cell sizing
    fontSize = w < 420 ? 10 : 12;
    cellW = Math.round(fontSize * 0.68);
    cellH = Math.round(fontSize * 1.18);

    cols = Math.max(28, Math.floor((w - 16) / cellW));
    rows = Math.max(14, Math.floor((h - 16) / cellH));

    // Keep PDE solver slightly finer than ASCII grid
    nx = Math.max(88, Math.min(132, cols * 2));
    ny = Math.max(56, Math.min(92, rows * 2));

    if (gridEl) {
      gridEl.textContent = `${cols}x${rows} ascii`;
    }

    initFields();
    render();
  }

  function computeVelocityField(t) {
    const cx = 0.5;
    const cy = 0.5;
    const theta = ANGULAR_SPEED * t;

    const sx = cx + ORBIT_RADIUS * Math.cos(theta);
    const sy = cy + ORBIT_RADIUS * Math.sin(theta);
    const kx = cx + ORBIT_RADIUS * Math.cos(theta + Math.PI);
    const ky = cy + ORBIT_RADIUS * Math.sin(theta + Math.PI);

    const sourceAmp = 1.0 + 0.65 * Math.sin(1.15 * t);
    const sinkAmp = 0.95 + 0.65 * Math.sin(1.15 * t + Math.PI / 2);

    const tangentialSource = 0.88 * sourceAmp;
    const tangentialSink = -0.80 * sinkAmp;

    for (let j = 0; j < ny; j++) {
      const y = j / (ny - 1);
      for (let i = 0; i < nx; i++) {
        const x = i / (nx - 1);
        let u = 0;
        let v = 0;

        // Global background swirl
        {
          const rx = x - cx;
          const ry = y - cy;
          const r2 = rx * rx + ry * ry + 0.02;
          u += (-ry / r2) * 0.009;
          v += (rx / r2) * 0.009;
        }

        // Rotating source + positive vorticity
        {
          const rx = x - sx;
          const ry = y - sy;
          const r2 = rx * rx + ry * ry + CORE_SIZE;
          const invr = 1 / Math.sqrt(r2);
          u += SWIRL_STRENGTH * 0.11 * sourceAmp * rx * invr / r2;
          v += SWIRL_STRENGTH * 0.11 * sourceAmp * ry * invr / r2;
          u += SWIRL_STRENGTH * tangentialSource * (-ry) / r2;
          v += SWIRL_STRENGTH * tangentialSource * (rx) / r2;
        }

        // Opposing sink + counter-vorticity
        {
          const rx = x - kx;
          const ry = y - ky;
          const r2 = rx * rx + ry * ry + CORE_SIZE;
          const invr = 1 / Math.sqrt(r2);
          u -= SWIRL_STRENGTH * 0.10 * sinkAmp * rx * invr / r2;
          v -= SWIRL_STRENGTH * 0.10 * sinkAmp * ry * invr / r2;
          u += SWIRL_STRENGTH * tangentialSink * (-ry) / r2;
          v += SWIRL_STRENGTH * tangentialSink * (rx) / r2;
        }

        const speed = Math.hypot(u, v);
        if (speed > 1.6) {
          const s = 1.6 / speed;
          u *= s;
          v *= s;
        }

        const id = idx(i, j);
        velX[id] = u;
        velY[id] = v;
      }
    }

    return { sx, sy, kx, ky, sourceAmp, sinkAmp };
  }

  function step(dt) {
    const src = computeVelocityField(simTime);
    sourceX = src.sx;
    sourceY = src.sy;
    sinkX = src.kx;
    sinkY = src.ky;

    for (let j = 0; j < ny; j++) {
      const y = j / (ny - 1);
      for (let i = 0; i < nx; i++) {
        const x = i / (nx - 1);
        const id = idx(i, j);

        const u = velX[id];
        const v = velY[id];

        const sampleX = (x - u * dt) * (nx - 1);
        const sampleY = (y - v * dt) * (ny - 1);

        let advected = bilinearSample(dye, sampleX, sampleY);

        const il = Math.max(i - 1, 0);
        const ir = Math.min(i + 1, nx - 1);
        const jb = Math.max(j - 1, 0);
        const jt = Math.min(j + 1, ny - 1);

        const center = dye[id];
        const lap =
          dye[idx(il, j)] + dye[idx(ir, j)] + dye[idx(i, jb)] + dye[idx(i, jt)] - 4 * center;

        advected += DIFFUSION * lap;
        advected += 1.75 * src.sourceAmp * gaussian(x, y, src.sx, src.sy, SOURCE_WIDTH) * dt;
        advected -= 1.45 * src.sinkAmp * gaussian(x, y, src.kx, src.ky, SINK_WIDTH) * dt;
        advected *= DAMPING;

        dyeNext[id] = advected;
      }
    }

    const temp = dye;
    dye = dyeNext;
    dyeNext = temp;
  }

  function injectPulse(normX, normY) {
    if (!dye) return;
    for (let j = 0; j < ny; j++) {
      const y = j / (ny - 1);
      for (let i = 0; i < nx; i++) {
        const x = i / (nx - 1);
        dye[idx(i, j)] += 0.9 * gaussian(x, y, normX, normY, 0.055);
      }
    }
    if (!isRunning) render();
  }

  function render() {
    ctx.fillStyle = '#151412';
    ctx.fillRect(0, 0, w, h);

    let minVal = Infinity;
    let maxVal = -Infinity;
    for (let i = 0; i < dye.length; i++) {
      const v = dye[i];
      if (v < minVal) minVal = v;
      if (v > maxVal) maxVal = v;
    }
    const span = Math.max(1e-6, maxVal - minVal);

    const offsetX = Math.floor((w - cols * cellW) * 0.5);
    const offsetY = Math.floor((h - rows * cellH) * 0.5);

    ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    const srcCol = Math.round(sourceX * (cols - 1));
    const srcRow = Math.round(sourceY * (rows - 1));
    const snkCol = Math.round(sinkX * (cols - 1));
    const snkRow = Math.round(sinkY * (rows - 1));

    for (let r = 0; r < rows; r++) {
      const sy = (r / (rows - 1)) * (ny - 1);
      const py = offsetY + r * cellH;

      for (let c = 0; c < cols; c++) {
        const px = offsetX + c * cellW;

        // Crisp terminal markers for rotating source (+) and sink (-)
        if (c === srcCol && r === srcRow) {
          ctx.fillStyle = '#FFD166';
          ctx.fillText('+', px, py);
          continue;
        }
        if (c === snkCol && r === snkRow) {
          ctx.fillStyle = '#38BDF8';
          ctx.fillText('-', px, py);
          continue;
        }

        const sx = (c / (cols - 1)) * (nx - 1);
        const val = bilinearSample(dye, sx, sy);
        const norm = clamp((val - minVal) / span, 0, 1);
        const shaped = Math.pow(norm, 0.92);

        const charIdx = Math.round(shaped * CHAR_MAX);
        const ch = CHARS[charIdx];
        if (ch === ' ') continue;

        const lutIdx = Math.min(255, Math.max(0, Math.round(shaped * 255)));
        ctx.fillStyle = COLOR_LUT[lutIdx];
        ctx.fillText(ch, px, py);
      }
    }

    if (timeEl && frameCount % 6 === 0) {
      timeEl.textContent = `t=${simTime.toFixed(1)}s`;
    }
  }

  function updateStatusUI() {
    if (!statusEl) return;
    statusEl.textContent = isRunning ? '[RUNNING]' : '[PAUSED]';
    statusEl.classList.toggle('is-paused', !isRunning);
  }

  function animate(now) {
    const dtRaw = (now - lastTime) / 1000;
    lastTime = now;

    if (isRunning) {
      const dt = Math.min(0.025, Math.max(0.008, dtRaw));
      simTime += dt;
      const substeps = 2;
      const subdt = dt / substeps;
      for (let s = 0; s < substeps; s++) {
        step(subdt);
      }
      frameCount++;
      render();
    }

    requestAnimationFrame(animate);
  }

  // Click inside simulation to inject a thermal pulse
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const nxClick = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const nyClick = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    injectPulse(nxClick, nyClick);
  });

  // Public API for interactive CLI & viewport buttons
  window.flowSim = {
    pause() {
      isRunning = false;
      updateStatusUI();
    },
    play() {
      isRunning = true;
      lastTime = performance.now();
      updateStatusUI();
    },
    toggle() {
      if (isRunning) this.pause();
      else this.play();
      return isRunning;
    },
    reset() {
      initFields();
      render();
      updateStatusUI();
    },
    getState() {
      return { running: isRunning, cols, rows, simTime: Number(simTime.toFixed(2)) };
    }
  };

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resizeCanvas, 120);
  });

  // Respect prefers-reduced-motion while still showing a rich static ASCII snapshot
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  resizeCanvas();
  if (reducedMotion) {
    isRunning = false;
  }
  updateStatusUI();

  requestAnimationFrame((t) => {
    lastTime = t;
    animate(t);
  });
})();
