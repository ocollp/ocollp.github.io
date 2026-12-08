(() => {
  const device = document.querySelector('.handheld');
  if (!device) return;
  const screen = device.querySelector('.screen');
  const links = [...device.querySelectorAll('.game-menu a')];
  const shells = ['pink', 'lilac', 'berry', 'teal', 'grape', 'lemon'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let timer;

  const select = (i) => {
    index = (i + links.length) % links.length;
    links.forEach((a, n) => a.classList.toggle('selected', n === index));
  };

  const ready = () => {
    screen.classList.remove('booting');
    screen.classList.add('ready');
  };

  const boot = () => {
    clearTimeout(timer);
    screen.classList.remove('ready', 'over');
    screen.classList.add('booting');
    void screen.offsetWidth;
  };

  const gameOver = () => {
    clearTimeout(timer);
    screen.classList.remove('booting', 'ready');
    screen.classList.add('over');
  };
  screen.addEventListener('click', (e) => { if (!e.target.closest('a') && screen.classList.contains('booting')) ready(); });
  device.querySelector('.power').addEventListener('click', () => {
    if (screen.classList.contains('over')) boot(); else gameOver();
  });

  const press = (key) => {
    if (screen.classList.contains('over')) { if (key === 'start' || key === 'a') boot(); return; }
    if (!screen.classList.contains('ready')) {
      if (key === 'a') ready();
      return;
    }
    if (key === 'up' || key === 'left') select(index - 1);
    else if (key === 'down' || key === 'right') select(index + 1);
    else if (key === 'a') links[index].click();
    else if (key === 'b' || key === 'start') boot();
    else if (key === 'select') {
      const next = shells[(shells.indexOf(device.dataset.shell) + 1) % shells.length];
      device.dataset.shell = next;
      try { localStorage.setItem('shell', next); } catch {}
    }
  };

  device.querySelectorAll('[data-key]').forEach((btn) => {
    btn.addEventListener('click', () => press(btn.dataset.key));
  });
  device.querySelector('.game-menu .back').addEventListener('click', (e) => { e.preventDefault(); boot(); });
  links.forEach((a, n) => {
    a.addEventListener('focus', () => select(n));
    a.addEventListener('mouseenter', () => select(n));
  });

  const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', z: 'b', x: 'a', Enter: 'a' };
  document.addEventListener('keydown', (e) => {
    const key = keys[e.key];
    if (!key || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (key === 'a' && e.key === 'Enter' && (tag === 'A' || tag === 'BUTTON')) return;
    if (key === 'up' || key === 'down') e.preventDefault();
    press(key);
  });

  // Warp: zoom into the screen, flood it yellow, then open the page.
  const warp = (href) => {
    if (reduced || document.body.classList.contains('warping')) { location.href = href; return; }
    const r = screen.getBoundingClientRect();
    const d = device.getBoundingClientRect();
    const scale = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.15;
    const dx = innerWidth / 2 - (r.left + r.width / 2);
    const dy = innerHeight / 2 - (r.top + r.height / 2);
    const ox = r.left + r.width / 2 - d.left;
    const oy = r.top + r.height / 2 - d.top;
    document.body.classList.add('warping');
    screen.classList.add('flood');
    device.style.transformOrigin = `${ox}px ${oy}px`;
    const anim = device.animate(
      [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${scale})` }],
      { duration: 900, delay: 220, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' },
    );
    let gone = false;
    const go = () => {
      if (gone) return;
      gone = true;
      try { sessionStorage.setItem('warp', '1'); } catch {}
      location.href = href;
    };
    anim.onfinish = go;
    setTimeout(go, 1400); // in case the animation can't run (background tab)
  };

  const isWarpLink = (a) => a && a.origin === location.origin && !a.target && /^\/(blog|projects)\/?$/.test(a.pathname);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!isWarpLink(a) || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    warp(a.href);
  });

  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    document.body.classList.remove('warping');
    screen.classList.remove('flood');
    device.getAnimations().forEach((a) => a.cancel());
  });

  try {
    const saved = localStorage.getItem('shell');
    if (shells.includes(saved)) device.dataset.shell = saved;
  } catch {}
  select(0);
  boot();
})();
