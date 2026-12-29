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
window.premiumReady.then((s) => {
  const buy = document.getElementById("buyLink"), expired = s.status === "expired";
  if (s.loggedIn) document.getElementById("accountLink").textContent = "Account";
  if (s.premium) return buy.remove();
  if (expired) buy.textContent = "🔁 Renew ₹10";
  if (/^\/(premium|account)/.test(location.pathname)) return;
  setTimeout(() => { // reminder after 21 seconds, never shown to Premium users
    const box = document.createElement("div");
    box.className = "popup";
    box.innerHTML = expired
      ? '<button aria-label="Close">✕</button><p><b>⏰ Your Premium has expired</b><br>Renew from ₹10 to remove ads</p><a href="/premium">Renew Premium</a>'
      : '<button aria-label="Close">✕</button><p><b>👑 Watch without ads</b><br>Premium from ₹10</p><a href="/premium">Buy Premium</a>';
    box.querySelector("button").onclick = () => box.remove();
    document.body.append(box);
  }, 21000);
});
