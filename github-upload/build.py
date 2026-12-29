import json, datetime, html, re, os, glob, shutil
SITE="https://teraboxviral.in"; NAME="TeraBoxViral"; MAIL="videobusiness218@gmail.com"; TODAY=datetime.date.today().isoformat()
ADSENSE="ca-pub-3787284122309300"   # your AdSense publisher ID, "" to switch ads off
GOOGLE_VERIFY=""                    # Search Console "HTML tag" code, if you use that method
NOTE="TeraBoxViral is an independent website. It is not affiliated with or endorsed by TeraBox or its owners."
urls=[]
HEAD_EXTRA=(f'<meta name="google-adsense-account" content="{ADSENSE}">' if ADSENSE else "")+(f'<meta name="google-site-verification" content="{GOOGLE_VERIFY}">' if GOOGLE_VERIFY else "")

def page(slug,title,desc,body,schema=None,index=True,scripts="",date=None,lang="en-IN",alt="",kind="website"):
    url=SITE+"/"+("" if slug=="index" else slug)
    if index: urls.append((url,date))
    ld="".join(f'<script type="application/ld+json">{json.dumps(s)}</script>' for s in (schema or []))
    robots="index, follow" if index else "noindex"
    open(f"public/{slug}.html","w",encoding="utf-8").write(f'''<!DOCTYPE html>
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
<a href="/">Player</a><a href="/hi" hreflang="hi" lang="hi">हिन्दी</a><a href="/blog">Blog</a><a href="/how-to-play-terabox-videos">How to play</a><a href="/play-terabox-on-android-iphone">Phone guide</a><a href="/about">About</a><a href="/contact">Contact</a><a href="/privacy-policy">Privacy</a><a href="/terms">Terms</a>
<a href="/refund-policy">Cancellation &amp; refunds</a><a href="/shipping-policy">Shipping</a><a href="/copyright-and-abuse">Copyright &amp; abuse</a></nav></footer>
<script src="/premium.js" defer></script><script src="/ads.js" defer></script>{scripts}
</body></html>
''')

