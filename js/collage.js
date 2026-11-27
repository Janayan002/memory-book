/* ----------------------------------------------------------
   Landing collage

   PLACEHOLDERS: these objects are rough SVG drawings so the
   layout has something to show. Swap each `art` for a real
   photo (`image: 'img/chair.jpg'`) once you have them. The blur
   is done in CSS, so a photo gets the same treatment.
   ---------------------------------------------------------- */

const ink = '#2b2926';

const art = {
  chair: `
    <svg viewBox="0 0 200 300" aria-hidden="true">
      <g fill="${ink}">
        <rect x="46" y="16" width="108" height="24" rx="8"/>
        <rect x="50" y="20" width="13" height="172"/>
        <rect x="137" y="20" width="13" height="172"/>
        <rect x="76" y="40" width="7" height="112" opacity=".8"/>
        <rect x="96" y="40" width="7" height="112" opacity=".8"/>
        <rect x="116" y="40" width="7" height="112" opacity=".8"/>
        <path d="M36 150 H164 L176 178 H24 Z"/>
        <rect x="30" y="176" width="13" height="112"/>
        <rect x="157" y="176" width="13" height="112"/>
        <rect x="58" y="176" width="9" height="92" opacity=".55"/>
        <rect x="133" y="176" width="9" height="92" opacity=".55"/>
        <rect x="38" y="238" width="124" height="6" opacity=".7"/>
      </g>
    </svg>`,

  key: `
    <svg viewBox="0 0 100 300" aria-hidden="true">
      <g fill="${ink}">
        <path fill-rule="evenodd" d="M50 16 a38 38 0 1 1 0 76 a38 38 0 1 1 0 -76 Z M50 38 a16 16 0 1 0 0 32 a16 16 0 1 0 0 -32 Z"/>
        <rect x="37" y="92" width="26" height="9"/>
        <rect x="44" y="100" width="12" height="172"/>
        <rect x="56" y="222" width="22" height="11"/>
        <rect x="56" y="244" width="16" height="15"/>
        <rect x="56" y="262" width="10" height="10"/>
      </g>
    </svg>`,

  lamp: `
    <svg viewBox="0 0 160 300" aria-hidden="true">
      <g fill="none" stroke="${ink}" stroke-linecap="round">
        <path d="M80 272 L46 172 L112 92" stroke-width="9"/>
      </g>
      <g fill="${ink}">
        <ellipse cx="80" cy="282" rx="56" ry="13"/>
        <rect x="70" y="262" width="20" height="18" rx="3"/>
        <circle cx="46" cy="172" r="10"/>
        <circle cx="112" cy="92" r="9"/>
        <path d="M100 74 L146 38 L160 112 Q136 122 112 112 Z"/>
      </g>
      <ellipse cx="136" cy="116" rx="14" ry="7" fill="#fff" opacity=".7"/>
    </svg>`,

  kettle: `
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <g fill="${ink}">
        <path d="M40 150 Q30 84 100 72 Q170 84 160 150 Q152 176 100 176 Q48 176 40 150 Z"/>
        <path d="M46 122 Q18 112 10 78 L22 74 Q32 104 54 108 Z"/>
        <ellipse cx="100" cy="74" rx="40" ry="10"/>
        <circle cx="100" cy="58" r="9"/>
        <ellipse cx="100" cy="182" rx="62" ry="6" opacity=".35"/>
      </g>
      <path d="M60 76 Q100 14 140 76" fill="none" stroke="${ink}" stroke-width="10" stroke-linecap="round"/>
      <path d="M62 110 Q70 92 92 88" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"/>
    </svg>`,

  glasses: `
    <svg viewBox="0 0 300 140" aria-hidden="true">
      <g fill="none" stroke="${ink}" stroke-linecap="round">
        <circle cx="92" cy="76" r="46" stroke-width="6"/>
        <circle cx="208" cy="76" r="46" stroke-width="6"/>
        <path d="M138 70 Q150 54 162 70" stroke-width="5"/>
        <path d="M46 68 L8 50" stroke-width="5"/>
        <path d="M254 68 L292 50" stroke-width="5"/>
      </g>
      <circle cx="92" cy="76" r="43" fill="${ink}" opacity=".12"/>
      <circle cx="208" cy="76" r="43" fill="${ink}" opacity=".12"/>
    </svg>`,

  counter: `
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <g fill="${ink}">
        <rect x="86" y="26" width="28" height="26" rx="4"/>
        <circle cx="100" cy="116" r="64"/>
        <rect x="160" y="106" width="16" height="22" rx="4"/>
      </g>
      <path d="M146 72 Q178 40 166 22 Q150 10 134 40" fill="none" stroke="${ink}" stroke-width="6"/>
      <rect x="62" y="102" width="76" height="28" rx="3" fill="#fff" opacity=".85"/>
      <g fill="${ink}" opacity=".9">
        <rect x="70" y="108" width="10" height="16"/><rect x="88" y="108" width="10" height="16"/>
        <rect x="104" y="108" width="10" height="16"/><rect x="120" y="108" width="10" height="16"/>
      </g>
    </svg>`,
};

const objects = [
  {
    name: 'Kitchen chair', art: art.chair,
    notes: [
      ["Grandpa's seat", 30, 26], ['the wobble, left leg', 72, 38],
      ['homework, 2004', 22, 62], ['where the cat slept', 70, 70],
      ['repainted twice', 26, 90], ['still at their house', 72, 92],
    ],
  },
  {
    name: 'Brass key', art: art.key,
    notes: [['first apartment', 50, 34], ['never returned it', 46, 62], ['Elm St.', 50, 90]],
  },
  {
    name: 'Desk lamp', art: art.lamp,
    notes: [
      ['every exam', 30, 22], ['3 a.m. light', 70, 34],
      ['bought used, $8', 32, 68], ['flickers when it rains', 56, 92],
    ],
  },
  {
    name: 'Kettle', art: art.kettle,
    notes: [['Sunday mornings', 66, 22], ["Mom's", 22, 48], ['whistles off-key', 34, 88], ['chipped spout', 76, 76]],
  },
  {
    name: 'Reading glasses', art: art.glasses,
    notes: [["Nana's", 24, 24], ['found in a coat pocket', 58, 18], ['too strong for me', 74, 84], ['kept anyway', 24, 86]],
  },
  {
    name: 'Tally counter', art: art.counter,
    notes: [['bird counts, 2019', 30, 22], ["Dad's", 78, 40], ['clicks too loud', 66, 90]],
  },
];

const list = document.getElementById('collage');

list.innerHTML = objects.map((o, i) => `
  <li class="card">
    <a class="card__link" href="#" aria-label="${o.name}, object ${String(i + 1).padStart(3, '0')}">
      <div class="card__object">${o.image ? `<img src="${o.image}" alt="">` : o.art}</div>
      <p class="card__name">${o.name}</p>
      ${o.notes.map(([t, x, y]) => `<p class="card__note" style="left:${x}%;top:${y}%">${t}</p>`).join('')}
      <p class="card__no">OBJ. ${String(i + 1).padStart(3, '0')}</p>
    </a>
  </li>`).join('');

document.getElementById('object-count').textContent = String(objects.length).padStart(3, '0');
