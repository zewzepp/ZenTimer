/* ZenTimer intro: the cube settles, then each face glides into its bar of the Z while the cube fades out.
   CSS does the motion (opacity and transform only); this file only starts it and hands over to the home screen. */
(() => {
  const intro = document.getElementById('intro');
  if (!intro) return;
  const skip = document.getElementById('introSkip');
  let timers = [], done = false;

  function leave() {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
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
    intro.classList.add('morph', 'still');
    timers.push(setTimeout(leave, 600));
  } else {
    timers.push(setTimeout(() => intro.classList.add('morph'), 700));
    timers.push(setTimeout(leave, 2700));
  }
  timers.push(setTimeout(leave, 4500));
})();
