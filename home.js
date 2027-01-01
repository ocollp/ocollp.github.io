(() => {
  const device = document.querySelector('.handheld');
  if (!device) return;
  const screen = device.querySelector('.screen');
  const links = [...device.querySelectorAll('.game-menu a')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let timer;

  // Console colour: the neighbours peek in at both sides. Dragging moves them all
  // with the finger; on release a spring carries the speed on. Whichever console
  // is nearest the centre is the real one, the rest are still copies.
  // theme.js restores the colour on load.
  const stage = device.parentElement;
  const root = document.documentElement;
  const shells = ['purple', 'pink', 'orange', 'green', 'teal', 'blue'];
  const shellAt = (d) => shells[(shells.indexOf(root.dataset.shell) + d + shells.length * 2) % shells.length];
  const peeks = [-2, -1, 1, 2].map((slot) => {
    const el = device.cloneNode(true);
    el.classList.add('peek');
    el.setAttribute('aria-hidden', 'true');
    [...el.children].forEach((c) => { c.inert = true; });
    stage.append(el);
    return { slot, el, screen: el.querySelector('.screen'), text: el.querySelector('.about-text'), links: [...el.querySelectorAll('.game-menu a')] };
  });
  const playing = () => screen.classList.contains('snake-on');
  const snake = createSnake(stage, () => screen.classList.add('snake-over'));
  const dress = () => peeks.forEach((p) => { p.el.dataset.shell = shellAt(p.slot); });
  const mirror = () => peeks.forEach((p) => {
    p.screen.className = screen.className;
    p.text.innerHTML = device.querySelector('.about-text').innerHTML;
    p.links.forEach((a, n) => { a.className = links[n].className; });
  });
  const paint = (d) => {
    root.dataset.shell = shellAt(d);
    try { localStorage.setItem('shell', root.dataset.shell); } catch {}
    dress();
  };

  let x = 0; // where the real console is, in px from the centre
  let v = 0; // px per second
  let goal = 0;
  let step = 1; // distance between two consoles
  let frame = 0;
  // On wide screens the neighbours sit on the edges, half out of view.
  const measure = () => { step = Math.max(device.offsetWidth + Math.max(16, device.offsetWidth * .06), stage.clientWidth / 2); };
  const place = (el, at) => {
    const d = Math.abs(at / step);
    el.style.transform = at ? `translate3d(${at}px,0,0)` : '';
    el.style.opacity = d <= 1 ? 1 - .6 * d : Math.max(0, .4 * (2 - d));
    el.style.setProperty('--on', Math.max(0, Math.min(1, (.6 - d) / .45)).toFixed(3)); // lights up as it reaches the centre
  };
  const render = () => {
    place(device, x);
    peeks.forEach((p) => place(p.el, p.slot * step + x));
  };
  const moveTo = (to) => {
    x = to;
    while (x < -step / 2) { x += step; goal += step; paint(1); }
    while (x > step / 2) { x -= step; goal -= step; paint(-1); }
    render();
  };
  const halt = () => { cancelAnimationFrame(frame); frame = 0; };
  const settle = () => {
    halt();
    let last = performance.now();
    const tick = (now) => {
      let dt = Math.min(.05, (now - last) / 1000);
      last = now;
      for (; dt > 0; dt -= .004) {
        const h = Math.min(dt, .004);
        v += (-170 * (x - goal) - 21 * v) * h;
        x += v * h;
      }
      if (Math.abs(x - goal) < .4 && Math.abs(v) < 8) { v = 0; moveTo(goal); goal = 0; frame = 0; return; }
      moveTo(x);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };
  const nextShell = (d) => {
    snake.pause();
    if (reduced) { paint(d); return; }
    measure();
    mirror();
    goal -= d * step;
    settle();
  };

  let drag = null;
  let draggedAt = 0;
  stage.addEventListener('pointerdown', (e) => {
    if (playing() || !e.isPrimary || e.button || document.body.classList.contains('warping')) return;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, last: e.clientX, t: e.timeStamp, on: false };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on) {
      const dx = Math.abs(e.clientX - drag.x0);
      if (dx < 8 || dx < Math.abs(e.clientY - drag.y0) * 1.2) return;
      drag.on = true;
      drag.last = e.clientX;
      drag.t = e.timeStamp;
      drag.from = root.dataset.shell;
      halt();
      v = 0;
      goal = 0;
      measure();
      mirror();
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('dragging');
      return;
    }
    const dt = Math.max(1, e.timeStamp - drag.t) / 1000;
    const dx = e.clientX - drag.last;
    v = v * .6 + (dx / dt) * .4;
    drag.last = e.clientX;
    drag.t = e.timeStamp;
    moveTo(x + dx);
  });
  const release = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { on, t, from } = drag;
    drag = null;
    stage.classList.remove('dragging');
    if (!on) return;
    draggedAt = Date.now();
    if (e.type === 'pointercancel' || e.timeStamp - t > 90) v = 0; // held still before letting go
    goal = 0;
    if (Math.abs(v) > 250) { if (x * v >= 0) goal = Math.sign(v) * step; }
    else if (from === root.dataset.shell && Math.abs(x) > device.offsetWidth * .23) goal = Math.sign(x) * step;
    if (reduced) { moveTo(goal); goal = 0; v = 0; } else settle();
  };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('dragstart', (e) => e.preventDefault());
  // A drag that ends on a button must not press it; a tap on a neighbour brings it in.
  stage.addEventListener('click', (e) => {
    if (Date.now() - draggedAt < 300) { e.preventDefault(); e.stopPropagation(); return; }
    const p = peeks.find((q) => q.el.contains(e.target));
    if (p) nextShell(p.slot);
  }, true);
  new MutationObserver(mirror).observe(screen, { attributes: true, attributeFilter: ['class'] });
  const rest = () => { halt(); x = v = goal = 0; measure(); render(); };
  addEventListener('resize', rest);
  dress();
  rest();

  const select = (i) => {
    index = (i + links.length) % links.length;
    links.forEach((a, n) => a.classList.toggle('selected', n === index));
  };

  const homeLink = document.querySelector('.home-link');

  const ready = () => {
    clearTimeout(timer);
    snake.stop();
    screen.classList.remove('booting', 'about-on', 'typed', 'snake-on', 'snake-over');
    screen.classList.add('ready');
  };

  // About text: a dialogue box under the photo, one <span> of the HTML at a time,
  // typed letter by letter; A turns to the next one. The untyped
  // rest stays in place but invisible, so words don't jump lines while typing.
  const aboutText = device.querySelector('.about-text');
  const pages = [...aboutText.children].map((el) => el.textContent);
  let page = 0;
  const untyped = document.createElement('span');
  untyped.className = 'untyped';
  const showTyped = (n) => {
    untyped.textContent = pages[page].slice(n);
    aboutText.replaceChildren(pages[page].slice(0, n), untyped);
    screen.classList.toggle('typed', n >= pages[page].length);
  };
  const about = (instant = reduced, at = 0) => {
    clearTimeout(timer);
    page = at;
    screen.classList.remove('booting');
    screen.classList.add('about-on');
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
    snake.stop();
    screen.classList.remove('ready', 'over', 'about-on', 'typed', 'snake-on', 'snake-over');
    screen.classList.add('booting');
    void screen.offsetWidth;
  };

  homeLink.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    boot();
  });

  const gameOver = () => {
    clearTimeout(timer);
    snake.stop();
    screen.classList.remove('booting', 'ready', 'about-on', 'typed', 'snake-on', 'snake-over');
    screen.classList.add('over');
  };
  screen.addEventListener('click', (e) => { if (!e.target.closest('a')) advance(); });
  device.querySelectorAll('.power').forEach((btn) => btn.addEventListener('click', () => {
    if (screen.classList.contains('over')) boot(); else gameOver();
  }));

  const startSnake = () => {
    screen.classList.remove('ready', 'snake-over');
    screen.classList.add('snake-on');
    snake.start();
  };
  // While playing, the d-pad steers: A or Start pauses (or plays again), B goes back to the menu.
  const pressSnake = (key) => {
    const over = screen.classList.contains('snake-over');
    if (key === 'b') ready();
    else if (key === 'select') nextShell(1);
    else if (key === 'a' || key === 'start') { if (over) startSnake(); else snake.toggle(); }
    else if (!over) snake.turn(key);
  };
  // Swiping on the screen steers too, and a tap is the A button.
  let swipe = null;
  screen.addEventListener('pointerdown', (e) => { swipe = playing() && e.isPrimary ? { x: e.clientX, y: e.clientY, moved: false } : null; });
  addEventListener('pointermove', (e) => {
    if (!swipe || !e.isPrimary || !playing()) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
    swipe = { x: e.clientX, y: e.clientY, moved: true };
    pressSnake(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  });
  addEventListener('pointerup', (e) => {
    if (swipe && !swipe.moved && playing() && screen.contains(e.target)) pressSnake('a');
    swipe = null;
  });
  addEventListener('pointercancel', () => { swipe = null; });

  const press = (key) => {
    if (playing()) { pressSnake(key); return; }
    // Left and right move the consoles, whatever is on screen; up and down are for the menu.
    if (key === 'select' || key === 'right') { nextShell(1); return; }
    if (key === 'left') { nextShell(-1); return; }
    if (screen.classList.contains('over')) { if (key === 'start' || key === 'a') boot(); return; }
    if (!screen.classList.contains('ready')) {
      if (key === 'a') advance();
      else if (key === 'b' || key === 'start') boot();
      return;
    }
    if (key === 'up') select(index - 1);
    else if (key === 'down') select(index + 1);
    else if (key === 'a') links[index].click();
    else if (key === 'b' || key === 'start') boot();
  };

  device.querySelectorAll('[data-key]').forEach((btn) => {
    const steers = btn.closest('.dpad');
    // Steering can't wait for the finger to lift. A click without a pointer (detail 0) is the keyboard.
    btn.addEventListener('pointerdown', () => { if (steers && playing()) press(btn.dataset.key); });
    btn.addEventListener('click', (e) => { if (!(steers && playing() && e.detail)) press(btn.dataset.key); });
  });
  device.querySelector('.game-menu .back').addEventListener('click', (e) => { e.preventDefault(); boot(); });
  device.querySelector('.game-menu .play-snake').addEventListener('click', (e) => { e.preventDefault(); startSnake(); });
  links.forEach((a, n) => {
    a.addEventListener('focus', () => select(n));
    a.addEventListener('mouseenter', () => select(n));
  });

  const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', z: 'b', x: 'a', Enter: 'a' };
  document.addEventListener('keydown', (e) => {
    const key = keys[e.key];
    if (!key || e.metaKey || e.ctrlKey || e.altKey || document.body.classList.contains('warping')) return;
    if (e.repeat && (key === 'left' || key === 'right')) return; // one console per press
    const tag = document.activeElement?.tagName;
    if (key === 'a' && e.key === 'Enter' && (tag === 'A' || tag === 'BUTTON')) return;
    if (key === 'up' || key === 'down') e.preventDefault();
    press(key);
  });

  // Warp: zoom into the screen, fade it dark, then open the page.
  const warp = (href) => {
    if (reduced || document.body.classList.contains('warping')) { location.href = href; return; }
    rest();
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
  const isWarpLink = (a) => a && !a.closest('.nav') && a.origin === location.origin && !a.target && /^\/(blog|projects|favs)\/?$/.test(a.pathname);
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
    boot();
  });

  select(0);

  // Every visit to Home starts with the greeting; A brings the text.
  boot();
})();
