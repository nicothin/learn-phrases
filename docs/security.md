# Security

The app has no server, no accounts and no cookies. Everything it knows lives in the browser, so the security story is short: what is stored, what the optional GitHub token can do, and which threats are accepted.

## What is stored

- **IndexedDB `settings`**, record `user_settings`: `githubToken`, `gistId`, `preferredTheme`. Plain text, no encryption.
- **IndexedDB `meanings` and `phrases`**: the user's learning data.
- **In memory**: the zustand stores keep the same values for the lifetime of the tab.
- **Backups**: a JSON file or a gist contains only `meta`, `meanings` and `phrases`. Settings, the token and the gist id are never exported.
- Nothing is sent to a third party. The only network calls are the gist endpoints described below.

The app does not use `localStorage`, `sessionStorage` or cookies, and there is no analytics or error reporting service.

## Token: gists only

Sync is opt-in. The token is empty by default, and the gist buttons in the Admin header are hidden until a token is saved.

The app calls exactly three endpoints, all on `https://api.github.com`:

- `POST /gists`, to create the backup gist
- `PATCH /gists/{gist_id}`, to overwrite the backup
- `GET /gists/{gist_id}`, to read the backup

The token goes into the `Authorization` header through Octokit, never into a URL, a query string or a log line.

A token for this app must be limited to gists:

- classic personal access token with the single `gist` scope, or
- fine-grained token with the `Gists` permission set to read and write, nothing else.

Such a token can list, read, create, update and delete **every gist of the account**, including secret gists and gists created by other apps, and it can write gist comments. It cannot touch repositories, issues, pull requests, packages, actions, the profile or the account itself.

GitHub has no per-gist scope, so the token cannot be limited to `learn-phrases.json`. That is the real blast radius: gists, all of them, nothing else. If that is unacceptable, use a dedicated GitHub account for backups.

Fine-grained tokens are narrower than classic ones in practice and are the better choice where possible.

## Where the token can go

The token leaves the browser only in a request to `api.github.com`. This is enforced, not just intended: the Content Security Policy in `netlify.toml` sets `connect-src 'self' https://api.github.com`, so a script on the page cannot post it anywhere else.

## Threats considered

1. **Someone with access to the browser profile.** IndexedDB is not encrypted. Another OS user with rights to the profile, a copied profile directory or a synced profile can read the token and the learning data. The same applies to a full-disk backup that is not encrypted.
2. **A browser extension.** An extension with page access or storage access can read IndexedDB, intercept requests and rewrite the page. No header or CSP rule stops this.
3. **A script injected into the page (XSS).** Today React escapes all data, the app does not use `dangerouslySetInnerHTML` or `innerHTML`, and the markdown renderer builds React nodes instead of HTML. The CSP limits script sources to the app bundle plus two known inline scripts, which removes the usual injection path.
4. **A person looking at the screen.** The token field is a textarea, so the token is visible while it is typed or shown, and DevTools shows it in storage. Demo streams and shared screens expose it.
5. **A network attacker.** The site is HTTPS only, HSTS is set by Netlify, and the token never appears in a URL. A proxy that terminates TLS is outside this model.

## Out of scope

- A compromised browser, OS or extension.
- Encryption of the token at rest with a key kept in the same browser. The key would sit next to the data, so it adds ceremony without a real boundary. A passphrase-based scheme would be a different feature with a different UX.
- Shared or public machines. The app assumes one person per browser profile.
- Token rotation. The user revokes and reissues a token on GitHub.

## Mitigations in place

- The token is optional and empty by default; sync stays off until the user adds one.
- The Settings page asks for a gist-scoped token only, says that it is stored without encryption, and links to this document.
- Backups never contain settings, so sharing a backup does not leak the token.
- CSP and security headers in `netlify.toml`: no inline scripts except two hashed ones, no framing, no third-party origins, `nosniff`, a referrer policy and a permissions policy.
- Errors shown to the user contain the GitHub error message, not the request headers, so the token does not reach notifications.

## Residual risk

The token is readable by anyone who can read the browser profile, and it can modify all gists of the account. The accepted trade-off is a token with the smallest available scope, a documented storage model and an easy path to revoke it.

## Rules for contributors

- Any new GitHub call must stay inside the gist API. A call to another GitHub API needs a separate token and a separate decision.
- New origins in `connect-src` require an update of this document.
- Do not put the token into URLs, query strings, analytics, logs, notifications or error messages.
- Do not persist the token outside the `settings` record, and do not add it to backups.
- If you edit an inline script in `index.html`, rebuild and update its sha256 in the CSP.
