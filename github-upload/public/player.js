const $ = (id) => document.getElementById(id);
const video = $("video");
const PLANS = "/premium?from=download"; // where Download goes without Premium
let hls, current, shareKey;

const say = (text) => { $("msg").textContent = text; };
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};

// hls.js is only fetched when a visitor presses Play, which keeps the page fast.
let hlsScript;
const loadHls = () => hlsScript ??= new Promise((resolve) => {
  const s = document.createElement("script");
  s.src = "https://cdn.jsdelivr.net/npm/hls.js@1";
  s.onload = () => resolve(window.Hls);
  s.onerror = () => { hlsScript = null; resolve(null); };
  document.head.append(s);
});

// Reads the link out of whatever was pasted: a whole share message, http, or an address without https.
function linkIn(text) {
  const found = String(text).match(/(?:https?:\/\/)?(?:[\w-]+\.)+[a-z]{2,}\/[^\s<>"']+/i)?.[0].replace(/[).,;!\]]+$/, "");
  return found && "https://" + found.replace(/^https?:\/\//i, "");
}

// Safari lets a video start with sound only if it was loaded during a tap, so this runs first, before any waiting.
function prime() {
  hls?.destroy(); hls = null;
  video.removeAttribute("src"); video.load();
}
async function pasteLink() {
  let reading; // ask for the clipboard first, while the browser still counts this as a tap
  try { reading = navigator.clipboard.readText(); } catch (e) { reading = Promise.reject(e); }
  prime();
  let text;
  try { text = await reading; }
  catch { // blocked, or an app's own browser that has no Paste button support
    $("link").value = ""; typed = 0; $("link").focus();
    return say("Your browser blocked the Paste button. Press and hold the box above, then tap Paste.");
  }
  const link = linkIn(text);
  if (!link) return say("No link found. Copy the TeraBox link first, then press Paste.");
  $("link").value = link; typed = link.length;
  load();
}
$("paste").onclick = pasteLink;
// Ad code may listen for taps on the whole page. A tap on the link box or its buttons is never an ad tap:
// an ad tab opening at that moment would make the browser cancel the paste.
for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click"])
  window.addEventListener(type, (e) => {
    if (!e.target.closest?.("#playForm")) return;
    e.stopImmediatePropagation(); // focusing, long press and the Play button still work
    if (type === "click" && e.target.closest("#paste")) pasteLink();
  }, true);
let typed = 0; // a jump in length means a paste, so the video starts by itself
$("link").oninput = (e) => {
  const text = $("link").value, pasted = e.inputType === "insertFromPaste" || text.length - typed > 10, link = pasted && linkIn(text);
  typed = text.length;
  if (!link) return;
  $("link").value = link; typed = link.length;
  prime(); load();
};

async function play() {
  try { await video.play(); }
  catch (e) {
    if (e.name !== "NotAllowedError") return;
    video.muted = true; // the browser blocked sound, so start silent and offer it
    try { await video.play(); $("unmute").hidden = false; } catch { video.muted = false; }
  }
}
const stopped = () => say("The stream stopped. Try the other quality, or press Play Video again for a fresh link.");
const safari = "webkitSetPresentationMode" in HTMLVideoElement.prototype;
let turn = 0;
async function start(url, at = 0, native = safari) {
  const mine = ++turn;
  hls?.destroy(); hls = null;
  if (at > 0) video.addEventListener("loadedmetadata", () => { video.currentTime = at; }, { once: true });
  const file = /\.mp4(\?|$)/i.test(url);
  const Hls = file || native ? null : await loadHls();
  if (mine !== turn) return; // a newer video was started meanwhile
  video.onerror = null;
  if (Hls?.isSupported()) {
    hls = new Hls();
    hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) stopped(); });
    hls.on(Hls.Events.MANIFEST_PARSED, play);
    hls.loadSource(url); hls.attachMedia(video);
  } else {
    video.src = url;
    video.onerror = () => (native && !file ? start(url, at, false) : stopped()); // Safari's own player failed: try hls.js
    play();
  }
  video.playbackRate = video.defaultPlaybackRate = Number($("speed").value);
}

