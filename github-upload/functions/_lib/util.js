export const DAY = 86400000;
export const PLANS = {
  day:   { name: "1 Day",   amount: 1000,  days: 1 },   // amount is in paise
  week:  { name: "7 Days",  amount: 6000,  days: 7 },
  month: { name: "30 Days", amount: 20000, days: 30 },
};

export const json = (body, status = 200, cookies = []) => {
  const headers = new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store" });
  cookies.forEach((c) => headers.append("Set-Cookie", c));
  return new Response(JSON.stringify(body), { status, headers });
};
export const readBody = async (request) => {
  const b = await request.json().catch(() => null);
  return b && typeof b === "object" ? b : {};
};
export const cleanEmail = (v) => {
  const e = String(v ?? "").trim().toLowerCase();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : "";
};

export async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export const trim = (v) => String(v || "").trim(); // pasted keys often carry a space
export async function razorpay(env, path, init = {}) {
  const res = await fetch("https://api.razorpay.com/v1/" + path, {
    ...init,
    headers: { Authorization: "Basic " + btoa(trim(env.RAZORPAY_KEY_ID) + ":" + trim(env.RAZORPAY_KEY_SECRET)), "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Razorpay " + res.status);
  return res.json();
}

// Signed login cookies. Scripts on the page cannot read them.
const secret = (env, extra = "") => {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) throw new Error("SESSION_SECRET is missing");
  return env.SESSION_SECRET + extra;
};
const cookie = (name, value, age, extra = "HttpOnly; SameSite=Lax") => `${name}=${value}; Path=/; Max-Age=${age}; Secure; ${extra}`;
const readCookie = (request, name) =>
  (request.headers.get("Cookie") || "").split(/;\s*/).find((c) => c.startsWith(name + "="))?.slice(name.length + 1) || "";

export async function userCookies(env, uid) {
  const body = `${uid}.${Date.now() + 30 * DAY}`;
  return [cookie("tbv_user", `${body}.${await hmacHex(secret(env), "user." + body)}`, 30 * 86400),
    cookie("tbv_in", "1", 30 * 86400, "SameSite=Lax")]; // only tells the page to ask the server
}
export const clearUserCookies = [cookie("tbv_user", "", 0), cookie("tbv_in", "", 0, "SameSite=Lax")];
export async function sessionUid(env, request) {
  const [uid, exp, sig] = readCookie(request, "tbv_user").split(".");
  if (!uid || !sig || !(Number(exp) > Date.now())) return null;
  return safeEqual(sig, await hmacHex(secret(env), `user.${uid}.${exp}`)) ? uid : null;
}

// Changing ADMIN_PASSWORD signs every admin session out.
const adminKey = (env) => secret(env, "|" + env.ADMIN_PASSWORD);
export async function adminCookie(env) {
  const exp = String(Date.now() + DAY / 2);
  return cookie("tbv_admin", `${exp}.${await hmacHex(adminKey(env), "admin." + exp)}`, 43200, "HttpOnly; SameSite=Strict");
}
export const clearAdminCookie = cookie("tbv_admin", "", 0, "HttpOnly; SameSite=Strict");
export async function isAdmin(env, request) {
  if (!env.ADMIN_PASSWORD) return false;
  const [exp, sig] = readCookie(request, "tbv_admin").split(".");
  if (!sig || !(Number(exp) > Date.now())) return false;
  return safeEqual(sig, await hmacHex(adminKey(env), "admin." + exp));
}

// Locks a new buyer's password until the payment is confirmed. The key lives only in Cloudflare.
const lockKey = async (env) => crypto.subtle.importKey("raw",
  await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret(env, "|pending"))), "AES-GCM", false, ["encrypt", "decrypt"]);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const unhex = (s) => Uint8Array.from(s.match(/../g), (h) => parseInt(h, 16));
export async function lock(env, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return hex(iv) + "." + hex(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await lockKey(env), new TextEncoder().encode(text)));
}
export async function unlock(env, value) {
  const [iv, data] = value.split(".");
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unhex(iv) }, await lockKey(env), unhex(data)));
}

// Remembers which browser started a payment, so its buyer is logged in when the money arrives, even after a reload.
// The content is encrypted and page scripts cannot read it. It lasts 2 hours and is removed once used.
export async function orderCookies(env, data) {
  return [cookie("tbv_order", await lock(env, JSON.stringify({ ...data, for: "order", until: Date.now() + DAY / 12 })), 7200),
    cookie("tbv_pay", "1", 7200, "SameSite=Lax")]; // only tells the page to ask the server
}
export const clearOrderCookies = [cookie("tbv_order", "", 0), cookie("tbv_pay", "", 0, "SameSite=Lax")];
export async function startedOrder(env, request) {
  try {
    const data = JSON.parse(await unlock(env, readCookie(request, "tbv_order")));
    return data.for === "order" && data.until > Date.now() ? data : null;
  } catch { return null; }
}

// Light per-visitor limit for login and checkout.
export async function limited(request, name, max, who) {
  const ip = who || request.headers.get("CF-Connecting-IP") || "unknown";
  const key = new Request(`https://rate.local/${name}/${encodeURIComponent(ip)}/${Math.floor(Date.now() / 600000)}`);
  const hit = await caches.default.match(key);
  const count = hit ? Number(await hit.text()) : 0;
  if (count >= max) return true;
  await caches.default.put(key, new Response(String(count + 1), { headers: { "Cache-Control": "max-age=600" } }));
  return false;
}
