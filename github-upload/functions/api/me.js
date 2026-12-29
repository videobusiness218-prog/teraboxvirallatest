import { json, clearUserCookies } from "../_lib/util.js";
import { currentMember, publicView } from "../_lib/members.js";

export async function onRequestGet({ request, env }) {
  const user = await currentMember(env, request);
  return user ? json(publicView(user)) : json({ loggedIn: false, premium: false, status: "none" }, 200, clearUserCookies);
}
