/* ZenTimer intro: the cube turns away like one face of a prism and the Z turns in on the next face.
   CSS does the motion (transform and opacity only); this file starts it and hands over to the home screen. */
(() => {
  const intro = document.getElementById('intro');
  if (!intro) return;
  let done = false;

  function leave() {
    if (done) return;
    done = true;
    document.querySelectorAll('#vhome .hm-top,#vhome .big').forEach((el, i) => el.style.setProperty('--in', i));
    const root = document.documentElement.classList;
    root.add('enter');
    root.remove('boot');
    intro.classList.add('out');
    setTimeout(() => intro.remove(), 450);
    setTimeout(() => root.remove('enter'), 1400);
  }

  intro.classList.add('go');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    intro.classList.add('morph', 'still');
    setTimeout(leave, 600);
  } else {
    setTimeout(() => intro.classList.add('morph'), 650);
    setTimeout(leave, 2900);
  }
  setTimeout(leave, 4500);
})();
