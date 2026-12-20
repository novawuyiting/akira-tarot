# Akira Studio

The editor at /admin/ manages Home, Services and About. Use the Google account authorized by the site owner. Switch languages to edit both versions. Saving a draft writes only to this browser and is keyed to the signed-in user. To change a rate edit the USD or CNY field once, check the preview, then review and confirm. Services share availability, duration and prices across four pages. Each topic has its own bullet list. An empty topic list uses the home copy for that language. At least one consultation must remain available.

Images are re-encoded by the browser into JPEGs before being stored. The portrait appears in two places. Both languages and all edits go live in one operation. The previous revision can be loaded as a new draft. Changes to an outdated draft require review. Drafts are not a backup and clearing browser data deletes them. Published content is public, including hidden service data in the public content record. Never enter customer data, credentials or confidential notes.

## Setup

Serve this repository as the root of a static site. Localhost supports device-only trial mode. The preview strips scripts, so booking, card draws and navigation are intentionally inactive. The editor does not run analytics.

- Create an isolated Firebase project and a Web app. Enable Google sign-in and add the actual site hostname to authorized domains. Create Realtime Database in locked mode. No Cloud Storage is needed.
- Deploy restrictive database rules before setting the web config. Only verified Google identities on the owner's explicit allowlist may read /site or write to it. Only /site/live can be read anonymously. Keep actual account rules outside this public repository. Allow no other top-level paths. Enforce increasing revision numbers and the previous snapshot in rules as well as in the transaction.
- Put only Firebase's public Web app settings, including databaseURL, in studio-config.js. Never embed private keys, bearer tokens or an email allowlist there.
- Test signed-out access, a non-editor account, preview on both device sizes, a publish and rollback, and simultaneous edits. Confirm the four consultation pages and the booking selector. Do not use a fake rate on the public site.
- Until the first publish, the source HTML and content/studio.json represent version 0. When enabled the public site loads the live record on page open. The original HTML remains the no-JavaScript and crawler fallback. Periodically refresh the HTML snapshot when changing prices or if non-JavaScript indexing matters. If the database is unavailable, the JS client hides prices and directs the visitor to contact Yoyo.

## Reuse

The data contract and DOM renderer are in studio.js. content/studio.json contains the initial bilingual fields, images and service plans. Unedited static preview labels are in admin/labels.json. Customize templates, selectors and labels when adopting another site. Each new client needs separate data, editor identities and authorization rules.

Run from the repository root with a current Node.js runtime:

    node tests/studio.mjs
    node tests/editor.mjs

These local tests use an in-memory DOM and simulated publish response. They do not exercise the Firebase service or a browser.