function show(file, resume) {
  current = file;
  video.poster = file.thumb || "";
  $("quality").replaceChildren(...file.streams.map((s) => new Option(s.label, s.url)));
  $("quality").parentElement.hidden = file.streams.length < 2;
  const dl = $("download");
  dl.classList.toggle("off", !file.canDownload);
  dl.href = file.download || PLANS;
  dl.target = file.download ? "_blank" : "";
  dl.textContent = file.canDownload ? dl.dataset.label + (file.size ? ` (${file.size})` : "") : dl.dataset.none;
  if (!file.canDownload) dl.removeAttribute("href");
  document.dispatchEvent(new Event("videoready")); // ads may start now
  $("tools").hidden = false; $("player").classList.add("ready"); $("unmute").hidden = true;
  say([file.title, file.duration].filter(Boolean).join(" · "));
  start(file.streams[0].url, resume ? Number(store.get(shareKey)) || 0 : 0);
}

$("playForm").onsubmit = (e) => {
  e.preventDefault();
  const link = linkIn($("link").value);
  if (!link) return say("Paste a TeraBox link first.");
  $("link").value = link; typed = link.length;
  prime(); load();
};
async function load() {
  if ($("play").disabled) return;
  $("play").disabled = true; $("link").blur(); // closes the phone keyboard
  $("player").classList.remove("ready"); video.muted = false;
  $("player").scrollIntoView({ block: "nearest", behavior: "smooth" });
  say("Loading...");
  $("tools").hidden = true; $("files").hidden = true;
  try {
    const link = $("link").value.trim();
    const res = await fetch("/api/get-video", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: link }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    shareKey = "pos:" + link;
    $("files").replaceChildren(...data.files.map((f, i) => new Option(f.title || `Video ${i + 1}`, i)));
    $("files").hidden = data.files.length < 2;
    $("files").onchange = () => {
      const i = Number($("files").value);
      shareKey = "pos:" + link + "#" + i;
      show(data.files[i], true);
    };
    show(data.files[0], true);
  } catch (err) {
    say(err.message || "Could not play this link.");
  } finally { $("play").disabled = false; }
}

$("quality").onchange = () => start($("quality").value, video.currentTime);
$("speed").onchange = () => { video.playbackRate = Number($("speed").value); };
$("pip").hidden = !document.pictureInPictureEnabled;
$("pip").onclick = () => (document.pictureInPictureElement
  ? document.exitPictureInPicture() : video.requestPictureInPicture()).catch(() => say("Start the video first."));

// Subtitles from the visitor's own file. The file never leaves the browser.
$("subs").onchange = async () => {
  const file = $("subs").files[0];
  if (!file) return;
  let text = (await file.text()).replace(/^\uFEFF/, "").replace(/\r/g, "");
  if (!text.startsWith("WEBVTT")) text = "WEBVTT\n\n" + text.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  video.querySelectorAll("track").forEach((t) => t.remove());
  const track = document.createElement("track");
  Object.assign(track, { kind: "subtitles", label: "My subtitles", src: URL.createObjectURL(new Blob([text], { type: "text/vtt" })), default: true });
  video.append(track);
  track.track.mode = "showing";
};

// Continue where you stopped (saved in this browser only).
let last = 0;
video.ontimeupdate = () => {
  if (!shareKey || Math.abs(video.currentTime - last) < 5) return;
  last = video.currentTime;
  if (video.duration - last < 15) store.del(shareKey); else store.set(shareKey, Math.floor(last));
};

