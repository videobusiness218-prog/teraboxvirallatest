import { json, readBody, cleanEmail, limited } from "../_lib/util.js";
import { sendReset } from "../_lib/firebase.js";

export async function onRequestPost({ request, env }) {
  const email = cleanEmail((await readBody(request)).email);
  if (!email) return json({ message: "Enter your email first." }, 400);
  if (await limited(request, "forgot", 5)) return json({ message: "Too many attempts. Try again in 10 minutes." }, 429);
  try { await sendReset(env, email); } catch (e) { if (e.code !== "EMAIL_NOT_FOUND") throw e; }
  return json({ message: "If this email has an account, a password reset link has been sent. Check spam too." });
}
