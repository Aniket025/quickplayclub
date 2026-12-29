// The plush suspects. What they wear is part of the puzzle, so it has to be easy to see.
(function (root) {
  const COLOR = { Asha: '#a78bfa', Ben: '#33c9d8', Chen: '#ff7aa8', Dara: '#ffb443', Eli: '#6ee7a0', Femi: '#7c9bff', Gita: '#f4f0ff', Hugo: '#d99a6c' };
  const POINTED = ['Asha', 'Dara', 'Eli', 'Gita'], INK = '#120d26';
  // The drawing only, on a 100 by 100 square.
  root.suspect = ({ name, hat, glasses, scarf }, sad) => {
    const c = COLOR[name];
    return (POINTED.includes(name) ? `<path d="M20 44L24 14 46 28ZM80 44L76 14 54 28Z" fill="${c}"/>` : `<circle cx="22" cy="34" r="13" fill="${c}"/><circle cx="78" cy="34" r="13" fill="${c}"/>`)
      + `<ellipse cx="50" cy="56" rx="37" ry="35" fill="${c}"/><ellipse cx="50" cy="66" rx="20" ry="14" fill="#fff" opacity=".45"/><circle cx="37" cy="54" r="4.5" fill="${INK}"/><circle cx="63" cy="54" r="4.5" fill="${INK}"/><path d="${sad ? 'M42 73Q50 66 58 73' : 'M42 68Q50 75 58 68'}" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`
      + (glasses ? `<g fill="#ffffff66" stroke="${INK}" stroke-width="4"><circle cx="36" cy="54" r="12"/><circle cx="64" cy="54" r="12"/></g><path d="M48 54h4" stroke="${INK}" stroke-width="4"/>` : '')
      + (hat ? `<path d="M31 27V8Q50 1 69 8V27Z" fill="${INK}" stroke="#fff" stroke-width="2.5"/><path d="M31 21H69" stroke="#ffd23f" stroke-width="6"/><rect x="17" y="25" width="66" height="8" rx="4" fill="${INK}" stroke="#fff" stroke-width="2.5"/>` : '')
      + (scarf ? '<path d="M19 78Q50 95 81 78L83 89Q50 107 17 89Z" fill="#e11d48"/><path d="M60 86L77 84 78 100H62Z" fill="#be123c"/>' : '');
  };
})(typeof window === 'undefined' ? globalThis : window);
