/**
 * Solid-Square Image Renderer (▪ U+25AA, ■ U+25A0, █ U+2588, ⬛ U+2B1B)
 *
 * Exposes `window.imageToSolidSquares(img, options)` to convert any loaded
 * HTMLImageElement into a centered, colored grid of Unicode solid-square
 * characters mapped by relative luminance (ITU-R BT.709).
 *
 * Automatically applied to all `img[data-block-art]` elements on the page.
 * Falls back gracefully to the native <img> if pixel readback is blocked
 * (e.g. strict `file://` origin restrictions).
 */
(() => {
  // Ordered from smallest/lightest square to full block.
  // Note: U+2B1B (⬛) is paired with U+FE0E (text presentation selector) when used
  // in custom ramps so browsers honor ctx.fillStyle instead of color-emoji glyphs.
  const SOLID_SQUARES = Object.freeze({
    SMALL: '\u25AA',  // ▪ BLACK SMALL SQUARE
    MEDIUM: '\u25A0', // ■ BLACK SQUARE
    LARGE: '\u2B1B\uFE0E', // ⬛︎ BLACK LARGE SQUARE (text presentation)
    FULL: '\u2588',   // █ FULL BLOCK
  });

  const DEFAULT_GLYPHS = [
    SOLID_SQUARES.SMALL,
    SOLID_SQUARES.MEDIUM,
    SOLID_SQUARES.FULL,
  ];

  const DEFAULT_BG = '#151412';
  const DEFAULT_EMPTY = '#23201C';

  function sampleImageGrid(img, cols, rows, fit) {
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
    const gridAspect = cols / rows;

    let dx = 0;
    let dy = 0;
    let dw = cols;
    let dh = rows;

    if (fit === 'contain') {
      const pad = 0.92;
      if (imgAspect > gridAspect) {
        dw = cols * pad;
        dh = dw / imgAspect;
      } else {
        dh = rows * pad;
        dw = dh * imgAspect;
      }
      dx = (cols - dw) * 0.5;
      dy = (rows - dh) * 0.5;
    } else {
      // cover
      if (imgAspect > gridAspect) {
        dh = rows;
        dw = dh * imgAspect;
        dx = (cols - dw) * 0.5;
      } else {
        dw = cols;
        dh = dw / imgAspect;
        dy = (rows - dh) * 0.5;
      }
    }

    sCtx.drawImage(img, dx, dy, dw, dh);

    // Throws SecurityError on file:// origins in browsers enforcing strict CORS
    return sCtx.getImageData(0, 0, cols, rows).data;
  }

  function pickGlyph(r, g, b, glyphs, invertDensity) {
    // Relative luminance (ITU-R BT.709)
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const density = invertDensity ? 1 - lum : lum;
    const idx = Math.min(
      glyphs.length - 1,
      Math.max(0, Math.floor(density * glyphs.length))
    );
    return glyphs[idx];
  }

  /**
   * Convert a loaded image into a grid of colored solid-square characters.
   *
   * @param {HTMLImageElement} img
   * @param {object} [options]
   * @param {number} [options.cols=44]
   * @param {number} [options.rows=26]
   * @param {'cover'|'contain'} [options.fit='cover']
   * @param {string[]} [options.glyphs]
   * @param {string} [options.bgColor='#151412']
   * @param {string|null} [options.emptyColor='#23201C']
   * @param {boolean} [options.invertDensity=false]
   * @returns {{ cols: number, rows: number, cells: Array, text: string } | null}
   */
  function imageToSolidSquares(img, options = {}) {
    const cols = options.cols || 44;
    const rows = options.rows || 26;
    const fit = options.fit || 'cover';
    const glyphs = Array.isArray(options.glyphs) && options.glyphs.length
      ? options.glyphs
      : DEFAULT_GLYPHS;
    const bgColor = options.bgColor !== undefined ? options.bgColor : DEFAULT_BG;
    const invertDensity = Boolean(options.invertDensity);

    const pixels = sampleImageGrid(img, cols, rows, fit);
    if (!pixels) return null;

    const isTransparentBg = bgColor === 'transparent';
    const cells = new Array(cols * rows);
    const lines = new Array(rows);

    for (let y = 0; y < rows; y++) {
      let line = '';
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const p = idx * 4;
        const a = pixels[p + 3];

        if (a < 28) {
          cells[idx] = null;
          line += ' ';
          continue;
        }

        const alpha = a / 255;
        let r = pixels[p];
        let g = pixels[p + 1];
        let b = pixels[p + 2];

        if (!isTransparentBg && alpha < 1) {
          // Composite semi-transparent edges over dark terminal ground (#151412)
          r = Math.min(255, Math.round(r * alpha + 21 * (1 - alpha)));
          g = Math.min(255, Math.round(g * alpha + 20 * (1 - alpha)));
          b = Math.min(255, Math.round(b * alpha + 18 * (1 - alpha)));
        }

        const glyph = pickGlyph(r, g, b, glyphs, invertDensity);
        cells[idx] = {
          glyph,
          color: isTransparentBg && alpha < 1
            ? `rgba(${r},${g},${b},${alpha.toFixed(2)})`
            : `rgb(${r},${g},${b})`,
        };
        line += glyph;
      }
      lines[y] = line;
    }

    return { cols, rows, cells, text: lines.join('\n') };
  }

  function renderSolidSquareCanvas(container, img, grid, options) {
    let canvas = container.querySelector('canvas.block-art-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'block-art-canvas';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', img.alt || 'Solid-square visual');
      container.appendChild(canvas);
    }

    const rect = container.getBoundingClientRect();
    const cssW = Math.max(80, Math.round(rect.width) || 320);
    const cssH = Math.max(40, Math.round(rect.height) || 200);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    const isTransparentBg = options.bgColor === 'transparent';
    const ctx = canvas.getContext('2d', { alpha: isTransparentBg });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (isTransparentBg) {
      ctx.clearRect(0, 0, cssW, cssH);
    } else {
      ctx.fillStyle = options.bgColor;
      ctx.fillRect(0, 0, cssW, cssH);
    }

    const padX = isTransparentBg ? 4 : 8;
    const padY = isTransparentBg ? 4 : 8;
    const availW = Math.max(1, cssW - padX * 2);
    const availH = Math.max(1, cssH - padY * 2);

    // Uniform square cells, centered horizontally and vertically in the stage
    const cell = Math.min(availW / grid.cols, availH / grid.rows);
    const gridW = cell * grid.cols;
    const gridH = cell * grid.rows;
    const offsetX = (cssW - gridW) * 0.5;
    const offsetY = (cssH - gridH) * 0.5;
    const glyphSize = Math.max(5, cell * 1.12);

    ctx.font = `${glyphSize.toFixed(1)}px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const emptyColor = options.emptyColor;

    for (let y = 0; y < grid.rows; y++) {
      const cy = offsetY + (y + 0.5) * cell;
      for (let x = 0; x < grid.cols; x++) {
        const cx = offsetX + (x + 0.5) * cell;
        const entry = grid.cells[y * grid.cols + x];

        if (!entry) {
          if (emptyColor) {
            ctx.fillStyle = emptyColor;
            ctx.fillText(SOLID_SQUARES.SMALL, cx, cy);
          }
          continue;
        }

        ctx.fillStyle = entry.color;
        ctx.fillText(entry.glyph, cx, cy);
      }
    }

    container.classList.add('is-block-rendered');
  }

  function parseOptions(img) {
    const cols = parseInt(img.getAttribute('data-cols') || '44', 10);
    const rows = parseInt(img.getAttribute('data-rows') || '26', 10);
    const fit = img.getAttribute('data-fit') || 'cover';
    const bgColor = img.getAttribute('data-bg') || DEFAULT_BG;
    const emptyAttr = img.getAttribute('data-empty');
    const emptyColor = emptyAttr === 'none' ? null : (emptyAttr || DEFAULT_EMPTY);
    const invertDensity = img.getAttribute('data-invert-density') === 'true';

    return {
      cols,
      rows,
      fit,
      glyphs: DEFAULT_GLYPHS,
      bgColor,
      emptyColor,
      invertDensity,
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
        renderSolidSquareCanvas(container, img, grid, options);
        container._blockData = { img, grid, options };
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

  function rerenderAll() {
    document
      .querySelectorAll('[data-block-container].is-block-rendered')
      .forEach((container) => {
        const data = container._blockData;
        if (data) {
          renderSolidSquareCanvas(container, data.img, data.grid, data.options);
        }
      });
  }

  function init() {
    const targets = document.querySelectorAll('img[data-block-art]');
    targets.forEach(processImage);

    // Re-render once JetBrains Mono finishes loading so square glyphs align crisply
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(rerenderAll);
    }

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(rerenderAll, 150);
    });
  }

  // Public API
  window.SOLID_SQUARES = SOLID_SQUARES;
  window.imageToSolidSquares = imageToSolidSquares;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
