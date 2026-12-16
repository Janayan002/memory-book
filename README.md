# Objects — a memory book

A journal for the things you keep. Photograph an object (or describe it and let AI draw it), write down why it matters, and it becomes a page in a book: slightly out of focus, the way memories are.

## Run locally

```bash
python3 -m http.server 8766
```

Then open http://localhost:8766.

## AI drawing

For an object with no photo, `js/draw.js` asks the class OpenAI Images API to draw it from a description, and the class OpenAI API to work changes ("make it older") into that description.

The class key is in `js/key.js`. It is limited to 5 pictures a minute and 250 a day, and is published with the instructor's permission.

## Status

- [x] Landing page: blurred script title, objects gathering into a book
- [x] My books: a shelf of the books you've made, kept in your browser
- [x] Add an object: photo, focus, memory, date
- [x] Book view: index, then one page per object
- [x] AI drawing for objects without a photo
- [ ] Calendar view

## Credits

- **Idea, design direction and references:** mine. I described what I wanted, chose the references, and gave feedback on each version.
- **Code:** generated with [Claude Code](https://claude.com/claude-code) (Anthropic) from my prompts. Each file starts with the main prompts behind it, with spelling tidied.
- **Drawings and change requests on the add page:** OpenAI, through the class APIs.
- **Fonts:** Mrs Saint Delafield, Courier Prime and Instrument Serif, from Google Fonts.
