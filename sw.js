const CACHE_NAME = "song-lab-v47";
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
  "./assets/samples/cowbell1.wav?v=45",
  "./assets/samples/cowbell2.wav?v=45",
  "./assets/samples/whistle.wav?v=45",
  "./assets/samples/clap.wav?v=45",
  "./assets/samples/kooka.wav?v=45",
  "./assets/samples/horn.wav?v=45",
  "./assets/samples/ahh.wav?v=45",
  "./assets/samples/crash.wav?v=45",
  "./assets/samples/siren.wav?v=45",
  "./assets/samples/lockdown.wav?v=45",
  "./assets/samples/powerstab.wav?v=45",
  "./src/styles.css",
  "./src/presets.js",
  "./src/arranger.js",
  "./src/audio-engine.js",
  "./src/looper-engine.js",
  "./src/vocal-engine.js",
  "./src/lyric-writer.js",
  "./src/kids-mode.js",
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