// Our own control bar, because browsers do not let a site hide the full screen button in theirs.
const box = $("player"), seek = $("seek");
const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
let premium = false, hideTimer;
window.premiumReady.then((s) => { premium = s.premium; });
const clock = (t) => {
  if (!Number.isFinite(t)) return "0:00";
  const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = String(Math.floor(t) % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};
function wake() {
  box.classList.remove("idle"); clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { if (!video.paused && !box.querySelector(".bar:focus-within :focus-visible")) box.classList.add("idle"); }, 3000);
}
const toggle = () => { if (video.paused) play(); else video.pause(); };
$("toggle").onclick = $("bigplay").onclick = toggle;
box.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") wake(); }); box.addEventListener("focusin", wake);
video.onclick = (e) => {
  const hidden = box.classList.contains("idle");
  wake();
  if (e.pointerType === "touch" || ios ? !hidden && !video.paused : true) toggle(); // on phones the first tap only shows the buttons
};
video.oncontextmenu = (e) => { if (!premium) e.preventDefault(); };
const state = () => {
  box.classList.toggle("playing", !video.paused);
  $("toggle").textContent = video.paused ? "▶" : "❚❚";
  $("toggle").setAttribute("aria-label", video.paused ? "Play" : "Pause");
  wake();
};
const busy = (on) => () => box.classList.toggle("busy", on);
for (const e of ["play", "pause", "ended"]) video.addEventListener(e, state);
for (const e of ["waiting", "loadstart"]) video.addEventListener(e, busy(true));
for (const e of ["playing", "canplay", "pause", "error"]) video.addEventListener(e, busy(false));
let dragging = false;
const paint = () => {
  $("time").textContent = `${clock(dragging ? seek.value / 1000 * video.duration : video.currentTime)} / ${clock(video.duration)}`;
  if (!dragging) seek.value = Number.isFinite(video.duration) ? video.currentTime / video.duration * 1000 : 0;
  seek.style.setProperty("--at", seek.value / 10 + "%");
};
video.addEventListener("timeupdate", paint); video.addEventListener("durationchange", paint); video.addEventListener("seeked", paint);
seek.oninput = () => { dragging = true; paint(); wake(); };
seek.onchange = () => { dragging = false; if (Number.isFinite(video.duration)) video.currentTime = seek.value / 1000 * video.duration; };

// Sound. iPhone and iPad allow only mute here; their volume is set with the side buttons.
const level = () => { $("mute").textContent = video.muted || !video.volume ? "🔇" : "🔊"; $("vol").textContent = Math.round((video.muted ? 0 : video.volume) * 100) + "%"; };
function sound(step) {
  video.muted = false; $("unmute").hidden = true;
  video.volume = Math.min(1, Math.max(0, Math.round(video.volume * 10 + step) / 10));
  store.set("volume", video.volume);
}
$("quieter").onclick = () => sound(-1);
$("louder").onclick = () => sound(1);
$("mute").onclick = $("unmute").onclick = () => {
  if (!video.muted && !video.volume) return sound(5);
  video.muted = !video.muted; $("unmute").hidden = true;
};
video.onvolumechange = level;
if (ios) box.classList.add("ios");
else { const saved = parseFloat(store.get("volume")); if (saved >= 0 && saved <= 1) video.volume = saved || 0.5; }
level();

// Full screen is for Premium.
$("full").onclick = () => {
  if (!premium) return location.assign("/premium?from=fullscreen");
  if (document.fullscreenElement || document.webkitFullscreenElement) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  if (!ios && box.requestFullscreen) box.requestFullscreen().catch(() => {});
  else if (!ios && box.webkitRequestFullscreen) box.webkitRequestFullscreen();
  else video.webkitEnterFullscreen?.(); // iPhone and iPad open Apple's full screen player
  box.focus();
};
box.onkeydown = (e) => {
  if (!box.classList.contains("ready") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.matches("button") && (e.key === " " || e.key === "Enter")) return;
  if (e.target === seek && e.key.startsWith("Arrow")) return;
  const act = { " ": toggle, k: toggle, ArrowLeft: () => { video.currentTime -= 10; }, ArrowRight: () => { video.currentTime += 10; },
    ArrowUp: () => sound(1), ArrowDown: () => sound(-1), m: () => $("mute").click(), f: () => $("full").click() }[e.key];
  if (act) { e.preventDefault(); wake(); act(); }
};
