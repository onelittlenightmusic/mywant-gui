/*
 * MyWant service worker — Web Push only.
 *
 * No offline caching: the app is always online (it reverse-proxies a live
 * backend). This worker exists so a per-want alert can reach a phone whose
 * home screen holds the /w/<id> app while it is closed. The engine signs the
 * message (handlers_push.go); here we show it and mirror the unread count onto
 * the app icon badge.
 */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'MyWant';
  const url = data.url || '/';

  event.waitUntil(
    (async () => {
      const icon = (data.character && (await characterIcon(data))) || data.icon || '/want-icons/default-192.png';
      await self.registration.showNotification(title, {
        body: data.body || '',
        icon,
        badge: '/want-icons/default-192.png',
        // One notification a slot (the engine's notice_slots.go), else a want.
        tag: data.slot || data.wantId || undefined,
        renotify: Boolean(data.slot || data.wantId),
        data: { url },
      });
      if (typeof data.badgeCount === 'number' && self.navigator.setAppBadge) {
        try {
          if (data.badgeCount > 0) await self.navigator.setAppBadge(data.badgeCount);
          else await self.navigator.clearAppBadge();
        } catch {
          /* Badging unsupported here — the notification itself still shows. */
        }
      }
    })(),
  );
});

/**
 * Whose the notification is, as its icon: the character's photo as the
 * engine keeps it, else its emoji drawn in its colour; null when neither.
 */
async function characterIcon(data) {
  let photo = '';
  let avatar = data.avatar || '';
  try {
    const res = await fetch('/api/v1/characters/' + encodeURIComponent(data.character), { credentials: 'include' });
    if (res.ok) {
      const doc = await res.json();
      const c = doc.spec || doc; // a Character document, or the form from before
      photo = c.avatarImage || '';
      avatar = avatar || c.avatar || '';
    }
  } catch {
    /* offline: the emoji the message carried */
  }
  if (typeof OffscreenCanvas === 'undefined') return photo || null;
  try {
    const size = 192;
    const canvas = new OffscreenCanvas(size, size);
    const g = canvas.getContext('2d');
    g.fillStyle = data.color || '#64748b';
    g.beginPath();
    g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    g.fill();
    if (photo) {
      const bitmap = await createImageBitmap(await (await fetch(photo)).blob());
      g.save();
      g.beginPath();
      g.arc(size / 2, size / 2, size / 2 - 8, 0, Math.PI * 2);
      g.clip();
      g.drawImage(bitmap, 8, 8, size - 16, size - 16);
      g.restore();
    } else if (avatar) {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = Math.round(size * 0.6) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      g.fillText(avatar, size / 2, size / 2 + size * 0.04);
    } else {
      return null;
    }
    const blob = await canvas.convertToBlob({ type: 'image/png' });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return 'data:image/png;base64,' + btoa(bin);
  } catch {
    return photo || null;
  }
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clients) {
        if (client.url.includes(url) && 'focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })(),
  );
});
