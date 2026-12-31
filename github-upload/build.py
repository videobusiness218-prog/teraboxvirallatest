import hashlib, json, datetime, html, re, os, glob, shutil
SITE="https://teraboxviral.in"; NAME="TeraBoxViral"; MAIL="videobusiness218@gmail.com"; TODAY=datetime.date.today().isoformat()
ADSENSE="ca-pub-3787284122309300"   # your AdSense publisher ID, "" to switch ads off
GOOGLE_VERIFY=os.environ.get("GOOGLE_VERIFY","").strip()                    # Search Console "HTML tag" code, if you use that method
NOTE="TeraBoxViral is an independent website. It is not affiliated with or endorsed by TeraBox or its owners."
UPDATED="2026-12-29"   # change this only when you really edit the normal pages; articles use their own date
urls=[]
HEAD_EXTRA=(f'<meta name="google-adsense-account" content="{ADSENSE}">' if ADSENSE else "")+(f'<meta name="google-site-verification" content="{GOOGLE_VERIFY}">' if GOOGLE_VERIFY else "")

# Every styling and script file gets a code made from its content. When a file changes, its address changes,
# so nobody is shown an old saved copy.
def fresh(text): return re.sub(r'(href|src)="/([\w-]+\.(?:css|js))(?:\?v=\w+)?"',lambda m: f'{m[1]}="/{m[2]}?v={hashlib.sha256(open("public/"+m[2],"rb").read()).hexdigest()[:10]}"',text)

def page(slug,title,desc,body,schema=None,index=True,scripts="",date=None,lang="en-IN",alt="",kind="website"):
    url=SITE+"/"+("" if slug=="index" else slug)
    if index: urls.append((url,date))
    ld="".join(f'<script type="application/ld+json">{json.dumps(s)}</script>' for s in (schema or []))
    robots="index, follow" if index else "noindex"
    open(f"public/{slug}.html","w",encoding="utf-8").write(fresh(f'''<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#facc15">
<title>{html.escape(title)}</title>
{HEAD_EXTRA}<meta name="description" content="{html.escape(desc)}"><meta name="robots" content="{robots}">
<link rel="canonical" href="{url}">{alt}
<meta property="og:type" content="{kind}"><meta property="og:site_name" content="{NAME}"><meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}"><meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest"><link rel="stylesheet" href="/style.css">{ld}
</head>
<body>
<header><div><a class="logo" href="/"><img src="/favicon-32x32.png" alt="" width="32" height="32">{NAME}</a><span class="links"><a class="account" id="accountLink" href="/account">Login</a><a class="buy" id="buyLink" href="/premium"><span class="bolt" aria-hidden="true">⚡</span>&nbsp;<span class="wide">Buy&nbsp;</span>Premium<span class="price">&nbsp;₹10</span></a></span></div></header>
<main>
{body}
</main>
<footer><p>{NOTE}</p><nav>
<a href="/">Player</a><a href="/terabox-link-opener">Link opener</a><a href="/terabox-player-online">Player guide</a><a href="/teraboxdownloaders">Downloaders</a><a href="/hi" hreflang="hi" lang="hi">हिन्दी</a><a href="/blog">Blog</a><a href="/how-to-play-terabox-videos">How to play</a><a href="/play-terabox-on-android-iphone">Phone guide</a><a href="/about">About</a><a href="/contact">Contact</a><a href="/privacy-policy">Privacy</a><a href="/terms">Terms</a>
<a href="/refund-policy">Cancellation &amp; refunds</a><a href="/shipping-policy">Shipping</a><a href="/copyright-and-abuse">Copyright &amp; abuse</a></nav></footer>
<script src="/premium.js" defer></script><script src="/ads.js" defer></script>{scripts}
</body></html>
'''))
admin_page=open("public/admin.html",encoding="utf-8").read()
open("public/admin.html","w",encoding="utf-8").write(fresh(admin_page))

faqs=[('What is TeraBox?','TeraBox is a cloud storage service. People use it to back up photos, videos and documents and to share them with a link.'),
('What are the main features of TeraBox?','Cloud backup, file sharing by link, access from phone and computer, and in-app video playback. The TeraBox app also offers AI tools and paid Premium plans.'),
('How much free storage does TeraBox give?','TeraBox advertises 1024 GB (1 TB) of free cloud storage. Check the TeraBox app or website for the current offer and limits.'),
('Is TeraBox free to use?','There is a free plan, and a paid TeraBox Premium plan with extra features. TeraBox Premium is separate from TeraBoxViral Premium.'),
('What is a TeraBox link?','It is a share link to a file stored on TeraBox. Paste a public video link into the box above to watch it here.'),
('How can I watch a TeraBox video online?','Copy the share link, paste it into the box on this page. The video starts by itself.'),
("Can I download a TeraBox video here?","Yes, with Premium, from ₹10 for one day. Press Download under the video. If TeraBox gives no download link for a file, the button says so before you buy. Watching is free. Save only files you are allowed to keep."),
("Can I open a TeraBox link without login?","Yes. Paste a public link and it opens here without a TeraBox account. Private and password-protected links still need the TeraBox app."),
("Can I convert a TeraBox link to MP4?","Nothing needs converting to watch it. With Premium, Download saves the original file, which is often an MP4. The format depends on what the owner uploaded."),
("What video quality can I watch?","360p and 480p, when TeraBox provides them for that video. Use the Quality menu under the player to switch."),
("Can I add subtitles?","Yes. Press Subtitles and choose an .srt or .vtt file from your device. The file stays in your browser."),
("Can I play a TeraBox video without the app?","Yes. Paste a public share link into the box and press Play. The video plays in your browser."),
("Why will my link not play?","The link may be expired, deleted, or password protected. Ask the sender for a fresh public link."),
("Does TeraBoxViral store videos?","No. We do not host or upload files. The video is streamed from the share link you paste."),
("What does Premium change?","Premium removes ads on this website and adds full screen and video downloads until your plan ends. A download needs a link from TeraBox, so a few files cannot be saved. It is not a TeraBox subscription."),
("How do I create an account?","Choose a Premium plan, enter your email and a password, and pay. Your account is created as soon as the payment is confirmed. You do not need one to watch videos."),
("How do I renew Premium?","When your plan ends, press Renew, choose a plan and pay. Log in with the same email and password."),
("Is TeraBoxViral the official TeraBox site?",NOTE)]
faq_html="".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q,a in faqs)
faq_ld={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]}
app_ld={"@context":"https://schema.org","@type":"WebApplication","name":NAME,"url":SITE+"/","applicationCategory":"MultimediaApplication","operatingSystem":"Any","offers":{"@type":"Offer","price":"0","priceCurrency":"INR"}}

