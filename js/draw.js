/* ----------------------------------------------------------
   No photo? AI draws the object from a description

   Uses two class APIs (docs: cse2004.com → APIs):
     OpenAI Images   description → picture
     OpenAI          description + "make it older" → new description

   A picture takes a while, so the Images API works in steps:
     1. POST the prompt        → get a job with an id
     2. GET the job, again and again, until its status is "done"
     3. download the picture   (the class server deletes it after
                                a day; the book keeps its own copy)

   Generated with Claude Code, from the prompts: "generate AI image
   for objects without a photo, changeable by talking to the AI",
   "yes add API".
   ---------------------------------------------------------- */

const API = 'https://cse2004.com/api/openai';
const CHECK_EVERY = 3000;        // ms; the queue is shared, so don't check more often
const GIVE_UP_AFTER = 120000;    // ms

/* The key lives in js/key.js, which is listed in .gitignore so it is
   never published. That means drawing only works on your own computer:
   the live site has no key, so it doesn't offer to draw. */
const onMyComputer = ['localhost', '127.0.0.1'].includes(location.hostname);
export const canDraw = onMyComputer;

async function getKey() {
  const { CLASS_KEY } = await import('./key.js').catch(() => ({}));
  if (!CLASS_KEY) throw new DrawError('Paste your class key into js/key.js, save it, then reload this page.');
  return CLASS_KEY;
}

// An error whose message is written for the person using the site
export class DrawError extends Error {}

async function call(path, body) {
  const key = await getKey();
  let response;
  try {
    response = await fetch(`${API}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new DrawError("Couldn't reach the drawing service. Check your connection and try again.");
  }
  if (response.status === 401) throw new DrawError("The class key wasn't accepted. Check it in js/key.js.");
  if (response.status === 429) throw new DrawError('Too many drawings at once. Wait a minute, then try again.');
  if (!response.ok) throw new DrawError("The drawing service couldn't do that. Try describing it differently.");
  return response.json();
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// A plain background matters: the page multiplies the picture onto
// the paper, so white disappears and only the object is left.
const promptFor = (description) =>
  `A photograph of a single object: ${description.replace(/[.\s]+$/, '')}. `
  + 'The whole object is centred with empty space around it, on a plain pure white background. '
  + 'Soft daylight, black and white, slightly worn, as if it has been kept for years. '
  + 'No people, no hands, no other objects, no text.';

// Draw a description. Resolves with the picture as a Blob.
export async function drawObject(description) {
  let job = await call('/images', { prompt: promptFor(description) });

  const started = Date.now();
  while (job.status !== 'done') {
    if (/fail|error|cancel/i.test(job.status)) throw new DrawError("That one couldn't be drawn. Try describing it differently.");
    if (Date.now() - started > GIVE_UP_AFTER) throw new DrawError('The drawing is taking too long. Try again in a moment.');
    await wait(CHECK_EVERY);
    job = await call(`/images/${job.id}`);
  }

  const picture = await fetch(new URL(job.url, API)).catch(() => null);
  if (!picture?.ok) throw new DrawError("The drawing is finished but couldn't be downloaded. Try again.");
  return picture.blob();
}

// Work a request like "make it older" into the description.
export async function changeDescription(description, change) {
  const { text } = await call('/responses', {
    input: 'You help someone remember an object they no longer have. Rewrite the description of the object '
      + 'so it includes the change they ask for. Keep every other detail. Reply with the new description only: '
      + `one sentence, no quotation marks.\n\nDescription: ${description}\nChange: ${change}`,
  });
  if (typeof text !== 'string' || !text.trim()) throw new DrawError("That change didn't come through. Try saying it another way.");
  return text.trim();
}
