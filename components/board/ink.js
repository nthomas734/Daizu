// Keep actual text on the face for accessibility, copying, and the moving tile atlas.
const cuts = {
  A: 'M1.5 19L6 2H8L12.5 19M3 13H11',
  B: 'M2.5 10H8Q11.5 10 11.5 6Q11.5 2 8 2H2.5V18H8Q12 18 12 14Q12 10 8 10',
  C: 'M12 7V6Q12 2 7 2T2 7V13Q2 18 7 18T12 14V13',
  D: 'M2.5 2H7Q12 2 12 7V13Q12 18 7 18H2.5Z',
  E: 'M12 2H2.5V18H12M3 10H11',
  F: 'M12 2H2.5V19M3 10H11',
  G: 'M12 7V6Q12 2 7 2T2 7V13Q2 18 7 18T12 14V10H7',
  H: 'M2 1V19M12 1V19M2 10H12',
  I: 'M2.5 2H11.5M7 2V18M2.5 18H11.5',
  J: 'M4 2H11.5V14Q11.5 18 7 18T2 14V12',
  K: 'M2.5 1V19M12 1.5L3 12M6.2 8L12.3 18.6',
  L: 'M2.5 1V18H12.5',
  M: 'M1.8 19V2L7 12L12.2 2V19',
  N: 'M2 19V2L12 18V1',
  O: 'M2 7Q2 2 7 2T12 7V13Q12 18 7 18T2 13Z',
  P: 'M2.5 19V2H8Q12 2 12 6.5T8 11H3',
  Q: 'M2 7Q2 2 7 2T12 7V13Q12 18 7 18T2 13ZM7 13L12.6 19',
  R: 'M2.5 19V2H8Q12 2 12 6T8 10H3M7 10L12 18.8',
  S: 'M11.8 6.5Q11.8 2 7 2T2.2 6Q2.2 8.5 7 10T11.8 14Q11.8 18 7 18T2 13.5',
  T: 'M.8 2H13.2M7 2V19',
  U: 'M2 1V13Q2 18 7 18T12 13V1',
  V: 'M1.6 1L6.2 18H7.8L12.4 1',
  W: 'M1.4 1L3 18L7 8L11 18L12.6 1',
  X: 'M1.9 1.5L12.1 18.5M12.1 1.5L1.9 18.5',
  Y: 'M1.5 1.5L7 10L12.5 1.5M7 10V19',
  Z: 'M1.6 2H12L2 18H12.4',
  0: 'M2 7Q2 2 7 2T12 7V13Q12 18 7 18T2 13ZM2.6 15L11.4 5',
  1: 'M2.8 5.4L7.3 2V18M2.3 18H12',
  2: 'M2 7Q2 2 7 2T12 6C12 10 2 12.5 2 18H12.5',
  3: 'M2 6Q2 2 7 2T11.8 6Q11.8 10 7 10H5H7Q12 10 12 14T7 18T2 14',
  4: 'M10 19V2H8L1.6 12V13H13.4',
  5: 'M12 2H3L2.5 9Q4 8 7.5 8Q12 8 12 13Q12 18 7 18T2 14',
  6: 'M11.7 6Q11.7 2 7 2T2 7V13Q2 18 7 18T12 13T7 8.5Q2 8.5 2 13',
  7: 'M1 2H12L5 19',
  8: 'M7 10Q2 10 2 14T7 18T12 14T7 10Q2.5 10 2.5 6T7 2T11.5 6T7 10',
  9: 'M2 7Q2 2 7 2T12 7V13Q12 18 7 18T2.5 14M12 7Q12 12 7 12T2 7',
  '&': 'M13 18.5L4 8C1 4 4 2 6.5 2C10.5 2 11 6 7 8L4 10C.4 12 1.3 18 6 18Q11 18 12 10',
  '←': 'M13 10H1.5L7 4M1.5 10L7 16',
  '·': 'M5.5 11H8.5',
  '.': 'M5.5 17H8.5',
  '/': 'M12 1L2 19',
  '-': 'M2 10H12',
  "'": 'M7.5 1.5L6 6',
  '⚿': 'M5.2 2H8.8V7C8.8 8 11 8 11 10V18H3V10C3 8 5.2 8 5.2 7ZM5.2 4H8.8M3 11H11M3 15H11',
  '◒': 'M1 10a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M7 4V16M2 7L12 13M2 13L12 7',
  '⚄': 'M3 4H11Q13 4 13 6V14Q13 16 11 16H3Q1 16 1 14V6Q1 4 3 4ZM4 7h.1M10 13h.1M7 10h.1M4 13h.1M10 7h.1',
  '♧': 'M2 2H12L10.5 18H3.5ZM2.5 6Q4 5 7 6T11.5 6M4 16H10',
  '♢': 'M3 2H11L12 7Q12 12 7 12T2 7ZM2 7H12M7 12V18M3.5 18H10.5',
  '▽': 'M.7 3H13.3L7 11ZM7 11V18M3 18H11M4 6H10',
};
export function pressInk(board) {
  if (!board?.classList.contains('private')) return;
  const face = board.classList.contains('mainType') ? 'main' : 'tall';
  for (const span of board.querySelectorAll('.tile>span,.leaf span')) {
    if ((span.parentElement.dataset.ink || face) !== 'tall') continue;
    if (span.childElementCount) continue;
    const c = span.textContent,
      path = cuts[c],
      mark = '⚿◒⚄♧♢▽'.includes(c);
    span.className = path ? 'letter' + (mark ? ' mark' : c === '·' ? ' dot' : '') : '';
    if (!path) continue;
    const width = mark ? 1.35 : c === '←' ? 1.85 : c === '·' ? 2 : 2.45;
    span.insertAdjacentHTML(
      'beforeend',
      '<svg aria-hidden="true" focusable="false" viewBox="0 0 14 20" fill="none" stroke="currentColor" stroke-linecap="' +
        (mark ? 'round' : 'butt') +
        '" stroke-width="' +
        width +
        '"><path d="' +
        path +
        '"/></svg>',
    );
  }
}
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
