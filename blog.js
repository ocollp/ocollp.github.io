// Star in the corner: switches the photos between the retro version and the
// original colours. The choice is remembered and shared by every page. Until there is
// one, Projects starts in colour, so the screenshots can be read.
(() => {
  const imgs = [...document.querySelectorAll('.post-cover img, .thumb, .tinted')];
  const toggle = document.querySelector('.color-toggle');
  if (!imgs.length || !toggle) return;
  const startsInColor = toggle.dataset.start === 'color';
  const key = 'photos';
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

  const saved = () => {
    try { return (localStorage.getItem(key) || (startsInColor ? 'color' : 'retro')) === 'color'; } catch { return startsInColor; }
  };
  let on = saved();
  show(on);
  // Back button: the page may return exactly as it was left, before a change on another page.
  addEventListener('pageshow', (e) => { if (e.persisted) { on = saved(); show(on); } });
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
