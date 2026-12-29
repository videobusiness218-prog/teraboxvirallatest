import { json, readBody, razorpay, hmacHex, safeEqual, trim } from "../_lib/util.js";
import { grantFromPayment } from "../_lib/members.js";

export async function onRequestPost({ request, env }) {
  const b = await readBody(request);
  const expected = await hmacHex(trim(env.RAZORPAY_KEY_SECRET), `${b.razorpay_order_id}|${b.razorpay_payment_id}`);
  if (!safeEqual(expected, b.razorpay_signature)) return json({ message: "Invalid signature" }, 403);
  const done = await grantFromPayment(env, await razorpay(env, "payments/" + encodeURIComponent(b.razorpay_payment_id)));
  return done ? json(done) : json({ message: "Payment is processing." }, 409);
}
