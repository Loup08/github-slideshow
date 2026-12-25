// Le réseau d'abord, pour avoir toujours la dernière version ; sans réseau, ce qui est gardé dans l'appareil.
const NOM = 'niveau-zero', garder = async (u, r) => { if (r.status === 200) try { await (await caches.open(NOM)).put(u, r); } catch {} };
addEventListener('install', () => skipWaiting()); addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('message', e => { if (Array.isArray(e.data)) e.waitUntil((async () => { const c = await caches.open(NOM); for (const u of e.data) if (typeof u === 'string' && u.startsWith(registration.scope) && !await c.match(u)) try { await garder(u, await fetch(u)); } catch {} })()); });
addEventListener('fetch', e => { const q = e.request, u = q.url.split(/[?#]/)[0]; if (q.method !== 'GET' || !u.startsWith(registration.scope)) return;
  e.respondWith((async () => { try { const r = await fetch(q.headers.has('range') ? q : new Request(u, { cache: 'no-cache' })); if (r.ok) { e.waitUntil(garder(u, r.clone())); return r; } return await caches.match(u) || r; } catch (x) { const g = await caches.match(u); if (g) return g; throw x; } })()); });
