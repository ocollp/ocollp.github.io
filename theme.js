// Console colour picked on the home page. Runs in <head>, before the first paint.
(() => {
  const shells = ['purple', 'pink', 'orange', 'green', 'teal', 'blue'];
  let saved;
  try { saved = localStorage.getItem('shell'); } catch {}
  document.documentElement.dataset.shell = shells.includes(saved) ? saved : shells[0];
})();

// Header: the clicked page's button is pressed at once, without waiting for the page to load.
(() => {
  const tabs = () => [...document.querySelectorAll('.nav .links a')];
  const mark = (tab) => tabs().forEach((a) => {
    if (a === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  let own;
  document.addEventListener('DOMContentLoaded', () => { own = tabs().find((a) => a.hasAttribute('aria-current')); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || a.target || a.origin !== location.origin || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const tab = tabs().find((t) => t.pathname === a.pathname);
    if (tab) mark(tab);
  });
  // Back button: the page may return exactly as it was left.
  addEventListener('pageshow', (e) => { if (e.persisted) mark(own); });
})();
