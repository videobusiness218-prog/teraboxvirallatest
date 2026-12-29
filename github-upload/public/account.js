const $ = (id) => document.getElementById(id);
const say = (text) => { $("msg").textContent = text; };
const paid = new URLSearchParams(location.search).get("paid");

function show(s) {
  $("loginForm").hidden = s.loggedIn; $("signedIn").hidden = !s.loggedIn;
  if (!s.loggedIn) return;
  $("who").textContent = s.email;
  $("plan").textContent = { active: `${s.plan} Premium. Active until ${window.showDate(s.expires)}.`, expired: `Your plan ended on ${window.showDate(s.expires)}.` }[s.status] || "You have no active plan.";
  $("renew").hidden = s.premium;
  $("renew").textContent = s.status === "expired" ? "🔁 Renew Premium" : "⚡ Buy Premium";
}
(async () => {
  const s = await window.premiumReady;
  show(s);
  if (paid === "1" && s.premium) say("🎉 Payment successful. Ads are removed. Full screen and downloads are unlocked.");
})();
$("showpw").onchange = () => { $("password").type = $("showpw").checked ? "text" : "password"; };
$("loginForm").onsubmit = async (e) => {
  e.preventDefault(); say("Please wait...");
  try { const s = await window.api("login", { email: $("email").value, password: $("password").value }); location.assign(s.premium ? "/account" : "/premium"); }
  catch (err) { say(err.message); }
};
$("forgot").onclick = async () => {
  try { say((await window.api("forgot", { email: $("email").value })).message); } catch (err) { say(err.message); }
};
$("logout").onclick = async () => { await window.api("logout", {}).catch(() => {}); location.assign("/"); };
