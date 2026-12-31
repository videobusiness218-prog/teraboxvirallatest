// Ads load only for visitors without Premium. The AdSense ID comes from build.py.
window.premiumReady.then((s) => {
  if (s.premium) { // also stop notification ads that were allowed before buying
    navigator.serviceWorker?.getRegistrations().then((all) => all.forEach((r) => r.unregister())).catch(() => {});
    return;
  }
  document.querySelectorAll("[data-ad]").forEach((slot) => {
    slot.innerHTML = '<a class="house" href="/premium">No ads, full screen and downloads with Premium, from ₹10</a>';
  });
  // Monetag. Never on pages where people type a password or pay.
  const monetag = () => {
    const pop = document.createElement("script");
    pop.dataset.zone = "12597389";
    pop.src = "https://al5sm.com/tag.min.js";
    const push = document.createElement("script");
    push.async = true;
    push.dataset.cfasync = "false";
    push.src = "https://5gvci.com/act/files/tag.min.js?z=12597391";
    document.body.append(pop, push);
  };
  // On player pages it starts once a video is found. Before that, its first ad tab stopped people from pasting.
  if (document.getElementById("playForm")) document.addEventListener("videoready", monetag, { once: true });
  else if (!/^\/(premium|account|admin)/.test(location.pathname)) monetag();
  const client = document.querySelector('meta[name="google-adsense-account"]')?.content;
  if (!client) return;
  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + client;
  document.head.append(script);
});