HOSTS=re.findall(r'"([\w.]+)"',re.search(r"const HOSTS = \[(.*?)\]",open("functions/api/get-video.js",encoding="utf-8").read(),re.S)[1])
DOMAINS='<ul class="domains">'+"".join(f"<li>{h}</li>" for h in HOSTS)+"</ul>"
page("how-to-play-terabox-videos","How to Play TeraBox Videos Online (Step by Step)","Copy a TeraBox share link and play it in your browser. Steps, player controls, supported links and what will not work.",
f"""<h1>How to play TeraBox videos online</h1><p>You need one thing: a public TeraBox share link. No app or TeraBox account is required.</p>
<h2>Play a video in 3 steps</h2>
<ol><li>Press and hold the link and choose Copy. Do not tap it, because that may open the app store.</li><li>Open the <a href="/">player</a> and press Paste.</li><li>The video starts by itself. If it does not, press Play Video.</li></ol>
<h2>What the player controls do</h2>
<div class="table"><table><tr><th>Control</th><th>Use it to</th></tr><tr><td>Quality</td><td>Switch between 360p and 480p. Choose 360p to save data</td></tr><tr><td>Sound</td><td>Press + or − to change the volume. On iPhone and iPad, use the side buttons</td></tr><tr><td>Full screen</td><td>Fill the whole screen. Needs Premium</td></tr><tr><td>Speed</td><td>Play from 0.5x to 2x</td></tr><tr><td>Subtitles</td><td>Load your own .srt or .vtt file</td></tr><tr><td>Mini player</td><td>Keep watching in a small window while you do something else</td></tr><tr><td>Download</td><td>Save the file with Premium, when TeraBox provides a link</td></tr></table></div>
<p>If you close the page, paste the same link later on the same browser and the video continues where you stopped.</p>
<h2>Links the player accepts</h2><p>Share links from these addresses:</p>{DOMAINS}
<h2>Links that do not work</h2><ul><li>Password-protected shares</li><li>Private files that were never shared</li><li>Deleted or expired files</li><li>Photos and documents, because this is a video player</li></ul>
<p>Still stuck? See <a href="/blog/terabox-video-not-playing-fix-2027">every fix for a TeraBox video that will not play</a>.</p>""")
page("play-terabox-on-android-iphone","Play TeraBox Videos on Android and iPhone Without the App","Watch a TeraBox share link on Android or iPhone without the app. Steps for Chrome and Safari, saving the file and using less data.",
"""<h1>TeraBox videos on Android and iPhone</h1><p>Both phones can play a TeraBox link in the browser they already have.</p>
<h2>Android</h2><ol><li>Press and hold the link and choose Copy link.</li><li>Open <a href="/">the player</a> in Chrome.</li><li>Press Paste. The video starts by itself.</li></ol><p>Press Mini player to keep the video on screen while you use other apps.</p>
<h2>iPhone and iPad</h2><ol><li>Press and hold the link and tap Copy.</li><li>Open <a href="/">the player</a> in Safari.</li><li>Tap Paste and allow it when Safari asks. The video starts by itself. If it starts without sound, tap the sound button.</li></ol>
<h2>Add the player to your home screen</h2><p>In Chrome, open the menu and choose Add to Home screen. In Safari, tap Share, then Add to Home Screen. It opens like an app but takes almost no space.</p>
<h2>Where downloads go</h2><p>Downloading is part of <a href="/premium">Premium</a>. On Android, look in Files, then Downloads. On iPhone, look in the Files app, then Downloads. To move a video to Photos, open it, tap Share and choose Save Video.</p>
<h2>Use less mobile data</h2><p>Choose 360p in the Quality menu before a long video, and leave downloads for Wi-Fi.</p>""")

page("premium","Premium: No Ads, Full Screen and Downloads | TeraBoxViral","Watch without ads, in full screen, and download TeraBox videos on TeraBoxViral. Plans for 1, 7 or 30 days, from ₹10.",
"""<section class="offer"><svg class="crown" viewBox="0 0 64 44" aria-hidden="true"><defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#facc15"/><stop offset="1" stop-color="#b8860b"/></linearGradient></defs><path fill="url(#gold)" d="M6 32 2 10l15 10L32 2l15 18 15-10-4 22zM7 36h50v6H7z"/></svg><h1 id="title">TeraBoxViral Premium</h1><ul class="chips"><li>No ads</li><li>Full screen</li><li>Downloads</li></ul><p id="status">Pay once. No auto-renewal.</p>
<div class="plans" id="plans"><button class="plan" data-plan="day" data-name="1 Day"><span>1 Day</span><small>₹10 a day</small><b>₹10</b></button><button class="plan" data-plan="week" data-name="7 Days"><span>7 Days</span><small>₹8.57 a day</small><b>₹60</b></button><button class="plan best" data-plan="month" data-name="30 Days"><i>Best value</i><span>30 Days</span><small>₹6.67 a day</small><b>₹200</b></button></div>
<p id="haveAccount" class="have">Already a Premium user? <a href="/account">Log in</a></p></section>
<form id="payForm" class="stack" hidden><p class="chosen"><b id="chosen"></b> <button type="button" id="change" class="link">Change plan</button></p><p id="as" hidden></p>
<fieldset id="fields"><input id="email" type="email" required autocomplete="email" placeholder="Email" aria-label="Email"><input id="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password" placeholder="Password (8+ characters)" aria-label="Password"><input id="confirm" type="password" required minlength="8" maxlength="128" autocomplete="new-password" placeholder="Enter password again" aria-label="Enter password again"><label class="showpw"><input type="checkbox" id="showpw" checked> Show password</label><button type="button" id="forgot" class="link">Forgot password?</button></fieldset>
<button id="pay">Pay</button></form>
<div id="done" class="promo done" hidden><h2>🎉 Premium is active</h2><p>Save your login. You need it on other devices.</p><p>Email<br><b id="doneEmail"></b></p><p>Password<br><b id="donePassword"></b></p><button type="button" id="copyLogin">Copy login</button><p class="cta"><a href="/">▶ Go to the player</a></p></div>
<p id="msg" role="status"></p>
<h2>What you get with Premium</h2>
<ul class="perks"><li><b>🚫 No ads</b>Watch without ads on this website.</li><li><b>⛶ Full screen player</b>Watch videos on your whole screen, on phone and computer.</li><li><b>⬇️ Download videos</b>Save a video to your phone or computer, when TeraBox provides a download link for it.</li><li><b>📱 Use it on any device</b>Log in with the same email and password.</li><li><b>✅ Pay once</b>No auto-renewal. Your plan simply ends on its last day.</li></ul>
<h2>Free or Premium?</h2>
<div class="table compare"><table><tr><th>Feature</th><th>Free</th><th>Premium</th></tr><tr><td>Watch TeraBox videos</td><td>Yes</td><td>Yes</td></tr><tr><td>Quality, speed and subtitles</td><td>Yes</td><td>Yes</td></tr><tr><td>No ads</td><td>No</td><td><b>Yes</b></td></tr><tr><td>Full screen player</td><td>No</td><td><b>Yes</b></td></tr><tr><td>Download videos</td><td>No</td><td><b>Yes</b></td></tr></table></div>
<p class="small">One-time payment, no auto-renewal. By paying you accept our <a href="/terms">terms</a> and <a href="/refund-policy">refund policy</a>.</p>""",
scripts='<script src="https://checkout.razorpay.com/v1/checkout.js" defer></script><script src="/checkout.js" defer></script>')

