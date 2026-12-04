/* ZenTimer intro: a solid cube morphs into the Z. One rAF loop, three polygons, no filters. */
(() => {
  const intro = document.getElementById('intro');
  if (!intro) return;
  const faces = [...intro.querySelectorAll('.in-f')];
  const skip = document.getElementById('introSkip');
  // top, left, right cube faces -> top bar, bottom bar, diagonal of the Z (x,y x4)
  const A = [[60,17,94,37,60,57,26,37],[26,37,60,57,60,98,26,78],[60,57,94,37,94,78,60,98]];
  const B = [[24,24,96,24,96,40,24,40],[24,80,96,80,96,96,24,96],[60,40,96,40,60,80,24,80]];
  const CA = [[157,180,242],[84,112,196],[46,68,136]];
  const CB = [[197,211,251],[84,112,196],[142,167,238]];
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let timers = [], frame = 0, done = false;

  const draw = t => faces.forEach((f, i) => {
    const e = ease(Math.min(1, Math.max(0, (t - i * .1) / .8)));
    f.setAttribute('points', A[i].map((v, j) => (v + (B[i][j] - v) * e).toFixed(1)).join(' ').replace(/(\S+) (\S+)/g, '$1,$2'));
    f.setAttribute('fill', 'rgb(' + CA[i].map((v, j) => Math.round(v + (CB[i][j] - v) * e)).join() + ')');
  });

  function morph() {
    const t0 = performance.now();
    const step = now => {
      const t = (now - t0) / 900;
      draw(Math.min(t, 1.2));
      if (t < 1.2 && !done) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  function leave() {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    cancelAnimationFrame(frame);
    document.querySelectorAll('#vhome .hm-top,#vhome .big').forEach((el, i) => el.style.setProperty('--in', i));
    const root = document.documentElement.classList;
    root.add('enter');
    root.remove('boot');
    intro.classList.add('out');
    setTimeout(() => intro.remove(), 450);
    setTimeout(() => root.remove('enter'), 1400);
  }

  skip && skip.addEventListener('click', leave, { once: true });
  intro.classList.add('go');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    draw(1.2);
    timers.push(setTimeout(leave, 600));
  } else {
    timers.push(setTimeout(morph, 800));
    timers.push(setTimeout(leave, 2600));
  }
  timers.push(setTimeout(leave, 4500));
})();
