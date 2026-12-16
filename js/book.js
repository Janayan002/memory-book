/* ----------------------------------------------------------
   Reading a book: turn through its pages

   The book is a stack of leaves hinged at the spine. Each leaf
   has a front (seen on the right) and a back (seen on the left
   once the leaf is turned). The pages run in reading order:

     cover · index (a spread) · one page per object · last page

   and page p sits on leaf floor(p / 2): even pages are fronts,
   odd pages are backs. So every spread shows two objects, side
   by side, each with its photo above and its words below.

   Generated with Claude Code, from my prompts:
   - "maybe make an menu/index page with some of the object i
     upload, and then for each individual page, show one item
     and the writing"
   - "use this as reference for inner page design"
   - "i want each item (for example wallet) to only take up
     one page inside the book, with image up there and then
     description under"
   - "date too"
   ---------------------------------------------------------- */

import { getBook, listObjects } from './store.js';
import { zineHTML, stitchAll, esc, pad } from './zine.js';

const $ = (id) => document.getElementById(id);
const bookEl = $('reader-book');
const where = $('where');
const prevBtn = $('prev');
const nextBtn = $('next');

/* --- page contents --- */

function longDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
}
const monthYear = (t) => new Date(t).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

/* The index: objects scattered down two pages, each with a small soft
   photo, a hairline and a number, like a printed zine's contents page.
   Each entry is a button that flips straight to that object. */
const INDEX_MAX = 10;                    // five a page; the rest are inside
const SLOTS = [                          // where entries sit, top to bottom
  { x: 24, rev: true }, { x: -7, rev: false }, { x: 30, rev: false },
  { x: 6, rev: false }, { x: 28, rev: true },
];

function indexPage(objects, from, side, b) {
  const entries = objects.slice(from, from + INDEX_MAX / 2).map((o, j) => {
    const slot = SLOTS[(j + (side === 'right' ? 2 : 0)) % SLOTS.length];
    const k = from + j + 1;
    return `
      <button class="ix${slot.rev ? ' ix--rev' : ''}" type="button" data-to="${spreadOf(k + 2)}"
              style="--x: ${slot.x}%; --y: ${9 + j * 17.5}%">
        <img class="ix__img" src="${o.url}" alt="">
        <span class="ix__line"></span>
        <span class="ix__text"><span class="ix__num">${String(k).padStart(2, '0')}</span><span class="ix__name">${esc(o.name)}</span></span>
      </button>`;
  }).join('');

  const extra = side === 'right' && objects.length > INDEX_MAX
    ? `<p class="pg__more">+ ${objects.length - INDEX_MAX} more inside</p>` : '';
  const ghost = side === 'left'
    ? `<h1 class="pg__ghost">${esc(b.title)}</h1>`
    : `<p class="pg__ghost-meta">${pad(objects.length)} ${objects.length === 1 ? 'object' : 'objects'} · since ${monthYear(b.createdAt)}</p>`;
  const empty = !objects.length && side === 'left'
    ? '<p class="pg__kicker pg__empty">No objects yet</p>' : '';

  return `<div class="pg pg--index">${ghost}${empty}${entries}${extra}</div>`;
}

/* One object, one page: its name as a running head, the photo in the
   top half (soft until you hold the pointer over it), then the number,
   the date and what you wrote. */
const objectPage = (o, k) => `
  <div class="pg pg--obj" style="--focus-blur: ${o.focus ?? 5}px">
    <p class="pg__head">${esc(o.name)}</p>
    <div class="pg__photo"><img src="${o.url}" alt="${o.drawn ? 'Drawing' : 'Photo'} of ${esc(o.name)}"></div>
    <div class="pg__foot">
      <p class="pg__meta"><span class="pg__num">${String(k).padStart(2, '0')}</span><span class="pg__date">${longDate(o.date)}</span></p>
      <p class="pg__memory">${esc(o.memory)}</p>
    </div>
    <button class="pg__toindex" type="button" data-to="1">Index</button>
  </div>`;

// which spread (number of leaves turned) shows page p
const spreadOf = (p) => Math.ceil(p / 2);

const backCover = () => '<div class="pg pg--backcover"></div>';

const endPage = (b) => `
  <div class="pg pg--end">
    <p class="pg__kicker">The last page, for now</p>
    <a class="btn btn--ink" href="add.html?book=${encodeURIComponent(b.id)}">+ Add an object</a>
    <a class="pg__link" href="books.html">Back to my books</a>
  </div>`;

/* --- the book --- */