page("account","Login | TeraBoxViral","Log in to your TeraBoxViral Premium account.",
"""<h1>Your account</h1>
<form id="loginForm" class="stack" hidden><input id="email" type="email" required autocomplete="email" placeholder="Email" aria-label="Email"><input id="password" type="password" required autocomplete="current-password" placeholder="Password" aria-label="Password"><label class="showpw"><input type="checkbox" id="showpw"> Show password</label>
<button>Log in</button><button type="button" id="forgot" class="link">Forgot password?</button><p>New here? Your account is created after you <a href="/premium">buy Premium</a>.</p></form>
<div id="signedIn" hidden><p>Signed in as <b id="who"></b></p><p id="plan"></p><p class="cta"><a id="renew" href="/premium" hidden>Renew Premium</a></p><p><button type="button" id="check" class="alt" hidden>I already paid. Check my payment</button></p><button id="logout" class="second">Log out</button></div>
<p id="msg" role="status"></p>""",index=False,scripts='<script src="/account.js" defer></script>')

def legal(slug,title,body): page(slug,f"{title} | TeraBoxViral",f"{title} for TeraBoxViral.",f"<h1>{title}</h1><p class='small'>Last updated {UPDATED}</p>{body}")
legal("about","About",f"<p>TeraBoxViral is a browser video player and downloader for public TeraBox share links. {NOTE}</p><h2>What we do</h2><p>You paste a link. We ask a streaming provider for the video address and play it in your browser. We do not host, index or list videos, and you cannot search for videos here.</p><h2>How the site is paid for</h2><p>Free visitors see ads. <a href='/premium'>Premium</a> removes them and adds full screen and downloads, from ₹10 for one day.</p><h2>How we write our guides</h2><p>When we compare other players, we say that we run this site. We take details from each site's own pages and do not claim tests we have not done. If something is wrong, email {MAIL} and we will correct it.</p><h2>Problem links</h2><p>Report a link on our <a href='/copyright-and-abuse'>copyright and abuse page</a>.</p>")
legal("contact","Contact",f"<p>Email <a href='mailto:{MAIL}'>{MAIL}</a> for support, payments or complaints. For payments include your payment ID.</p>")
legal("privacy-policy","Privacy Policy",f"<p>We send the link you paste to our streaming provider to find the video. Our host processes IP addresses for security and rate limiting. Razorpay processes payments and receives your contact and payment details. Your email, login and plan history are stored with Google Firebase. Firebase stores your password in protected form; we do not keep a copy. If you start a payment and do not finish it, no account is made, and the email and encrypted password you entered are deleted after about 3 days. A cookie keeps you logged in for 30 days. While you pay, another encrypted cookie remembers your order for up to 2 hours so you are logged in when the payment is confirmed. Your browser also remembers where you stopped in a video; we do not receive this. Advertising partners may use cookies. To ask about your data, email {MAIL}.</p>")
legal("terms","Terms of Use","<p>Use the player only for files you own or have permission to view. You must not use it for intimate or private images shared without consent, any sexual content involving minors, pirated works or anything unlawful. We may block links and users. The service depends on third parties and may be unavailable.</p>")
legal("shipping-policy","Shipping and Delivery Policy",f"<p>We sell a digital plan. Nothing is shipped to you, and there is no delivery charge.</p><h2>When Premium starts</h2><p>Premium starts on your account as soon as Razorpay confirms your payment, usually within a few minutes. Log in with the email and password you entered at checkout.</p><h2>If it does not start</h2><p>Email {MAIL} with your payment ID and we will check it.</p>")
legal("refund-policy","Cancellation and Refund Policy",f"<h2>Cancellation</h2><p>Every plan is a one-time payment. It does not renew by itself, so there is nothing to cancel. Your plan ends on its last day.</p><h2>Refunds</h2><p>If you were charged and Premium did not activate, or were charged twice, email {MAIL} within 7 days with your payment ID. Approved refunds go to the original payment method, usually within 5 to 7 working days. Used plans are otherwise not refunded.</p>")
legal("copyright-and-abuse","Copyright and Abuse Reports",f"<p>We do not host files, but we block reported links. Email {MAIL} with the link, what it contains, your relationship to it and your contact details. Reports about private or intimate content are handled first: we aim to block them within 24 hours. You should also report the file to TeraBox. In India you can report at <a href='https://cybercrime.gov.in'>cybercrime.gov.in</a> or call 1930.</p>")
page("404","Page not found","Page not found.","<h1>Page not found</h1><p><a href='/'>Go to the player</a></p>",index=False)

# Blog: only files in content/published go live. Drafts stay private.
def inline(t):
    t=html.escape(t,quote=False)
    t=re.sub(r"\*\*(.+?)\*\*",r"<b>\1</b>",t)
    return re.sub(r"\[([^\]]+)\]\((https?://[^)\s\"]+|/[^)\s\"]*)\)",r'<a href="\2">\1</a>',t)
def markdown(text):
    out=[]
    for block in re.split(r"\n\s*\n",text.strip()):
        lines=block.strip().splitlines()
        if block.startswith("## "): out.append(f"<h2>{inline(block[3:])}</h2>")
        elif all(l.startswith("- ") for l in lines): out.append("<ul>"+"".join(f"<li>{inline(l[2:])}</li>" for l in lines)+"</ul>")
        elif all(re.match(r"\d+\. ",l) for l in lines): out.append("<ol>"+"".join(f"<li>{inline(l.split('. ',1)[1])}</li>" for l in lines)+"</ol>")
        elif all(l.startswith("|") for l in lines):
            rows=[[inline(c.strip()) for c in l.strip().strip("|").split("|")] for l in lines]
            if lines[0].startswith("| |"): rows[0]=[""]+[c for c in rows[0] if c]
            assert len({len(r) for r in rows})==1, ("uneven table",lines[0])
            head=rows[0]; wide=' class="cards"' if len(head)>3 else ""
            cell=lambda n,k,c: f"<th>{c}</th>" if n==0 else f'<td data-label="{html.escape(re.sub("<[^>]+>","",head[k]))}">{c}</td>'
            out.append(f'<div class="table"><table{wide}>'+"".join("<tr>"+"".join(cell(n,k,c) for k,c in enumerate(r))+"</tr>" for n,r in enumerate(rows))+"</table></div>")
        else: out.append(f"<p>{inline(' '.join(lines))}</p>")
    return "\n".join(out)
