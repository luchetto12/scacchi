// L'orizzonte: il bordo di un pianeta nero. Verde da sinistra = guadagnato, viola = ancora previsto.
const TOP = 88, R = 330, CY = TOP + R, ARC = `M-40 ${CY - Math.sqrt(R * R - 210 * 210)}A${R} ${R} 0 0 1 380 ${CY - Math.sqrt(R * R - 210 * 210)}`;
const clamp = x => Math.min(1, Math.max(0, x));
// I filtri sono SVG e non CSS: Safari ignora quelli CSS sui singoli pezzi di un disegno.
const blur = (id, n) => `<filter id="${id}" filterUnits="userSpaceOnUse" x="-120" y="-80" width="580" height="420"><feGaussianBlur stdDeviation="${n}"/></filter>`;
const line = (w, o, f) => `<path d="${ARC}" fill="none" stroke="url(#hz)" stroke-width="${w}" stroke-opacity="${o}"${f ? ` filter="url(#${f})"` : ''}/>`;

export function horizon(done, all, inside) {
  return `<div class="horizon ${all ? '' : 'idle'}" data-part="${all ? done / all : 0}"><svg viewBox="0 0 340 236" aria-hidden="true"><defs>
    <linearGradient id="hz" gradientUnits="userSpaceOnUse" x1="0" x2="340"><stop offset="0" stop-color="#57ff3c" stop-opacity=".4"/><stop class="a" stop-color="#57ff3c"/><stop class="b" stop-color="#8040ff"/><stop offset="1" stop-color="#8040ff" stop-opacity=".5"/></linearGradient>
    <radialGradient id="planet" gradientUnits="userSpaceOnUse" cx="170" cy="${CY}" r="${R}"><stop offset=".74" stop-color="#000"/><stop offset="1" stop-color="#140a26"/></radialGradient>
    ${blur('b1', 30)}${blur('b2', 10)}${blur('b3', 3)}${blur('b4', 8)}</defs>
    ${line(80, .5, 'b1')}${line(24, .75, 'b2')}<circle cx="170" cy="${CY}" r="${R}" fill="url(#planet)"/>${line(7, .9, 'b3')}${line(2.5, 1)}
    <g class="spot"><ellipse rx="44" ry="8" fill="#fff" opacity=".55" filter="url(#b4)"/><circle r="8" fill="#57ff3c" filter="url(#b3)"/><circle r="4.5" fill="#fff"/></g></svg>
    <div class="mid">${inside}</div></div>`;
}

function paint(host, p) {
  // Agli estremi il cambio di colore esce dal bordo: 0 è tutto viola, 1 è tutto verde.
  const q = p + .1 * (2 * p - 1) ** 3, x = 14 + p * 312, spot = host.querySelector('.spot');
  host.querySelector('.a').setAttribute('offset', clamp(q - .03));
  host.querySelector('.b').setAttribute('offset', clamp(q + .05));
  spot.setAttribute('transform', `translate(${x} ${CY - Math.sqrt(R * R - (x - 170) ** 2)}) rotate(${Math.asin((x - 170) / R) * 180 / Math.PI})`);
  spot.setAttribute('opacity', clamp(p * 25));
}

let shown = 0, frame;
// from: 'zero' riparte da sinistra, altrimenti la luce si sposta da dov'era.
export function drawHorizon(host, from) {
  cancelAnimationFrame(frame);
  if (!host) return;
  const start = from === 'zero' ? 0 : shown, end = +host.dataset.part, t0 = performance.now();
  if (start === end || matchMedia('(prefers-reduced-motion: reduce)').matches) return paint(host, shown = end);
  const step = t => {
    const k = clamp((t - t0) / 700);
    paint(host, shown = start + (end - start) * (1 - (1 - k) ** 3));
    if (k < 1) frame = requestAnimationFrame(step);
  };
  paint(host, start);
  frame = requestAnimationFrame(step);
}
