// Console colour picked on the home page. Runs in <head>, before the first paint.
(() => {
  const shells = ['purple', 'pink', 'orange', 'green', 'teal', 'blue'];
  let saved;
  try { saved = localStorage.getItem('shell'); } catch {}
  document.documentElement.dataset.shell = shells.includes(saved) ? saved : shells[0];
})();
