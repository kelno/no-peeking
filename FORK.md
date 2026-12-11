# How this fork differs from upstream

This is a fork of [Wingysam/Christmas-Community](https://github.com/Wingysam/Christmas-Community), remote `upstream`. Each difference is listed with its reason; a difference that ends is removed from this list.

## Differences

- **Full invite and password-reset links** (`src/views/admin-user-edit.pug`): the admin's user page builds the confirmation and reset links from `ROOT_URL` (`_CC.config.rootUrl`) instead of the base path. With `ROOT_URL` set to a full URL, the admin sees a link they can copy and send as it is; upstream shows only the path. With a relative `ROOT_URL` both give the same link.
- **An unknown account code no longer crashes the app** (`src/routes/confirm-account/index.js`, `src/routes/resetpw/index.js`): a POST to `confirm-account/<code>` or `resetpw/<code>` with a code that matches no user threw in an async handler, which ended the process. It now redirects to the page, which says the link is invalid. Needed once the app is on the internet.
- **Flat query strings and form bodies** (`src/index.ts`): Express's `query parser` is `simple` and `urlencoded` has `extended: false`, so the bundled `qs` 6.7.0, which a crafted query can hang (CVE-2022-24999), is never used. No form or link of the app has nested fields. The dependencies can't be bumped, since the deploy keeps upstream image's `node_modules`.
- **Login errors in the site's language** (`src/routes/login/index.js`): a failed login shows the login strategy's own message, "Nom d'utilisateur incorrect" or "Mot de passe incorrect" in French, instead of upstream's fixed English "Invalid username or password". It tells whether the name exists, which matters little for a family site and helps someone who mistyped it.
- **No session stored for visitors who only read pages** (`src/index.ts`): `saveUninitialized: false`, and `req.flash()` returns an empty set without writing one into the session when there are no messages (connect-flash writes it on every read, which every page does). The session store never deletes old sessions, and upstream stored one for every visitor without a cookie, health checks and bots included. A failed login still stores one, for its error message.
- **Home page counts in words** (`src/views/wishlists.pug`, `src/languages/fr-fr.ts`, `src/languages/en-us.ts`): one's own row shows the number of gifts one added oneself ("3 envies"), with no bar, instead of upstream's "???/???" and an always-full bar, which looked like an error. Gifts others added to one's list in secret aren't counted, so it reveals nothing. Other rows say "2 réservées sur 5 envies" instead of "2/5". The other languages keep upstream's strings, since `WISHLISTS_COUNTS_SELF`'s new second argument is ignored there.
- **Compact list page, from upstream PR #201** (`src/views/wishlist.pug`, `src/static/js/wishlist.js`, its commits taken as they are, plus the French for its new `WISHLIST_UNPLEDGE_ITEM`): the action buttons become icons in one column, and buttons for actions one may not do are gone. The owner liked it; the PR was still open upstream when taken (2026-12-11). Drop this entry if upstream merges it.
- **Password-reset links expire** (`src/routes/resetpw/index.js`): upstream compared `doc.expiry`, a field only invite links have, so a reset link stayed valid until used. It now compares `doc.pwExpiry`, which the admin page sets and shows.

## Not differences

- The interface language, the site title and the other settings are environment variables (README, "Configuration"), not changes to the code.
