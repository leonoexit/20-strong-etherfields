// HTML: network-first (luôn lấy bản mới khi có mạng, offline thì dùng cache).
// Các file khác: cache trước, cập nhật ngầm. Bump version khi đổi danh sách FILES.
const C = 'ef-tracker-v6';
const FILES = ['./', './index.html', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(C)
      // Từng file riêng: một file lỗi không làm hỏng cả lần cài.
      .then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const cacheable = res => res && (res.ok || res.type === 'opaque');
const put = (req, res) => caches.open(C).then(c => c.put(req, res));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => { if (cacheable(res)) put('./index.html', res.clone()); return res; })
        .catch(() => caches.match('./index.html').then(hit => hit || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req)
        .then(res => { if (cacheable(res)) put(req, res.clone()); return res; })
        .catch(() => hit || Response.error());
      return hit || net;
    })
  );
});
