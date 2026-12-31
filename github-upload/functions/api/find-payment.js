import { json, limited } from "../_lib/util.js";
import { currentMember, member, publicView, restore, statusOf } from "../_lib/members.js";

// "I paid but have no Premium": finds this account's own payments and switches Premium on.
export async function onRequestPost({ request, env }) {
  const user = await currentMember(env, request);
  if (!user) return json({ message: "Log in first." }, 401);
  if (statusOf(user) === "active") return json({ ...publicView(user), done: true });
  if (await limited(request, "restore", 40, user.id)) return json({ message: "Too many checks. Try again in 10 minutes." }, 429);
  const r = await restore(env, user.email, user.id, !(await limited(request, "restore-deep", 5, user.id)));
  return json({ ...publicView(await member(env, user.id)), ...r });
}
