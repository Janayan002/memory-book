/* ----------------------------------------------------------
   The zine: shared by the home page demo and the shelf

   Generated with Claude Code, from my prompts:
   - "make the binding line look more natural?"
   - "keep 006 object but make it smaller and black"
   - "make the word Objects on the cover a little more
     visible"
   ---------------------------------------------------------- */

// User text goes into HTML, so escape it first
export function esc(text = '') {
  return String(text).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

export const pad = (n) => String(n).padStart(3, '0');

/* --- stitches: short lengths of thread through punched holes ---
   Drawn in real pixels (viewBox = page size) so the holes stay round.
   Each stitch has a hole at both ends, a cord with a slightly darker
   edge, and faint twist marks. Small fixed irregularities keep them
   from looking machine-made. */
export function drawStitches(svg, h) {
  const W = 14;
  const len = h * 0.05;                     // short stitches
  const lean = [0.3, -0.2, 0.45, -0.15, 0.25];
  const bow = [0.5, -0.4, 0.3, -0.55, 0.35];
  const nudge = [0, 2, -1.5, 1, -2];        // not perfectly evenly spaced

  svg.setAttribute('viewBox', `0 0 ${W} ${h}`);
  svg.innerHTML = lean.map((l, k) => {
    const cy = h * (0.14 + k * 0.18) + nudge[k];
    const x1 = 6 + l, x2 = 6 - l;
    const y1 = cy - len / 2, y2 = cy + len / 2;
    const d = `M${x1} ${y1} Q${6 + bow[k]} ${cy} ${x2} ${y2}`;
    return `
      <circle class="stitch__hole" cx="${x1}" cy="${y1}" r="1.15"/>
      <circle class="stitch__hole" cx="${x2}" cy="${y2}" r="1.15"/>
      <path class="stitch__edge" d="${d}"/>
      <path class="stitch__cord" d="${d}"/>
      <path class="stitch__twist" d="${d}"/>`;
  }).join('');
}

/* --- a closed, stitched zine with a title and object count --- */
export function zineHTML({ title, count }) {
  return `
    <div class="zine">
      <div class="zine__cover">
        <span class="zine__title">${esc(title)}</span>
        <span class="zine__count">${pad(count)} ${count === 1 ? 'object' : 'objects'}</span>
      </div>
      <svg class="zine__stitch" aria-hidden="true"></svg>
    </div>`;
}

// Call after zines are in the page, so their real height is known
export function stitchAll(root = document) {
  root.querySelectorAll('.zine__stitch').forEach((svg) => drawStitches(svg, svg.parentElement.offsetHeight));
}
