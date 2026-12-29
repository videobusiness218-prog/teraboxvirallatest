// Talks to Firebase Authentication and Firestore from the server only.
const b64url = (data) => btoa(typeof data === "string" ? data : String.fromCharCode(...new Uint8Array(data)))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const account = (env) => JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);

let cached = { token: "", until: 0, who: "" };
async function accessToken(env) {
  const sa = account(env);
  if (cached.who === sa.private_key_id && cached.until > Date.now()) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const claim = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." + b64url(JSON.stringify({
    iss: sa.client_email, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
    scope: "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit",
  }));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(claim));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${claim}.${b64url(sig)}` }),
  });
  if (!res.ok) throw new Error("Firebase key rejected " + res.status);
  const data = await res.json();
  cached = { token: data.access_token, until: Date.now() + (data.expires_in - 300) * 1000, who: sa.private_key_id };
  return cached.token;
}

async function call(url, init) {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;
  const err = (Array.isArray(data) ? data[0] : data)?.error || {};
  throw Object.assign(new Error(`Firebase ${res.status} ${err.status || ""} ${err.message || ""}`), { code: String(err.message || "").split(/[ :]/)[0], status: err.status, http: res.status });
}
const post = (body, token) => ({
  method: "POST", body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
});

// ---- Accounts ----
const publicAuth = (env, method, body) =>
  call(`https://identitytoolkit.googleapis.com/v1/accounts:${method}?key=${encodeURIComponent(String(env.FIREBASE_WEB_API_KEY || "").trim())}`, post(body));
const adminAuth = async (env, path, body) =>
  call(`https://identitytoolkit.googleapis.com/v1/projects/${account(env).project_id}/accounts${path}`, post(body, await accessToken(env)));

// Returns the user id, or null when the email or password is wrong.
export async function checkPassword(env, email, password) {
  try { return (await publicAuth(env, "signInWithPassword", { email, password, returnSecureToken: true })).localId; }
  catch (e) {
    if (["INVALID_LOGIN_CREDENTIALS", "EMAIL_NOT_FOUND", "INVALID_PASSWORD"].includes(e.code)) return null;
    throw e;
  }
}
export const createAccount = async (env, email, password) => (await adminAuth(env, "", { email, password })).localId;
export const findAccount = async (env, email) => (await adminAuth(env, ":lookup", { email: [email] })).users?.[0]?.localId || null;
export const updateAccount = (env, uid, changes) => adminAuth(env, ":update", { localId: uid, ...changes });
export const sendReset = (env, email) => publicAuth(env, "sendOobCode", { requestType: "PASSWORD_RESET", email });

// ---- Database ----
const root = (env) => `projects/${account(env).project_id}/databases/(default)/documents`;
const enc = (v) => typeof v === "number" ? { integerValue: String(Math.round(v)) } : typeof v === "boolean" ? { booleanValue: v } : { stringValue: String(v) };
const dec = (v) => "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue : "booleanValue" in v ? v.booleanValue : v.stringValue ?? null;
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const plain = (d) => ({ id: d.name.split("/").pop(), updateTime: d.updateTime, ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, dec(v)])) });
const api = async (env, path, body) =>
  call(`https://firestore.googleapis.com/v1/${path}`, body ? post(body, await accessToken(env)) : { headers: { Authorization: "Bearer " + await accessToken(env) } });

export async function getDoc(env, path) {
  try { return plain(await api(env, `${root(env)}/${path}`)); }
  catch (e) { if (e.http === 404) return null; throw e; }
}
// when: {exists:false} | {updateTime} ; add: numbers to increase
export const write = (env, path, set, when, add) => ({
  update: { name: `${root(env)}/${path}`, fields: fields(set) },
  updateMask: { fieldPaths: Object.keys(set) },
  ...(when && { currentDocument: when }),
  ...(add && { updateTransforms: Object.entries(add).map(([fieldPath, n]) => ({ fieldPath, increment: enc(n) })) }),
});
export const remove = (env, path) => ({ delete: `${root(env)}/${path}` });
export const commit = (env, writes) => api(env, `${root(env)}:commit`, { writes });
export const isConflict = (e) => ["ALREADY_EXISTS", "FAILED_PRECONDITION", "ABORTED"].includes(e.status);

const filter = ([field, op, value]) => ({ fieldFilter: { field: { fieldPath: field }, op, value: enc(value) } });
export async function query(env, collectionId, { where = [], orderBy, desc, limit, after }) {
  const rows = await api(env, `${root(env)}:runQuery`, { structuredQuery: {
    from: [{ collectionId }],
    ...(where.length && { where: { compositeFilter: { op: "AND", filters: where.map(filter) } } }),
    orderBy: [{ field: { fieldPath: orderBy }, direction: desc ? "DESCENDING" : "ASCENDING" }],
    ...(after !== undefined && { startAt: { values: [enc(after)], before: false } }), limit,
  } });
  return rows.filter((r) => r.document).map((r) => plain(r.document));
}
export async function count(env, collectionId, where) {
  const rows = await api(env, `${root(env)}:runAggregationQuery`, { structuredAggregationQuery: {
    structuredQuery: { from: [{ collectionId }], where: filter(where) }, aggregations: [{ alias: "n", count: {} }],
  } });
  return Number(rows[0]?.result?.aggregateFields?.n?.integerValue || 0);
}
