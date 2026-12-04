const routes = {};
let cleanup = null;
export const register = (name, fn) => { routes[name] = fn; };
export async function go(name, params = {}) {
  if (cleanup) { try { cleanup(); } catch {} cleanup = null; }
  const root = document.getElementById('app');
  root.className = 'screen'; root.innerHTML = '';
  cleanup = (await routes[name](root, params)) ?? null;
  root.scrollTop = 0;
}
