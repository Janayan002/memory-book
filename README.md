# Objects — a memory book

A journal for the things you keep. Photograph an object (or describe it and let AI draw it), write down why it matters, and it becomes a page in a book: slightly out of focus, the way memories are.

## Run locally

```bash
python3 -m http.server 8766
```

Then open http://localhost:8766.

## AI drawing

For an object with no photo, `js/draw.js` asks the class OpenAI Images API to draw it from a description, and the class OpenAI API to work changes ("make it older") into that description.

It needs a class key in `js/key.js`, which is not in this repo:

```js
export const CLASS_KEY = 'your-key';
```

Drawing is only offered when the site runs locally, since the live site has no key.

## Status

- [x] Landing page: blurred script title, objects gathering into a book
- [x] My books: a shelf of the books you've made, kept in your browser
- [x] Add an object: photo, focus, memory, date
- [x] Book view: index, then one page per object
- [x] AI drawing for objects without a photo (local only)
- [ ] Calendar view

## Credits

Built with help from Claude Code (Anthropic).
