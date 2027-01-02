export function bindTilt(button, paperPlane) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let motions = [];
  function settle() {
    for (const a of motions) a.cancel();
    motions = [];
  }
  const stop = () => {
    if (reduced.matches) settle();
  };
  reduced.addEventListener('change', stop);
  function tilt(e) {
    if (reduced.matches) return;
    const button = e.currentTarget,
      rect = button.getBoundingClientRect();
    const direction = e.detail && e.clientX > rect.left + rect.width / 2 ? 1 : -1;
    const previous = motions;
    motions = [];
    // Keep the current pose if the user taps again during the return.
    const animate = (el, keys, duration) => {
      if (!el) return;
      const style = getComputedStyle(el);
      const start = { transform: style.transform, opacity: style.opacity };
      const frames = [start, ...keys].map((k) => ({ easing: 'cubic-bezier(.34,0,.28,1)', ...k }));
      motions.push(el.animate(frames, { duration }));
    };
    const rotate = (selector, amounts, duration) =>
      button.querySelectorAll(selector).forEach((el) =>
        animate(
          el,
          amounts.map(([offset, a]) => ({ offset, transform: `rotate(${a * direction}deg)` })),
          duration,
        ),
      );
    rotate(
      '.glass',
      [
        [0.25, 4.25],
        [0.55, -1.3],
        [0.8, 0.32],
        [1, 0],
      ],
      695,
    );
    // The liquid counter-rotates around its surface. Ice catches up a beat later.
    rotate(
      '.liquid',
      [
        [0.21, -5],
        [0.47, 2.15],
        [0.72, -0.7],
        [1, 0],
      ],
      780,
    );
    for (const ice of button.querySelectorAll('.icebit')) {
      const size = button.querySelector('.bubbles') ? 0.72 : 1;
      animate(
        ice,
        [
          [0.25, -0.9, 0.45, -3.4],
          [0.52, 0.62, -0.25, 1.8],
          [0.77, -0.2, 0.11, -0.5],
          [1, 0, 0, 0],
        ].map(([offset, x, y, a]) => ({
          offset,
          transform: `translate(${direction * x * size}px,${y * size}px) rotate(${a * direction}deg)`,
        })),
        820,
      );
    }
    button.querySelectorAll('.bubbles ellipse').forEach((el, i) => {
      const d = 3 + i * 1.4;
      animate(
        el,
        [
          { offset: 0.54, transform: `translateY(-${d}px)`, opacity: 0 },
          { offset: 0.56, transform: 'translateY(2px)', opacity: 0 },
          { offset: 1, transform: 'none', opacity: 1 },
        ],
        560 + 100 * i,
      );
    });
    animate(
      button.querySelector('.wake'),
      [0.32, 0.7, 1].map((offset, i) => ({
        offset,
        transform: `translateX(${[3.5, -1, 0][i] * direction}px)`,
      })),
      950,
    );
    if (paperPlane) {
      const plane = button.querySelector('.skiff');
      const flight = previous.find((a) => a.effect?.target === plane && a.playState === 'running');
      if (flight) motions.push(flight);
      else {
        const frames = [
          [0, 0, 0.16, 6, 0],
          [0.16, 0.1, 0.02, -13, 1],
          [0.35, 0.25, -0.2, -5, 1],
          [0.55, 0.49, -0.39, 8, 1],
          [0.76, 0.73, -0.33, 23, 1],
          [1, 1, -0.18, 16, 0],
        ];
        motions.push(
          plane.animate(
            frames.map(([offset, x, y, a, opacity]) => ({
              offset,
              transform: `translate(${x * (rect.width * 0.88 - 22)}px,${y * rect.height}px) rotate(${a}deg)`,
              opacity,
            })),
            { duration: 1120, easing: 'ease-in-out' },
          ),
        );
      }
    }
    for (const a of previous) if (!motions.includes(a)) a.cancel();
  }

  const glass = button.querySelector('.cut');
  if (!reduced.matches && glass)
    motions.push(
      glass.animate(
        [
          { opacity: 0.3, transform: 'translateY(8px) scale(.91)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 275, easing: 'cubic-bezier(.23,1,.32,1)' },
      ),
    );
  button.addEventListener('click', tilt);
  return () => {
    settle();
    button.removeEventListener('click', tilt);
    reduced.removeEventListener('change', stop);
  };
}
