(() => {
  const device = document.querySelector('.handheld');
  if (!device) return;
  const screen = device.querySelector('.screen');
  const links = [...device.querySelectorAll('.game-menu a')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let timer;

  // Console colour: the circles below or SELECT. theme.js restores it on load.
  const swatches = [...document.querySelectorAll('[data-shell-pick]')];
  const shells = swatches.map((b) => b.dataset.shellPick);
  const paint = (shell) => {
    document.documentElement.dataset.shell = shell;
    swatches.forEach((b) => b.setAttribute('aria-pressed', b.dataset.shellPick === shell));
    try { localStorage.setItem('shell', shell); } catch {}
  };
  swatches.forEach((b) => b.addEventListener('click', () => paint(b.dataset.shellPick)));
  paint(document.documentElement.dataset.shell);
  const nextShell = (step) => {
    const i = shells.indexOf(document.documentElement.dataset.shell);
    paint(shells[(i + step + shells.length) % shells.length]);
  };

  // Touch: swipe the console left or right to change its colour.
  let from = null;
  let swipedAt = 0;
  device.addEventListener('touchstart', (e) => {
    from = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  device.addEventListener('touchcancel', () => { from = null; });
  device.addEventListener('touchend', (e) => {
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    from = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    swipedAt = Date.now();
    nextShell(dx < 0 ? 1 : -1);
  });
  // A swipe that ends on a button must not press it too.
  device.addEventListener('click', (e) => {
    if (Date.now() - swipedAt < 400) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  const select = (i) => {
    index = (i + links.length) % links.length;
    links.forEach((a, n) => a.classList.toggle('selected', n === index));
  };

  // "Home" in the top menu only shows once the intro is over.
  const homeLink = document.querySelector('.home-link');
  const introOver = (over) => { homeLink.hidden = !over; };

  const ready = () => {
    introOver(true);
    clearTimeout(timer);
    screen.classList.remove('booting', 'about-on', 'typed');
    screen.classList.add('ready');
  };

  // About text: a dialogue box under the photo, one <span> of the HTML at a time,
  // typed letter by letter; A turns to the next one. The untyped
  // rest stays in place but invisible, so words don't jump lines while typing.
  const aboutText = device.querySelector('.about-text');
  const pages = [...aboutText.children].map((el) => el.textContent);
  let page = 0;
  const rest = document.createElement('span');
  rest.className = 'untyped';
  const showTyped = (n) => {
    rest.textContent = pages[page].slice(n);
    aboutText.replaceChildren(pages[page].slice(0, n), rest);
    screen.classList.toggle('typed', n >= pages[page].length);
  };
  const about = (instant = reduced, at = 0) => {
    clearTimeout(timer);
    page = at;
    screen.classList.remove('booting');
    screen.classList.add('about-on');
    try { sessionStorage.setItem('intro', 'seen'); } catch {}
    if (instant) { showTyped(pages[page].length); return; }
    let n = 0;
    const step = () => {
      showTyped(n);
      if (n++ < pages[page].length) timer = setTimeout(step, 35);
    };
    step();
  };

  // Photo -> bio (A while typing shows it whole) -> menu.
  const advance = () => {
    if (screen.classList.contains('booting')) about();
    else if (screen.classList.contains('typed')) {
      if (page < pages.length - 1) about(reduced, page + 1); else ready();
    }
    else if (screen.classList.contains('about-on')) {
      clearTimeout(timer);
      showTyped(pages[page].length);
    }
  };

  const boot = () => {
    clearTimeout(timer);
    introOver(false);
    screen.classList.remove('ready', 'over', 'about-on', 'typed');
    screen.classList.add('booting');
    void screen.offsetWidth;
  };

  // The console already on, with the bio waiting on screen.
  const bio = () => {
    screen.classList.remove('booting', 'ready', 'over', 'typed');
    introOver(true);
    about(true);
  };
  homeLink.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    bio();
  });

  const gameOver = () => {
    clearTimeout(timer);
    screen.classList.remove('booting', 'ready', 'about-on', 'typed');
    screen.classList.add('over');
  };
  screen.addEventListener('click', (e) => { if (!e.target.closest('a')) advance(); });
  device.querySelectorAll('.power').forEach((btn) => btn.addEventListener('click', () => {
    if (screen.classList.contains('over')) boot(); else gameOver();
  }));

  const press = (key) => {
    if (key === 'select') {
      nextShell(1);
      return;
    }
    if (screen.classList.contains('over')) { if (key === 'start' || key === 'a') boot(); return; }
    if (!screen.classList.contains('ready')) {
      if (key === 'a') advance();
      else if (key === 'b' || key === 'start') boot();
      return;
    }
    if (key === 'up' || key === 'left') select(index - 1);
    else if (key === 'down' || key === 'right') select(index + 1);
    else if (key === 'a') links[index].click();
    else if (key === 'b' || key === 'start') boot();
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

  // Warp: zoom into the screen, fade it dark, then open the page.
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

  // Only from the console's own menu: the header links change page at once.
  const isWarpLink = (a) => a && !a.closest('.nav') && a.origin === location.origin && !a.target && /^\/(blog|projects)\/?$/.test(a.pathname);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!isWarpLink(a) || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    warp(a.href);
  });

  addEventListener('pageswap', (e) => {
    if (document.body.classList.contains('warping')) e.viewTransition?.skipTransition();
  });

  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    document.body.classList.remove('warping');
    screen.classList.remove('flood');
    device.getAnimations().forEach((a) => a.cancel());
  });

  select(0);

  // The full intro plays once per visit. Coming back from another page, the
  // console is already on and showing the bio. B, START or BACK replay it.
  let seen = false;
  try { seen = sessionStorage.getItem('intro') === 'seen'; } catch {}
  if (seen) bio(); else boot();
})();