CTA='<p class="cta"><a href="/">▶ Play Your TeraBox Video Now</a></p>'
shutil.rmtree("public/blog",ignore_errors=True); os.makedirs("public/blog")
posts=[]
MOVED=("what-is-playtera-in-2027","what-is-linkplay-in-2027")   # now /playtera and /linkplay, so two pages do not compete
for f in glob.glob("content/posts/*.md"):
    if os.path.basename(f)[:-3] in MOVED: continue
    head,body=open(f,encoding="utf-8-sig").read().split("\n---\n",1)
    m=dict(l.split(": ",1) for l in head.splitlines() if ": " in l)
    if m["date"]<=TODAY: posts.append((m["date"],os.path.basename(f)[:-3],m,body))
posts.sort(key=lambda p:(p[0],p[1]),reverse=True)
def links(items): return "<ul>"+"".join(f'<li><a href="/blog/{sl}">{html.escape(m["title"])}</a></li>' for _,sl,m,_ in items)+"</ul>"
for i,(date,sl,m,body) in enumerate(posts):
    url=f"{SITE}/blog/{sl}"
    related=(posts[i+1:]+posts[:i])[:4]
    ld=[{"@context":"https://schema.org","@type":"BlogPosting","headline":m["title"],"description":m["description"],"datePublished":date,"mainEntityOfPage":url,"author":{"@type":"Organization","name":NAME},"dateModified":date,"publisher":{"@type":"Organization","name":NAME,"url":SITE+"/"},"image":SITE+"/og.png"},
        {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":n+1,"name":t,"item":u} for n,(t,u) in enumerate([("Home",SITE+"/"),("Blog",SITE+"/blog"),(m["title"],url)])]}]
    page("blog/"+sl,m["title"],m["description"],f'''<p class="crumbs"><a href="/">Home</a> › <a href="/blog">Blog</a></p><h1>{html.escape(m["title"])}</h1><p class="date">Published {date}</p>
{CTA}
{markdown(body)}
<div class="ad" data-ad></div>
{CTA}'''+("<h2>Related guides</h2>"+links(related) if related else ""),ld,date=date,kind="article")
page("blog","TeraBox Guides 2027 | TeraBoxViral Blog","Guides to playing, saving and fixing TeraBox videos on phone and PC, plus honest comparisons of TeraBox players.","<h1>TeraBox guides</h1><p>How to play, save and fix TeraBox videos, and how the main players compare.</p><div class='posts'>"+"".join(f'<a href="/blog/{sl}"><b>{html.escape(m["title"])}</b><span>{html.escape(m["description"])}</span></a>' for _,sl,m,_ in posts)+"</div>",index=bool(posts))
guides=[("/blog/"+sl,m["title"],m["description"]) for _,sl,m,_ in posts[:6]]
guides+=[("/how-to-play-terabox-videos","How to Play TeraBox Videos Online (Step by Step)","Copy a share link and play it in your browser."),
         ("/play-terabox-on-android-iphone","Play TeraBox Videos on Android and iPhone","Watch a share link in Chrome or Safari on your phone.")]
LATEST='<div class="posts">'+"".join(f'<a href="{u}"><b>{html.escape(t)}</b><span>{html.escape(d)}</span></a>' for u,t,d in guides)+'</div><p><a href="/blog">View all blog posts</a></p>'

def player(ph,paste,play,files,q,speed,subs,pip,dl,none,tap): return f"""<form id="playForm"><div class="field"><input id="link" type="text" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="{ph}" aria-label="{ph}"><button type="button" id="paste">{paste}</button></div>
<button id="play">▶ {play}</button></form>
<p id="msg" role="status"></p></section>
<div class="player" id="player" tabindex="-1"><video id="video" playsinline webkit-playsinline preload="none"></video><span class="spin" aria-hidden="true"></span>
<button type="button" id="bigplay" aria-label="Play">▶</button><button type="button" id="unmute" hidden>🔇 {tap}</button>
<div class="bar"><input id="seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Seek"><button type="button" id="toggle" aria-label="Play">▶</button><span id="time">0:00 / 0:00</span><span class="gap"></span><button type="button" id="mute" aria-label="Mute">🔊</button><button type="button" id="quieter" aria-label="Volume down">−</button><span id="vol">100%</span><button type="button" id="louder" aria-label="Volume up">+</button><button type="button" id="full" aria-label="Full screen (Premium)">⛶</button></div></div>
<select id="files" aria-label="{files}" hidden></select>
<div class="tools" id="tools" hidden><label>{q} <select id="quality"></select></label>
<label>{speed} <select id="speed"><option>0.5</option><option>0.75</option><option selected>1</option><option>1.25</option><option>1.5</option><option>2</option></select></label>
<label class="filebtn">{subs}<input id="subs" type="file" accept=".srt,.vtt"></label><button type="button" id="pip">{pip}</button>
<a id="download" data-label="⬇ {dl}" data-none="{none}" rel="noopener noreferrer nofollow">⬇ {dl}</a></div>
<div class="ad" data-ad></div>"""
PLAYER_JS='<script src="/player.js" defer></script>'
ALT=f'<link rel="alternate" hreflang="en" href="{SITE}/"><link rel="alternate" hreflang="hi" href="{SITE}/hi"><link rel="alternate" hreflang="x-default" href="{SITE}/">'
site_ld={"@context":"https://schema.org","@type":"WebSite","name":NAME,"url":SITE+"/"}
page("index","TeraBox Player & Downloader Online 2027 | TeraBoxViral",
"Paste a TeraBox share link to watch the video online free. No app and no login. Download with Premium from ₹10. Works on Android, iPhone and PC.",
f"""<section class="hero"><h1>TeraBox Player &amp; Downloader Online 2027</h1>
<p class="sub">100% Working TeraBox video player. Watch TeraBox videos &amp; movies online at high quality.</p>
{player("Paste TeraBox video link","Paste","Play Video","Choose a video","Quality","Speed","Subtitles","Mini player","Download","Download not available for this video","Tap for sound")}
<h2>How to play a TeraBox link</h2>
<ol><li>In TeraBox, choose Share and copy the link.</li><li>Press Paste in the box above.</li><li>The video starts by itself.</li></ol>
<h2>What you can do with this TeraBox player</h2>
<ul class="features"><li><b>Watch without the app</b>No install, TeraBox account or login needed.</li><li><b>Download with Premium</b>Save the file when TeraBox provides a link. From ₹10.</li><li><b>Full screen with Premium</b>Watch on your whole screen. From ₹10.</li><li><b>Choose the quality</b>360p to save data, 480p for a sharper picture.</li><li><b>Change the speed</b>From 0.5x to 2x.</li><li><b>Add subtitles</b>Load your own .srt or .vtt file.</li><li><b>Continue watching</b>Paste the link again to start where you stopped.</li></ul>
<h2>How to download a TeraBox video</h2>
<p>Play the video first. Then press <b>Download</b> under the player. If TeraBox gives no link for that file, the button says it is not available. Downloading needs <a href="/premium">Premium</a>, from ₹10 for one day. On a phone, the file goes to your Downloads folder. Read the full <a href="/blog/terabox-downloader-2027">TeraBox downloader guide</a> for iPhone, Android and PC.</p>
<h2>TeraBox link opener, without login</h2>
<p>A TeraBox link often sends you to the app store. Paste it here instead and it opens in your browser, with no account. If a link will not open, the <a href="/terabox-link-opener">TeraBox link opener guide</a> explains each error. Links from <a href="/1024tera">1024tera.com</a> work too.</p>
<h2>TeraBox links that work here</h2>
<p>TeraBox uses many web addresses. The player accepts public share links from:</p>{DOMAINS}
<h2>This player or the TeraBox app?</h2>
<div class="table"><table><tr><th></th><th>TeraBoxViral</th><th>TeraBox app</th></tr><tr><td>Install needed</td><td>No</td><td>Yes</td></tr><tr><td>Watch a public link</td><td>Yes</td><td>Yes</td></tr><tr><td>Open private or password files</td><td>No</td><td>Yes</td></tr><tr><td>Store your own files</td><td>No</td><td>Yes</td></tr></table></div>
<h2>Fix common problems</h2>
<div class="table"><table><tr><th>Problem</th><th>What to do</th></tr><tr><td>Video keeps buffering</td><td>Choose 360p, or switch between Wi-Fi and mobile data</td></tr><tr><td>Link expired or not found</td><td>Ask the sender for a new link</td></tr><tr><td>Black screen</td><td>Update your browser, or try Chrome or Safari</td></tr><tr><td>Download not available</td><td>TeraBox did not return a link. Use the official app</td></tr></table></div>
<p>More help: <a href="/blog/terabox-video-not-playing-fix-2027">fixes for a TeraBox video that will not play</a>.</p>
<h2>Latest blog posts</h2>{LATEST}
<div class="promo"><b>Advertise or partner with us</b><br><a href="mailto:{MAIL}">{MAIL}</a></div>
<h2>Watch on your phone</h2>
<p>The player works in Chrome and Safari. See <a href="/play-terabox-on-android-iphone">playing TeraBox videos on Android and iPhone</a>.</p>
<h2>Guides to TeraBox players</h2><!--topics-->
<h2>Questions</h2>{faq_html}""",[site_ld,app_ld,faq_ld],scripts=PLAYER_JS,alt=ALT)

# Search pages: the same player on top, different text below. One subject each.
DISC="**Disclosure:** we run TeraBoxViral. Details of other sites come from their own pages, checked in December 2026, and can change. We have not speed tested them."
TOPICS=[
("mdiskplay","What Is MDisk? How to Use MDisk Links and MdiskPlay (2027)","What MDisk links are, how to open them, what MdiskPlay does and what to try when an MDisk link does not work.",
"MDisk and MdiskPlay Explained 2027","This player opens TeraBox links. For an mdisk.me link, see the steps under the player.",
"""MDisk is known for its mdisk.me links, which people share in Telegram channels so others can stream a video. The link opens a web page, and that page usually passes the video to a player app on your phone, such as MX Player.

MdiskPlay is something else: an independent website that plays shared video links in a browser. Several apps and sites use similar names, so check the address before you trust one. We are not connected to any of them.

"""+DISC+"""

## How to use an MDisk link

1. Press and hold the mdisk.me link in Telegram and copy it.
2. Open the link in Chrome on an Android phone.
3. If the page asks for a player, get the app from the Play Store only. Do not install a file the page offers.
4. Choose the player when Android asks, and the video starts there.

## MDisk link not working?

People have reported mdisk.me links that time out or do not connect. Try these in order:

- Open the link in another browser.
- Clear the cookies and saved data for that site.
- Switch between Wi-Fi and mobile data.
- Ask the sender for the same video as a TeraBox link, then paste it above.

## What MdiskPlay lists

- TeraBox, MDisk, Diskwala and direct MP4 links
- 720p and 1080p streaming for TeraBox links
- Speed from 0.75x to 2x, and full screen
- Free, with no subscription

## Which player opens which link?

| Link | TeraBoxViral | MdiskPlay (as listed) |
| TeraBox | Yes | Yes |
| mdisk.me | No | Yes |
| Diskwala | No | Yes |
| Your own subtitle file | Yes | Not listed |""",
[("Does TeraBoxViral play MDisk links?","No. It plays public TeraBox links. If you paste an mdisk.me link, it will ask you for a TeraBox link."),("Is MDisk the same as TeraBox?","No. They are separate services with different links. TeraBox is a cloud storage service."),("Do I need MX Player for MDisk?","MDisk pages often open the video in a player app such as MX Player. TeraBox links pasted above play in your browser.")]),
("playtera","What Is PlayTera? How to Use PlayTera.in (2027)","What PlayTera.in is, how to use it step by step, the quality it lists and how it compares with TeraBoxViral.",
"What Is PlayTera? How to Use It 2027","Have a TeraBox link? Paste it below to play it on TeraBoxViral, or read how PlayTera works.",
"""PlayTera (playtera.in) is an independent website that plays public TeraBox links in your browser. It does not host videos and is not run by TeraBox or by us.

"""+DISC+"""

## How to use PlayTera

1. Copy the share link from TeraBox.
2. Open playtera.in and paste the link in the box.
3. Click Play Video and wait a few seconds for the video to load.

## What PlayTera lists

- 360p to 1080p, depending on the original video
- Speed control, full screen and picture-in-picture
- Your own .srt or .vtt subtitle file
- Diskwala links as well as TeraBox links
- No account and no paid plan

## PlayTera and TeraBoxViral side by side

| | PlayTera | TeraBoxViral |
| Highest quality listed | 1080p | 480p |
| Full screen | Yes | With Premium |
| Own subtitle file | Yes | Yes |
| Diskwala links | Yes | No |
| Continue where you stopped | Not listed | Yes |
| Way to remove ads | Not listed | From ₹10 for one day |

## Is PlayTera safe?

It publishes a privacy policy and a DMCA policy. We have not audited the site, so we cannot promise either way. On any player, never type your TeraBox password and never install a file it pushes at you.

## Which one should you use?

Choose PlayTera for 1080p or Diskwala links. Choose TeraBoxViral if 480p is enough, you want the video to continue where you stopped, or you want a cheap one-day pass without ads.""",
[("Is PlayTera free?","Its page lists no paid plan and says no account is needed."),("Is PlayTera an official TeraBox site?","No. It says it is not affiliated with TeraBox."),("Why does a link fail on PlayTera and here?","The file is probably private, deleted, expired or password protected. Ask the sender for a new public link.")]),
("linkplay","What Is LinkPlay? How to Use LinkPlay.in (2027)","What LinkPlay.in is, how to play and download with it, what its Premium costs and how it compares with TeraBoxViral.",
"What Is LinkPlay? How to Use It 2027","Have a TeraBox link? Paste it below to play it on TeraBoxViral, or read how LinkPlay works.",
"""LinkPlay (linkplay.in) is an independent website for watching and downloading videos from public TeraBox links. It is not the official TeraBox service and we do not run it.

"""+DISC+"""

## How to use LinkPlay

1. Copy the public share link from TeraBox.
2. Open linkplay.in and paste the link in the box.
3. Tap Generate.
4. Watch the video, or tap Download to save the original file.

## What LinkPlay lists

- The quality the file was uploaded in, from 480p to 1080p and above
- Downloads in MP4 or MKV
- A Telegram bot, with a 2 GB limit for each video
- A Chrome extension
- Continue watching on the same device

## What does LinkPlay Premium cost?

It lists plans from ₹29 for 7 days up to ₹399 for a year. Premium removes ads and adds folder links, photo links and delivery through Telegram. It is separate from TeraBox Premium and from ours.

## LinkPlay and TeraBoxViral side by side

| | LinkPlay | TeraBoxViral |
| Highest quality listed | 1080p and above | 480p |
| Free downloads | Yes | No, with Premium |
| Folder links | With Premium | Not supported |
| Telegram bot | Yes | No |
| Own subtitle file | Not listed | Yes |
| Shortest paid plan | ₹29 for 7 days | ₹10 for 1 day |

## Which one should you use?

Choose LinkPlay for free downloads, folders or Telegram. Choose TeraBoxViral if you want to add your own subtitles, or you only need one day without ads.""",
[("Is LinkPlay free?","Single videos are free. Folder and photo links need its Premium plan."),("Do I need an account for LinkPlay?","Its page says no app, account or login is needed for single videos."),("Why did my LinkPlay download link stop?","Download links expire after a while. Paste the TeraBox link again to get a new one.")]),
("teracast","What Is TeraCast? How to Use TeraCast (2027)","What TeraCast is, how to stream and download with it, its daily download limit and how it compares with TeraBoxViral.",
"What Is TeraCast? How to Use It 2027","Have a TeraBox link? Paste it below to play it on TeraBoxViral, or read how TeraCast works.",
"""TeraCast (teracast.in) is an independent website that plays and downloads videos from public TeraBox links. It says it does not host or index files, and it is not run by TeraBox or by us.

"""+DISC+"""

## How to use TeraCast

1. Copy the public share link.
2. Open teracast.in and paste it in the box.
3. Stream the video, or download it as an MP4.

## What TeraCast lists

- 360p, 720p and 1080p streaming
- TeraBox, Flezen and Diskwala links
- Folders with more than one file
- 3 free downloads a day, and streaming without a limit
- No login and no paid plan

## TeraCast and TeraBoxViral side by side

| | TeraCast | TeraBoxViral |
| Highest quality listed | 1080p | 480p |
| Downloads | 3 free a day | With Premium |
| Flezen and Diskwala links | Yes | No |
| Own subtitle file | Not listed | Yes |
| Way to remove ads | Not listed | From ₹10 for one day |

## Can TeraCast send video to my TV?

The name suggests casting, but its page describes a browser player, not a TV app. To watch on a TV, open the player in Chrome on a computer and use Chrome's Cast option, or connect the computer with an HDMI cable.

## Which one should you use?

Choose TeraCast for 1080p, folders or a few free downloads. Choose TeraBoxViral if you want your own subtitles or a one-day pass without ads.""",
[("Is TeraCast free?","Its page lists no paid plan. It limits free downloads to 3 a day."),("Is TeraCast an official TeraBox site?","No. It says it is not affiliated with TeraBox."),("Does TeraCast need an app?","No. It says it works in the browser without an app or login.")]),
("terabox","What Is TeraBox? How to Use It (2027 Guide)","What TeraBox is, how to upload, share and watch files, what the free plan gives you and what to know before you use it.",
"What Is TeraBox? How to Use It 2027","Someone sent you a TeraBox link? Paste it below and watch it without the app.",
"""TeraBox is a cloud storage service. You upload photos, videos and documents, open them from any device, and share them with a link. We are an independent player for those links, not TeraBox.

## How to start with TeraBox

1. Install the TeraBox app, or open the TeraBox website on a computer.
2. Create an account with your email or phone number.
3. Press the upload button and choose your files.
4. Keep the app open until a large upload finishes.

## How to share a file

1. Select the file in TeraBox and choose Share.
2. Create a link, and add a password if the file is private.
3. Send the link. Anyone who has it can open the file, so share private files carefully.

## How to watch a TeraBox link

| Way | Good for | What you need |
| Paste it above | A quick look at one video | Only a browser |
| TeraBox app | Private and password files | The app and an account |
| TeraBox website | Watching on a computer | Often an account |

## What you get for free

TeraBox advertises 1024 GB (1 TB) of free storage. TechRadar lists a 4 GB limit for each file on the free plan, and slower transfers than on Premium. Check the TeraBox website for the current offer.

## Before you store something important

- Keep a second copy somewhere else.
- Use a password you do not use on other sites.
- Do not store identity papers or private photos without a password on the link.

Read more in our guide to [watching TeraBox without the app](/how-to-play-terabox-videos).""",
[("Is TeraBox free?","Yes, there is a free plan. A paid TeraBox Premium plan adds more features."),("Can I delete a link I shared?","Yes. Open the shared links list in TeraBox and cancel the link. It stops working for everyone."),("Is TeraBoxViral part of TeraBox?","No. TeraBoxViral is an independent website.")]),
("terabox-player-online","TeraBox Player Online: How It Works and How to Use It (2027)","How an online TeraBox player works, how to use it on Android, iPhone and PC, and how to choose a safe one.",
"TeraBox Player Online 2027","Paste a TeraBox link. The video starts by itself, with no app and no login.",
"""An online TeraBox player is a web page that plays a TeraBox video from its share link. You do not install the app or save the whole file first.

## How does it work?

You paste a link. The player reads the public share page, finds the video stream and plays it in your browser. The file stays on TeraBox's servers. That is why a deleted, private or password-protected file cannot be played.

## How to use it on your device

| Device | Browser | Good to know |
| Android | Chrome | Press Mini player to keep watching while you use other apps |
| iPhone and iPad | Safari | Tap the sound button if the video starts silently |
| Windows and Mac | Chrome, Edge or Safari | Space pauses, and the arrow keys skip 10 seconds |

## How to choose a safe online player

- It never asks for your TeraBox password.
- It does not make you install an .apk, an .exe or a browser extension.
- It says who runs it and how to report a link.
- It tells you the price before you pay.

## Online player or app?

An online player is faster for one public video. The TeraBox app is better if you upload files, open private shares or keep videos for later.

## How much data does a video use?

Lower quality uses less data. Choose 360p in the Quality menu on mobile data, and 480p on Wi-Fi.

Compare the options in [best TeraBox players for 2027](/blog/best-terabox-player-2027).""",
[("Is the online player free?","Yes, watching is free and shows ads. Premium removes ads and adds full screen and downloads, from ₹10 for one day."),("Can it play a private TeraBox file?","No. Ask the owner for a public link, or open it in the TeraBox app."),("Does the video continue if I close the page?","Paste the same link again in the same browser and it starts where you stopped.")]),
("teraboxdownloaders","TeraBox Downloaders Compared: 4 Ways to Save a File (2027)","Four ways to download from TeraBox, what each one costs, and how to spot a fake TeraBox downloader.",
"TeraBox Downloaders Compared 2027","Paste a link below to watch free. Download with Premium, from ₹10.",
"""There are four common ways to save a file from TeraBox. The right one depends on the file size, your device and how often you download. Save only files that are yours or that the owner lets you keep.

"""+DISC+"""

## The four ways

| Way | Best for | Watch out for |
| TeraBox app | Large files and private shares | You need an account, and free speed is limited |
| Browser downloader | One public video | Links expire, so download soon after you paste |
| Telegram bot | People who already use Telegram | Size limits, and fake bots with similar names |
| Browser extension | Many files on a computer | It can read the pages you visit |

## What browser downloaders offer

| Site | Downloads | Price listed |
| TeraBoxViral | With Premium | From ₹10 for 1 day |
| LinkPlay | Free for single videos | Premium from ₹29 for 7 days |
| TeraCast | 3 free a day | No paid plan listed |
| PlayTera | Download links | No paid plan listed |

## How to download here

1. Paste the link above and wait for the video to start.
2. Look at the Download button. If TeraBox gives no link for that file, the button says so before you pay.
3. Press Download. Without Premium, you see the plans first.

## How to spot a fake downloader

- It gives you an .apk or .exe instead of a video.
- It asks for your TeraBox password.
- It wants you to turn off your antivirus.
- It promises free TeraBox Premium.

For where the file goes on each device, read [how to save a TeraBox video](/blog/terabox-downloader-2027).""",
[("Which TeraBox downloader is free?","LinkPlay lists free downloads for single videos and TeraCast lists 3 free downloads a day. Here, watching is free and downloading needs Premium."),("Why is my TeraBox download slow?","Free TeraBox links are speed limited. Use Wi-Fi and download one file at a time."),("Can I download a whole folder?","Not here. LinkPlay lists folder links with its Premium, and the TeraBox app can save folders.")]),
("terabox-link-opener","TeraBox Link Opener: Open Any Public Link Online (2027)","Open a TeraBox link in your browser without the app or login. Which links open, how to read a link, and what each error means.",
"TeraBox Link Opener 2027","Paste a TeraBox link below. It opens here and plays, with no app and no login.",
"""A TeraBox link opener opens a share link without sending you to the app store. Paste the link above and the video plays on this page.

## How to open a TeraBox link

1. Press and hold the link and choose Copy. A normal tap may open the app store.
2. Press Paste above.
3. The video opens and starts by itself.

## What a TeraBox link looks like

| The link has | What it is | Opens here? |
| /s/1AbC... | A normal share link | Yes |
| ?surl=AbC... | The same share, longer form | Yes |
| 1024tera.com | A TeraBox address | Yes, [see all](/1024tera) |
| /main | Someone's own account | No |
| bit.ly | A short link | Open it first, then copy the address |

## Why will my link not open?

| Message | What it usually means | What to do |
| Paste a valid TeraBox share link | The address is cut off or is not TeraBox | Copy the whole link again |
| No video found | The file is private, deleted, expired or not a video | Ask for a new public link |
| Too many links | You opened many links quickly | Wait a few minutes |
| Player service is busy | The service did not answer | Press Play Video again |

## Can it open a link with a password?

No. Open it in the TeraBox app or website and enter the password there. Never give the password to a site that claims to unlock links.

## Can it open a folder?

This player opens videos, not a whole folder of mixed files. Ask the sender to share the video by itself, or use the TeraBox app.""",
[("Do I need to log in to open a TeraBox link?","No. Public links open here without a TeraBox account."),("Is it safe to open a TeraBox link here?","The video plays in your browser and nothing is installed. Do not open links from people you do not trust, and never type your TeraBox password on another site."),("Can I open TeraBox links from Telegram?","Yes. Press and hold the link in Telegram, copy it and paste it here.")]),
("1024tera","What Is 1024Tera? Play 1024tera.com Links Online (2027)","What 1024tera.com links are, how they relate to TeraBox, how to play them online and how to check a TeraBox address is real.",
"1024Tera Links: What They Are and How to Play Them 2027","Got a 1024tera.com link? Paste it below and it plays here.",
"""1024tera.com is one of the web addresses used for TeraBox share links. The name matches the 1024 GB of free storage that TeraBox advertises. A 1024tera link opens the same kind of shared file as a terabox.com link.

## How to play a 1024tera link

1. Copy the whole link, including https.
2. Press Paste above.
3. The video starts by itself. You do not need the app or a login.

## Why does TeraBox use so many addresses?

Shares can appear on several addresses, and an old link may use one you have not seen before. This player accepts links from the addresses below, so you do not need to change the link yourself.

SUPPORTED

## How to check that a link is real

- Read the part before the first single slash. In https://1024tera.com/s/1AbC, that is 1024tera.com.
- Watch for extra letters, such as 1024terra or terabox-login.
- A real share page never asks for your card number to show a video.
- If the page offers an .apk file, close it. Get the TeraBox app from the Play Store or App Store.

## 1024tera link not working?

- Copy the link again. Chat apps sometimes cut off long links.
- Ask the sender if the file was deleted or made private.
- Try another browser, or switch between Wi-Fi and mobile data.
- Read [every fix for a video that will not play](/blog/terabox-video-not-playing-fix-2027).""",
[("Is 1024tera the same as TeraBox?","It is an address used for TeraBox share links. The link opens a file stored on TeraBox."),("Can I replace 1024tera.com with terabox.com in a link?","You do not need to. Paste the link as you received it."),("Is 1024tera safe?","The address is used by TeraBox, but any person can share any file. Do not install files that a stranger sends you.")]),
]
EN_PLAYER=player("Paste TeraBox video link","Paste","Play Video","Choose a video","Quality","Speed","Subtitles","Mini player","Download","Download not available for this video","Tap for sound")
def topic_links(skip=""): return '<ul class="domains topics">'+"".join(f'<li><a href="/{t[0]}">{html.escape(t[3].replace(" 2027",""))}</a></li>' for t in TOPICS if t[0]!=skip)+"</ul>"
for slug,title,desc,h1,sub,text,qa in TOPICS:
    qa_ld={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in qa]}
    crumb={"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":SITE+"/"},{"@type":"ListItem","position":2,"name":h1,"item":f"{SITE}/{slug}"}]}
    page(slug,title,desc,f"""<section class="hero"><h1>{html.escape(h1)}</h1>
<p class="sub">{html.escape(sub)}</p>
{EN_PLAYER}
{markdown(text).replace("<p>SUPPORTED</p>",DOMAINS)}
<h2>Questions</h2>{"".join(f"<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>" for q,a in qa)}
<h2>More guides</h2>{topic_links(slug)}""",[qa_ld,crumb],scripts=PLAYER_JS)

