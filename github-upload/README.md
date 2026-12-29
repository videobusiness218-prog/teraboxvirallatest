# TeraBoxViral setup
Never share secret keys in chats or emails. They go only into set-keys.bat, which stores them in Cloudflare.

## 1. Firebase (accounts and plan records)
1. Open https://console.firebase.google.com and create a project. Google Analytics is not needed.
2. Authentication > Get started > Sign-in method > Email/Password > Enable > Save. Leave "Email link" off.
3. Authentication > Settings > User actions: untick "Enable create (sign-up)". Accounts are then made only by your site.
4. Firestore Database > Create database > Standard edition > location asia-south1 (Mumbai) > Production mode.
   Leave the rules as they are (everything denied). Your server does not need them opened.
5. Project settings (gear) > General: copy the Web API key. If none is shown, add a Web app first.
6. Project settings > Service accounts > Generate new private key. A .json file downloads.
   Treat it like a password. Do not put it in this folder. Delete it after step 4 below.
7. Authentication > Templates > Password reset: set the sender name to TeraBoxViral.

## 2. Razorpay
1. Account & Settings > API keys: generate Test keys first. You get a Key ID and a Key Secret.
2. Payment capture: automatic.
3. Webhooks > Add: https://teraboxviral.in/api/razorpay-webhook
   Make up a long random secret. Events: payment.captured and refund.processed.

## 3. xAPIverse
Copy your new API key. Cancel the key used on the old website.

## 4. Save the keys
Install Node.js (https://nodejs.org) and Python (https://python.org, tick "Add to PATH").
Double-click set-keys.bat and paste each value. For the last one, drag in the Firebase .json file.
ADMIN_USERNAME and ADMIN_PASSWORD are your admin panel login.

## 5. Publish
Double-click publish.bat. Run it again after any change to the keys.

## 6. Connect teraboxviral.in
1. Cloudflare > Add a domain > teraboxviral.in (free plan). Copy the two nameservers it shows.
2. At the company where you bought the domain, replace the nameservers with those two.
3. Cloudflare > Workers & Pages > teraboxviral > Custom domains > add teraboxviral.in, then www.teraboxviral.in.

## 7. Test with Razorpay Test keys
Play a video. Buy the 1 day plan. Log out and in. Open https://teraboxviral.in/admin and check the sale.
Then create Live keys and a Live webhook, run set-keys.bat again, run publish.bat, and buy one real plan.
Test sales stay in your revenue. Before going live, delete the users, payments, stats and pending collections in Firestore,
and the test users in Authentication.

## 8. Google
Search Console > Domain property > verify with the DNS record > submit https://teraboxviral.in/sitemap.xml
AdSense ID is in build.py. Weekly articles: see BLOG.md.

## Admin panel
https://teraboxviral.in/admin. Five wrong passwords lock it for 15 minutes. Weeks start on Monday, Indian time.
To change the password, run set-keys.bat and publish.bat again. This also logs you out everywhere.
A user appears only after Razorpay confirms the payment. People who do not finish paying never get an ID.
A full refund made in Razorpay removes the money from revenue and takes back the days automatically.
