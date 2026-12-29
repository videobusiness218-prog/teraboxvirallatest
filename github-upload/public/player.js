const $ = (id) => document.getElementById(id);
const video = $("video");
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

$("paste").onclick = async () => {
  try { $("link").value = (await navigator.clipboard.readText()).trim(); }
  catch { say("Press and hold the box to paste."); }
};

async function start(url, at = 0) {
  hls?.destroy(); hls = null;
  video.removeAttribute("src");
  if (at > 0) video.addEventListener("loadedmetadata", () => { video.currentTime = at; }, { once: true });
  const isHls = !/\.mp4(\?|$)/i.test(url);
  const Hls = isHls ? await loadHls() : null;
  if (Hls?.isSupported()) {
    hls = new Hls();
    hls.on(Hls.Events.ERROR, (_, d) => {
      if (d.fatal) say("The stream stopped. Try the other quality, or press Play Video again for a fresh link.");
    });
    hls.loadSource(url); hls.attachMedia(video);
  } else video.src = url;
  video.playbackRate = Number($("speed").value);
  video.play().catch(() => {});
}

function show(file, resume) {
  current = file;
  video.poster = file.thumb || "";
  $("quality").replaceChildren(...file.streams.map((s) => new Option(s.label, s.url)));
  $("quality").parentElement.hidden = file.streams.length < 2;
  $("download").hidden = !file.canDownload;
  $("download").href = file.download || "/premium";
  $("download").textContent = $("download").dataset.label + (file.size ? ` (${file.size})` : "");
  $("tools").hidden = false;
  say([file.title, file.duration].filter(Boolean).join(" · "));
  start(file.streams[0].url, resume ? Number(store.get(shareKey)) || 0 : 0);
}

$("playForm").onsubmit = async (e) => {
  e.preventDefault();
  $("play").disabled = true;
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
};

// Without Premium, Download shows the offer instead.
$("download").onclick = (e) => {
  if (current.download) return;
  e.preventDefault();
  window.showOffer("download");
};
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
