import { json } from "../_lib/util.js";
import { currentMember, statusOf } from "../_lib/members.js";

const HOSTS = ["terabox.com", "terabox.app", "terabox.fun", "teraboxapp.com", "1024terabox.com", "1024tera.com", "1024tera.co",
  "nephobox.com", "4funbox.com", "4funbox.co", "mirrobox.com", "freeterabox.com", "momerybox.com", "tibibox.com", "teraboxlink.com",
  "teraboxshare.com", "teraboxurl.com", "terasharelink.com", "terasharefile.com", "terafileshare.com"];
const LIMIT = 15; // links per visitor per 10 minutes, protects your API credits

// Downloads are for Premium. The link itself is never sent to anyone else, so it cannot be found in the page.
async function isPremium(env, request) {
  try { const user = await currentMember(env, request); return !!user && statusOf(user) === "active"; }
  catch { return false; } // a login problem must not stop the video
}

function parseShare(raw) {
  try {
    const u = new URL(raw.trim());
    const host = u.hostname.toLowerCase();
    if (u.protocol !== "https:" || !HOSTS.some((h) => host === h || host.endsWith("." + h))) return null;
    const id = u.searchParams.get("surl") || (u.pathname.match(/\/s\/([\w-]+)/) || [])[1];
    return id ? { url: u.href, id } : null;
  } catch { return null; }
}
const norm = (id) => id.trim().replace(/^1/, "");

const safe = (u) => (typeof u === "string" && u.startsWith("https://") ? u : "");
function toFile(f) {
  const fast = f?.fast_stream_url || {};
  const streams = ["480p", "360p"].filter((q) => safe(fast[q])).map((q) => ({ label: q, url: fast[q] }));
  if (!streams.length && safe(f?.stream_url)) streams.push({ label: "Auto", url: f.stream_url });
  // The original file, or a plain video file of the best quality when TeraBox gives no download link.
  const download = safe(f?.normal_dlink) || streams.find((s) => /\.mp4(\?|$)/i.test(s.url))?.url || "";
  return { title: f?.name || "", size: f?.size_formatted || "", duration: f?.duration || "",
    thumb: safe(f?.thumbnail), download, streams };
}

async function overLimit(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const window = Math.floor(Date.now() / 600000);
  const key = new Request(`https://rate.local/${encodeURIComponent(ip)}/${window}`);
  const hit = await caches.default.match(key);
  const count = hit ? Number(await hit.text()) : 0;
  if (count >= LIMIT) return true;
  await caches.default.put(key, new Response(String(count + 1), { headers: { "Cache-Control": "max-age=600" } }));
  return false;
}

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => ({}));
  const share = parseShare(String(body.url || ""));
  if (!share) return json({ success: false, message: "Paste a valid TeraBox share link." }, 400);

  const blocked = (env.BLOCKED_IDS || "").split(",").filter(Boolean).map(norm);
  if (blocked.includes(norm(share.id)))
    return json({ success: false, message: "This link was removed after a complaint." }, 451);
  if (await overLimit(request))
    return json({ success: false, message: "Too many links. Try again in a few minutes." }, 429);

  try {
    const res = await fetch("https://xapiverse.com/api/terabox", {
      method: "POST",
      headers: { "Content-Type": "application/json", "xAPIverse-Key": env.XAPIVERSE_KEY },
      body: JSON.stringify({ url: share.url }),
    });
    const list = (await res.json())?.list;
    const files = (Array.isArray(list) ? list : []).slice(0, 50).map(toFile).filter((f) => f.streams.length);
    if (!files.length) return json({ success: false, message: "No video found. The link may be private, expired, password protected or not a video." }, 404);
    const premium = files.some((f) => f.download) && await isPremium(env, request);
    return json({ success: true, files: files.map((f) => ({ ...f, canDownload: !!f.download, download: premium ? f.download : "" })) });
  } catch {
    return json({ success: false, message: "Player service is busy. Please retry." }, 502);
  }
}
