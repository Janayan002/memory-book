/* ----------------------------------------------------------
   My books: every book you've made, laid out on the table

   Generated with Claude Code, from my prompts:
   - "change the heading to just My books"
   - "where when you click you can see different books you
     have made"
   - "I want it to open to pages when i click on the book i
     made"
   ---------------------------------------------------------- */

import { listBooks, listObjects } from './store.js';
import { zineHTML, stitchAll, esc, pad } from './zine.js';

const list = document.getElementById('books');
const meta = document.getElementById('shelf-meta');
const empty = document.getElementById('shelf-empty');

const justAdded = new URLSearchParams(location.search).get('added');
const tilts = [-2.5, 1.5, -1, 2.2, -1.8, 0.8];   // books left casually, not lined up
const month = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

try {
  const books = await listBooks();
  const counts = await Promise.all(books.map((b) => listObjects(b.id).then((items) => items.length)));
  const total = counts.reduce((a, b) => a + b, 0);

  meta.textContent = books.length
    ? `${books.length} ${books.length === 1 ? 'book' : 'books'} · ${pad(total)} objects`
    : 'No books yet';
  empty.hidden = books.length > 0;

  const bookItems = books.map((b, i) => `
    <li class="shelf__item${b.id === justAdded ? ' is-new' : ''}" style="--tilt: ${tilts[i % tilts.length]}deg">
      <a class="shelf__open" href="book.html?id=${encodeURIComponent(b.id)}" aria-label="Open ${esc(b.title)}">${zineHTML({ title: b.title, count: counts[i] })}</a>
      <div class="shelf__info">
        <p class="shelf__name">${esc(b.title)}</p>
        <p class="shelf__sub">${pad(counts[i])} ${counts[i] === 1 ? 'object' : 'objects'} · since ${month(b.createdAt)}</p>
        <a class="shelf__add" href="add.html?book=${encodeURIComponent(b.id)}">+ Add an object</a>
      </div>
    </li>`);

  // always end with an empty slot for a new book
  bookItems.push(`
    <li class="shelf__item">
      <a class="zine zine--blank" href="add.html?new=1">+ Start<br>a new book</a>
    </li>`);

  list.innerHTML = bookItems.join('');
  stitchAll(list);

  // tidy the address bar so a reload doesn't replay the animation
  if (justAdded) history.replaceState(null, '', 'books.html');
} catch (err) {
  console.error(err);
  meta.textContent = '';
  empty.hidden = false;
  empty.textContent = "Your books couldn't be opened. Private browsing windows sometimes block saving, so try a normal window.";
}
