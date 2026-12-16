/* ----------------------------------------------------------
   Storage: books and the objects inside them

   Everything lives in this browser's IndexedDB, a small
   database every browser has built in. Unlike localStorage
   (about 5MB, text only) it can hold photos as real files
   (Blobs), so a book can grow without running out of room.
   Nothing is uploaded anywhere.

     books    { id, title, createdAt, updatedAt }
     objects  { id, bookId, name, memory, date, image (Blob),
                focus, drawn (true if AI made the picture),
                createdAt }

   Generated with Claude Code, from my prompts:
   - "where when you click you can see different books you
     have made"
   - "and add object to the book you pick"
   ---------------------------------------------------------- */

const DB_NAME = 'objects-memory-book';
const DB_VERSION = 1;

let opening = null;

function db() {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    // Runs the first time (and whenever DB_VERSION goes up): create the tables
    req.onupgradeneeded = () => {
      const d = req.result;
      d.createObjectStore('books', { keyPath: 'id' });
      d.createObjectStore('objects', { keyPath: 'id' }).createIndex('bookId', 'bookId');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return opening;
}

// Run one request inside a transaction and resolve with its result
async function run(store, mode, makeRequest) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, mode);
    const req = makeRequest(tx.objectStore(store));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/* --- books --- */

export async function listBooks() {
  const books = await run('books', 'readonly', (s) => s.getAll());
  return books.sort((a, b) => b.updatedAt - a.updatedAt);   // most recently touched first
}

export function getBook(id) {
  return run('books', 'readonly', (s) => s.get(id));
}

export async function createBook(title) {
  const now = Date.now();
  const book = { id: crypto.randomUUID(), title: title.trim() || 'Untitled', createdAt: now, updatedAt: now };
  await run('books', 'readwrite', (s) => s.put(book));
  return book;
}

/* --- objects --- */

export async function listObjects(bookId) {
  const items = await run('objects', 'readonly', (s) => s.index('bookId').getAll(bookId));
  return items.sort((a, b) => a.createdAt - b.createdAt);    // page order = order added
}

export async function addObject(fields) {
  const object = { id: crypto.randomUUID(), createdAt: Date.now(), ...fields };
  await run('objects', 'readwrite', (s) => s.put(object));

  // bump the book so it moves to the front of the shelf
  const book = await getBook(fields.bookId);
  if (book) {
    book.updatedAt = Date.now();
    await run('books', 'readwrite', (s) => s.put(book));
  }
  return object;
}
