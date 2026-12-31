// Login state and Premium status, shared by every page.
window.api = async (path, body) => {
  const res = await fetch("/api/" + path, body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || "Something went wrong. Please try again."), data, { http: res.status });
  return data;
};
window.showDate = (ms) => new Date(ms).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
window.premiumReady = (async () => {
  const guest = { loggedIn: false, premium: false, status: "none" };
  if (document.cookie.includes("tbv_pay=1")) { // came back from paying: finish it and log in
    try { const s = await window.api("resume", {}); if (s.loggedIn) return s; guest.waiting = s.waiting; } catch {}
  }
  if (!document.cookie.includes("tbv_in=1")) return guest;
  try { return { ...await window.api("me"), waiting: guest.waiting }; } catch { return guest; }
})();
const BOLT = '<span class="bolt" aria-hidden="true">⚡</span>';
let offerExpired = false;
const EVERY = 21000; // the offer comes back this long after it is closed
// Waits while the visitor is pasting a link or the video is loading.
const pasting = () => document.hidden || document.activeElement?.id === "link" || document.getElementById("play")?.disabled;
function offerLater(wait = EVERY) { setTimeout(() => (pasting() ? offerLater(3000) : window.showOffer()), wait); }
window.showOffer = () => {
  if (document.querySelector(".popup")) return;
  const box = document.createElement("div");
  box.className = "popup";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Premium offer");
  box.innerHTML = `<button aria-label="Close">✕</button><svg class="crown" viewBox="0 0 64 44" aria-hidden="true"><path fill="#facc15" d="M6 32 2 10l15 10L32 2l15 18 15-10-4 22zM7 36h50v6H7z"/></svg><b>${offerExpired ? "Your Premium has expired" : "Buy Premium"}</b>
    <ul><li>No ads</li><li>Full screen</li><li>Downloads</li></ul><p><strong>₹10</strong> only</p><a href="/premium">${BOLT} ${offerExpired ? "Renew" : "Buy"} now</a>`;
  const close = () => { box.remove(); removeEventListener("keydown", esc); offerLater(); };
  const esc = (e) => { if (e.key === "Escape") close(); };
  box.querySelector("button").onclick = close;
  addEventListener("keydown", esc);
  document.body.append(box);
};
window.premiumReady.then((s) => {
  const buy = document.getElementById("buyLink");
  offerExpired = s.status === "expired";
  if (s.loggedIn) document.getElementById("accountLink").textContent = "Account";
  if (s.premium) return buy.remove();
  if (offerExpired) buy.innerHTML = BOLT + "&nbsp;Renew ₹10";
  if (/^\/(premium|account)/.test(location.pathname)) return;
  if (s.waiting) { // paid a moment ago and the bank is slow: keep asking, then show the account
    let tries = 0;
    const ask = async () => {
      const r = await window.api("resume", {}).catch(() => ({}));
      if (r.premium) location.assign("/account?paid=1"); else if (++tries < 30) setTimeout(ask, 6000);
    };
    setTimeout(ask, 4000);
  }
  offerLater(); // never shown to Premium users
});
