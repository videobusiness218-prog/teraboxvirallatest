import { json, readBody, cleanEmail, PLANS } from "../../_lib/util.js";
import { findAccount, createAccount, updateAccount, write, commit } from "../../_lib/firebase.js";
import { ensureMember, grant } from "../../_lib/members.js";

export async function onRequestPost({ request, env }) {
  const b = await readBody(request);
  const email = cleanEmail(b.email);
  if (!email) return json({ message: "Enter a valid email." }, 400);
  let uid = await findAccount(env, email);

  if (b.action === "terminate") {
    if (!uid) return json({ message: "No user has this email." }, 404);
    await ensureMember(env, uid, email);
    await commit(env, [write(env, "users/" + uid, { blocked: true, expires: Date.now() }, { exists: true })]);
    await updateAccount(env, uid, { disableUser: true });
    return json({ message: `${email} is terminated.` });
  }

  if (b.action !== "add") return json({ message: "Unknown action" }, 400);
  const password = String(b.password ?? ""), rupees = Number(b.amount || 0);
  if (!Object.hasOwn(PLANS, b.plan)) return json({ message: "Choose a plan." }, 400);
  if (!Number.isFinite(rupees) || rupees < 0 || rupees > 100000) return json({ message: "Enter a valid amount." }, 400);
  if ((password || !uid) && (password.length < 8 || password.length > 128)) return json({ message: "Use a password with 8 or more characters." }, 400);
  if (uid) await updateAccount(env, uid, { disableUser: false, ...(password && { password }) });
  else uid = await createAccount(env, email, password);
  await ensureMember(env, uid, email);
  await commit(env, [write(env, "users/" + uid, { blocked: false }, { exists: true })]);
  const { expires } = await grant(env, { uid, planKey: b.plan, amount: Math.round(rupees * 100), paymentId: "admin_" + crypto.randomUUID(), paidAt: Date.now(), source: "admin" });
  return json({ message: `${email} has ${PLANS[b.plan].name}.`, expires });
}
