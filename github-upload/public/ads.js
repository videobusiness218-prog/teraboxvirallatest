// Ads load only for visitors without Premium. The AdSense ID comes from build.py.
window.premiumReady.then((s) => {
  if (s.premium) { // also stop notification ads that were allowed before buying
    navigator.serviceWorker?.getRegistrations().then((all) => all.forEach((r) => r.unregister())).catch(() => {});
    return;
  }
  document.querySelectorAll("[data-ad]").forEach((slot) => {
    slot.innerHTML = '<a class="house" href="/premium">Remove ads and download videos with Premium, from ₹10</a>';
  });
  const client = document.querySelector('meta[name="google-adsense-account"]')?.content;
  if (!client) return;
  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + client;
  document.head.append(script);
});