home=open("public/index.html",encoding="utf-8").read()
open("public/index.html","w",encoding="utf-8").write(home.replace("<!--topics-->",topic_links()))

hi_faq=[("TeraBox क्या है?","TeraBox एक क्लाउड स्टोरेज सेवा है। लोग इसमें फोटो, वीडियो और फाइलें रखते हैं और लिंक से शेयर करते हैं।"),
("क्या TeraBox ऐप के बिना वीडियो चल सकता है?","हां। पब्लिक शेयर लिंक यहां पेस्ट करें और वीडियो चलाएं दबाएं।"),
("क्या लॉगिन करना जरूरी है?","वीडियो देखने के लिए नहीं। लॉगिन सिर्फ Premium खरीदने के लिए चाहिए।"),
("क्या वीडियो डाउनलोड हो सकता है?","हां, Premium के साथ, ₹10 से। जब TeraBox उस फाइल का डाउनलोड लिंक देता है, तब वीडियो के नीचे डाउनलोड बटन दिखता है। वही फाइल सेव करें जिसे रखने की आपको अनुमति है।"),
("मेरा लिंक क्यों नहीं चल रहा?","लिंक एक्सपायर, डिलीट या पासवर्ड वाला हो सकता है। भेजने वाले से नया लिंक मांगें।"),
("क्या यह TeraBox की आधिकारिक वेबसाइट है?","नहीं। TeraBoxViral एक स्वतंत्र वेबसाइट है और TeraBox से जुड़ी नहीं है।")]
page("hi","TeraBox वीडियो प्लेयर ऑनलाइन 2027: बिना ऐप देखें | TeraBoxViral","TeraBox लिंक पेस्ट करें और वीडियो ब्राउज़र में मुफ्त देखें। डाउनलोड Premium में, ₹10 से। ऐप और लॉगिन की जरूरत नहीं। Android, iPhone और PC पर चलता है।",
f"""<section class="hero"><h1>TeraBox वीडियो प्लेयर और डाउनलोडर 2027</h1>
<p class="sub">TeraBox लिंक पेस्ट करें और बिना ऐप के वीडियो देखें।</p>
{player("TeraBox लिंक डालें","पेस्ट","वीडियो चलाएं","वीडियो चुनें","क्वालिटी","स्पीड","सबटाइटल","मिनी प्लेयर","डाउनलोड","इस वीडियो का डाउनलोड उपलब्ध नहीं है","आवाज़ के लिए टैप करें")}
<h2>TeraBox वीडियो कैसे देखें?</h2>
<ol><li>TeraBox लिंक को दबाकर रखें और कॉपी करें।</li><li>ऊपर वाले बॉक्स में पेस्ट करें।</li><li>वीडियो अपने आप चलने लगेगा।</li></ol>
<h2>TeraBox वीडियो कैसे डाउनलोड करें?</h2>
<p>पहले वीडियो चलाएं। अगर TeraBox डाउनलोड लिंक देता है, तो वीडियो के नीचे डाउनलोड बटन दिखेगा। डाउनलोड के लिए <a href="/premium">Premium</a> चाहिए, ₹10 से। फाइल आपके फोन के Downloads फोल्डर में जाती है।</p>
<h2>वीडियो नहीं चल रहा?</h2>
<ul><li>पूरा लिंक दोबारा कॉपी करें। वह https से शुरू होना चाहिए।</li><li>वीडियो रुक रहा है तो 360p चुनें।</li><li>Wi-Fi और मोबाइल डेटा बदलकर देखें।</li><li>लिंक एक्सपायर हो तो भेजने वाले से नया लिंक मांगें।</li></ul>
<h2>कौन से लिंक चलते हैं?</h2>{DOMAINS}
<h2>सवाल और जवाब</h2>{"".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q,a in hi_faq)}
<p><a href="/" hreflang="en">English version</a></p>""",scripts=PLAYER_JS,lang="hi",alt=ALT)

