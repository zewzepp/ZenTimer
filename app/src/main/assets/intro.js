/* ZenTimer intro: the cube's three faces fold into a minimal Z. */
(() => {
  const intro = document.getElementById('intro');
  if (!intro) return;

  const paths = [...intro.querySelectorAll('.in-edge')];
  const skip = document.getElementById('introSkip');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const from = [
    [[60, 17], [94, 37], [60, 57], [26, 37], [60, 17]],
    [[26, 37], [26, 78], [60, 98], [60, 57]],
    [[60, 57], [94, 37], [94, 78], [60, 98]],
  ];
  const to = [
    [[26, 34], [43, 34], [60, 34], [77, 34], [94, 34]],
    [[94, 34], [72, 51], [49, 69], [26, 86]],
    [[26, 86], [49, 86], [72, 86], [94, 86]],
  ];
  let timers = [];
  let frame = 0;
  let finished = false;

  const pathData = points => 'M' + points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L');
  const setShape = amount => paths.forEach((path, i) => {
    const points = from[i].map(([x, y], j) => [
      x + (to[i][j][0] - x) * amount,
      y + (to[i][j][1] - y) * amount,
    ]);
    path.setAttribute('d', pathData(points));
  });

  function morph() {
    intro.classList.add('is-morphing');
    const started = performance.now();
    const duration = 1080;
    const step = now => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setShape(eased);
      if (progress < 1 && !finished) frame = requestAnimationFrame(step);
      else intro.classList.remove('is-morphing');
    };
    frame = requestAnimationFrame(step);
  }

  function leave() {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    cancelAnimationFrame(frame);
    document.querySelectorAll('#vhome .hm-top,#vhome .big').forEach((item, i) => item.style.setProperty('--in', i));
    const root = document.documentElement.classList;
    root.add('enter');
    root.remove('boot');
    intro.classList.add('out');
    setTimeout(() => intro.remove(), 520);
    setTimeout(() => root.remove('enter'), 1400);
  }

  skip?.addEventListener('click', leave, { once: true });
  intro.classList.add('go');

  if (reduced) {
    setShape(1);
    timers.push(setTimeout(leave, 650));
  } else {
    timers.push(setTimeout(morph, 720));
    timers.push(setTimeout(leave, 3050));
  }

  // Keep the app reachable if an animation frame is interrupted.
  timers.push(setTimeout(leave, 5200));
})();
