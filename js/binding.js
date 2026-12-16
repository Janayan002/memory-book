/* ----------------------------------------------------------
   Binding: loose pages become a book as you scroll

   The .bind section is several screens tall, and its stage is
   `position: sticky`, so it stays on screen while you scroll
   through it. We turn "how far through the section" into a
   number p from 0 to 1, and every part of the animation is a
   slice of that number. p is negative while the section is
   still sliding up into view, so the pages can start early:

    -0.20 – 0.19  pages drift in slowly, one by one, in a loose row
     0.24 – 0.64  they slide together into a stack
     0.62 – 0.72  white thread stitches the spine
     0.64 – 0.87  the cover appears, open, and swings shut
     0.87 – 0.97  the finished book tilts toward you
     0.91 – 0.98  "Create my book" appears

   Scroll back up and it all plays in reverse, for free,
   because everything is computed from p.

   Generated with Claude Code, from my prompts:
   - "it will show an animation of them all being bound
     together into a book/zine"
   - "change the red binding lines to short white binding
     lines so it is less obvious and looks more natural"
   - "I want to make the book appear thinner, the word Object
     farther from the binding lines"
   - "when scrolling down, make the images appear earlier, and
     slower"
   ---------------------------------------------------------- */

import { objects } from './objects.js';
import { drawStitches, pad } from './zine.js';

const section = document.getElementById('bind');
const book = document.getElementById('book');
const cover = document.getElementById('cover');
const stitch = document.getElementById('stitch');
const end = document.getElementById('bind-end');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The intro is meant to be seen from the top, so don't restore an old scroll position on reload
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

const N = objects.length;
const STACK = 0.5; // px each sheet sits above the one below: a thin zine, not a brick

document.getElementById('cover-count').textContent = pad(N);

/* --- build one identical sheet per object, no words --- */

const pages = objects.map((o, i) => {
  const el = document.createElement('div');
  el.className = 'page';
  el.style.zIndex = i + 1;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', o.name);
  el.innerHTML = `<div class="page__object">${o.image ? `<img src="${o.image}" alt="">` : o.art}</div>`;
  book.insertBefore(el, cover);
  return el;
});
cover.style.zIndex = N + 10;
stitch.style.zIndex = N + 11;

// Hand-placed looseness for the row, so it doesn't look like a grid
const tilt = [-1.6, 1.1, -0.6, 1.8, -1.2, 0.7];
const drift = [10, -14, 6, -8, 16, -4];

/* --- tiny animation helpers --- */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const span = (p, a, b) => clamp((p - a) / (b - a));          // 0→1 while p goes a→b
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* --- layout --- */

let pw = 0;
function measure() {
  pw = pages[0].offsetWidth;
  drawStitches(stitch, pages[0].offsetHeight);
}

function render(p) {
  // Row spacing, squeezed if the window is too narrow for the full row
  const gap = pw * 0.32;
  const rowWidth = N * pw + (N - 1) * gap;
  const step = (pw + gap) * Math.min(1, (innerWidth * 0.9) / rowWidth);

  const thread = span(p, 0.62, 0.72);
  const coverIn = ease(span(p, 0.64, 0.70));
  const close = ease(span(p, 0.70, 0.87));
  const settle = ease(span(p, 0.87, 0.97));
  const outro = ease(span(p, 0.91, 0.98));

  // Pages: arrive → row → stack
  pages.forEach((el, i) => {
    // each sheet takes a long, gentle fade, and they overlap like a slow shuffle
    const start = -0.20 + i * 0.045;
    const appear = ease(span(p, start, start + 0.16));
    const gather = ease(span(p, 0.24 + i * 0.04, 0.44 + i * 0.04)); // bottom sheet first

    const rowX = (i - (N - 1) / 2) * step;
    const x = lerp(rowX, i * STACK, gather);
    const y = lerp(drift[i % drift.length] + (1 - appear) * 90, -i * STACK, gather);
    const r = lerp(tilt[i % tilt.length], 0, gather);
    const lift = -Math.sin(gather * Math.PI) * 28;  // sheets arc up a little while moving

    el.style.opacity = appear;
    el.style.transform = `translate3d(${x}px, ${y + lift}px, 0) rotate(${r}deg)`;
  });

  // Cover: hinged on the stack's left edge, lying open (-180°) then closing (0°)
  const topX = (N - 1) * STACK + 0.5;
  const topY = -(N - 1) * STACK - 0.5;
  // (fade the faces, not the cover itself: opacity on a 3D element flattens it,
  //  and the inside of the cover would show the front, mirrored)
  cover.style.setProperty('--cover-o', coverIn);
  cover.style.transform = `translate3d(${topX}px, ${topY}px, 0) rotateY(${lerp(-180, 0, close)}deg)`;

  // Thread: drawn along the spine
  stitch.style.opacity = thread > 0 ? 1 : 0;
  stitch.style.transform = `translate(${topX}px, ${topY}px)`;
  stitch.style.setProperty('--draw', 1 - thread);

  // While the cover lies open, slide everything right so the open spread is centred
  const shift = (pw / 2) * coverIn * (1 - close);
  book.style.transform =
    `translateX(${shift}px) rotateX(${settle * 14}deg) rotateZ(${settle * -5}deg) scale(${1 + settle * 0.35})`;

  // Final call to action
  end.style.opacity = outro;
  end.style.transform = `translateY(${(1 - outro) * 14}px)`;
  end.style.pointerEvents = outro > 0.5 ? 'auto' : 'none';
}

/* --- scroll → progress --- */

function progress() {
  const r = section.getBoundingClientRect();
  // negative while the section is still entering from below the screen
  return clamp(-r.top / (r.height - innerHeight), -0.3, 1);
}

let queued = false;
function update() {
  queued = false;
  render(reduceMotion ? 1 : progress());
}
function queue() {
  if (!queued) { queued = true; requestAnimationFrame(update); }
}

addEventListener('scroll', queue, { passive: true });
addEventListener('resize', () => { measure(); queue(); });
measure();
update();
