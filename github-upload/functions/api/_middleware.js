import { json } from "../_lib/util.js";

// Only our own pages may send requests (Razorpay's webhook is checked by its signature instead).
export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (request.method !== "GET" && url.pathname !== "/api/razorpay-webhook" && request.headers.get("Origin") !== url.origin)
    return json({ message: "Not allowed" }, 403);
  try { return await next(); }
  catch (e) {
    console.error(url.pathname, e.message);
    return json({ message: e.code === "TOO_MANY_ATTEMPTS_TRY_LATER" ? "Too many attempts. Try again later." : "Something went wrong. Please try again." }, 500);
  }
}
