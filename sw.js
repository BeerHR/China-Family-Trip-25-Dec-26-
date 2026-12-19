/* Service worker: ให้คู่มือใช้งานได้แบบออฟไลน์ (เช่น ตอนอยู่จีนที่เข้าเว็บต่างประเทศช้า/ถูกบล็อก) */
const VERSION = "v1.0.1";
const SHELL_CACHE = "cqtrip-shell-" + VERSION;
const IMG_CACHE = "cqtrip-img-" + VERSION;
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./images/bipenggou.webp",
  "./images/cableway.webp",
  "./images/dongjiao.webp",
  "./images/fairy.webp",
  "./images/hongyadong.webp",
  "./images/hotpot.webp",
  "./images/jiaozi.webp",
  "./images/jiuzhaigou.webp",
  "./images/liziba.webp",
  "./images/nanqiao.webp",
  "./images/panda.webp",
  "./images/raffles.webp",
  "./images/siguniang.webp",
  "./images/taikooli.webp",
  "./images/wulong.webp",
  "./images/xiling.webp"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => ![SHELL_CACHE, IMG_CACHE].includes(k)).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // หน้าเว็บ: ดึงของใหม่ก่อน ถ้าออฟไลน์ค่อยใช้ที่บันทึกไว้
  if (req.mode === "navigate" || url.pathname.endsWith("/index.html")) {
    event.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(SHELL_CACHE).then(c => { c.put("./index.html", copy); c.put("./", copy.clone()); });
        return res;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  // ไฟล์ในเว็บ (same-origin): ใช้แคชก่อน
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(SHELL_CACHE).then(c => c.put(req, copy));
        return res;
      }))
    );
    return;
  }

  // รูปจาก Wikimedia: แคชแบบจำกัดจำนวน
  if (req.destination === "image") {
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res && (res.ok || res.type === "opaque")) {
          const copy = res.clone();
          caches.open(IMG_CACHE).then(c => c.put(req, copy).then(() => trimCache(IMG_CACHE, 120)));
        }
        return res;
      }).catch(() => hit))
    );
  }
});

async function trimCache(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  if (keys.length > max) {
    for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
  }
}