function build(b, objects) {
  const n = objects.length;
  objects.forEach((o) => { o.url = URL.createObjectURL(o.image); });

  const pages = [
    zineHTML({ title: b.title, count: n }),
    indexPage(objects, 0, 'left', b),
    indexPage(objects, INDEX_MAX / 2, 'right', b),
    ...objects.map((o, k) => objectPage(o, k + 1)),
    endPage(b),
  ];
  // a leaf needs two sides: if the last page lands on a front, close with a back cover
  if (pages.length % 2) pages.push(backCover());

  const leaves = [];
  for (let p = 0; p < pages.length; p += 2) leaves.push([pages[p], pages[p + 1]]);

  bookEl.innerHTML = leaves.map(([front, back], i) => `
    <div class="leaf" data-i="${i}">
      <div class="leaf__face leaf__front${i === 0 ? ' leaf__face--cover' : ''}">${front}</div>
      <div class="leaf__face leaf__back">${back}</div>
    </div>`).join('');
  stitchAll(bookEl);

  const leafEls = [...bookEl.children];
  const L = leafEls.length;
  let turned = 0;   // how many leaves have been turned to the left
  const TURN_MS = 1100;   // matches .leaf transition in style.css

  // unturned leaves: the first one on top; turned leaves: the last one on top
  const depth = (i) => (i < turned ? i + 1 : L - i);

  // e.g. "001–002 / 006" for the objects on the open spread
  function label() {
    if (turned === 0) return 'Cover';
    if (turned === 1) return 'Index';
    if (turned === L) return 'The end';
    const shown = [2 * turned - 1, 2 * turned]
      .map((p) => p - 2)                       // page number → object number
      .filter((k) => k >= 1 && k <= n);
    if (!shown.length) return 'The end';
    return `${shown.map(pad).join('–')} / ${pad(n)}`;
  }

  function layout() {
    leafEls.forEach((el, i) => {
      el.classList.toggle('is-turned', i < turned);
      // only the two faces you can see are clickable and reachable by Tab
      el.querySelector('.leaf__front').inert = i !== turned;
      el.querySelector('.leaf__back').inert = i !== turned - 1;
    });
    bookEl.dataset.at = turned === 0 ? 'closed' : turned === L ? 'end' : 'open';
    prevBtn.disabled = turned === 0;
    nextBtn.disabled = turned === L;
    where.textContent = label();
  }

  // Turn to any spread. Several leaves riffle over one after another,
  // each riding above the rest until it lands.
  function goTo(target) {
    target = Math.max(0, Math.min(L, target));
    if (target === turned) return;
    const forward = target > turned;
    const moving = forward
      ? leafEls.slice(turned, target)
      : leafEls.slice(target, turned).reverse();
    moving.forEach((el, j) => {
      // later leaves land on top going forward, earlier ones going back
      const i = leafEls.indexOf(el);
      el.style.zIndex = L + 1 + (forward ? i : L - i);
      el.style.transitionDelay = `${j * 90}ms`;
      // once it has landed, drop it back into the stack. (A timer, not
      // transitionend: a turn cut short by another click never "ends".)
      clearTimeout(el.landing);
      el.landing = setTimeout(() => {
        el.style.zIndex = depth(i);
        el.style.transitionDelay = '';
      }, TURN_MS + j * 90);
    });
    turned = target;
    layout();
  }
  const go = (step) => goTo(turned + step);

  // click a right-hand page to go on, a left-hand page to go back
  bookEl.addEventListener('click', (e) => {
    const jump = e.target.closest('[data-to]');
    if (jump) return goTo(Number(jump.dataset.to));
    if (e.target.closest('a, button')) return;
    const leaf = e.target.closest('.leaf');
    if (leaf) go(Number(leaf.dataset.i) < turned ? -1 : 1);
  });
  prevBtn.addEventListener('click', () => go(-1));
  nextBtn.addEventListener('click', () => go(1));
  addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  });

  leafEls.forEach((el, i) => { el.style.zIndex = depth(i); });
  layout();
  // you clicked the book to open it, so open the cover
  setTimeout(() => turned === 0 && go(1), 700);
}

/* --- open the book named in the address --- */

const id = new URLSearchParams(location.search).get('id');
const book = id ? await getBook(id).catch(() => null) : null;

if (!book) {
  $('reader-missing').hidden = false;
  $('reader-controls').hidden = true;
} else {
  const objects = await listObjects(book.id);
  document.title = `${book.title} — Objects`;
  build(book, objects);
}
