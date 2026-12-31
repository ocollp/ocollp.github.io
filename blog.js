// Star in the corner: switches the photos between the retro version and the
// original colours. The choice is remembered for the next page.
(() => {
  const imgs = [...document.querySelectorAll('.post-cover img, .thumb, .tinted')];
  const toggle = document.querySelector('.color-toggle');
  if (!imgs.length || !toggle) return;
  const retro = imgs.map((img) => img.getAttribute('src'));
  const color = imgs.map((img, i) => img.dataset.color || retro[i].replace(/\.png$/, '-color.jpg'));

  const show = (on) => {
    imgs.forEach((img, i) => {
      img.src = on ? color[i] : retro[i];
      img.classList.toggle('in-color', on);
    });
    toggle.setAttribute('aria-pressed', on);
    toggle.title = on ? 'Back to retro photos' : 'Photos in colour';
  };

  let on = false;
  try { on = localStorage.getItem('photos') === 'color'; } catch {}
  show(on);
  toggle.hidden = false;
  toggle.addEventListener('pointerenter', () => { color.forEach((src) => { new Image().src = src; }); }, { once: true });
  toggle.addEventListener('click', () => {
    on = !on;
    show(on);
    try { localStorage.setItem('photos', on ? 'color' : 'retro'); } catch {}
  });

  // Only there while a photo is on screen, so it never covers the text of a post.
  const seen = new Set();
  const watch = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
    toggle.classList.toggle('away', !seen.size);
  });
  imgs.forEach((img) => watch.observe(img));
})();
