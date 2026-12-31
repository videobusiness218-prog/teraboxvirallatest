const $ = (id) => document.getElementById(id);
const say = (text) => { $("msg").textContent = text; };
const paid = new URLSearchParams(location.search).get("paid");

function show(s) {
  $("loginForm").hidden = s.loggedIn; $("signedIn").hidden = !s.loggedIn;
  if (!s.loggedIn) return;
  $("who").textContent = s.email;
  $("plan").textContent = { active: `${s.plan} Premium. Active until ${window.showDate(s.expires)}.`, expired: `Your plan ended on ${window.showDate(s.expires)}.` }[s.status] || "You have no active plan.";
  $("renew").hidden = $("check").hidden = s.premium;
  $("renew").textContent = s.status === "expired" ? "🔁 Renew Premium" : "⚡ Buy Premium";
}
const thanks = "🎉 Payment successful. Ads are removed. Full screen and downloads are unlocked.";
// No Premium yet: look for a payment that was made but not switched on, and keep looking while the bank is slow.
async function findPayment(s, asked) {
  $("check").disabled = true;
  if (asked || paid === "1" || s.waiting) say("Checking your payment...");
  let r = {}, problem = "";
  for (let i = 0; i < 40; i++) {
    problem = "";
    try { r = await window.api(s.loggedIn ? "find-payment" : "resume", {}); } catch (err) { problem = err.message; }
    if (r.premium) { show(r); document.getElementById("buyLink")?.remove(); say(thanks); return; }
    if (!r.waiting && !(paid === "1" && i < 6)) break;
    say("Your bank is still confirming the payment. Do not pay again. This page updates by itself.");
    await new Promise((ok) => setTimeout(ok, 6000));
  }
  $("check").disabled = false;
  if (problem) return say(problem);
  say(asked || paid === "1" ? "No completed payment was found for this email. If money left your bank, wait a few minutes and press the button again. Check that you paid with this same email, or email us your Razorpay Payment ID." : "");
}
$("check").onclick = async () => findPayment(await window.premiumReady, true);
(async () => {
  const s = await window.premiumReady;
  show(s);
  if (!s.premium && (s.loggedIn || s.waiting)) return findPayment(s);
  if (paid === "1" && s.premium) say(thanks);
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
