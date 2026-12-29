const $ = (id) => document.getElementById(id);
const say = (text) => { $("msg").textContent = text; };
let plan, member;

// Checks every few seconds, and at once when the buyer returns from a UPI app. The server logs them in.
let stopWaiting = () => {};
function waitForMoney(done, gaveUp = () => {}) {
  stopWaiting();
  let tries = 0, busy = false, timer = 0, over = false;
  const back = () => { if (!document.hidden) check(); };
  const stop = stopWaiting = () => { over = true; clearTimeout(timer); removeEventListener("pageshow", back); document.removeEventListener("visibilitychange", back); };
  async function check() {
    if (busy || over) return;
    busy = true; clearTimeout(timer);
    let s = {};
    try { s = await window.api("resume", {}); } catch {}
    busy = false;
    if (over) return;
    if (s.loggedIn) { stop(); return done(s); }
    if (s.paid) { stop(); return location.assign("/account"); } // paid, but the account has another password
    if (++tries > 90) { stop(); return gaveUp(); }
    timer = setTimeout(check, tries < 12 ? 5000 : 9000);
  }
  addEventListener("pageshow", back); document.addEventListener("visibilitychange", back);
  timer = setTimeout(check, 5000);
  return check;
}

// The buyer can see the password they are creating.
const showPasswords = (on) => { for (const id of ["password", "confirm"]) $(id).type = on ? "text" : "password"; };
$("showpw").onchange = () => showPasswords($("showpw").checked);
showPasswords($("showpw").checked);
const why = { download: "Downloading needs Premium. Choose a plan.", fullscreen: "Full screen needs Premium. Choose a plan." }[new URLSearchParams(location.search).get("from")];
if (why) $("status").textContent = why;

function showLogin({ email, password }) {
  $("title").textContent = "Payment successful"; $("status").textContent = ""; say("");
  $("doneEmail").textContent = email; $("donePassword").textContent = password;
  $("copyLogin").onclick = async () => {
    try { await navigator.clipboard.writeText(`TeraBoxViral login\nEmail: ${email}\nPassword: ${password}`); $("copyLogin").textContent = "Copied"; }
    catch { say("Press and hold the password to copy it."); }
  };
  document.getElementById("buyLink")?.remove(); document.getElementById("accountLink").textContent = "Account";
  $("done").hidden = false; $("done").scrollIntoView({ block: "center" });
}

window.premiumReady.then((s) => {
  member = s.loggedIn ? s : null;
  if (s.paid) return location.replace("/account?paid=1"); // paid before the page was reloaded
  if (s.waiting) { $("status").textContent = "Checking your payment..."; waitForMoney(() => location.replace("/account?paid=1")); }
  if (s.premium) return isActive(s);
  if (s.status === "expired") {
    $("title").textContent = "Renew Premium";
    $("status").textContent = `Your plan ended on ${window.showDate(s.expires)}. Choose a plan to renew.`;
  }
});
function isActive(s) {
  $("title").textContent = "Premium is active";
  $("status").textContent = `Your plan is active until ${window.showDate(s.expires)}. You can renew when it ends.`;
  $("plans").hidden = true; $("payForm").hidden = true; $("haveAccount").hidden = true;
}

document.querySelectorAll("[data-plan]").forEach((button) => {
  button.onclick = async () => {
    await window.premiumReady;
    plan = button.dataset.plan;
    const price = button.querySelector("b").textContent;
    $("chosen").textContent = `${button.dataset.name} Premium, ${price}`;
    $("pay").textContent = `Pay ${price}`;
    $("fields").hidden = !!member; $("fields").disabled = !!member;
    $("as").hidden = !member;
    if (member) $("as").textContent = "Paying as " + member.email;
    $("plans").hidden = true; $("haveAccount").hidden = true; $("payForm").hidden = false;
    $("status").textContent = member ? "Check your plan, then pay." : "Enter your email and password. You will use them to log in.";
    say("");
    if (!member) $("email").focus();
  };
});
const chosenPlan = new URLSearchParams(location.search).get("plan"); // picked in the pop-up
window.premiumReady.then((m) => { if (!m.premium && /^(day|week|month)$/.test(chosenPlan)) document.querySelector(`[data-plan=${chosenPlan}]`).click(); });
$("change").onclick = () => { $("plans").hidden = false; $("payForm").hidden = true; $("haveAccount").hidden = !!member; $("status").textContent = "Pay once. No auto-renewal."; say(""); };

$("payForm").onsubmit = async (e) => {
  e.preventDefault();
  if (!member && $("password").value !== $("confirm").value) return say("The two passwords do not match.");
  $("pay").disabled = true; say("Opening payment...");
  const login = member ? null : { email: $("email").value, password: $("password").value };
  try {
    if (!window.Razorpay) throw new Error("The payment page did not load. Turn off your ad blocker and reload.");
    const order = await window.api("create-order", { plan, ...login });
    if (order.active) { say(""); return isActive(order); }
    say("");
    let paymentId = "", finished = false;
    const box = new window.Razorpay({
      key: order.key, order_id: order.orderId, amount: order.amount, currency: "INR",
      name: "TeraBoxViral", description: "Premium " + order.name, prefill: { email: order.email, ...(order.contact && { contact: order.contact }) }, theme: { color: "#facc15" },
      modal: { ondismiss: () => { if (!paymentId && !finished) say("Payment was not completed. Press Pay to try again."); } },
      handler: (r) => {
        say("Confirming your payment...");
        $("payForm").hidden = true;
        paymentId = r.razorpay_payment_id;
        window.api("verify-payment", r).catch(() => {}).finally(check);
      },
    });
    // Asks the server until the money is confirmed. It also works when the UPI app never reports back to this page.
    const check = waitForMoney(() => {
      finished = true;
      try { box.close(); } catch {}
      $("payForm").hidden = true;
      if (login) showLogin(login); else location.assign("/account?paid=1");
    }, () => { if (paymentId) say(`Your bank has not confirmed yet. Do not pay again. Open this page again in a few minutes and you will be logged in. Payment ID: ${paymentId}`); });
    box.on("payment.failed", (r) => say(r.error?.description || "Payment failed. Please try again."));
    box.open();
  } catch (err) { say(err.message); }
  finally { $("pay").disabled = false; }
};
$("forgot").onclick = async () => {
  try { say((await window.api("forgot", { email: $("email").value })).message); } catch (err) { say(err.message); }
};