faqs=[('What is TeraBox?','TeraBox is a cloud storage service. People use it to back up photos, videos and documents and to share them with a link.'),
('What are the main features of TeraBox?','Cloud backup, file sharing by link, access from phone and computer, and in-app video playback. The TeraBox app also offers AI tools and paid Premium plans.'),
('How much free storage does TeraBox give?','TeraBox advertises 1024 GB (1 TB) of free cloud storage. Check the TeraBox app or website for the current offer and limits.'),
('Is TeraBox free to use?','There is a free plan, and a paid TeraBox Premium plan with extra features. TeraBox Premium is separate from TeraBoxViral Premium.'),
('What is a TeraBox link?','It is a share link to a file stored on TeraBox. Paste a public video link into the box above to watch it here.'),
('How can I watch a TeraBox video online?','Copy the share link, paste it into the box on this page and press Play Video.'),
("Can I download a TeraBox video here?","Yes, with Premium, from ₹10 for one day. A Download button appears under the video when TeraBox provides a download link for the file. Watching is free. Save only files you are allowed to keep."),
("What video quality can I watch?","360p and 480p, when TeraBox provides them for that video. Use the Quality menu under the player to switch."),
("Can I add subtitles?","Yes. Press Subtitles and choose an .srt or .vtt file from your device. The file stays in your browser."),
("Can I play a TeraBox video without the app?","Yes. Paste a public share link into the box and press Play. The video plays in your browser."),
("Why will my link not play?","The link may be expired, deleted, or password protected. Ask the sender for a fresh public link."),
("Does TeraBoxViral store videos?","No. We do not host or upload files. The video is streamed from the share link you paste."),
("What does Premium change?","Premium removes ads on this website and lets you download videos until your plan ends. A download needs a link from TeraBox, so a few files cannot be saved. It is not a TeraBox subscription."),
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
<ol><li>Press and hold the link and choose Copy. Do not tap it, because that may open the app store.</li><li>Open the <a href="/">player</a> and press Paste.</li><li>Press Play Video.</li></ol>
<h2>What the player controls do</h2>
<div class="table"><table><tr><th>Control</th><th>Use it to</th></tr><tr><td>Quality</td><td>Switch between 360p and 480p. Choose 360p to save data</td></tr><tr><td>Speed</td><td>Play from 0.5x to 2x</td></tr><tr><td>Subtitles</td><td>Load your own .srt or .vtt file</td></tr><tr><td>Mini player</td><td>Keep watching in a small window while you do something else</td></tr><tr><td>Download</td><td>Save the file with Premium, when TeraBox provides a link</td></tr></table></div>
<p>If you close the page, paste the same link later on the same browser and the video continues where you stopped.</p>
<h2>Links the player accepts</h2><p>Share links from these addresses:</p>{DOMAINS}
<h2>Links that do not work</h2><ul><li>Password-protected shares</li><li>Private files that were never shared</li><li>Deleted or expired files</li><li>Photos and documents, because this is a video player</li></ul>
<p>Still stuck? See <a href="/blog/terabox-video-not-playing-fix-2027">every fix for a TeraBox video that will not play</a>.</p>""")
page("play-terabox-on-android-iphone","Play TeraBox Videos on Android and iPhone Without the App","Watch a TeraBox share link on Android or iPhone without the app. Steps for Chrome and Safari, saving the file and using less data.",
"""<h1>TeraBox videos on Android and iPhone</h1><p>Both phones can play a TeraBox link in the browser they already have.</p>
<h2>Android</h2><ol><li>Press and hold the link and choose Copy link.</li><li>Open <a href="/">the player</a> in Chrome.</li><li>Press Paste, then Play Video.</li></ol><p>Press Mini player to keep the video on screen while you use other apps.</p>
<h2>iPhone and iPad</h2><ol><li>Press and hold the link and tap Copy.</li><li>Open <a href="/">the player</a> in Safari.</li><li>Tap Paste and allow it when Safari asks, then tap Play Video.</li></ol>
<h2>Add the player to your home screen</h2><p>In Chrome, open the menu and choose Add to Home screen. In Safari, tap Share, then Add to Home Screen. It opens like an app but takes almost no space.</p>
<h2>Where downloads go</h2><p>Downloading is part of <a href="/premium">Premium</a>. On Android, look in Files, then Downloads. On iPhone, look in the Files app, then Downloads. To move a video to Photos, open it, tap Share and choose Save Video.</p>
<h2>Use less mobile data</h2><p>Choose 360p in the Quality menu before a long video, and leave downloads for Wi-Fi.</p>""")

page("premium","Premium: No Ads and Video Downloads | TeraBoxViral","Watch without ads and download TeraBox videos on TeraBoxViral. Plans for 1, 7 or 30 days, from ₹10.",
"""<h1 id="title">Premium: no ads and downloads</h1><p id="status">Choose a plan.</p>
<div class="plans" id="plans"><button data-plan="day" data-name="1 Day">1 Day<b>₹10</b></button><button data-plan="week" data-name="7 Days">7 Days<b>₹60</b></button><button data-plan="month" data-name="30 Days">30 Days<b>₹200</b></button></div>
<p id="haveAccount">Already a Premium user? <a href="/account">Log in</a></p>
<form id="payForm" class="stack" hidden><p class="chosen"><b id="chosen"></b> <button type="button" id="change" class="link">Change plan</button></p><p id="as" hidden></p>
<fieldset id="fields"><input id="email" type="email" required autocomplete="email" placeholder="Email" aria-label="Email"><input id="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password" placeholder="Password (8+ characters)" aria-label="Password"><input id="confirm" type="password" required minlength="8" maxlength="128" autocomplete="new-password" placeholder="Enter password again" aria-label="Enter password again"><button type="button" id="forgot" class="link">Forgot password?</button></fieldset>
<button id="pay">Pay</button></form>
<p id="msg" role="status"></p>
<h2>What you get with Premium</h2>
<ul class="perks"><li><b>🚫 No ads</b>Watch without ads on this website.</li><li><b>⬇️ Download videos</b>Save a video to your phone or computer, when TeraBox provides a download link for it.</li><li><b>📱 Use it on any device</b>Log in with the same email and password.</li><li><b>✅ Pay once</b>No auto-renewal. Your plan simply ends on its last day.</li></ul>
<h2>Free or Premium?</h2>
<div class="table compare"><table><tr><th>Feature</th><th>Free</th><th>Premium</th></tr><tr><td>Watch TeraBox videos</td><td>Yes</td><td>Yes</td></tr><tr><td>Quality, speed and subtitles</td><td>Yes</td><td>Yes</td></tr><tr><td>No ads</td><td>No</td><td><b>Yes</b></td></tr><tr><td>Download videos</td><td>No</td><td><b>Yes</b></td></tr></table></div>
<p class="small">One-time payment, no auto-renewal. By paying you accept our <a href="/terms">terms</a> and <a href="/refund-policy">refund policy</a>.</p>""",
scripts='<script src="https://checkout.razorpay.com/v1/checkout.js" defer></script><script src="/checkout.js" defer></script>')

page("account","Login | TeraBoxViral","Log in to your TeraBoxViral Premium account.",
"""<h1>Your account</h1>
<form id="loginForm" class="stack" hidden><input id="email" type="email" required autocomplete="email" placeholder="Email" aria-label="Email"><input id="password" type="password" required autocomplete="current-password" placeholder="Password" aria-label="Password">
<button>Log in</button><button type="button" id="forgot" class="link">Forgot password?</button><p>New here? Your account is created after you <a href="/premium">buy Premium</a>.</p></form>
<div id="signedIn" hidden><p>Signed in as <b id="who"></b></p><p id="plan"></p><p class="cta"><a id="renew" href="/premium" hidden>Renew Premium</a></p><button id="logout" class="second">Log out</button></div>
<p id="msg" role="status"></p>""",index=False,scripts='<script src="/account.js" defer></script>')

def legal(slug,title,body): page(slug,f"{title} | TeraBoxViral",f"{title} for TeraBoxViral.",f"<h1>{title}</h1><p class='small'>Last updated {TODAY}</p>{body}")
legal("about","About",f"<p>TeraBoxViral is a browser video player and downloader for public TeraBox share links. {NOTE}</p><h2>What we do</h2><p>You paste a link. We ask a streaming provider for the video address and play it in your browser. We do not host, index or list videos, and you cannot search for videos here.</p><h2>How the site is paid for</h2><p>Free visitors see ads. <a href='/premium'>Premium</a> removes them and adds downloads, from ₹10 for one day.</p><h2>How we write our guides</h2><p>When we compare other players, we say that we run this site. We take details from each site's own pages and do not claim tests we have not done. If something is wrong, email {MAIL} and we will correct it.</p><h2>Problem links</h2><p>Report a link on our <a href='/copyright-and-abuse'>copyright and abuse page</a>.</p>")
legal("contact","Contact",f"<p>Email <a href='mailto:{MAIL}'>{MAIL}</a> for support, payments or complaints. For payments include your payment ID.</p>")
legal("privacy-policy","Privacy Policy",f"<p>We send the link you paste to our streaming provider to find the video. Our host processes IP addresses for security and rate limiting. Razorpay processes payments and receives your contact and payment details. Your email, login and plan history are stored with Google Firebase. Firebase stores your password in protected form; we do not keep a copy. If you start a payment and do not finish it, no account is made, and the email and encrypted password you entered are deleted after about 3 days. A cookie keeps you logged in for 30 days. Your browser also remembers where you stopped in a video; we do not receive this. Advertising partners may use cookies. To ask about your data, email {MAIL}.</p>")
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
for f in glob.glob("content/posts/*.md"):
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

def player(ph,paste,play,files,q,speed,subs,pip,dl): return f"""<form id="playForm"><div class="field"><input id="link" type="url" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" enterkeyhint="go" required placeholder="{ph}" aria-label="{ph}"><button type="button" id="paste">{paste}</button></div>
<button id="play">▶ {play}</button></form>
<p id="msg" role="status"></p></section>
<video id="video" controls playsinline preload="none"></video>
<select id="files" aria-label="{files}" hidden></select>
<div class="tools" id="tools" hidden><label>{q} <select id="quality"></select></label>
<label>{speed} <select id="speed"><option>0.5</option><option>0.75</option><option selected>1</option><option>1.25</option><option>1.5</option><option>2</option></select></label>
<label class="filebtn">{subs}<input id="subs" type="file" accept=".srt,.vtt"></label><button type="button" id="pip">{pip}</button>
<a id="download" data-label="⬇ {dl}" target="_blank" rel="noopener noreferrer nofollow" hidden>⬇ {dl}</a></div>
<div class="ad" data-ad></div>"""
PLAYER_JS='<script src="/player.js" defer></script>'
ALT=f'<link rel="alternate" hreflang="en" href="{SITE}/"><link rel="alternate" hreflang="hi" href="{SITE}/hi"><link rel="alternate" hreflang="x-default" href="{SITE}/">'
site_ld={"@context":"https://schema.org","@type":"WebSite","name":NAME,"url":SITE+"/"}
page("index","TeraBox Player & Downloader Online 2027 | TeraBoxViral",
"Paste a TeraBox share link to watch the video online free. No app and no login. Download with Premium from ₹10. Works on Android, iPhone and PC.",
f"""<section class="hero"><h1>TeraBox Player &amp; Downloader Online 2027</h1>
<p class="sub">100% Working TeraBox video player. Watch TeraBox videos &amp; movies online at high quality.</p>
{player("Paste TeraBox video link","Paste","Play Video","Choose a video","Quality","Speed","Subtitles","Mini player","Download")}
<h2>How to play a TeraBox link</h2>
<ol><li>In TeraBox, choose Share and copy the link.</li><li>Paste it in the box above.</li><li>Press Play Video.</li></ol>
<h2>What you can do with this TeraBox player</h2>
<ul class="features"><li><b>Watch without the app</b>No install, TeraBox account or login needed.</li><li><b>Download with Premium</b>Save the file when TeraBox provides a link. From ₹10.</li><li><b>Choose the quality</b>360p to save data, 480p for a sharper picture.</li><li><b>Change the speed</b>From 0.5x to 2x.</li><li><b>Add subtitles</b>Load your own .srt or .vtt file.</li><li><b>Continue watching</b>Paste the link again to start where you stopped.</li></ul>
<h2>How to download a TeraBox video</h2>
<p>Play the video first. If TeraBox gives a download link, a <b>Download</b> button appears under the player with the file size. Downloading needs <a href="/premium">Premium</a>, from ₹10 for one day. On a phone, the file goes to your Downloads folder. Read the full <a href="/blog/terabox-downloader-2027">TeraBox downloader guide</a> for iPhone, Android and PC.</p>
<h2>TeraBox links that work here</h2>
<p>TeraBox uses many web addresses. The player accepts public share links from:</p>{DOMAINS}
<h2>This player or the TeraBox app?</h2>
<div class="table"><table><tr><th></th><th>TeraBoxViral</th><th>TeraBox app</th></tr><tr><td>Install needed</td><td>No</td><td>Yes</td></tr><tr><td>Watch a public link</td><td>Yes</td><td>Yes</td></tr><tr><td>Open private or password files</td><td>No</td><td>Yes</td></tr><tr><td>Store your own files</td><td>No</td><td>Yes</td></tr></table></div>
<h2>Fix common problems</h2>
<div class="table"><table><tr><th>Problem</th><th>What to do</th></tr><tr><td>Video keeps buffering</td><td>Choose 360p, or switch between Wi-Fi and mobile data</td></tr><tr><td>Link expired or not found</td><td>Ask the sender for a new link</td></tr><tr><td>Black screen</td><td>Update your browser, or try Chrome or Safari</td></tr><tr><td>No Download button</td><td>TeraBox did not return a link. Use the official app</td></tr></table></div>
<p>More help: <a href="/blog/terabox-video-not-playing-fix-2027">fixes for a TeraBox video that will not play</a>.</p>
<h2>Latest blog posts</h2>{LATEST}
<div class="promo"><b>Advertise or partner with us</b><br><a href="mailto:{MAIL}">{MAIL}</a></div>
<h2>Watch on your phone</h2>
<p>The player works in Chrome and Safari. See <a href="/play-terabox-on-android-iphone">playing TeraBox videos on Android and iPhone</a>.</p>
<h2>Questions</h2>{faq_html}""",[site_ld,app_ld,faq_ld],scripts=PLAYER_JS,alt=ALT)

hi_faq=[("TeraBox क्या है?","TeraBox एक क्लाउड स्टोरेज सेवा है। लोग इसमें फोटो, वीडियो और फाइलें रखते हैं और लिंक से शेयर करते हैं।"),
("क्या TeraBox ऐप के बिना वीडियो चल सकता है?","हां। पब्लिक शेयर लिंक यहां पेस्ट करें और वीडियो चलाएं दबाएं।"),
("क्या लॉगिन करना जरूरी है?","वीडियो देखने के लिए नहीं। लॉगिन सिर्फ Premium खरीदने के लिए चाहिए।"),
("क्या वीडियो डाउनलोड हो सकता है?","हां, Premium के साथ, ₹10 से। जब TeraBox उस फाइल का डाउनलोड लिंक देता है, तब वीडियो के नीचे डाउनलोड बटन दिखता है। वही फाइल सेव करें जिसे रखने की आपको अनुमति है।"),
("मेरा लिंक क्यों नहीं चल रहा?","लिंक एक्सपायर, डिलीट या पासवर्ड वाला हो सकता है। भेजने वाले से नया लिंक मांगें।"),
("क्या यह TeraBox की आधिकारिक वेबसाइट है?","नहीं। TeraBoxViral एक स्वतंत्र वेबसाइट है और TeraBox से जुड़ी नहीं है।")]
page("hi","TeraBox वीडियो प्लेयर ऑनलाइन 2027: बिना ऐप देखें | TeraBoxViral","TeraBox लिंक पेस्ट करें और वीडियो ब्राउज़र में मुफ्त देखें। डाउनलोड Premium में, ₹10 से। ऐप और लॉगिन की जरूरत नहीं। Android, iPhone और PC पर चलता है।",
f"""<section class="hero"><h1>TeraBox वीडियो प्लेयर और डाउनलोडर 2027</h1>
<p class="sub">TeraBox लिंक पेस्ट करें और बिना ऐप के वीडियो देखें।</p>
{player("TeraBox लिंक डालें","पेस्ट","वीडियो चलाएं","वीडियो चुनें","क्वालिटी","स्पीड","सबटाइटल","मिनी प्लेयर","डाउनलोड")}
<h2>TeraBox वीडियो कैसे देखें?</h2>
<ol><li>TeraBox लिंक को दबाकर रखें और कॉपी करें।</li><li>ऊपर वाले बॉक्स में पेस्ट करें।</li><li>वीडियो चलाएं दबाएं।</li></ol>
<h2>TeraBox वीडियो कैसे डाउनलोड करें?</h2>
<p>पहले वीडियो चलाएं। अगर TeraBox डाउनलोड लिंक देता है, तो वीडियो के नीचे डाउनलोड बटन दिखेगा। डाउनलोड के लिए <a href="/premium">Premium</a> चाहिए, ₹10 से। फाइल आपके फोन के Downloads फोल्डर में जाती है।</p>
<h2>वीडियो नहीं चल रहा?</h2>
<ul><li>पूरा लिंक दोबारा कॉपी करें। वह https से शुरू होना चाहिए।</li><li>वीडियो रुक रहा है तो 360p चुनें।</li><li>Wi-Fi और मोबाइल डेटा बदलकर देखें।</li><li>लिंक एक्सपायर हो तो भेजने वाले से नया लिंक मांगें।</li></ul>
<h2>कौन से लिंक चलते हैं?</h2>{DOMAINS}
<h2>सवाल और जवाब</h2>{"".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q,a in hi_faq)}
<p><a href="/" hreflang="en">English version</a></p>""",scripts=PLAYER_JS,lang="hi",alt=ALT)

for stale in ("public/ads.txt","public/what-is-terabox.html","public/terabox-video-not-playing.html","schema.sql","functions/api/config.js","functions/api/restore.js","functions/api/premium-status.js"):   # old files that are no longer used
    if os.path.exists(stale): os.remove(stale)
open("public/sitemap.xml","w",encoding="utf-8").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+"".join(f"<url><loc>{u}</loc>{f"<lastmod>{d}</lastmod>" if d else ""}</url>\n" for u,d in urls)+"</urlset>\n")
open("public/robots.txt","w",encoding="utf-8").write(f"User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {SITE}/sitemap.xml\n")
open("public/site.webmanifest","w",encoding="utf-8").write(json.dumps({"name":NAME,"short_name":NAME,"start_url":"/","id":"/","display":"standalone","theme_color":"#facc15","background_color":"#f9fafb","icons":[{"src":f"/android-chrome-{s}.png","sizes":s,"type":"image/png"} for s in ("192x192","512x512")]}))

