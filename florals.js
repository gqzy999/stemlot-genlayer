const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const rose = () =>
  repeat(
    5,
    (k) =>
      `<g transform="rotate(${k * 41}) scale(${1 - 0.163 * k})">${repeat(6, (i) => `<path d="M0 9 Q-42 -8 -36 -37 C-28 -69 14 -49 26 -38 Q46 -14 0 9" transform="rotate(${i * 60})" fill="${["#b82641", "#de3646", "#ff6764", "#e9404e", "#f65755", "#fa7770"][(i + k) % 6]}" stroke="#962638" stroke-width="1.4"/>`)}</g>`,
  );
const tulip = () =>
  `<path d="M-27 21Q-36 -37 -16 -65Q-10 -57 0 -50L19 -70Q45 -30 27 21" fill="#ce4414"/><path d="M0 31C-40 30 -46 0 -40 -59C-8 -44 20 -24 22 24" fill="#ff6126"/><path d="M-4 32C-21 -14 13 -32 43 -58C49 -14 40 27 -4 32" fill="#ff9140"/><path d="M-3 27Q-8 -7 34 -44M-9 26Q-30 3 -35 -47" fill="none" stroke="#ffe190" stroke-width="2"/>`;
const lily = () =>
  repeat(
    6,
    (i) =>
      `<g transform="rotate(${i * 60})"><path d="M0 0C-24 -14 -18 -45 1 -68C4 -41 34 -33 0 0" stroke="#aeac6a" stroke-width="1" fill="${i % 2 ? "#fffbe8" : "#fff"}"/><path d="M0 3L0 -43" stroke="#d2d877" stroke-width="3"/><path d="M0 0L-4 -24" stroke="#933f16" stroke-width="1.5"/><ellipse cx="-4" cy="-24" rx="4" ry="2" fill="#be501a"/></g>`,
  );
export function flower(t) {
  const bloom = [rose, tulip, lily][t]();
  const placements =
    t === 0
      ? [
          [125, 65, 0.89, 12],
          [53, 128, 0.74, -25],
          [159, 158, 0.82, 30],
          [93, 197, 0.55, -10],
        ]
      : t === 1
        ? [
            [125, 80, 1, 17],
            [62, 130, 0.92, -28],
            [158, 167, 0.79, 38],
          ]
        : [
            [86, 83, 0.95, -15],
            [159, 144, 0.87, 35],
            [69, 181, 0.68, 10],
          ];
  return `<svg viewBox="0 0 220 270" aria-hidden="true"><g stroke="#28553d" fill="none" stroke-width="5">${placements.map(([x, y]) => `<path d="M${x} ${y} Q${x - 10} 206 114 265"/>`).join("")}</g>${repeat(7, (i) => `<g transform="translate(114 ${250 - 14 * i}) scale(${i % 2 ? -0.9 : 0.9} ${0.6 + i * 0.07})"><path d="M0 0Q-18 -77 -104 -97Q-80 -22 0 0" fill="${["#346c43", "#13442d", "#669042"][i % 3]}"/><path d="M0 0Q-56 -58 -92 -87" fill="none" stroke="#a1b478" stroke-width="1.7"/></g>`)}${placements.map(([x, y, z, r]) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${z})">${bloom}</g>`).join("")}<path d="M103 246L126 242L127 251L104 255Z" fill="#bd733e"/></svg>`;
}
