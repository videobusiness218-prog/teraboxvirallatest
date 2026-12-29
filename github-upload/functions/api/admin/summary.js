import { json, DAY, PLANS } from "../../_lib/util.js";
import { query, count } from "../../_lib/firebase.js";
import { istDay, statusOf } from "../../_lib/members.js";

const PAGE = 50;

export async function onRequestGet({ request, env }) {
  const p = new URL(request.url).searchParams;
  const search = (p.get("q") || "").trim().toLowerCase();
  const before = Number(p.get("before")) || undefined;
  const users = await query(env, "users", search
    ? { where: [["email", "GREATER_THAN_OR_EQUAL", search], ["email", "LESS_THAN", search + "\uf8ff"]], orderBy: "email", limit: PAGE }
    : { orderBy: "createdAt", desc: true, limit: PAGE, after: before });
  const out = {
    users: users.map((u) => ({ uid: u.id, email: u.email, plan: PLANS[u.plan]?.name || "", status: statusOf(u), joined: u.createdAt, expires: u.expires || 0, paid: u.totalPaid || 0, payments: u.payCount || 0 })),
    next: !search && users.length === PAGE ? users.at(-1).createdAt : null,
  };
  if (before || search) return json(out);

  const now = Date.now(), today = istDay(now);
  const weekday = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7; // the week starts on Monday
  const starts = { today, week: istDay(now - weekday * DAY), month: today.slice(0, 8) + "01", total: "" };
  const days = await query(env, "stats", { orderBy: "day", desc: true, limit: 3000 });
  out.totals = Object.fromEntries(Object.entries(starts).map(([k, from]) => {
    const rows = days.filter((d) => d.day >= from);
    const sum = (f) => rows.reduce((n, d) => n + (d[f] || 0), 0);
    return [k, { revenue: sum("revenue"), sales: sum("sales"), newUsers: sum("newUsers") }];
  }));
  out.active = await count(env, "users", ["expires", "GREATER_THAN", now]);
  return json(out);
}
