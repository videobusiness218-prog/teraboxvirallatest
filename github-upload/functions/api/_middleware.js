import { json } from "../_lib/util.js";

// A short code that says which setting to check, without showing any private detail.
function setupCode(m) {
  if (/^Razorpay 401/.test(m)) return "PAY-KEY";
  if (/^Razorpay (\d+)/.test(m)) return "PAY-" + RegExp.$1;
  if (/OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND/.test(m)) return "LOGIN-OFF";
  if (/API key/i.test(m)) return "LOGIN-KEY";
  if (/^Firebase (403|404)/.test(m)) return "DB-OFF";
  if (/^Firebase key|JSON|base64|atob|private_key|correctly encoded/i.test(m)) return "DB-KEY";
  if (/SESSION_SECRET|ADMIN_/.test(m)) return "SECRET-MISSING";
  return "OTHER";
}

// Only our own pages may send requests (Razorpay's webhook is checked by its signature instead).
export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (request.method !== "GET" && url.pathname !== "/api/razorpay-webhook" && request.headers.get("Origin") !== url.origin)
    return json({ message: "Not allowed" }, 403);
  try { return await next(); }
  catch (e) {
    console.error(url.pathname, e.message);
    return json({ message: e.code === "TOO_MANY_ATTEMPTS_TRY_LATER" ? "Too many attempts. Try again later." : `Something went wrong. Please try again. (Code: ${setupCode(String(e.message))})` }, 500);
  }
}