for stale in ("public/ads.txt","public/what-is-terabox.html","public/terabox-video-not-playing.html","schema.sql","functions/api/config.js","functions/api/restore.js","functions/api/premium-status.js"):   # old files that are no longer used
    if os.path.exists(stale): os.remove(stale)
newest=max([UPDATED]+[d for _,d in urls if d])
def entry(u,d):
    d=newest if u in (SITE+"/",SITE+"/blog") else d or UPDATED
    langs="".join(f'\n    <xhtml:link rel="alternate" hreflang="{l}" href="{h}"/>' for l,h in (("en",SITE+"/"),("hi",SITE+"/hi"),("x-default",SITE+"/"))) if u in (SITE+"/",SITE+"/hi") else ""
    return f"  <url>\n    <loc>{u}</loc>\n    <lastmod>{d}</lastmod>{langs}\n  </url>\n"
FIRST=["/","/hi","/premium"]+["/"+t[0] for t in TOPICS]+["/how-to-play-terabox-videos","/play-terabox-on-android-iphone","/blog"]
def rank(u):
    p=u[len(SITE):]; return (FIRST.index(p) if p in FIRST else 50 if p.startswith("/blog/") else 90,p)
urls=sorted(dict(urls).items(),key=lambda x:rank(x[0]))
open("public/sitemap.xml","w",encoding="utf-8").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+"".join(entry(u,d) for u,d in urls)+"</urlset>\n")
open("public/robots.txt","w",encoding="utf-8").write(f"User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {SITE}/sitemap.xml\n")
open("public/site.webmanifest","w",encoding="utf-8").write(json.dumps({"name":NAME,"short_name":NAME,"start_url":"/","id":"/","display":"standalone","theme_color":"#facc15","background_color":"#f9fafb","icons":[{"src":f"/android-chrome-{s}.png","sizes":s,"type":"image/png"} for s in ("192x192","512x512")]}))

