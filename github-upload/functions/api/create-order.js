import { json, readBody, cleanEmail, userCookies, limited, razorpay, trim, orderCookies, PLANS } from "../_lib/util.js";
import { checkPassword, findAccount } from "../_lib/firebase.js";
import { currentMember, ensureMember, savePending, publicView, statusOf, member, restore } from "../_lib/members.js";

// The site owner's own number, so buyers are not asked for theirs. Left out if it is not an Indian mobile.
function ownerPhone(env) {
  const digits = String(env.RAZORPAY_CONTACT || "").replace(/\D/g, "").slice(-10);
  return /^[6-9]\d{9}$/.test(digits) ? "+91" + digits : undefined;
}

// Opening /api/create-order in a browser shows if the phone setting works. It never shows the number.
export const onRequestGet = ({ env }) => json({ phone: ownerPhone(env) ? "ready" : env.RAZORPAY_CONTACT ? "not a valid Indian mobile number" : "missing" });

// A new buyer gets no account here. It is made only after Razorpay confirms the payment.
export async function onRequestPost({ request, env }) {
  const b = await readBody(request);
  if (!Object.hasOwn(PLANS, b.plan)) return json({ message: "Choose a plan first." }, 400);
  if (await limited(request, "order", 15)) return json({ message: "Too many attempts. Try again in 10 minutes." }, 429);

  let user, fresh, cookies = [];
  if (b.email === undefined) {
    user = await currentMember(env, request);
    if (!user) return json({ message: "Enter your email and password." }, 401);
  } else {
    const email = cleanEmail(b.email), password = String(b.password ?? "");
    if (!email) return json({ message: "Enter a valid email." }, 400);
    if (password.length < 8 || password.length > 128) return json({ message: "Use a password with 8 or more characters." }, 400);
    let uid;
    try { uid = await checkPassword(env, email, password); }
    catch (e) {
      if (e.code === "USER_DISABLED") return json({ message: "This account has been closed. Contact support." }, 403);
      throw e;
    }
    if (uid) {
      user = await ensureMember(env, uid, email);
      if (user.blocked) return json({ message: "This account has been closed. Contact support." }, 403);
      cookies = await userCookies(env, uid);
    } else if (await findAccount(env, email)) {
      return json({ message: "This email already has an account, and the password is different. Use the old password or press Forgot password.", exists: true }, 409);
    } else fresh = { email, password };
  }
  if (user && statusOf(user) !== "active") { // an earlier payment may have gone through: use it instead of charging again
    try { if ((await restore(env, user.email, user.id)).done) user = await member(env, user.id); } catch (e) { console.error("restore", e.message); }
  }
  if (user && statusOf(user) === "active") return json({ active: true, ...publicView(user) }, 200, cookies);

  const plan = PLANS[b.plan], email = user?.email || fresh.email;
  const order = await razorpay(env, "orders", {
    method: "POST",
    body: JSON.stringify({ amount: plan.amount, currency: "INR", receipt: "tbv_" + Date.now(), notes: { plan: b.plan, email, ...(user && { uid: user.id }) } }),
  });
  const contact = ownerPhone(env);
  cookies = [...cookies, ...await orderCookies(env, { order: order.id, ...(fresh || { uid: user.id }) })];
  await savePending(env, order.id, email, fresh?.password);
  return json({ key: trim(env.RAZORPAY_KEY_ID), orderId: order.id, amount: order.amount, name: plan.name, email, contact }, 200, cookies);
}
