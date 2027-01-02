// One animation clock for the reading area, rail and interrupted glides.
export function bindFlight($menu, titles) {
  const controller = new AbortController();
  const on = (el, name, fn, opts) => el.addEventListener(name, fn, { ...opts, signal: controller.signal });
  const $ = (s) => $menu.querySelector(s),
    $$ = (s) => Array.from($menu.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const track = $('.track'),
    visible = Math.min(8, titles.length);
  const runner = $('.runner'),
    rail = $('.rail'),
    prev = $('[data-do=prev]'),
    next = $('[data-do=next]');
  const points = $$('[data-at]').map((button) => ({ button, lit: button.lastElementChild }));
  const glasses = $$('.drink').map((button, k) => ({
    button,
    art: button.querySelector('.art'),
    k,
    center: 0,
  }));
  const viewport = matchMedia('(min-width:750px) and (min-height:530px)');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => x * x * (3 - 2 * x);
  let pos = 0,
    range = 0,
    extent = 0,
    unit = 0,
    active = -1,
    span = 1,
    slots = 1,
    last = 0,
    frame = 0,
    velocity = 0,
    job = null,
    pointer = null,
    ignore = 0,
    idle = 0,
    scrub = null,
    touching = false;
  const end = () => Math.max(0, Math.ceil(titles.length / span) - slots);
  const indexAt = (x) => clamp(Math.round(x / unit), 0, end());
  const targetFor = (i) => clamp(i, 0, end()) * unit;
  function still() {
    if (job || pointer || touching || scrub || !unit) return;
    const title = titles.slice(active * span, (active + slots) * span).join(' and ');
    if ($('.sr').textContent !== title) $('.sr').textContent = title;
  }
  function scheduleStill() {
    clearTimeout(idle);
    idle = setTimeout(still, 220);
  }
  function draw(full = false) {
    const current = indexAt(pos),
      stopped = reduce.matches;
    if (current !== active || full) {
      active = current;
      prev.disabled = active === 0;
      next.disabled = active === end();
      points.forEach(({ button }, i) =>
        button.setAttribute(
          'aria-current',
          i >= active * span && i < (active + slots) * span ? 'true' : 'false',
        ),
      );
    }
    const lean = stopped ? 0 : Math.tanh(velocity * 0.65);
    const light = Array(titles.length).fill(0);
    // The rail shows eight silhouettes at the approved size. Follow the reading pair on longer menus.
    const offset = clamp(
      (stopped ? active : pos / unit) * span + slots * span * 0.5 - visible * 0.5,
      0,
      titles.length - visible,
    );
    track.style.transform = 'translateX(' + (-100 * offset) / titles.length + '%)';
    for (const g of glasses) {
      const rel = (g.center - pos - extent * 0.5) / extent;
      const a = Math.abs(rel);
      if (a > 1.14) continue;
      const focus = 1 - smooth(clamp((a - 0.18) / 0.43));
      const screen = 1 - smooth(clamp((a - 0.27) / 0.37));
      light[g.k] = stopped ? Number(g.k >= active * span && g.k < (active + slots) * span) : screen;
      if (stopped) {
        if (full) g.art.style.removeProperty('transform');
        continue;
      }
      // Keep the glass intact. A single silhouette grows in the reading area.
      const scale = 0.79 + 0.32 * focus;
      const angle = lean * 2.9 * (g.k % 2 ? 1 : -1);
      const transform = `translate3d(0,${(-Math.abs(lean) * 2.6).toFixed(2)}px,0) scale(${scale.toFixed(4)}) rotate(${angle.toFixed(2)}deg)`;
      if (g.transform !== transform) {
        g.art.style.transform = transform;
        g.transform = transform;
      }
    }
    points.forEach(({ button, lit }, i) => {
      const x = light[i];
      if (!full && points[i].level === x) return;
      points[i].level = x;
      lit.style.opacity = x.toFixed(3);
      button.firstElementChild.style.opacity = (0.64 * (1 - x)).toFixed(3);
      if (!stopped)
        button.style.transform = `translate3d(0,${(-x * 3).toFixed(2)}px,0) scale(${(0.95 + x * 0.17).toFixed(3)})`;
      else button.style.removeProperty('transform');
    });
  }
  function animate() {
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    const dt = clamp(now - last, 5, 44);
    last = now;
    let x = runner.scrollTop,
      finished = false;
    if (job) {
      const elapsed = Math.max(0, now - job.start);
      if (job.coast) {
        const decay = Math.exp(-elapsed / job.tau);
        x = job.x + job.v * job.tau * (1 - decay);
        if (Math.abs(job.v * decay) < 0.01 || x <= 0 || x >= range) job = null;
      } else {
        // Analytic critical damping. Retarget from the current position and velocity.
        const t = elapsed / job.tau,
          d = job.x - job.to;
        const rest = (d + (d + job.v * job.tau) * t) * Math.exp(-t);
        x = job.to + rest;
        if ((Math.abs(rest) < 0.55 && t > 1) || t > 11) {
          x = job.to;
          job = null;
        }
      }
      runner.scrollTop = clamp(x, 0, range);
      x = runner.scrollTop;
      finished = !job;
    }
    const delta = x - pos;
    velocity = reduce.matches
      ? 0
      : velocity + (clamp(delta / dt, -4, 4) - velocity) * (1 - Math.exp(-dt / (delta ? 54 : 80)));
    if (Math.abs(velocity) < 0.008) velocity = 0;
    pos = x;
    draw();
    if (finished) still();
    if (job || velocity) animate();
  }
  function cancel() {
    job = null;
    clearTimeout(idle);
  }
  function glideTo(x, instant = false, v = 0) {
    cancel();
    const from = runner.scrollTop,
      distance = x - from;
    if (instant || reduce.matches || Math.abs(distance) < 1) {
      runner.scrollTop = x;
      pos = runner.scrollTop;
      velocity = 0;
      draw(true);
      still();
      return;
    }
    const tau = clamp(39 + (Math.abs(distance) / extent) * 13, 39, 69);
    job = {
      x: from,
      to: x,
      start: performance.now(),
      tau,
      v: distance * v > 0 ? Math.sign(v) * Math.min(Math.abs(v), Math.abs(distance) / tau) : 0,
    };
    animate();
  }
  function measure() {
    const old = unit ? (pos / unit) * span : null;
    cancel();
    span = viewport.matches ? 2 : 1;
    slots = span === 1 && window.innerHeight > 510 ? 2 : 1;
    extent = runner.clientHeight;
    if (extent < 1) return;

    // Only tighten a row if its actual text needs more room. Measure in passes
    // so there is no layout work in the scrolling loop.
    const rows = glasses.map((g) => g.button);
    rows.forEach((el) => el.classList.remove('compact', 'tight'));
    for (const size of ['compact', 'tight']) {
      const small = rows.filter((el) => {
        const h =
          el.querySelector('.copy').offsetHeight +
          (span === 2 ? el.querySelector('.art').offsetHeight + parseFloat(getComputedStyle(el).rowGap) : 0);
        return h > el.clientHeight - 16;
      });
      small.forEach((el) => el.classList.add(size));
    }
    range = Math.max(0, runner.scrollHeight - extent);
    unit = end() ? range / end() : extent / slots;
    for (const g of glasses) {
      const el = g.button;
      g.center = el.parentElement.offsetTop + el.offsetTop + el.offsetHeight * 0.5;
      g.transform = null;
    }
    if (old !== null) runner.scrollTop = clamp((old / span) * unit, 0, range);
    pos = runner.scrollTop;
    velocity = 0;
    draw(true);
    still();
  }
  const observer = new ResizeObserver(measure);
  observer.observe(runner);
  on(reduce, 'change', measure);
  on(document.fonts, 'loadingdone', measure);
  measure();
  on(
    runner,
    'scroll',
    () => {
      animate();
      scheduleStill();
    },
    { passive: true },
  );
  on(
    runner,
    'touchstart',
    () => {
      touching = true;
      cancel();
    },
    { passive: true },
  );
  for (const name of ['touchend', 'touchcancel'])
    on(
      runner,
      name,
      (e) => {
        touching = !!e.touches.length;
        if (!touching) scheduleStill();
      },
      { passive: true },
    );
  // The platform owns phone inertia and trackpad scrolling. Never translate
  // a vertical flick into a series of timed page commands.
  function wheel(e) {
    if (e.ctrlKey || (!e.deltaY && !e.deltaX)) return;
    const dy = Math.abs(e.deltaY) > Math.abs(e.deltaX);
    cancel();
    e.preventDefault();
    const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? extent : 1;
    runner.scrollTop += scale * (dy ? e.deltaY : e.deltaX);
    scheduleStill();
  }
  {
    on(
      runner,
      'wheel',
      () => {
        cancel();
        scheduleStill();
      },
      { passive: true },
    );
    for (const el of $$('.tools,.heading,.steps')) on(el, 'wheel', wheel, { passive: false });
  }
  // Mouse dragging has no browser inertia. Sample only the tail of the gesture.
  on(runner, 'pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    cancel();
    if (e.pointerType !== 'mouse') return;
    const p = e.clientY;
    pointer = {
      id: e.pointerId,
      start: p,
      offset: runner.scrollTop,
      history: [[e.timeStamp, p]],
      drag: false,
    };
  });
  on(runner, 'pointermove', (e) => {
    const m = pointer;
    if (!m || m.id !== e.pointerId) return;
    const p = e.clientY,
      delta = m.start - p;
    if (!m.drag && Math.abs(delta) < 4) return;
    if (!m.drag) {
      runner.setPointerCapture(e.pointerId);
      m.drag = true;
    }
    m.history.push([e.timeStamp, p]);
    while (m.history.length > 2 && e.timeStamp - m.history[0][0] > 85) m.history.shift();
    runner.scrollTop = m.offset + delta;
    animate();
  });
  function release(e) {
    const m = pointer;
    if (!m || e.pointerId !== m.id) return;
    pointer = null;
    if (!m.drag) return;
    ignore = performance.now() + 75;
    const [t, p] = m.history[0],
      dt = e.timeStamp - t;
    const speed = e.type === 'pointerup' && dt < 120 ? clamp((p - e.clientY) / Math.max(12, dt), -3, 3) : 0;
    const here = runner.scrollTop;
    if (!reduce.matches && Math.abs(speed) > 0.035) {
      job = { x: here, v: speed, start: performance.now(), coast: true, tau: 156 };
      animate();
    } else scheduleStill();
  }
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(runner, n, release);
  on(rail, 'pointerdown', (e) => {
    if (e.button || !e.isPrimary) return;
    cancel();
    const box = rail.getBoundingClientRect();
    scrub = {
      id: e.pointerId,
      left: box.left,
      step: box.width / visible,
      offset: clamp((pos / unit) * span + slots * span * 0.5 - visible * 0.5, 0, titles.length - visible),
      x: e.clientX,
    };
  });
  on(rail, 'pointermove', (e) => {
    if (!scrub || scrub.id !== e.pointerId) return;
    if (!scrub.drag && Math.abs(e.clientX - scrub.x) < 5) return;
    if (!scrub.drag) {
      scrub.drag = true;
      rail.setPointerCapture(e.pointerId);
    }
    const n = clamp((e.clientX - scrub.left) / scrub.step - 0.5 + scrub.offset, 0, titles.length - 1);
    scrub.index = Math.floor(Math.round(n) / span);
    // Interpolate through the menu while dragging. Settle on a full row only on release.
    const progress = clamp((n - (slots * span - 1) * 0.5) / Math.max(1, titles.length - slots * span));
    const x = range * progress;
    if (!reduce.matches) runner.scrollTop = x;
    else runner.scrollTop = targetFor(scrub.index);
    animate();
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(rail, n, (e) => {
      if (!scrub || scrub.id !== e.pointerId) return;
      const index = scrub.index;
      scrub = null;
      if (index != null) {
        ignore = performance.now() + 75;
        glideTo(targetFor(index), false, velocity);
      }
    });
  function page(dir, instant) {
    const start = job?.to ?? runner.scrollTop;
    const x = clamp((Math.round(start / unit) + dir * slots) * unit, 0, range);
    glideTo(x, instant, velocity);
  }
  on($menu, 'keydown', (e) => {
    const key = e.key;
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End', 'PageDown', 'PageUp'].includes(key)) return;
    e.preventDefault();
    const dir = ['ArrowUp', 'PageUp'].includes(key) ? -1 : 1;
    const n =
      key === 'Home'
        ? 0
        : key === 'End'
          ? end()
          : Math.round(runner.scrollTop / unit) + dir * (key.startsWith('Page') ? slots : 1);
    const x = key === 'Home' || key === 'End' ? targetFor(n) : clamp(n * unit, 0, range);
    glideTo(x, true);
    if (e.target.closest('.drink')) glasses[active * span]?.button.focus({ preventScroll: true });
  });

  on(
    $menu,
    'click',
    (e) => {
      if (e.detail && performance.now() < ignore) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const button = e.target.closest('button');
      if (!button || button.disabled) return;
      const { at, do: action } = button.dataset;
      if (action === 'prev' || action === 'next') page(action === 'prev' ? -1 : 1, !e.detail);
      if (at != null) glideTo(targetFor(Math.floor(Number(at) / span)), !e.detail, velocity);
    },
    { capture: true },
  );
  on(rail, 'focusin', (e) => {
    if (e.target.matches(':focus-visible') && e.target.dataset.at != null)
      glideTo(targetFor(Math.floor(Number(e.target.dataset.at) / span)), true);
  });
  return () => {
    cancel();
    cancelAnimationFrame(frame);
    observer.disconnect();
    controller.abort();
  };
}
