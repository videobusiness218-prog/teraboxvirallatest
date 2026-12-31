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
  const expires = Math.max(Date.now(), user.expires || 0) + PLANS[planKey].days * DAY;
  const day = istDay(paidAt);
  await commit(env, [
    write(env, "payments/" + paymentId, { uid, email: user.email, plan: planKey, amount, refunded: 0, paidAt, day, expires, source }, { exists: false }),
    write(env, "users/" + uid, { plan: planKey, expires, lastPaidAt: paidAt }, { updateTime: user.updateTime }, { totalPaid: amount, payCount: 1 }),
    write(env, "stats/" + day, { day }, undefined, { revenue: amount, sales: amount > 0 ? 1 : 0, newUsers: user.payCount ? 0 : 1 }),
  ]);
  return { expires, fresh: true };
});

// Every order is noted here until Razorpay confirms it, so a payment can be found again later.
// A new buyer also has their locked password here, because no account exists yet.
export async function savePending(env, orderId, email, password) {
  await commit(env, [write(env, "pending/" + orderId, { email, ...(password && { password: await lock(env, password) }), createdAt: Date.now() }, { exists: false })]);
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
    const password = waiting?.password ? await unlock(env, waiting.password) : crypto.randomUUID() + crypto.randomUUID();
    try { uid = await createAccount(env, email, password); }
    catch (e) { if (e.code !== "EMAIL_EXISTS") throw e; uid = await findAccount(env, email); }
  }
  await ensureMember(env, uid, email);
  return uid;
}

export async function grantFromPayment(env, payment) {
  if (!["captured", "authorized"].includes(payment.status) || payment.amount_refunded > 0 || !payment.order_id) return null;
  const order = await razorpay(env, "orders/" + payment.order_id);
  const { plan, email } = order.notes || {};
  if (!Object.hasOwn(PLANS, plan) || !email || payment.currency !== "INR" || !(payment.amount >= order.amount)) return null; // more than the price = Razorpay's fee paid by the buyer
  if (payment.status === "authorized") { // the bank said yes but Razorpay has not collected the money yet, so collect it
    if (order.status === "paid") return null;
    try { payment = await razorpay(env, `payments/${payment.id}/capture`, { method: "POST", body: JSON.stringify({ amount: payment.amount, currency: "INR" }) }); }
    catch { payment = await razorpay(env, "payments/" + payment.id); } // it was collected at the same moment
    if (payment.status !== "captured") return null;
  }
  const uid = order.notes.uid || await accountForPaidOrder(env, order);
  const done = await grant(env, { uid, planKey: plan, amount: order.amount, paymentId: payment.id, paidAt: payment.created_at * 1000, source: "razorpay" });
  await commit(env, [remove(env, "pending/" + order.id)]);
  return done;
}

// Finds the successful payment of an order. Says "waiting" while the bank is still deciding.
export async function settleOrder(env, orderId, collect = true) {
  const { items = [] } = await razorpay(env, `orders/${encodeURIComponent(orderId)}/payments`);
  const paid = items.find((p) => p.status === "captured" && !p.amount_refunded) || (collect && items.find((p) => p.status === "authorized"));
  const done = paid && await grantFromPayment(env, paid);
  return { done: !!done, fresh: !!done?.fresh, waiting: !done && items.some((p) => p.status === "created" || p.status === "authorized") };
}

// Looks for payments by this email that never switched Premium on. deep = also ask Razorpay for the last 7 days.
export async function restore(env, email, uid, deep) {
  const noted = (await query(env, "pending", { where: [["email", "GREATER_THAN_OR_EQUAL", email], ["email", "LESS_THAN", email + "\u0001"]], orderBy: "email", limit: 20 }))
    .filter((d) => d.email === email).sort((a, b) => b.createdAt - a.createdAt).slice(0, 5).map((d) => d.id);
  const orders = new Set(noted);
  if (deep) for (let skip = 0; skip < 500; skip += 100) {
    const { items = [] } = await razorpay(env, `orders?count=100&skip=${skip}&from=${Math.floor(Date.now() / 1000) - 7 * 86400}`);
    for (const o of items) if (o.status !== "created" && (o.notes?.email === email || (uid && o.notes?.uid === uid))) orders.add(o.id);
    if (items.length < 100) break;
  }
  let done = false, waiting = false;
  for (const id of [...orders].slice(0, 10)) {
    const r = await settleOrder(env, id, !done); // never collects a second payment
    done ||= r.fresh; waiting ||= r.waiting;
  }
  return { done, waiting: waiting && !done };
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
