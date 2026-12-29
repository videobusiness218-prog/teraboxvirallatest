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
  if (!document.cookie.includes("tbv_in=1")) return guest;
  try { return await window.api("me"); } catch { return guest; }
})();
const BOLT = '<span class="bolt" aria-hidden="true">⚡</span>';
let offerExpired = false;
const EVERY = 21000; // the offer comes back this long after it is closed
function offerLater() { setTimeout(() => (document.hidden ? offerLater() : window.showOffer()), EVERY); }
window.showOffer = () => {
  if (document.querySelector(".popup")) return;
  const box = document.createElement("div");
  box.className = "popup";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Premium offer");
  box.innerHTML = `<button aria-label="Close">✕</button><b>${offerExpired ? "Your Premium has expired" : "👑 Watch without ads"}</b>
    <p>No ads, full screen and downloads</p><a href="/premium">${BOLT} ${offerExpired ? "Renew" : "Buy"} Premium ₹10</a>`;
  box.querySelector("button").onclick = () => { box.remove(); offerLater(); };
  document.body.append(box);
};
window.premiumReady.then((s) => {
  const buy = document.getElementById("buyLink");
  offerExpired = s.status === "expired";
  if (s.loggedIn) document.getElementById("accountLink").textContent = "Account";
  if (s.premium) return buy.remove();
  if (offerExpired) buy.innerHTML = BOLT + "&nbsp;Renew ₹10";
  if (/^\/(premium|account)/.test(location.pathname)) return;
  offerLater(); // never shown to Premium users
});
