import { DAY, PLANS, razorpay, sessionUid, lock, unlock } from "./util.js";
import { getDoc, write, remove, commit, query, isConflict, findAccount, createAccount } from "./firebase.js";

// Dates in the admin panel follow Indian time.
export const istDay = (ms) => new Date(ms + 19800000).toISOString().slice(0, 10);

export const member = (env, uid) => getDoc(env, "users/" + uid);
export async function currentMember(env, request) {
  const uid = await sessionUid(env, request);
  const user = uid && await member(env, uid);
  return user && !user.blocked ? user : null;
}
export const statusOf = (u) => u.blocked ? "terminated" : u.expires > Date.now() ? "active" : u.expires > 0 ? "expired" : "none";
export const publicView = (u) => ({ loggedIn: true, email: u.email, status: statusOf(u), premium: statusOf(u) === "active", expires: u.expires || 0, plan: PLANS[u.plan]?.name || "" });

export async function ensureMember(env, uid, email) {
  const now = await member(env, uid);
  if (now) return now;
  try { await commit(env, [write(env, "users/" + uid, { email, plan: "", expires: 0, createdAt: Date.now(), blocked: false, totalPaid: 0, payCount: 0 }, { exists: false })]); }
  catch (e) { if (!isConflict(e)) throw e; }
  return member(env, uid);
}

async function retry(work) {
  for (let i = 0; ; i++) {
    try { return await work(); }
    catch (e) { if (!isConflict(e) || i > 4) throw e; }
  }
}

// Adds the plan, the payment and the day's revenue together. One payment can never count twice.
export const grant = (env, { uid, planKey, amount, paymentId, paidAt, source }) => retry(async () => {
  const done = await getDoc(env, "payments/" + paymentId);
  if (done) return { expires: done.expires };
  const user = await member(env, uid);
  if (!user) throw new Error("Unknown user " + uid);
  const expires = Math.max(paidAt, user.expires || 0) + PLANS[planKey].days * DAY;
  const day = istDay(paidAt);
  await commit(env, [
    write(env, "payments/" + paymentId, { uid, email: user.email, plan: planKey, amount, refunded: 0, paidAt, day, expires, source }, { exists: false }),
    write(env, "users/" + uid, { plan: planKey, expires, lastPaidAt: paidAt }, { updateTime: user.updateTime }, { totalPaid: amount, payCount: 1 }),
    write(env, "stats/" + day, { day }, undefined, { revenue: amount, sales: amount > 0 ? 1 : 0, newUsers: user.payCount ? 0 : 1 }),
  ]);
  return { expires };
});

// New buyers wait here until Razorpay confirms the payment. No account exists yet.
export async function savePending(env, orderId, email, password) {
  await commit(env, [write(env, "pending/" + orderId, { email, password: await lock(env, password), createdAt: Date.now() }, { exists: false })]);
  try { // clear checkouts that were never paid
    const old = await query(env, "pending", { where: [["createdAt", "LESS_THAN", Date.now() - 3 * DAY]], orderBy: "createdAt", limit: 50 });
    if (old.length) await commit(env, old.map((d) => remove(env, "pending/" + d.id)));
  } catch (e) { console.error("cleanup", e.message); }
}
async function accountForPaidOrder(env, order) {
  const email = order.notes.email;
  let uid = await findAccount(env, email);
  if (!uid) {
    const waiting = await getDoc(env, "pending/" + order.id);
    // If the saved password is gone (very late payment), the buyer sets one with Forgot password.
    const password = waiting ? await unlock(env, waiting.password) : crypto.randomUUID() + crypto.randomUUID();
    try { uid = await createAccount(env, email, password); }
    catch (e) { if (e.code !== "EMAIL_EXISTS") throw e; uid = await findAccount(env, email); }
  }
  await ensureMember(env, uid, email);
  return uid;
}

export async function grantFromPayment(env, payment) {
  if (payment.status !== "captured" || payment.amount_refunded > 0 || !payment.order_id) return null;
  const order = await razorpay(env, "orders/" + payment.order_id);
  const { plan, email } = order.notes || {};
  if (!Object.hasOwn(PLANS, plan) || !email || payment.currency !== "INR" || order.amount !== payment.amount) return null;
  const uid = order.notes.uid || await accountForPaidOrder(env, order);
  const done = await grant(env, { uid, planKey: plan, amount: payment.amount, paymentId: payment.id, paidAt: payment.created_at * 1000, source: "razorpay" });
  if (!order.notes.uid) await commit(env, [remove(env, "pending/" + order.id)]);
  return done;
}

// Takes refunds out of revenue. A full refund also takes back the days that payment added.
export const applyRefund = (env, payment) => retry(async () => {
  const paid = await getDoc(env, "payments/" + payment.id);
  if (!paid) return;
  const change = payment.amount_refunded - paid.refunded;
  if (change <= 0) return;
  const user = await member(env, paid.uid);
  const full = payment.amount_refunded >= paid.amount;
  await commit(env, [
    write(env, "payments/" + payment.id, { refunded: payment.amount_refunded }, { updateTime: paid.updateTime }),
    write(env, "users/" + paid.uid, { expires: full ? user.expires - PLANS[paid.plan].days * DAY : user.expires }, { updateTime: user.updateTime }, { totalPaid: -change }),
    write(env, "stats/" + paid.day, { day: paid.day }, undefined, { revenue: -change }),
  ]);
});
