const $ = (id) => document.getElementById(id);
const say = (text) => { $("msg").textContent = text; };
let plan, member;

window.premiumReady.then((s) => {
  member = s.loggedIn ? s : null;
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
$("change").onclick = () => { $("plans").hidden = false; $("payForm").hidden = true; $("haveAccount").hidden = !!member; $("status").textContent = "Choose a plan."; say(""); };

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
    const box = new window.Razorpay({
      key: order.key, order_id: order.orderId, amount: order.amount, currency: "INR",
      name: "TeraBoxViral", description: "Premium " + order.name, prefill: { email: order.email }, readonly: { email: true }, theme: { color: "#facc15" },
      ...(order.hidePhone && { hidden: { contact: true } }),
      config: { display: { // UPI first, other methods below it
        blocks: { upi: { name: "Pay with UPI", instruments: [{ method: "upi" }] } },
        sequence: ["block.upi"], preferences: { show_default_blocks: true },
      } },
      modal: { ondismiss: () => say("Payment was not completed. Press Pay to try again.") },
      handler: async (r) => {
        say("Confirming your payment...");
        $("payForm").hidden = true;
        for (let i = 0; i < 10; i++) { // the account is made once Razorpay confirms the money
          try {
            await window.api("verify-payment", r);
            if (login) await window.api("login", login);
            return location.assign("/account?paid=1");
          } catch { await new Promise((ok) => setTimeout(ok, 4000)); }
        }
        say(`Your bank has not confirmed yet. Do not pay again. Wait a few minutes, then log in with your email and password. Payment ID: ${r.razorpay_payment_id}`);
      },
    });
    box.on("payment.failed", (r) => say(r.error?.description || "Payment failed. Please try again."));
    box.open();
  } catch (err) { say(err.message); }
  finally { $("pay").disabled = false; }
};
$("forgot").onclick = async () => {
  try { say((await window.api("forgot", { email: $("email").value })).message); } catch (err) { say(err.message); }
};
