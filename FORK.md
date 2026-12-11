# How this fork differs from upstream

This is a fork of [Wingysam/Christmas-Community](https://github.com/Wingysam/Christmas-Community), remote `upstream`. Each difference is listed with its reason; a difference that ends is removed from this list.

## Differences

- **Full invite and password-reset links** (`src/views/admin-user-edit.pug`): the admin's user page builds the confirmation and reset links from `ROOT_URL` (`_CC.config.rootUrl`) instead of the base path. With `ROOT_URL` set to a full URL, the admin sees a link they can copy and send as it is; upstream shows only the path. With a relative `ROOT_URL` both give the same link.
- **An unknown account code no longer crashes the app** (`src/routes/confirm-account/index.js`, `src/routes/resetpw/index.js`): a POST to `confirm-account/<code>` or `resetpw/<code>` with a code that matches no user threw in an async handler, which ended the process. It now redirects to the page, which says the link is invalid. Needed once the app is on the internet.

## Not differences

- The interface language, the site title and the other settings are environment variables (README, "Configuration"), not changes to the code.
