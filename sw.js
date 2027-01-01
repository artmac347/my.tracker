// I-bump ang number na ito (v4, v5, ...) tuwing may binago ka sa files
const CACHE_NAME = "locked-in-v49";

const FILES_TO_CACHE = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./counter.js",
    "./whatsnew.js",
    "./look.js",
    "./dash.js",
    "./food.js",
    "./icons.js",
    "./candle.js",
    "./desktop.css",
    "./desktop.js",
    "./lang.js",
    "./privacy.js",
    "./theme.js",
    "./splash.js",
    "./manifest.json",
    "./icon.svg"
];

self.addEventListener("install", event => {

    event.waitUntil(
        caches.open(CACHE_NAME)
            // Isa-isa, para hindi masira lahat kapag may isang file na kulang
            .then(cache => Promise.allSettled(FILES_TO_CACHE.map(file => cache.add(file))))
    );

    self.skipWaiting();

});

self.addEventListener("activate", event => {

    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    // Sariling cache lang ang burahin: shared ang storage ng
                    // lahat ng app sa artmac347.github.io
                    .filter(key => key.startsWith("locked-in-") && key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        )
    );

    self.clients.claim();

});

// NETWORK-FIRST: laging kukunin muna ang pinakabagong file.
// Kung offline, saka lang gagamitin ang cache.
self.addEventListener("fetch", event => {

    if (event.request.method !== "GET") return;

    event.respondWith(
        fetch(event.request)
            .then(response => {

                if (
                    response &&
                    response.status === 200 &&
                    new URL(event.request.url).origin === self.location.origin
                ) {
                    const copy = response.clone();

                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, copy);
                    });
                }

                return response;

            })
            .catch(async () => {

                const cache = await caches.open(CACHE_NAME);
                const cached = await cache.match(event.request, { ignoreSearch: true });

                if (cached) return cached;

                if (event.request.mode === "navigate") {
                    const page = await cache.match("./index.html");
                    if (page) return page;
                    return new Response("Offline. Open the app once with internet, then try again.",
                        { headers: { "Content-Type": "text/plain" } });
                }

                return Response.error();

            })
    );

});