import { json, readBody, cleanEmail, userCookies, limited } from "../_lib/util.js";
import { checkPassword } from "../_lib/firebase.js";
import { ensureMember, publicView, restore } from "../_lib/members.js";

export async function onRequestPost({ request, env }) {
  const b = await readBody(request);
  const email = cleanEmail(b.email);
  if (await limited(request, "login", 15)) return json({ message: "Too many attempts. Try again in 10 minutes." }, 429);
  let uid = null;
  try { uid = email && b.password ? await checkPassword(env, email, String(b.password)) : null; }
  catch (e) { if (e.code === "USER_DISABLED") return json({ message: "This account has been closed. Contact support." }, 403); throw e; }
  if (!uid && email && b.password) { // paid, but the account was never made: make it now, then try the password again
    try { if ((await restore(env, email)).done) uid = await checkPassword(env, email, String(b.password)); } catch (e) { console.error("restore", e.message); }
  }
  if (!uid) return json({ message: "Wrong email or password." }, 401);
  const user = await ensureMember(env, uid, email);
  if (user.blocked) return json({ message: "This account has been closed. Contact support." }, 403);
  return json(publicView(user), 200, await userCookies(env, uid));
}
