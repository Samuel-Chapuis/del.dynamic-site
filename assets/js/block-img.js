/**
 * High-Resolution Colored ASCII Art Text Renderer with Terminal Scroll-Typewriter
 *
 * Exposes `window.imageToAscii(img, options)` (aliased as `window.imageToSolidSquares`)
 * to convert any loaded HTMLImageElement into real, selectable DOM text (<pre>)
 * that types itself line-by-line like a mini terminal when scrolled into view.
 *
 * Automatically applied to all `img[data-block-art]` elements on the page.
 * Falls back gracefully to the native <img> if pixel readback is blocked
 * (e.g. strict `file://` origin restrictions).
 */
(() => {
  const DEFAULT_ASCII_RAMP = ' .,:;-~=+*!?#$%@';
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let cachedCharRatio = null;

  function getMonoCharRatio() {
    if (cachedCharRatio !== null) return cachedCharRatio;

    const probe = document.createElement('span');
    probe.textContent = '@'.repeat(20);
    probe.style.cssText = [
      'position:fixed',
      'top:-9999px',
      'left:-9999px',
      'visibility:hidden',
      'font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,monospace',
      'font-size:100px',
      'font-weight:600',
      'line-height:1',
      'letter-spacing:0',
      'white-space:pre',
    ].join(';');

    document.body.appendChild(probe);
    const rect = probe.getBoundingClientRect();
    document.body.removeChild(probe);

    cachedCharRatio = rect.width > 0 ? rect.width / (20 * 100) : 0.6;
    return cachedCharRatio;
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

  function quantizeChannel(v, step) {
    return Math.min(255, Math.round(v / step) * step);
  }

  function boostForDarkBg(v) {
    // Compensate partial glyph coverage on dark terminal background (gamma 0.78)
    return Math.min(255, Math.round(Math.pow(v / 255, 0.78) * 255));
  }

  /**
   * Convert a loaded image into a colored high-resolution ASCII character grid.
   *
   * @param {HTMLImageElement} img
   * @param {object} [options]
   * @param {number} [options.cols=120]
   * @param {number} [options.rows=45]
   * @param {'cover'|'contain'} [options.fit='cover']
   * @param {string} [options.ramp]
   * @param {boolean} [options.transparentBg=false]
   * @param {boolean} [options.invertDensity=false]
   * @returns {{ cols: number, rows: number, lines: Array<Array<{color: string|null, text: string}>>, text: string } | null}
   */
  function imageToAscii(img, options = {}) {
    const cols = options.cols || 120;
    const rows = options.rows || 45;
    const fit = options.fit || 'cover';
    const ramp = options.ramp || DEFAULT_ASCII_RAMP;
    const transparentBg = Boolean(options.transparentBg);
    const invertDensity = Boolean(options.invertDensity);
    const charRatio = getMonoCharRatio();

    const pixels = sampleImageGrid(img, cols, rows, fit, charRatio);
    if (!pixels) return null;

    const maxIdx = ramp.length - 1;
    const quantStep = 10;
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
            r = Math.min(255, Math.round(r * alpha + 21 * (1 - alpha)));
            g = Math.min(255, Math.round(g * alpha + 20 * (1 - alpha)));
            b = Math.min(255, Math.round(b * alpha + 18 * (1 - alpha)));
          }

          // Relative luminance (ITU-R BT.709)
          const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          const density = invertDensity ? 1 - lum : lum;
          const idx = Math.min(maxIdx, Math.max(0, Math.round(density * maxIdx)));
          ch = ramp[idx];

          if (ch !== ' ') {
            if (!transparentBg) {
              r = boostForDarkBg(r);
              g = boostForDarkBg(g);
              b = boostForDarkBg(b);
            }
            const qr = quantizeChannel(r, quantStep);
            const qg = quantizeChannel(g, quantStep);
            const qb = quantizeChannel(b, quantStep);

            color = transparentBg && alpha < 1
              ? `rgba(${qr},${qg},${qb},${alpha.toFixed(2)})`
              : `rgb(${qr},${qg},${qb})`;
          }
        }

        plain += ch;

        // Coalesce consecutive characters sharing the same quantized color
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

  function buildRowNodes(grid) {
    return grid.lines.map((runs, y) => {
      const rowSpan = document.createElement('span');
      rowSpan.className = 'ascii-row';

      for (let i = 0; i < runs.length; i++) {
        const run = runs[i];
        if (run.color) {
          const span = document.createElement('span');
          span.style.color = run.color;
          span.textContent = run.text;
          rowSpan.appendChild(span);
        } else {
          rowSpan.appendChild(document.createTextNode(run.text));
        }
      }

      if (y < grid.lines.length - 1) {
        rowSpan.appendChild(document.createTextNode('\n'));
      }
      return rowSpan;
    });
  }

  function createPreShell(img, cols, rows) {
    const pre = document.createElement('pre');
    pre.className = 'block-art-text';
    pre.setAttribute('role', 'img');
    pre.setAttribute('aria-label', img.alt || 'ASCII art visual');
    // Lock final dimensions so line-by-line streaming never shifts vertically
    pre.style.width = `${cols}ch`;
    pre.style.height = `${rows}em`;
    return pre;
  }

  function fitPreToContainer(container, pre, cols, rows, fit) {
    const rect = container.getBoundingClientRect();
    const cssW = rect.width;
    const cssH = rect.height;
    if (!cssW || !cssH) return;

    const pad = fit === 'contain' ? 6 : 2;
    const availW = Math.max(1, cssW - pad * 2);
    const availH = Math.max(1, cssH - pad * 2);
    const charRatio = getMonoCharRatio();

    const targetFontSize = Math.min(availW / (cols * charRatio), availH / rows);

    // Render at a safe base font size (10px) and scale via CSS transform
    // so browser minimum-font-size settings never clip or shift high-res ASCII.
    const baseFontSize = 10;
    const scale = targetFontSize / baseFontSize;

    pre.style.fontSize = `${baseFontSize}px`;
    pre.style.transform = `scale(${scale.toFixed(4)})`;
  }

  function startTypewriter(container) {
    const data = container._blockData;
    if (!data || data.started) return;
    data.started = true;

    const { pre, rowNodes, delayMs } = data;
    const totalRows = rowNodes.length;

    if (REDUCED_MOTION) {
      const frag = document.createDocumentFragment();
      rowNodes.forEach((node) => frag.appendChild(node));
      pre.textContent = '';
      pre.appendChild(frag);
      data.done = true;
      return;
    }

    const cursor = document.createElement('span');
    cursor.className = 'ascii-cursor';
    cursor.textContent = '\u2588';
    pre.textContent = '';
    pre.appendChild(cursor);

    // ~16ms per line (smooth ~60fps terminal stream), capped between 450ms and 900ms
    const durationMs = Math.min(900, Math.max(450, totalRows * 18));
    let rendered = 0;

    const begin = () => {
      const t0 = performance.now();

      const step = (now) => {
        const progress = Math.min(1, (now - t0) / durationMs);
        const target = Math.ceil(progress * totalRows);

        while (rendered < target) {
          pre.insertBefore(rowNodes[rendered], cursor);
          rendered += 1;
        }

        if (rendered < totalRows) {
          requestAnimationFrame(step);
        } else {
          cursor.remove();
          data.done = true;
        }
      };

      requestAnimationFrame(step);
    };

    if (delayMs > 0) {
      setTimeout(begin, delayMs);
    } else {
      begin();
    }
  }

  function parseOptions(img) {
    const transparentBg = img.getAttribute('data-bg') === 'transparent';
    return {
      cols: parseInt(img.getAttribute('data-cols') || '120', 10),
      rows: parseInt(img.getAttribute('data-rows') || '45', 10),
      fit: img.getAttribute('data-fit') || 'cover',
      transparentBg,
      invertDensity: img.getAttribute('data-invert-density') === 'true' || transparentBg,
    };
  }

  let scrollObserver = null;

  function getScrollObserver() {
    if (scrollObserver || !('IntersectionObserver' in window)) return scrollObserver;

    scrollObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const container = entry.target;
          scrollObserver.unobserve(container);
          startTypewriter(container);
        });
      },
      { threshold: 0.22 }
    );

    return scrollObserver;
  }

  function processImage(img, indexInSection) {
    const container = img.closest('[data-block-container]') || img.parentElement;
    if (!container) return;

    const options = parseOptions(img);

    const run = () => {
      try {
        const grid = imageToAscii(img, options);
        if (!grid) return;

        const existing = container.querySelector('pre.block-art-text');
        if (existing) existing.remove();

        const pre = createPreShell(img, grid.cols, grid.rows);
        const rowNodes = buildRowNodes(grid);

        container.appendChild(pre);
        container.classList.add('is-block-rendered');

        fitPreToContainer(container, pre, grid.cols, grid.rows, options.fit);

        // Slight left-to-right stagger across sibling cards in the same row
        const card = container.closest('article') || container;
        const siblingIndex = card.parentElement
          ? Array.prototype.indexOf.call(card.parentElement.children, card)
          : 0;
        const delayMs = Math.max(0, siblingIndex) * 110;
        container._blockData = {
          pre,
          rowNodes,
          cols: grid.cols,
          rows: grid.rows,
          fit: options.fit,
          delayMs,
          started: false,
          done: false,
        };

        const observer = getScrollObserver();
        if (observer) {
          observer.observe(container);
        } else {
          startTypewriter(container);
        }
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
    targets.forEach((img, idx) => processImage(img, idx));

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(refitAll);
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(refitAll, 120);
    });
  }

  window.imageToAscii = imageToAscii;
  window.imageToSolidSquares = imageToAscii;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
