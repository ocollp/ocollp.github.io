// Star in the nav: switches the cover photo between the retro version and the
// original colours. The choice is remembered for the next post.
(() => {
  const img = document.querySelector('.post-cover img');
  const toggle = document.querySelector('.color-toggle');
  if (!img || !toggle) return;
  const retro = img.getAttribute('src');
  const color = retro.replace(/\.png$/, '-color.jpg');

  const show = (on) => {
    img.src = on ? color : retro;
    img.classList.toggle('in-color', on);
    toggle.setAttribute('aria-pressed', on);
    toggle.title = on ? 'Back to retro photos' : 'Photos in colour';
  };

  let on = false;
  try { on = localStorage.getItem('photos') === 'color'; } catch {}
  show(on);
  toggle.hidden = false;
  toggle.addEventListener('pointerenter', () => { new Image().src = color; }, { once: true });
  toggle.addEventListener('click', () => {
    on = !on;
    show(on);
    try { localStorage.setItem('photos', on ? 'color' : 'retro'); } catch {}
  });
})();
