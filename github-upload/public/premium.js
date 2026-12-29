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
window.showOffer = (kind) => {
  document.querySelector(".popup")?.remove();
  const text = kind === "download" ? ["⬇️ Download with Premium", "Save videos and watch without ads. From ₹10 for 1 day."]
    : offerExpired ? ["⏰ Your Premium has expired", "Renew to remove ads and download videos."]
    : ["👑 Watch without ads", "Remove ads and download videos. From ₹10 for 1 day."];
  const box = document.createElement("div");
  box.className = "popup" + (kind === "download" ? " center" : "");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", text[0]);
  box.innerHTML = `<button aria-label="Close">✕</button><b>${text[0]}</b><p>${text[1]}</p><a href="/premium">${BOLT} ${offerExpired ? "Renew" : "Buy"} Premium ₹10</a>`;
  box.querySelector("button").onclick = () => box.remove();
  document.body.append(box);
  if (kind === "download") box.querySelector("a").focus();
};
window.premiumReady.then((s) => {
  const buy = document.getElementById("buyLink");
  offerExpired = s.status === "expired";
  if (s.loggedIn) document.getElementById("accountLink").textContent = "Account";
  if (s.premium) return buy.remove();
  if (offerExpired) buy.innerHTML = BOLT + "&nbsp;Renew ₹10";
  if (/^\/(premium|account)/.test(location.pathname)) return;
  setTimeout(() => { if (!document.querySelector(".popup")) window.showOffer(); }, 21000); // never shown to Premium users
});
