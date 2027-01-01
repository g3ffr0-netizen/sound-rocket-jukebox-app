const CACHE_NAME = "song-lab-v44";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/icon.svg",
  "./assets/samples/kick.wav",
  "./assets/samples/snare.wav",
  "./assets/samples/hihat.wav",
  "./assets/samples/bass1.wav?v=43",
  "./assets/samples/bass2.wav?v=43",
  "./assets/samples/guitar1.wav?v=43",
  "./assets/samples/guitar2.wav?v=43",
  "./assets/samples/cowbell1.wav",
  "./assets/samples/cowbell2.wav",
  "./assets/samples/whistle.wav",
  "./assets/samples/clap.wav",
  "./assets/samples/kooka.wav",
  "./assets/samples/horn.wav",
  "./assets/samples/hellyeah.wav",
  "./assets/samples/ahh.wav",
  "./assets/samples/crash.wav",
  "./assets/samples/acoustic.wav",
  "./assets/samples/siren.wav",
  "./src/styles.css",
  "./src/presets.js",
  "./src/arranger.js",
  "./src/audio-engine.js",
  "./src/looper-engine.js",
  "./src/vocal-engine.js",
  "./src/lyric-writer.js",
  "./src/app.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Network-first when online (so updates show up immediately!), automatic offline cache fallback when offline
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return resp;
      })
      .catch(() => caches.match(event.request))
  );
});
