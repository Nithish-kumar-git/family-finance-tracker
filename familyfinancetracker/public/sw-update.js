// Imported by the generated service worker (see vite.config.js).
// Pages are fetched network-first, so a returning visitor gets the current
// release. This file keeps a copy of the page for offline use, and retires the
// earlier workers that always served the previous release first.
const SHELL_CACHE = 'finora-shell'
let replacesPrecachedPage = false

async function hasPrecachedPage() {
  for (const name of await caches.keys()) {
    if (!name.includes('precache')) continue
    const requests = await (await caches.open(name)).keys()
    if (requests.some(request => new URL(request.url).pathname === '/index.html')) return true
  }
  return false
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    replacesPrecachedPage = await hasPrecachedPage()
    try {
      const page = await fetch('/', { cache: 'reload' })
      if (page.ok) await (await caches.open(SHELL_CACHE)).put('/', page)
    } catch { /* The next online visit stores it. */ }
  })())
})

self.addEventListener('activate', event => {
  if (!replacesPrecachedPage) return
  event.waitUntil((async () => {
    await self.clients.claim()
    // One reload, and only for the demo: its records are already saved, while a
    // personal page may hold an unfinished entry.
    for (const client of await self.clients.matchAll({ type: 'window' })) {
      if (new URL(client.url).pathname.startsWith('/personal')) continue
      client.navigate(client.url).catch(() => {})
    }
  })())
})
