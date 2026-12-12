// The build prepends GAME_PAGE, RELEASE and FILES (relative URL to content hash).
const prefix = 'pips-island:' + self.registration.scope + ':';
const cacheName = prefix + RELEASE;
const absolute = path => new URL(path, self.registration.scope).href;
const resources = new Set(Object.keys(FILES).map(absolute));
const readyKey = absolute('offline-ready');
const gameURL = absolute(GAME_PAGE);

async function download(cache, url){
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok || response.redirected) throw new Error('Unavailable game file: ' + url);
  await cache.put(url, response);
}

async function saveGame(cache, progress, previous){
  const oldFiles = previous && await previous.match(readyKey);
  const hashes = oldFiles ? await oldFiles.json() : {};
  const paths = Object.keys(FILES);
  let next = 0, saved = 0;
  async function saveNext(){
    while (next < paths.length){
      const path = paths[next++];
      const url = absolute(path);
      if (!await cache.match(url)){
        const copy = hashes[path] === FILES[path] && await previous.match(url);
        if (copy) await cache.put(url, copy);
        else await download(cache, url);
      }
      progress(++saved, paths.length);
    }
  }
  // Let in-flight requests settle before offering a retry.
  const results = await Promise.allSettled(Array.from({length: 4}, saveNext));
  const failed = results.find(result => result.status === 'rejected');
  if (failed) throw failed.reason;
  await cache.put(readyKey, new Response(JSON.stringify(FILES)));
}

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  await download(cache, gameURL);
  // Keep a complete offline edition usable while its replacement downloads.
  for (const key of await caches.keys()){
    if (!key.startsWith(prefix) || key === cacheName) continue;
    const previous = await caches.open(key);
    if (await previous.match(readyKey)){
      await saveGame(cache, () => {}, previous);
      break;
    }
  }
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()){
    if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const page = request.mode === 'navigate' &&
    (url.origin + url.pathname === gameURL ||
     (GAME_PAGE === 'index.html' && url.origin + url.pathname === self.registration.scope));
  if (!page && !resources.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    // The development server rebuilds on save. Refresh the page normally
    // until the player opts into a complete, version-matched offline copy.
    if (page && !await cache.match(readyKey)) {
      try { return await fetch(request); }
      catch { return cache.match(gameURL); }
    }
    return await cache.match(page ? gameURL : request) || fetch(request);
  })());
});

let saving;
self.addEventListener('message', event => {
  const port = event.ports[0];
  if (!port || !['status', 'save'].includes(event.data)) return;
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(cacheName);
      if (event.data === 'save'){
        if (!saving){
          saving = saveGame(cache, (done, total) => port.postMessage({done, total}))
            .finally(() => { saving = null; });
        }
        await saving;
      }
      port.postMessage({ready: !!await cache.match(readyKey)});
    } catch (error) {
      console.warn(error);
      port.postMessage({error: true});
    }
  })());
});
