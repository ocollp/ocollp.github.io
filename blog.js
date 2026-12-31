// Star in the corner: switches the photos between the retro version and the
// original colours. The choice is remembered for the next page. Projects starts in
// colour, so the screenshots can be read, and remembers its own choice.
(() => {
  const imgs = [...document.querySelectorAll('.post-cover img, .thumb, .tinted')];
  const toggle = document.querySelector('.color-toggle');
  if (!imgs.length || !toggle) return;
  const startsInColor = toggle.dataset.start === 'color';
  const key = startsInColor ? 'photos-projects' : 'photos';
  const retro = imgs.map((img) => img.dataset.retro || img.getAttribute('src'));
  const color = imgs.map((img, i) => (img.dataset.retro ? img.getAttribute('src') : retro[i].replace(/\.png$/, '-color.jpg')));

  const show = (on) => {
    imgs.forEach((img, i) => {
      const src = on ? color[i] : retro[i];
      if (img.getAttribute('src') !== src) img.src = src;
      img.classList.toggle('in-color', on);
    });
    toggle.setAttribute('aria-pressed', on);
    toggle.title = on ? 'Retro photos' : 'Photos in colour';
  };

  let on = startsInColor;
  try { on = (localStorage.getItem(key) || (on ? 'color' : 'retro')) === 'color'; } catch {}
  show(on);
  toggle.hidden = false;
  toggle.addEventListener('pointerenter', () => { (on ? retro : color).forEach((src) => { new Image().src = src; }); }, { once: true });
  toggle.addEventListener('click', () => {
    on = !on;
    show(on);
    try { localStorage.setItem(key, on ? 'color' : 'retro'); } catch {}
  });

  // Only there while a photo is on screen, so it never covers the text of a post.
  const seen = new Set();
  const watch = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
    toggle.classList.toggle('away', !seen.size);
  });
  imgs.forEach((img) => watch.observe(img));
})();
