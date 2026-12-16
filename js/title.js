/* ----------------------------------------------------------
   Blurred script title

   How it works:
   1. Draw the title crisply onto a hidden canvas.
   2. Make blurred copies of it with a hand-written Gaussian blur,
      which works the same in every browser (Safari ignores the
      canvas's built-in one, ctx.filter).
   3. Paint the soft layers on top of each other. (Optional: stamp
      pixelated patches on top, like a bad scan. Off by default.)
   4. Where the cursor is, a "lens" brings the letters into focus.

   Generated with Claude Code, from my prompts:
   - "first i want to build a landing page, with the title in
     a similar font, a little blurred saying Objects"
   - "why is the title so pixelized"
   - "I think i want a very soft blur"
   - "make the title Objects look a little less pixelated"
   ---------------------------------------------------------- */

const TITLE = 'Objects';
// Try: "Mrs Saint Delafield", "Pinyon Script", "Monsieur La Doulaise"
// (add ?font=Pinyon%20Script to the URL to compare without editing)
const FONT = new URLSearchParams(location.search).get('font') || 'Mrs Saint Delafield';
const INK = '#5a5752';
const PAPER = 'rgba(242, 241, 237, 0.35)';

// Mosaic patches (the "bad scan" squares). Tune to taste:
const MOSAIC_BLOCKS = 0;       // how many patches; 0 turns them off (try 7)
const MOSAIC_PIXEL = 4;        // size of one mosaic square, relative to the letters
const MOSAIC_STRENGTH = 0.6;   // 0 = invisible, 1 = fully pixelated

const canvas = document.getElementById('title-canvas');
const ctx = canvas.getContext('2d');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let W = 0, H = 0;
let unit = 1;          // scales every effect with the letter size
let layers = null;     // { crisp, soft, mid, sharp, pixel }
let inkPoints = [];    // places where there is ink, so blocks land on letters
let blocks = [];
let pointer = null;    // { x, y } in canvas pixels, or null
let frame = 0;

/* --- helpers --- */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function shrink(src, k) {
  const c = makeCanvas(src.width / k, src.height / k);
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

// A true Gaussian blur, worked out by hand so it looks the same (and just
// as smooth) in every browser. Some, like Safari, can't blur a canvas
// themselves, and simply stretching a tiny copy back up leaves stair-steps.
//
// The title is one flat colour, so only its transparency needs blurring.
// The work happens on a slightly smaller copy to stay fast, but never so
// small that its pixels show when it is scaled back up.
function softBlur(src, radius) {
  const sigma = Math.max(0.5, radius / 2);

  let small = src, k = 1;
  while (sigma / (k * 2) >= 2.2) { small = shrink(small, 2); k *= 2; }
  if (small === src) small = shrink(src, 1);   // a copy, so the original stays crisp

  const { width: w, height: h } = small;
  const g = small.getContext('2d');
  const img = g.getImageData(0, 0, w, h);
  let alpha = new Float32Array(w * h);
  for (let i = 0; i < alpha.length; i++) alpha[i] = img.data[i * 4 + 3];

  // how much each neighbour counts: a bell curve that adds up to 1
  const s = sigma / k;
  const reach = Math.ceil(s * 3);
  const bell = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * s * s)));
  const total = bell.reduce((sum, v) => sum + v, 0);

  // blur along rows, then along columns
  const blurLines = (input, lines, length, lineStep, step) => {
    const out = new Float32Array(input.length);
    for (let l = 0; l < lines; l++) {
      for (let i = 0; i < length; i++) {
        const from = Math.max(0, i - reach);
        const to = Math.min(length - 1, i + reach);
        let sum = 0;
        for (let j = from; j <= to; j++) sum += input[l * lineStep + j * step] * bell[j - i + reach];
        out[l * lineStep + i * step] = sum / total;
      }
    }
    return out;
  };
  alpha = blurLines(alpha, h, w, w, 1);
  alpha = blurLines(alpha, w, h, 1, w);

  for (let i = 0; i < alpha.length; i++) img.data[i * 4 + 3] = alpha[i];
  g.putImageData(img, 0, 0);
  g.globalCompositeOperation = 'source-in';    // re-ink whatever is visible
  g.fillStyle = INK;
  g.fillRect(0, 0, w, h);

  // back to full size in gentle doublings
  while (k > 1) {
    k /= 2;
    const up = k === 1 ? makeCanvas(src.width, src.height) : makeCanvas(src.width / k, src.height / k);
    const u = up.getContext('2d');
    u.imageSmoothingQuality = 'high';
    u.drawImage(small, 0, 0, up.width, up.height);
    small = up;
  }
  return small;
}

function rand(min, max) { return min + Math.random() * (max - min); }

/* --- build the layers once per resize --- */

