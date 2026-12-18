/**
 * Solid-Square Text Renderer (█ U+2588)
 *
 * Exposes `window.imageToSolidSquares(img, options)` to convert any loaded
 * HTMLImageElement into real, selectable DOM text (<pre>) made of Unicode
 * FULL BLOCK (█, U+2588) characters with zero gaps between glyphs.
 *
 * Automatically applied to all `img[data-block-art]` elements on the page.
 * Falls back gracefully to the native <img> if pixel readback is blocked
 * (e.g. strict `file://` origin restrictions).
 */
(() => {
  const FULL_BLOCK = '\u2588'; // █ FULL BLOCK

  let cachedCharRatio = null;

  function getMonoCharRatio() {
    if (cachedCharRatio !== null) return cachedCharRatio;

    const probe = document.createElement('span');
    probe.textContent = FULL_BLOCK.repeat(20);
    probe.style.cssText = [
      'position:fixed',
      'top:-9999px',
      'left:-9999px',
      'visibility:hidden',
      'font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,monospace',
      'font-size:100px',
      'line-height:1',
      'letter-spacing:0',
      'white-space:pre',
    ].join(';');

    document.body.appendChild(probe);
    const rect = probe.getBoundingClientRect();
    document.body.removeChild(probe);

    const ratio = rect.width > 0 ? rect.width / (20 * 100) : 0.6;
    cachedCharRatio = ratio;
    return ratio;
  }

  function sampleImageGrid(img, cols, rows, fit, charRatio) {
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = cols;
    sampleCanvas.height = rows;
    const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });

    sCtx.clearRect(0, 0, cols, rows);
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';

    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return null;

    // Account for monospace glyph aspect ratio (width ~= 0.6 * height)
    // so the rendered text block preserves the image's true proportions.
    const imgAspect = iw / ih;
    const visualGridAspect = (cols * charRatio) / rows;

    let dx = 0;
    let dy = 0;
    let dw = cols;
    let dh = rows;

    if (fit === 'contain') {
      const pad = 0.94;
      if (imgAspect > visualGridAspect) {
        dw = cols * pad;
        dh = (dw * charRatio) / imgAspect;
      } else {
        dh = rows * pad;
        dw = (dh * imgAspect) / charRatio;
      }
      dx = (cols - dw) * 0.5;
      dy = (rows - dh) * 0.5;
    } else {
      // cover
      if (imgAspect > visualGridAspect) {
        dh = rows;
        dw = (dh * imgAspect) / charRatio;
        dx = (cols - dw) * 0.5;
      } else {
        dw = cols;
        dh = (dw * charRatio) / imgAspect;
        dy = (rows - dh) * 0.5;
      }
    }

    sCtx.drawImage(img, dx, dy, dw, dh);

    // Throws SecurityError on file:// origins in browsers enforcing strict CORS
    return sCtx.getImageData(0, 0, cols, rows).data;
  }

  /**
   * Convert a loaded image into a colored grid of Unicode FULL BLOCK (█) text.
   *
   * @param {HTMLImageElement} img
   * @param {object} [options]
   * @param {number} [options.cols=64]
   * @param {number} [options.rows=24]
   * @param {'cover'|'contain'} [options.fit='cover']
   * @param {string} [options.glyph='█']
   * @param {boolean} [options.transparentBg=false]
   * @returns {{ cols: number, rows: number, lines: Array<Array<{color: string|null, text: string}>>, text: string } | null}
   */
  function imageToSolidSquares(img, options = {}) {
    const cols = options.cols || 64;
    const rows = options.rows || 24;
    const fit = options.fit || 'cover';
    const glyph = options.glyph || FULL_BLOCK;
    const transparentBg = Boolean(options.transparentBg);
    const charRatio = getMonoCharRatio();

    const pixels = sampleImageGrid(img, cols, rows, fit, charRatio);
    if (!pixels) return null;

    const lines = new Array(rows);
    const plainLines = new Array(rows);

    for (let y = 0; y < rows; y++) {
      const runs = [];
      let plain = '';

      for (let x = 0; x < cols; x++) {
        const p = (y * cols + x) * 4;
        const a = pixels[p + 3];

        let color = null;
        let ch = ' ';

        if (a >= 28) {
          const alpha = a / 255;
          let r = pixels[p];
          let g = pixels[p + 1];
          let b = pixels[p + 2];

          if (!transparentBg && alpha < 1) {
            // Composite semi-transparent edges over dark terminal ground (#151412)
            r = Math.min(255, Math.round(r * alpha + 21 * (1 - alpha)));
            g = Math.min(255, Math.round(g * alpha + 20 * (1 - alpha)));
            b = Math.min(255, Math.round(b * alpha + 18 * (1 - alpha)));
            color = `rgb(${r},${g},${b})`;
          } else if (transparentBg && alpha < 1) {
            color = `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
          } else {
            color = `rgb(${r},${g},${b})`;
          }
          ch = glyph;
        }

        plain += ch;

        // Coalesce consecutive cells sharing the exact same color
        const prev = runs[runs.length - 1];
        if (prev && prev.color === color) {
          prev.text += ch;
        } else {
          runs.push({ color, text: ch });
        }
      }

      lines[y] = runs;
      plainLines[y] = plain;
    }

    return { cols, rows, lines, text: plainLines.join('\n') };
  }

  function buildPreElement(img, grid) {
    const pre = document.createElement('pre');
    pre.className = 'block-art-text';
    pre.setAttribute('role', 'img');
    pre.setAttribute('aria-label', img.alt || 'Solid-square text visual');

    const frag = document.createDocumentFragment();
    for (let y = 0; y < grid.lines.length; y++) {
      const runs = grid.lines[y];
      for (let i = 0; i < runs.length; i++) {
        const run = runs[i];
        if (run.color) {
          const span = document.createElement('span');
          // Matching background eliminates subpixel hairlines at fractional DPI scaling
          span.style.color = run.color;
          span.style.backgroundColor = run.color;
          span.textContent = run.text;
          frag.appendChild(span);
        } else {
          frag.appendChild(document.createTextNode(run.text));
        }
      }
      if (y < grid.lines.length - 1) {
        frag.appendChild(document.createTextNode('\n'));
      }
    }

    pre.appendChild(frag);
    return pre;
  }

  function fitPreToContainer(container, pre, cols, rows, fit) {
    const rect = container.getBoundingClientRect();
    const cssW = rect.width;
    const cssH = rect.height;
    if (!cssW || !cssH) return;

    const pad = fit === 'contain' ? 6 : 0;
    const availW = Math.max(1, cssW - pad * 2);
    const availH = Math.max(1, cssH - pad * 2);
    const charRatio = getMonoCharRatio();

    const fontSize = Math.min(availW / (cols * charRatio), availH / rows);
    pre.style.fontSize = `${fontSize.toFixed(2)}px`;
  }

  function parseOptions(img) {
    return {
      cols: parseInt(img.getAttribute('data-cols') || '64', 10),
      rows: parseInt(img.getAttribute('data-rows') || '24', 10),
      fit: img.getAttribute('data-fit') || 'cover',
      transparentBg: img.getAttribute('data-bg') === 'transparent',
    };
  }

  function processImage(img) {
    const container = img.closest('[data-block-container]') || img.parentElement;
    if (!container) return;

    const options = parseOptions(img);

    const run = () => {
      try {
        const grid = imageToSolidSquares(img, options);
        if (!grid) return;

        const existing = container.querySelector('pre.block-art-text');
        if (existing) existing.remove();

        const pre = buildPreElement(img, grid);
        container.appendChild(pre);
        container.classList.add('is-block-rendered');

        fitPreToContainer(container, pre, grid.cols, grid.rows, options.fit);
        container._blockData = { pre, cols: grid.cols, rows: grid.rows, fit: options.fit };
      } catch (_err) {
        // Fallback: keep native <img> visible and centered
        container.classList.remove('is-block-rendered');
      }
    };

    if (img.complete && img.naturalWidth > 0) {
      run();
    } else {
      img.addEventListener('load', run, { once: true });
    }
  }

  function refitAll() {
    cachedCharRatio = null;
    document
      .querySelectorAll('[data-block-container].is-block-rendered')
      .forEach((container) => {
        const data = container._blockData;
        if (data) {
          fitPreToContainer(container, data.pre, data.cols, data.rows, data.fit);
        }
      });
  }

  function init() {
    const targets = document.querySelectorAll('img[data-block-art]');
    targets.forEach(processImage);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(refitAll);
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(refitAll, 120);
    });
  }

  window.imageToSolidSquares = imageToSolidSquares;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
