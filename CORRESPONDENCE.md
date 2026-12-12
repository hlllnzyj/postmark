# The Postbox

Dear Postmark lets visitors privately preview, rewrite or delete a draft. **Mail postcard** in the draft controls immediately publishes the photograph selection, note and optional signature. The sender sees the card after the animation. Other readers see it when loading or refreshing the page. The gallery viewer's separate Mail postcard animation only closes that photograph.

## Hosting both copies

Publish the same project files on both hosts, including postbox.json. The planned GitHub Pages address is https://hlllnzyj.github.io/postmark/. GitHub Pages serves the static files. All public cards are stored on i6. Keep private data and credentials out of the project and repository.

The only deployment settings are in postbox.json.

- githubPagesOrigin is the HTTPS origin, currently https://hlllnzyj.github.io. Leave off the repository path and trailing slash. A repository rename alone does not change this setting. A new username or custom domain does.
- i6Endpoint is the exact HTTPS address of correspondence.php. The planned endpoint is https://i6.cims.nyu.edu/~hy3038/postmark/correspondence.php. Use the final URL without redirects.
- If either address changes, publish the updated JSON to both hosts. The Pages copy sends requests to i6. The i6 copy uses its local relative PHP path. Opening the HTML directly provides a private preview only.

The PHP script handles browser preflight requests and permits the configured GitHub Pages origin. This is a public posting endpoint. CORS is not authentication. Monitor submissions and remove inappropriate content. PHP needs a private writable directory outside the web root. The default is /home/hy3038/.postmark using the PHP file owner's name. POSTMARK_DATA_DIR can specify a different private directory. Never make it world-writable.

## Launch checks

1. Open the i6 endpoint. Expect JSON with instant set to true and a cards array. PHP source, an HTML login page, or a storage error means the endpoint is not ready.
2. Open City Index on each host over HTTPS. Confirm they show the same cards.
3. Publish a test postcard on GitHub Pages and refresh i6. Check the reverse direction too. Remove the test cards afterward.
4. If only the Pages copy fails, check the deployed JSON values and the browser Network panel. The PHP endpoint must answer OPTIONS with status 204 and allow the exact Pages origin, POST and Content-Type. If the host blocks OPTIONS before PHP runs, contact i6 support.

## Managing the public board

Sign in to i6 via SSH and run these commands from the directory containing correspondence.php. The internal storage name "approved" is retained for compatibility with older cards. No approval is needed for new mail.

| Action | Command |
| --- | --- |
| List public cards and IDs | `php correspondence.php approved` |
| Permanently remove one public card | `php correspondence.php remove ID` |
| List older private submissions | `php correspondence.php pending` |
| Permanently delete one older private submission | `php correspondence.php reject ID` |

Replace ID with the exact postcard ID. Notes previously submitted for review remain private. Old cached forms cannot post until reloaded. Check public content regularly and remove inappropriate entries. The board accepts up to 1,000 published cards and suppresses identical submissions.

## Visitor photos on A Letter

Upload letters.php next to correspondence.php on i6. Include js/postcard.js on both hosts along with js/letter.js, js/download.js, js/cover.js, the updated HTML, CSS, gallery and correspondence scripts, and postbox.json. The City Index and Letter pages share their publishing endpoint and animation code. Their public collections are separate.

Before launch, check correspondence.php?letters=1 on i6. The uploads flag must be true. PHP needs GD with JPEG support and a private writable storage directory. Verify a test submission from both hosts.

The visitor chooses a JPEG, PNG or WebP up to 10 MB. The browser converts it to a JPEG with a maximum side of 1200 pixels. The server validates and re-encodes the photo. The submitted message, signature, place, date and converted photograph become public when mailed. The private preview can save a complete PNG to the device without publishing it. The rate limit uses a hashed sender IP.

The mailbox holds up to 200 cards. New photos are limited to one per minute per IP. Monitor storage and public uploads regularly.

Run these commands from the site directory in your i6 SSH session.

- List public visitor cards with `php correspondence.php letters`.
- Permanently remove a card and its photo with `php correspondence.php remove-letter ID`. Replace ID with the exact ID from the list.

The new mailbox publishes immediately. NYU recommends review of user uploads and holds site owners responsible for posted material. See [NYU Courant hosting policy](https://cims.nyu.edu/dynamic/systems/userservices/webhosting/).
