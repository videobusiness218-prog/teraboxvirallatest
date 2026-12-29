# Weekly articles
Posts live in content/posts. Each has a `date:`. A post goes live on the first build on or after its date.
The queue runs every Monday until 22 March 2027. Edit any post before its date, or change the date to delay it.

## Automatic publishing (no computer needed)
1. Create a PRIVATE GitHub repository and upload this whole folder, including .github.
2. In Cloudflare, create an API token with "Cloudflare Pages: Edit".
3. In the repository: Settings > Secrets and variables > Actions, add CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.
4. Actions tab > Publish website > Run workflow, once, to test.

## By hand
Double-click publish.bat.

## New post
Copy a file in content/posts, change the title, description, date and text. File name becomes the address.
