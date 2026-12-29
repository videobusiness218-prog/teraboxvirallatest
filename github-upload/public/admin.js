const $ = (id) => document.getElementById(id);
const say = (t) => { $("msg").textContent = t; };
const rupees = (p) => "₹" + (p / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const when = (ms) => ms ? new Date(ms).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "2-digit", hour: "numeric", minute: "2-digit" }) : "-";
const LABEL = { active: "Active", expired: "Expired", terminated: "Terminated", none: "Not paid" };
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };

async function api(path, body) {
  const res = await fetch("/api/admin/" + path, body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "login") locked();
  if (!res.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}
function locked() { $("panel").hidden = $("logout").hidden = $("refresh").hidden = true; $("login").hidden = false; }

function addRows(users, fresh) {
  const table = $("users"), heads = ["Email", "Status", "Plan", "Ends", "Joined", "Revenue", "Payments", "Action"];
  if (fresh) { const r = el("tr"); heads.forEach((h) => r.append(el("th", h))); table.replaceChildren(r); }
  users.forEach((u) => {
    const row = el("tr"), tag = el("span", LABEL[u.status], "tag " + u.status);
    const end = el("button", "Terminate", "danger"); end.onclick = () => terminate(u.email);
    [u.email, tag, u.plan || "-", when(u.expires), when(u.joined), rupees(u.paid), u.payments, u.status === "terminated" ? "-" : end].forEach((v, i) => {
      const td = el("td"); td.dataset.label = heads[i]; td.append(v instanceof Node ? v : String(v)); row.append(td);
    });
    table.append(row);
  });
  if (fresh && !users.length) { const r = el("tr"); const td = el("td", "No users yet."); td.colSpan = 8; r.append(td); table.append(r); }
}
let next;
async function load() {
  const d = await api("summary");
  $("login").hidden = true; $("panel").hidden = $("logout").hidden = $("refresh").hidden = false;
  const card = (name, big, small) => { const c = el("div", name); c.append(el("b", big), el("span", small)); return c; };
  const t = d.totals, info = (x) => `${x.sales} sales, ${x.newUsers} new users`;
  $("stats").replaceChildren(card("Today", rupees(t.today.revenue), info(t.today)), card("This week", rupees(t.week.revenue), info(t.week)),
    card("This month", rupees(t.month.revenue), info(t.month)), card("Total", rupees(t.total.revenue), info(t.total)), card("Active Premium", d.active, "users right now"));
  addRows(d.users, true); next = d.next; $("more").hidden = !next;
}
const run = async (work) => { try { await work(); } catch (e) { say(e.message); } };
async function terminate(email) {
  if (!confirm(`Terminate ${email}? Their Premium ends now and they cannot log in or buy again until you add a plan for them.`)) return;
  await run(async () => { const r = await api("user", { action: "terminate", email }); await load(); say(r.message); });
}

$("login").onsubmit = (e) => { e.preventDefault(); run(async () => { say("Please wait..."); await api("login", { username: $("username").value, password: $("pass").value }); $("pass").value = ""; await load(); say(""); }); };
$("add").onsubmit = (e) => { e.preventDefault(); run(async () => {
  const r = await api("user", { action: "add", email: $("aEmail").value, password: $("aPass").value, plan: $("aPlan").value, amount: $("aAmount").value });
  $("add").reset(); await load(); say(`${r.message} Active until ${when(r.expires)}.`);
}); };
$("end").onsubmit = (e) => { e.preventDefault(); terminate($("eEmail").value.trim()); };
$("find").onsubmit = (e) => { e.preventDefault(); run(async () => { const q = $("q").value.trim(); if (!q) return load(); addRows((await api("summary?q=" + encodeURIComponent(q))).users, true); $("more").hidden = true; }); };
$("more").onclick = () => run(async () => { const d = await api("summary?before=" + next); addRows(d.users); next = d.next; $("more").hidden = !next; });
$("refresh").onclick = () => run(async () => { await load(); say("Updated."); });
$("logout").onclick = () => run(async () => { await api("logout", {}); locked(); });
load().catch((e) => { if ($("login").hidden) { locked(); say(e.message); } else say(""); });
