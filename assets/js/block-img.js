/**
 * High-Resolution Colored Text-Block Renderer (█ U+2588) with Terminal Scroll-Typewriter
 *
 * Exposes `window.imageToBlocks(img, options)` (aliased as `window.imageToSolidSquares`
 * and `window.imageToAscii`) to convert any loaded HTMLImageElement into real,
 * selectable DOM text (<pre>) made of colored Unicode FULL BLOCK (█) glyphs that
 * stream line-by-line like a mini terminal whenever they enter the viewport.
 *
 * Automatically applied to all `img[data-block-art]` elements on the page.
 * Falls back gracefully to the native <img> if pixel readback is blocked
 * (e.g. strict `file://` origin restrictions).
 */
(() => {
  const FULL_BLOCK = '\u2588'; // █ FULL BLOCK
  const BASE_FONT_SIZE = 16;   // Safe above mobile browser minimum-font-size clamping
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
      'font-weight:400',
      'line-height:1',
      'letter-spacing:0',
      'white-space:pre',
      '-webkit-text-size-adjust:100%',
      'text-size-adjust:100%',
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

  /**
   * Convert a loaded image into a colored Unicode FULL BLOCK (█) text grid.
   *
   * @param {HTMLImageElement} img
   * @param {object} [options]
   * @param {number} [options.cols=120]
   * @param {number} [options.rows=45]
   * @param {'cover'|'contain'} [options.fit='cover']
   * @param {string} [options.glyph='█']
   * @returns {{ cols: number, rows: number, lines: Array<Array<{color: string|null, text: string}>>, text: string } | null}
   */
  function imageToBlocks(img, options = {}) {
    const cols = options.cols || 120;
    const rows = options.rows || 45;
    const fit = options.fit || 'cover';
    const glyph = options.glyph || FULL_BLOCK;
    const charRatio = getMonoCharRatio();

    const pixels = sampleImageGrid(img, cols, rows, fit, charRatio);
    if (!pixels) return null;

    const quantStep = 6;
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

          if (alpha < 1) {
            // Composite semi-transparent edges over dark terminal background (#151412)
            r = Math.min(255, Math.round(r * alpha + 21 * (1 - alpha)));
            g = Math.min(255, Math.round(g * alpha + 20 * (1 - alpha)));
            b = Math.min(255, Math.round(b * alpha + 18 * (1 - alpha)));
          }

          const qr = quantizeChannel(r, quantStep);
          const qg = quantizeChannel(g, quantStep);
          const qb = quantizeChannel(b, quantStep);
          color = `rgb(${qr},${qg},${qb})`;
          ch = glyph;
        }

        plain += ch;

        // Coalesce consecutive blocks sharing the same quantized color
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
          // Matching background eliminates subpixel hairlines at fractional DPI scaling
          span.style.color = run.color;
          span.style.backgroundColor = run.color;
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
    pre.setAttribute('aria-label', img.alt || 'Text-block art visual');
    const charRatio = getMonoCharRatio();
    // Lock final dimensions so line-by-line streaming never shifts vertically
    pre.style.fontSize = `${BASE_FONT_SIZE}px`;
    pre.style.width = `${(cols * BASE_FONT_SIZE * charRatio).toFixed(2)}px`;
    pre.style.height = `${(rows * BASE_FONT_SIZE).toFixed(2)}px`;
    return pre;
  }

  function fitPreToContainer(container, pre, cols, rows, fit) {
    const cssW = container.clientWidth;
    const cssH = container.clientHeight;
    if (!cssW || !cssH) return;

    const charRatio = getMonoCharRatio();
    const naturalW = cols * BASE_FONT_SIZE * charRatio;
    const naturalH = rows * BASE_FONT_SIZE;

    pre.style.fontSize = `${BASE_FONT_SIZE}px`;
    pre.style.width = `${naturalW.toFixed(2)}px`;
    pre.style.height = `${naturalH.toFixed(2)}px`;

    let scale;
    if (fit === 'contain') {
      const pad = Math.min(8, Math.round(cssW * 0.02));
      const availW = Math.max(1, cssW - pad * 2);
      const availH = Math.max(1, cssH - pad * 2);
      scale = Math.min(availW / naturalW, availH / naturalH);
    } else {
      // Cover: fill stage edge-to-edge without side/top hairlines
      scale = Math.max(cssW / naturalW, cssH / naturalH);
    }

    pre.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(5)})`;
  }

  function resetTypewriter(container) {
    const data = container._blockData;
    if (!data || REDUCED_MOTION) return;

    if (data.timerId !== null) {
      clearTimeout(data.timerId);
      data.timerId = null;
    }
    if (data.rafId !== null) {
      cancelAnimationFrame(data.rafId);
      data.rafId = null;
    }

    data.pre.textContent = '';
    data.active = false;
  }

  function startTypewriter(container) {
    const data = container._blockData;
    if (!data || data.active) return;
    data.active = true;

    const { pre, rowNodes, delayMs } = data;
    const totalRows = rowNodes.length;

    if (REDUCED_MOTION) {
      const frag = document.createDocumentFragment();
      rowNodes.forEach((node) => frag.appendChild(node));
      pre.textContent = '';
      pre.appendChild(frag);
      return;
    }

    const cursor = document.createElement('span');
    cursor.className = 'ascii-cursor';
    cursor.textContent = FULL_BLOCK;
    pre.textContent = '';
    pre.appendChild(cursor);

    const durationMs = Math.min(900, Math.max(450, totalRows * 18));
    let rendered = 0;

    const begin = () => {
      data.timerId = null;
      const t0 = performance.now();

      const step = (now) => {
        const progress = Math.min(1, (now - t0) / durationMs);
        const target = Math.ceil(progress * totalRows);

        while (rendered < target) {
          pre.insertBefore(rowNodes[rendered], cursor);
          rendered += 1;
        }

        if (rendered < totalRows) {
          data.rafId = requestAnimationFrame(step);
        } else {
          cursor.remove();
          data.rafId = null;
        }
      };

      data.rafId = requestAnimationFrame(step);
    };

    if (delayMs > 0) {
      data.timerId = setTimeout(begin, delayMs);
    } else {
      begin();
    }
  }

  function parseOptions(img) {
    return {
      cols: parseInt(img.getAttribute('data-cols') || '120', 10),
      rows: parseInt(img.getAttribute('data-rows') || '45', 10),
      fit: img.getAttribute('data-fit') || 'cover',
    };
  }

  let scrollObserver = null;
  let stageResizeObserver = null;

  function getScrollObserver() {
    if (scrollObserver || !('IntersectionObserver' in window)) return scrollObserver;

    scrollObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const container = entry.target;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.22) {
            startTypewriter(container);
          } else if (!entry.isIntersecting) {
            // Reset once completely out of viewport so scrolling back replays it
            resetTypewriter(container);
          }
        });
      },
      { threshold: [0, 0.22] }
    );

    return scrollObserver;
  }

  function getStageResizeObserver() {
    if (stageResizeObserver || !('ResizeObserver' in window)) return stageResizeObserver;

    stageResizeObserver = new ResizeObserver((entries) => {
      entries.forEach((entry) => {
        const container = entry.target;
        const data = container._blockData;
        if (data) {
          fitPreToContainer(container, data.pre, data.cols, data.rows, data.fit);
        }
      });
    });

    return stageResizeObserver;
  }

  function processImage(img) {
    const container = img.closest('[data-block-container]') || img.parentElement;
    if (!container) return;

    const options = parseOptions(img);

    const run = () => {
      try {
        const grid = imageToBlocks(img, options);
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
          active: false,
          timerId: null,
          rafId: null,
        };

        const ro = getStageResizeObserver();
        if (ro) ro.observe(container);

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
    document.querySelectorAll('img[data-block-art]').forEach(processImage);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(refitAll);
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(refitAll, 120);
    });
  }

  window.imageToBlocks = imageToBlocks;
  window.imageToSolidSquares = imageToBlocks;
  window.imageToAscii = imageToBlocks;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
