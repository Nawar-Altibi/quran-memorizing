// Takes the place of the app's old service worker, which would otherwise keep opening the old copy from the device.
// Other sites share this address, so only what وِرد stored is cleared.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const mine = (name) => name.endsWith(self.registration.scope) || name === 'recitations' || name === 'tafsir';
      await Promise.all((await caches.keys()).filter(mine).map((name) => caches.delete(name)));
      await self.registration.unregister();
      for (const client of await self.clients.matchAll({ type: 'window' })) {
        const url = new URL(client.url);
        url.search = 'moved'; // a new address, so the page really loads again instead of only following its #
        client.navigate(url.href).catch(() => {});
      }
    })(),
  );
});
