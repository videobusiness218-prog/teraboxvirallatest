import { json, limited, razorpay, startedOrder, userCookies, clearOrderCookies } from "../_lib/util.js";
import { checkPassword } from "../_lib/firebase.js";
import { grantFromPayment, member, publicView } from "../_lib/members.js";

// Finishes a payment that this browser started: switches Premium on and logs the buyer in.
// Used after paying, and when the page was reloaded while the buyer was in a UPI app.
export async function onRequestPost({ request, env }) {
  const mine = await startedOrder(env, request);
  if (!mine) return json({ loggedIn: false }, 200, clearOrderCookies);
  if (await limited(request, "resume", 150, mine.order)) return json({ loggedIn: false, waiting: true });

  const { items = [] } = await razorpay(env, `orders/${encodeURIComponent(mine.order)}/payments`);
  const paid = items.find((p) => p.status === "captured");
  if (!paid) return json({ loggedIn: false, waiting: items.some((p) => p.status !== "failed") });
  if (!(await grantFromPayment(env, paid))) return json({ loggedIn: false }, 200, clearOrderCookies);

  // A new buyer is logged in only if the password they chose opens the account, so nobody can enter someone else's.
  const uid = mine.uid || await checkPassword(env, mine.email, mine.password).catch(() => null);
  const user = uid && await member(env, uid);
  if (!user || user.blocked) return json({ loggedIn: false, paid: true }, 200, clearOrderCookies);
  return json({ ...publicView(user), paid: true }, 200, [...await userCookies(env, uid), ...clearOrderCookies]);
}
