// Snake for the Game Girl: the snake eats chillies, the scale of the Puzzle Tracker.
// home.js starts it from the menu and passes on the buttons. It draws on every console
// (the real one and the copies at the sides), each in its own colour.
const createSnake = (stage, onOver) => {
  const W = 16;
  const H = 13;
  const CELL = 10;
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const CHILLI = ['......gg..', '.....g....', '....ggg...', '....rrrr..', '....rrwr..', '....rrrr..', '...rrrr...', '..rrrr....', 'rrrrr.....', '.rrr......'];
  const INK = { r: '#ff3b4e', w: '#ffc2c8', g: '#4fc46a' };
  const views = [...stage.querySelectorAll('.snake canvas')].map((canvas) => ({ canvas, ctx: canvas.getContext('2d') }));
  const write = (name, text) => stage.querySelectorAll(name).forEach((el) => { el.textContent = text; });

  let body;
  let dir;
  let turns;
  let food;
  let score = 0;
  let state = 'off'; // off, ready, playing, paused, over
  let timer;
  let best = 0;
  try { best = Number(localStorage.getItem('snake-best')) || 0; } catch {}

  const draw = () => views.forEach(({ canvas, ctx }) => {
    const rect = (color, x, y, w = 1, h = 1) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) rect('rgba(255,255,255,.09)', x * CELL + 5, y * CELL + 5);
    if (food) CHILLI.forEach((row, y) => [...row].forEach((c, x) => { if (INK[c]) rect(INK[c], food[0] * CELL + x, food[1] * CELL + y); }));
    const tint = getComputedStyle(canvas).getPropertyValue('--tint').trim() || '#c9a2f2';
    body.forEach(([x, y], i) => {
      rect(tint, x * CELL, y * CELL, CELL - 1, CELL - 1);
      const next = body[i + 1]; // joins each piece to the one behind it
      if (next) rect(tint, Math.min(x, next[0]) * CELL + (x === next[0] ? 1 : 0), Math.min(y, next[1]) * CELL + (y === next[1] ? 1 : 0), x === next[0] ? 7 : 19, y === next[1] ? 7 : 19);
    });
    const [hx, hy] = body[0];
    const [dx, dy] = DIRS[dir];
    [-1, 1].forEach((side) => rect('#151724', hx * CELL + 3 + dx * 2 + (dy ? side * 2 : 0), hy * CELL + 3 + dy * 2 + (dx ? side * 2 : 0), 2, 2));
  });

  const hint = (text) => write('.snake-hint', text);
  const showScore = () => {
    write('.snake-score', String(score).padStart(2, '0'));
    write('.snake-best', `HI ${String(best).padStart(2, '0')}`);
    write('.snake-result', `SCORE ${score}`);
  };
  const placeFood = () => {
    const free = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!body.some(([a, b]) => a === x && b === y)) free.push([x, y]);
    food = free[Math.floor(Math.random() * free.length)];
  };
  const lose = () => { state = 'over'; clearTimeout(timer); onOver(); };

  const step = () => {
    dir = turns.shift() || dir;
    const head = [body[0][0] + DIRS[dir][0], body[0][1] + DIRS[dir][1]];
    const eats = food[0] === head[0] && food[1] === head[1];
    const rest = eats ? body : body.slice(0, -1); // the tail moves out of the way
    const crash = head[0] < 0 || head[1] < 0 || head[0] >= W || head[1] >= H || rest.some(([x, y]) => x === head[0] && y === head[1]);
    if (crash) { lose(); return; }
    body = [head, ...rest];
    if (eats) {
      score++;
      if (score > best) { best = score; try { localStorage.setItem('snake-best', best); } catch {} }
      showScore();
      placeFood();
      if (!food) { draw(); lose(); return; }
    }
    draw();
    timer = setTimeout(step, Math.max(85, 190 - score * 4));
  };
  const play = () => { state = 'playing'; hint(''); clearTimeout(timer); timer = setTimeout(step, 120); };
  const pause = () => { if (state === 'playing') { state = 'paused'; clearTimeout(timer); hint('PAUSE'); } };

  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('blur', pause);
  new MutationObserver(() => { if (state !== 'off') draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-shell'] });

  return {
    start() {
      clearTimeout(timer);
      state = 'ready';
      body = [[6, 6], [5, 6], [4, 6]];
      dir = 'right';
      turns = [];
      score = 0;
      placeFood();
      showScore();
      hint('USE THE D-PAD');
      draw();
    },
    stop() { clearTimeout(timer); state = 'off'; },
    pause,
    turn(to) {
      const opposite = (a, b) => DIRS[a][0] + DIRS[b][0] === 0 && DIRS[a][1] + DIRS[b][1] === 0;
      if (state === 'ready' && opposite(dir, to)) { body.reverse(); dir = to; }
      const last = turns[turns.length - 1] || dir;
      if (to !== last && !opposite(to, last) && turns.length < 2) turns.push(to);
      if (state === 'ready' || state === 'paused') play();
    },
    toggle() { if (state === 'playing') pause(); else play(); },
  };
};
