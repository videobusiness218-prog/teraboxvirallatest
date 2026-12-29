// Keeps the ad code below from seeing page requests such as logins. Leave this line first.
self.addEventListener("fetch", (e) => e.stopImmediatePropagation());

self.options = {
    "domain": "5gvci.com",
    "zoneId": 12597305
}
self.lary = ""
importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw')
