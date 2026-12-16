/* ----------------------------------------------------------
   Add an object: photo + name + memory → a page in a book

   Reached two ways:
     add.html?new=1        from "Create my book" / "+ New book"
     add.html?book=<id>    from "+ Add an object" on the shelf

   Generated with Claude Code, from my prompts:
   - "once you click on that button, you can add an object"
   - "and add object to the book you pick"
   - "If they dont have a photo of the image, they can also
     describe the object, and ai would generate a image for
     that object (viewer can change it by talking to the ai
     model)"
   ---------------------------------------------------------- */

import { listBooks, createBook, addObject } from './store.js';
import { esc } from './zine.js';
import { drawObject, changeDescription, DrawError } from './draw.js?v=3';

const $ = (id) => document.getElementById(id);
const form = $('add-form');
const sheet = $('sheet');
const fileInput = $('photo');
const preview = $('preview');
const focus = $('focus');
const select = $('book');
const errorBox = $('error');
const saveBtn = $('save');

const NEW = '__new';
const params = new URLSearchParams(location.search);
let photo = null;   // the prepared image Blob
let drawn = false;  // true when AI drew it, false when it's a real photo

/* --- which book? --- */

const books = await listBooks().catch(() => []);
select.innerHTML =
  books.map((b) => `<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('') +
  `<option value="${NEW}">+ A new book…</option>`;

const wanted = params.get('book');
select.value = params.has('new') || !books.length ? NEW
  : books.some((b) => b.id === wanted) ? wanted
  : books[0].id;

function syncBookChoice() {
  const isNew = select.value === NEW;
  $('new-book-field').hidden = !isNew;
  $('heading').textContent = isNew ? 'Start a book' : 'Add an object';
  $('eyebrow').textContent = isNew ? 'Page one' : 'New page';
}
select.addEventListener('change', syncBookChoice);
syncBookChoice();

// default the date to today (in local time, not UTC)
const now = new Date();
$('date').value = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

/* --- photo: pick, drop, shrink --- */

// Phone photos can be 4000px+ and several MB; the page never shows them
// larger than ~700px, so shrink once here to keep the book light.
async function prepareImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
}

async function usePhoto(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) return showError("That file isn't an image.");
  try {
    photo = await prepareImage(file);
  } catch {
    return showError("That photo couldn't be read. Try a JPG or PNG.");
  }
  drawn = false;
  if (preview.src) URL.revokeObjectURL(preview.src);
  preview.src = URL.createObjectURL(photo);
  preview.hidden = false;
  sheet.classList.remove('is-empty');
  showError('');
}

// a real photo replaces any drawing, so the description starts over
function useOwnPhoto(file) {
  if (!file) return;
  description = '';
  askForChange(false);
  usePhoto(file);
}

fileInput.addEventListener('change', () => useOwnPhoto(fileInput.files[0]));

// drag a photo straight onto the page
sheet.addEventListener('dragover', (e) => { e.preventDefault(); sheet.classList.add('is-dragging'); });
sheet.addEventListener('dragleave', () => sheet.classList.remove('is-dragging'));
sheet.addEventListener('drop', (e) => {
  e.preventDefault();
  sheet.classList.remove('is-dragging');
  useOwnPhoto(e.dataTransfer.files[0]);
});

/* --- no photo: describe it and have it drawn --- */

// Once there is a drawing, the same box asks what to change about it.
let description = '';   // what the current drawing shows
const drawText = $('draw-text');
const drawGo = $('draw-go');
const drawNote = $('draw-note');

$('draw-open').addEventListener('click', () => {
  const opening = $('draw-panel').hidden;
  $('draw-panel').hidden = !opening;
  $('draw-open').setAttribute('aria-expanded', opening);
  sheet.parentElement.classList.toggle('is-describing', opening);
  if (!opening) return;
  if (!description && !drawText.value) drawText.value = $('name').value.trim();
  drawText.focus();
});

function askForChange(isChange) {
  $('draw-label').textContent = isChange ? 'Change something' : 'Describe it';
  drawText.placeholder = isChange ? 'Make it older, with a crack in the handle' : 'A blue teapot with a chipped spout';
  drawGo.textContent = isChange ? 'Draw it again' : 'Draw it';
}

async function draw() {
  const request = drawText.value.trim();
  if (!request) {
    drawNote.textContent = description ? 'Say what to change first.' : 'Describe the object first.';
    return drawText.focus();
  }

  drawGo.disabled = saveBtn.disabled = true;
  sheet.classList.add('is-drawing');
  drawNote.textContent = 'Drawing… this can take half a minute.';
  try {
    const next = description ? await changeDescription(description, request) : request;
    await usePhoto(await drawObject(next));
    drawn = true;
    description = next;
    drawText.value = '';
    askForChange(true);
    drawNote.textContent = `Drawn from: ${next}`;
  } catch (err) {
    if (!(err instanceof DrawError)) console.error(err);
    drawNote.textContent = err instanceof DrawError ? err.message : "That didn't work. Try again.";
  }
  sheet.classList.remove('is-drawing');
  drawGo.disabled = saveBtn.disabled = false;
}

drawGo.addEventListener('click', draw);
drawText.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!drawGo.disabled) draw(); }
});

/* --- focus: how blurred the memory is --- */

function syncFocus() {
  const v = Number(focus.value);
  sheet.style.setProperty('--focus-blur', `${v}px`);
  sheet.style.setProperty('--focus-halo', `${v * 2.6}px`);
}
focus.addEventListener('input', syncFocus);
syncFocus();

/* --- save --- */

function showError(message) {
  errorBox.textContent = message;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const isNew = select.value === NEW;
  const bookTitle = $('book-title').value.trim();
  const name = $('name').value.trim();

  if (!photo) return showError('Add a photo of the object first, or have it drawn.');
  if (isNew && !bookTitle) { $('book-title').focus(); return showError('Give your new book a name.'); }
  if (!name) { $('name').focus(); return showError('What is the object called?'); }

  saveBtn.disabled = true;
  saveBtn.textContent = 'Binding…';
  try {
    const bookId = isNew ? (await createBook(bookTitle)).id : select.value;
    await addObject({
      bookId,
      name,
      memory: $('memory').value.trim(),
      date: $('date').value,
      image: photo,
      drawn,
      focus: Number(focus.value),
    });
    location.href = `books.html?added=${encodeURIComponent(bookId)}`;
  } catch (err) {
    console.error(err);
    showError("This page couldn't be saved. Private browsing windows sometimes block saving.");
    saveBtn.disabled = false;
    saveBtn.textContent = 'Bind this page';
  }
});
