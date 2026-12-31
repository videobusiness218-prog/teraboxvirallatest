import { razorpay, hmacHex, safeEqual, trim } from "../_lib/util.js";
import { grantFromPayment, applyRefund } from "../_lib/members.js";

// Backup for buyers who close the page early, and keeps refunds in step.
// Any error returns 500, so Razorpay sends the event again later.
export async function onRequestPost({ request, env }) {
  const raw = await request.text();
  if (!env.RAZORPAY_WEBHOOK_SECRET || !safeEqual(await hmacHex(trim(env.RAZORPAY_WEBHOOK_SECRET), raw), request.headers.get("X-Razorpay-Signature")))
    return new Response("Unauthorized", { status: 403 });
  const event = JSON.parse(raw);
  const id = event.payload?.refund?.entity?.payment_id || event.payload?.payment?.entity?.id;
  if (id && ["payment.captured", "payment.authorized", "order.paid"].includes(event.event)) await grantFromPayment(env, await razorpay(env, "payments/" + encodeURIComponent(id)));
  if (id && event.event === "refund.processed") await applyRefund(env, await razorpay(env, "payments/" + encodeURIComponent(id)));
  return new Response("OK");
}