function build() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = canvas.width = Math.round(canvas.clientWidth * dpr);
  H = canvas.height = Math.round(canvas.clientHeight * dpr);

  const crisp = makeCanvas(W, H);
  const g = crisp.getContext('2d');

  // Size the text so it spans (and slightly bleeds past) the width
  let size = 100;
  g.font = `${size}px "${FONT}"`;
  size *= (W * 1.04) / g.measureText(TITLE).width;
  size = Math.min(size, H * 1.25);
  g.font = `${size}px "${FONT}"`;

  const m = g.measureText(TITLE);
  const textH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  // sit a little high so the top loops rise up behind the header
  const y = (H - textH) / 2 + m.actualBoundingBoxAscent - H * 0.04;

  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillText(TITLE, W / 2, y);

  // Base every size on the letters, not the canvas, so a narrow
  // window gets a smaller title with proportionally smaller effects.
  unit = size / 400;
  // BLUR is the main softness dial: higher = dreamier, lower = sharper
  const BLUR = 12;
  const body = softBlur(crisp, BLUR * unit);
  layers = {
    crisp,
    halo:  softBlur(crisp, BLUR * 3 * unit),
    body,
    sharp: softBlur(crisp, BLUR * 0.3 * unit),
    // mosaic is made from the blurred text, so blocks feel like a bad scan of it
    pixel: shrink(body, Math.max(2, MOSAIC_PIXEL * unit)),
  };

  // Sample where the ink is (on the small pixel layer, cheap to read)
  const p = layers.pixel;
  const data = p.getContext('2d').getImageData(0, 0, p.width, p.height).data;
  inkPoints = [];
  for (let i = 3; i < data.length; i += 4 * 3) {
    if (data[i] > 90) {
      const idx = (i - 3) / 4;
      inkPoints.push([(idx % p.width) * (W / p.width), Math.floor(idx / p.width) * (H / p.height)]);
    }
  }

  blocks = Array.from({ length: MOSAIC_BLOCKS }, makeBlock);
  draw();
}

function makeBlock() {
  const [x, y] = inkPoints.length
    ? inkPoints[Math.floor(Math.random() * inkPoints.length)]
    : [rand(0, W), rand(0, H)];
  const w = rand(24, 90) * unit;
  const h = rand(16, 48) * unit;
  // Snap to a coarse grid so blocks feel like scan artifacts, not random boxes
  const s = W / layers.pixel.width; // one mosaic pixel
  return {
    x: Math.round((x - w / 2) / s) * s,
    y: Math.round((y - h / 2) / s) * s,
    w: Math.round(w / s) * s,
    h: Math.round(h / s) * s,
    shift: 0,
  };
}

/* --- paint --- */

function draw() {
  if (!layers) return;
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Halo + body
  ctx.globalAlpha = 0.5;
  ctx.drawImage(layers.halo, 0, 0, W, H);
  ctx.globalAlpha = 0.9;
  ctx.drawImage(layers.body, 0, 0, W, H);

  // 2. Pixel blocks
  for (const b of blocks) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x, b.y, b.w, b.h);
    ctx.clip();
    ctx.globalAlpha = 1;
    ctx.fillStyle = PAPER;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = MOSAIC_STRENGTH;
    ctx.drawImage(layers.pixel, b.shift, 0, W, H);
    ctx.restore();
  }

  // 3. Focus lens under the cursor
  if (pointer) {
    const r = H * 0.42;
    const lens = layers.lens || (layers.lens = makeCanvas(W, H));
    const l = lens.getContext('2d');
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, W, H);
    l.imageSmoothingEnabled = true;
    l.drawImage(layers.sharp, 0, 0, W, H);
    l.globalCompositeOperation = 'destination-in';
    const grad = l.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, r);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.5, 'rgba(0,0,0,.6)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    l.fillStyle = grad;
    l.fillRect(0, 0, W, H);

    ctx.globalAlpha = 1;
    ctx.drawImage(lens, 0, 0);
  }
  ctx.globalAlpha = 1;
}

function requestDraw() {
  if (frame) return;
  frame = requestAnimationFrame(() => { frame = 0; draw(); });
}

/* --- interaction --- */

canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  pointer = { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
  requestDraw();
});
canvas.addEventListener('pointerleave', () => { pointer = null; requestDraw(); });

// Every so often, one block drifts somewhere else, like the scan is still settling
if (!reduceMotion) {
  setInterval(() => {
    if (!blocks.length || document.hidden) return;
    blocks[Math.floor(Math.random() * blocks.length)] = makeBlock();
    requestDraw();
  }, 1400);
}

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(build, 150);
});

// Wait for the web font, or the canvas draws in a fallback font
document.fonts.load(`100px "${FONT}"`).then(build, build);
