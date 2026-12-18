/**
 * Interpolated Solid-Square (■, U+25A0) Image Renderer
 * Downsamples source <img> elements via area/bilinear interpolation onto a fixed
 * character grid and renders them as crisp HiDPI colored ■ blocks on <canvas>.
 * Falls back gracefully to the original <img> if canvas pixel readback is restricted.
 */
(() => {
  const SQUARE_CHAR = '\u25A0'; // ■ BLACK SQUARE
  const BG_COLOR = '#151412';
  const EMPTY_CELL_COLOR = '#23201C';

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
      const pad = 0.90;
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

    // May throw SecurityError on file:// origins in strict browsers
    return sCtx.getImageData(0, 0, cols, rows).data;
  }

  function renderBlockCanvas(container, img, pixels, cols, rows) {
    let canvas = container.querySelector('canvas.block-art-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'block-art-canvas';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', img.alt || 'Block-art visual');
      container.appendChild(canvas);
    }

    const rect = container.getBoundingClientRect();
    const cssW = Math.max(200, Math.round(rect.width) || 340);
    const cssH = Math.max(140, Math.round(rect.height) || 210);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, cssW, cssH);

    const padX = 8;
    const padY = 8;
    const availW = cssW - padX * 2;
    const availH = cssH - padY * 2;

    const cellW = availW / cols;
    const cellH = availH / rows;
    const glyphSize = Math.max(6, Math.min(cellW, cellH) * 1.18);

    ctx.font = `${glyphSize.toFixed(1)}px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let y = 0; y < rows; y++) {
      const cy = padY + (y + 0.5) * cellH;
      for (let x = 0; x < cols; x++) {
        const cx = padX + (x + 0.5) * cellW;
        const p = (y * cols + x) * 4;
        const a = pixels[p + 3];

        if (a < 28) {
          ctx.fillStyle = EMPTY_CELL_COLOR;
          ctx.fillText(SQUARE_CHAR, cx, cy);
          continue;
        }

        // Blend semi-transparent edges over dark terminal ground
        const alpha = a / 255;
        const r = Math.min(255, Math.round(pixels[p] * alpha + 21 * (1 - alpha)));
        const g = Math.min(255, Math.round(pixels[p + 1] * alpha + 20 * (1 - alpha)));
        const b = Math.min(255, Math.round(pixels[p + 2] * alpha + 18 * (1 - alpha)));

        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillText(SQUARE_CHAR, cx, cy);
      }
    }

    container.classList.add('is-block-rendered');
  }

  function processImage(img) {
    const container = img.closest('[data-block-container]') || img.parentElement;
    if (!container) return;

    const cols = parseInt(img.getAttribute('data-cols') || '44', 10);
    const rows = parseInt(img.getAttribute('data-rows') || '26', 10);
    const fit = img.getAttribute('data-fit') || 'cover';

    const run = () => {
      try {
        const pixels = sampleImageGrid(img, cols, rows, fit);
        if (!pixels) return;
        renderBlockCanvas(container, img, pixels, cols, rows);
        container._blockData = { img, pixels, cols, rows };
      } catch (_err) {
        // Fallback: keep native <img> visible
        container.classList.remove('is-block-rendered');
      }
    };

    if (img.complete && img.naturalWidth > 0) {
      run();
    } else {
      img.addEventListener('load', run, { once: true });
    }
  }

  function init() {
    const targets = document.querySelectorAll('img[data-block-art]');
    targets.forEach(processImage);

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        document.querySelectorAll('[data-block-container].is-block-rendered').forEach((container) => {
          const data = container._blockData;
          if (data) {
            renderBlockCanvas(container, data.img, data.pixels, data.cols, data.rows);
          }
        });
      }, 150);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
