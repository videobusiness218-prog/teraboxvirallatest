import { json, readBody, hmacHex, safeEqual, adminCookie } from "../../_lib/util.js";
import { getDoc, write, commit } from "../../_lib/firebase.js";

const MAX = 5, WAIT = 15 * 60000; // 5 wrong tries, then a 15 minute lock for that visitor

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD) throw new Error("ADMIN_USERNAME or ADMIN_PASSWORD is missing");
  const slot = Math.floor(Date.now() / WAIT);
  const path = "adminLocks/" + (await hmacHex(env.SESSION_SECRET, `${request.headers.get("CF-Connecting-IP")}|${slot}`)).slice(0, 40);
  if (((await getDoc(env, path))?.tries || 0) >= MAX) return json({ message: "Too many wrong attempts. Try again in 15 minutes." }, 429);

  const b = await readBody(request);
  const same = async (given, real) => safeEqual(await hmacHex(env.SESSION_SECRET, String(given ?? "")), await hmacHex(env.SESSION_SECRET, real));
  const nameOk = await same(String(b.username ?? "").trim().toUpperCase(), env.ADMIN_USERNAME.trim().toUpperCase());
  const passOk = await same(b.password, env.ADMIN_PASSWORD);
  if (!nameOk || !passOk) {
    await commit(env, [write(env, path, { slot }, undefined, { tries: 1 })]);
    return json({ message: "Wrong username or password." }, 401);
  }
  return json({ ok: true }, 200, [await adminCookie(env)]);
}
