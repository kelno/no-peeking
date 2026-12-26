# How No Peeking works

No Peeking is a self-hosted wishlist site for a family or a group of friends: each person keeps a list of gifts they'd like, the others reserve gifts on it or suggest new ones, and the list's owner never learns what was reserved or suggested for them. This page is for developers. It explains how the app behaves, where the code alone doesn't say. Why it is this way, with how far the owner reviewed each choice, is in the [decision records](decisions/README.md), which each section cites (`D-03`), and the comments in the code give the details. The project started from Christmas-Community 1.42.1, by Wingysam.

## Secrecy: the list's owner sees nothing others did

The whole app rests on one rule: a list's owner must not learn which of their gifts are reserved, nor which gifts others added to their list. Every route and page follows it, including the answers to hand-made requests (D-03).

- On one's own list, nothing on the page tells whether an item is reserved. On someone else's list a reserved card is tinted green and tagged "Reserved by X".
- Reserving an item on one's own list is refused (`src/routes/wishlist/index.js`, `WISHLIST_PLEDGE_OWN_GUARD`). No button leads there, but the answer to a hand-made request would otherwise tell the owner whether someone had already reserved it.
- For a list's owner, gifts others added don't exist on any route (`Wishlist.get`, `Wishlist.reorder` and `isVisibleTo` in `src/structures/Wishlist.js`, `src/routes/wishlist/index.js`, `src/routes/api/wishlist/index.js`). An item's id is the time it was added, so a script could guess it; every route that takes an id answers "item not found" to the owner for those items, exactly as for an id that doesn't exist, so the edit page, the move and order routes and their answers give nothing away.
- Counts of one's own gifts count only what one added oneself: "3 items" on one's own home card, and each person's count in the admin's users table (`src/views/wishlists.pug`, `src/views/adminSettings.pug`).
- The list's owner can always edit a reserved item, since refusing would tell them it's reserved, and their edit gets the same answer either way.
- The browser is asked not to keep pages (`Cache-Control: no-store`, `src/routes/index.js`), and one it brings back anyway with the back button is hidden and read again (`src/static/js/nav.js`). On a shared browser, a list's owner would otherwise go back to their own list as the person logged in before them saw it. The add form's fields ask the browser not to put back what was typed in them (`autocomplete='off'`), which it otherwise does when going back, whoever is logged in.
- When a reserved gift is removed, the note for its reserver is written in the background, so the owner's removal answers as fast whether the gift was reserved or not, and nothing about the note reaches the owner.

## Lists and gifts

- The home page shows each person as a card that opens their list (`src/views/wishlists.pug`, `WISHLISTS_COUNT_*`, D-04), its counts as tags of one width so they line up from card to card: "2 reserved" in green and "3 available" on others' cards, only "3 items" on one's own.
- People are listed alphabetically by the name shown on each card, in the page's language, ignoring capitals and accents, with numbers in numeric order; one's own card stays first (`src/routes/wishlist/index.js`, D-04).
- The list page shows each gift as a card (`src/views/wishlist.pug`, `src/static/js/wishlist.js`) with its picture, name, note, tags ("Reserved by X", the price, "Suggested by X") and buttons. A gift with a link also gets a "Visit site" button, since a linked name looked like plain bold text.
- Whoever manages the list reorders it by dragging a whole card; a grip icon on its left says so. On a touch screen the drag starts after a short hold, so that swiping still scrolls. Dragging comes from SortableJS 1.15.7 (MIT, `npm pack sortablejs@1.15.7`, sha256 `bf4241bc73fef7f11c59a283a69fe8051cdd31c6d8ff5a2b9ba219e7831fcf76`), served as is from `src/static/js/vendor/Sortable.min.js`, because the browser's own drag and drop does nothing on touch screens.
- A drag stays within its group: the owner's own items, shown first, or those others added. The page posts that group's new order to the API's `order` route, and those items take the places they held, so the items the page doesn't show keep theirs (`Wishlist.reorder` in `src/structures/Wishlist.js`, `src/routes/api/wishlist/index.js`). When it can't be saved, the page says why, in the visitor's language (`WISHLIST_ORDER_FAILED` when no answer came), and shows the saved order again.
- For those who can't drag, each card has up and down buttons, plain forms that post to the list's move route and come back to the card, in view below the top bar. A move goes one place and skips the items of the other group (`Wishlist.move`). Every card holds both, and the styles hide the first one's up and the last one's down, so they stay right after a drag.
- The add form is a framed section titled by whose list it is ("Add a wish" on one's own, "Suggest a gift for Grandma" on someone else's), saying what each button does and who will see the gift (`WISHLIST_ADD_SECTION_*`). Adding a gift on someone else's list answers whether it was reserved or only suggested (`WISHLIST_PLEDGED_ITEM_FOR_USER`, `WISHLIST_SUGGESTED_ITEM_FOR_USER`).
- The page's "Add a wish" button only scrolls to the add form and puts the cursor in it, so it shows on phones only: on a wide screen, with the form in view, it looked like the form's own button and did nothing.
- There is no refresh button: it only reloaded the page, as the browser does (D-04).
- The item edit page (`src/views/note.pug`) puts its fields one under the other in a box, with a cancel button. The "Remplir depuis le lien" button sits by the link field and is greyed out, with a line saying why, while the saved item has no link or anything typed in the form isn't saved (`src/static/js/note.js`), since the server reads the saved link and the page comes back without what was typed.
- When adding a gift, words typed before a link are the gift's name, and the page's title only fills it in when nothing was typed (`Wishlist.add`). Only a web address as the last word counts as the gift's link; any other text that parses as an address, such as "mailto:…" or "note:42", becomes the name, because stored as a link with no name it gave a card with an empty heading.
- A gift's name is one line of at most `ITEM_NAME_MAX_LENGTH` characters (`src/utils/itemName.js`, D-04), links not counted. The forms say so before sending (`src/static/js/itemName.js`), so nothing typed is lost, and the server checks again. "Fill from link" and adding by link cut a longer page title. The edit page accepts an older, longer name as long as it isn't changed.
- Only `http://` and `https://` addresses become links, for the name and the "Voir le site" button (`parseURL` in `src/structures/Wishlist.js`, `src/views/wishlist.pug`). The edit page stores an address as typed, so any member could otherwise save a `javascript:` link; other addresses stay as text in the edit page's field, and head the card when the gift has no name. An edit that leaves neither a name nor a link is refused, as when adding, and the forms ask for one before they're sent, so that nothing else typed is lost.
- A failed product lookup says in plain words that the page couldn't be read and what to do (`WISHLIST_LOOKUP_FAILED`, `WISHLIST_REFRESH_FAILED`), and the lookup's own error ("Res not ok. Status: 404") goes to the app's log. Both adding and the edit page's "fill from link" go through `PROXY_SERVER`.
- A lookup runs in a process of its own (`src/productLookup.js`, `src/productLookupProcess.js`, D-15), since a link may lead to a film or a manual, which get-product-name would read whole and parse as a page. It reads at most 5 MB, with a heap of at most 128 MB and 15 seconds, and running out of any of them ends the lookup, not the app. The 15 seconds include waiting for one's turn. Lookups run one at a time, since a process takes more than its heap: 90 MB for an ordinary page, and 290 MB for the heaviest one tried.
- "Fill from link" applies its result to the item as it is when the lookup ends, since the lookup takes seconds. When the page had nothing to fill in, or the link changed during the lookup, it says so and changes nothing (`WISHLIST_REFRESH_NO_DATA`, `WISHLIST_REFRESH_LINK_CHANGED`).
- Routes flash an error's own words through `errorText` (`src/utils/errorText.js`): flashing the error object stores "{}" in the session, and `${error}` starts with "Error: ", which says nothing to the person.

- A form is sent once however often its button is pressed while the answer is on its way, and the button shows that it's working (`src/static/js/forms.js`). When no answer comes within 20 seconds, it can be pressed again. A double tap otherwise added a gift twice, or answered "Item already reserved" to the person who had just reserved it. The script loads before the forms, so it covers one pressed while the page is still arriving, as does the question before deleting.

### Who may change an item

- `Wishlist.canChange` (`src/structures/Wishlist.js`) is the one rule for editing, refreshing and removing an item: the list's owner, or whoever added it (D-05). It guards the edit page too, not only its save.
- Reordering belongs to the list's owner alone, through `Wishlist.canBeManagedBy`, which the move and order routes and the page's buttons share. Admins have no special rights over lists; they act as the person instead (see "Admin").
- Refusals say who may do it (`NOTE_GUARD`, `WISHLIST_REFRESH_GUARD`, `WISHLIST_REMOVE_GUARD`, `WISHLIST_MOVE_GUARD`).
- Buttons for actions one may not do are absent rather than greyed. On someone else's list, an item one suggested loses its edit and delete buttons once someone else reserves it, so the suggester doesn't remove what someone is about to offer; the server still allows both.

## Reservations

- Whoever reserved a gift is told when someone else changes or removes it, so they don't buy an old idea or a gift that's gone (`setItemData`, `refreshItemData` and `remove` in `src/structures/Wishlist.js`, the `WISHLIST_CHANGED_*`, `WISHLIST_CHANGE_SEEN*` and `*_REMOVED_RESERVED` strings, D-07).
- When someone other than its reserver changes a reserved item's name, link or note, by editing it or filling it from its link, the item keeps the version the reserver saw, each of them cut at 1,000 characters, since it's stored with the owner's list, and a very long one made the owner's own pages measurably slower, which told them the gift was reserved. Which of them changed is worked out at each edit from fingerprints of the whole texts, so a change beyond the cut counts too, and whether the gift is reserved or not, so the owner's edit takes as long. Versions kept whole by an earlier app are converted at start (`src/dbMigration.ts`). The reserver's card shows "Changed since you reserved it" with what it was before, until they press "Got it", cancel the reservation, or the item is changed back. Only the reserver sees it.
- When someone else removes a reserved gift (the list's owner, whoever suggested it, or an admin removing that person's account), the reserver sees a note naming the gift as they reserved it on that list until they press "Got it", and a line on their home page links to it. The note is kept in the reserver's own account, follows the list through a rename, and goes when the list's account is removed. While an admin acts as the reserver, the notes about the admin's own list don't show.
- Clearing every list (`clear-wishlists`) ends the season: it tells nobody and drops the season's removal notes.

## Accounts, logins and links

### Invite and password-reset links

- Invite links (`confirm-account`) and password-reset links (`resetpw`) are served by one router and one page (`accountLinkRouter` in `src/utils/accountLink.js`, `src/views/accountLink.pug`, D-08), told apart by the settings `INVITE_LINK` and `RESET_LINK`. Invite links keep their expiry in `expiry`, reset links in `pwExpiry`, which the admin page sets and shows; a link with no expiry counts as expired.
- The pages say that the person makes up their password. The invite page is titled "Choisissez votre mot de passe" and says that nobody sent them one and that they'll log in with their name and it (D-08). Neither page shows an example password, which read as one to type. Each field has a label in the visitor's language, and password managers are told it's a new password for that name.
- A code that matches no account redirects to the page, which says the link is invalid, rather than throwing. The invalid-link page says first that the link may have been used already, with a login button for a visitor who isn't logged in.
- A used link leads to the login. For some people the link they were sent is the only address they keep, so the account keeps the used code, and the link leads to the login page with their name filled in and a line saying the link has served, or home when they're logged in. On a browser where someone else is logged in, it goes home with a line saying whose link it is, who is logged in, and the username to log in with. Links used before the app started keeping used codes show the invalid-link page.
- A double tap logs in once. A double tap on the password button sends two posts; the second one usually finds the link already used. When it carries the password the first one saved, within two minutes, it logs in too, since the browser shows the answer to the last tap. The time limit keeps a used link from becoming a second place to try passwords.
- A setup form sent twice at once makes one account and leads to the login both times.
- An empty password is refused on the invite, reset and setup pages, since it locked the person out. Only a hand-made post can send one past the form's required field.

### Logging in

- A failed login shows the login strategy's own message in the visitor's language, "Incorrect username" or "Incorrect password" (`src/routes/login/index.js`, the local strategy in `src/server.ts`, D-08). Saying whether the name exists matters little for a family site and helps someone who mistyped it. An empty field says "Type your username and your password." rather than passport-local's English "Missing credentials" (`LOGIN_MISSING_CREDENTIALS`). An account whose invite wasn't used yet has no password, so the login says to open the link one was sent (`LOGIN_NO_PASSWORD_YET`).
- A failed login keeps the name typed and puts the cursor in the password. The name waits in the session, not in the address, where it would reach the browser's history and the logs.
- A form sent once the login has ended, from a page left open or after a logout in another tab, leads to the login page with a line saying that nothing was saved (`LOGIN_ENDED_NOT_SAVED`, `src/middlewares/verifyAuth.js`), and dragging a gift then says the same. Opening a page then just leads to the login, as does a form sent by someone who opened its page without a login, where lists are public.
- A page left open from before another account logged in on the same browser, or from before an admin started or stopped acting as someone, can't act in the name of the account logged in now. Every page says whose it is (`data-viewer`, `src/views/layout.pug`), its forms send that along (`src/static/js/forms.js`), and a form or a drag whose page is someone else's is refused, with a line saying who is logged in and that nothing was saved (`LOGIN_CHANGED_NOT_SAVED`, `src/middlewares/verifyAuth.js`, D-10). A browser that may also visit as a guest (`GUEST_PASSWORD`) says that the login ended, rather than doing it as a guest.
- Login names ignore capitals (`findAccount` in `src/server.ts`, `nameKey` in `src/structures/DisplayNames.js`): "grandma" logs in as "Grandma", since phones capitalise by themselves. The exact name is tried first, and otherwise the one account whose name matches once case and Unicode's variant forms are folded. New accounts can't differ from another only by case, so there is only one; if older accounts do, their exact name is needed (D-08). Only names of up to 200 characters are compared this way, since folding a long one could hold up the site and needs no account.

### Sessions

- Visitors who only read pages get no stored session (`saveUninitialized: false` in `src/server.ts`, D-10), since health checks and bots would otherwise each leave one. Reading the messages for the next page writes nothing into the session when there are none (`src/middlewares/flash.js`, the app's own replacement for connect-flash). A failed login, or a form sent without a login, still stores a session, for its error message, and so does each logout: passport 0.7 saves the session it leaves, so the new empty one counts as unsaved and is written, with its expiry. A post to the logout without a login does nothing, since passport would save the visitor's session before replacing it.
- The session store is the app's own (`src/sessionStore.js`). It writes each session whole, as one document of the `sessions` database, laid out as session-pouchdb-store left them (the session's fields, with its id as `_id`), so sessions stored by that older store still log in. It removes expired sessions at start and then daily, and the database is compacted, so they leave the disk too. Every session gets an expiry; one stored without one counts as expired rather than lasting for good. A request that ends late still writes the session as it had it, as with any express-session store, so a message already shown can show once more.
- A browser may hold two session cookies: logins made before 2026-12-11 got one without a path, filed under the site's path (`/noel`), which is sent before the real one at `/` and hid every later login once its session ended. A request carrying the session cookie more than once uses the last one, the one at `/`, and has the others cleared (`src/server.ts`).
- A request that ends late can't undo a login or logout. passport 0.7 gives the session a new id at each login and logout and destroys the old one, and the store never again serves or writes a session id it destroyed; a save already under way when the session is destroyed removes what it wrote. So a slow request (a "fill from link", say) can't log someone back in after they logged out, nor bring back an admin's "act as" login.
- A login holds the account's name. When a name is given to an account (added, renamed to it, or made through OIDC), the logins still stored under that name end first (`SessionStore.endLogins`), since a browser left logged in as an account since renamed or removed would otherwise be logged in as the new one, and see what others reserved on its owner's list.
- Each login and logout starts a new session, so the messages waiting for the next page are dropped, and the next person on a shared browser doesn't see "You reserved…" meant for the one before.
- Logging in through the identity provider, linking an account to it and unlinking it start with a POST (`src/routes/oidc/index.js`). A gift's picture may have any address, so a GET would let one log in, link or unlink whoever opens the list, as whoever that browser is logged in as at the provider. The provider's way back stays a GET, and is refused when it brings neither a code nor an error, since passport would start a login then.
- Login cookies are `SameSite=Lax`. No form carries a token and no route checks where a post comes from, so without it a page an admin opened while logged in could post to the admin page (change the site options, empty every list) or to any list. With `Lax`, following an invite or list link from elsewhere still arrives logged in.
- The cookies are named `christmas_community.connect.sid`, `christmas_community.lang` and `christmas_community.guestpassword`, the names the project started with, so that logins and language choices made before it was renamed still hold. Changing them logs everyone out.
- How long a login lasts is a site option (see "Site options"); a new duration applies to logins made after it.

## Names

- Each person may choose on their profile the name others see; left empty, their username shows (`src/structures/DisplayNames.js`, `src/routes/profile/index.js`, D-09). It shows on the home page's cards, the list's title and add form, "Reserved by" and "Suggested by", the top bar, messages, the note page's way back, the profile's titles and the printed list, and the admin's users table shows it after the username.
- The username stays the login and the address of one's list, so links already sent keep working. Only an admin may rename an account.
- A display name has at most 40 characters, and it is refused when it could pass for someone else's, so that a reservation can't be mistaken for another person's. That covers a name that matches another person's username or display name once case, runs of spaces, Unicode's variant forms of the same letters, accents and other marks are ignored, and letters of other scripts drawn like Latin ones are read as Latin (an all-Cyrillic "Рарі", a dotless "Papı"). It also covers a name with invisible, blank or unassigned characters outside an emoji, or with letters from more than one writing system.
- New and renamed usernames get the same check (`usernameError`, `displayNameError`), on the admin page, on the setup page for the first admin, and for accounts made through OIDC, whose provider's display name is kept only when it passes, and whose blank username is refused with a message.
- A username can't start with "_", which PouchDB keeps for itself, nor contain `/`, `?`, `#`, `%` or `\`, nor be "." or "..", since those break its list's address. A name is tidied (`cleanName`) before it's checked, so a rename to "Grandpa " says it's the same name.
- Display names are kept in memory from the users database and its changes feed, so pages show them without waiting.

## Admin

### Acting as someone

An admin manages someone's list by acting as them (`src/impersonation.js`, `src/routes/impersonate/index.js`, the impersonate route in `src/routes/adminSettings/index.js`, `serializeUser` and `deserializeUser` in `src/server.ts`), rather than through admin-only list features (D-06). So `Wishlist.canBeManagedBy` is the list's owner only.

- The login itself keeps who the admin is: passport's `user` in the session is `{ id, by }` rather than the username, set only from a symbol on the user given to `req.login`, which no stored user document can carry.
- Every page shows a bar, "You're acting as Grandma", with a button back to the admin's own account, which lands on Grandma's list. An admin starts it from a user's admin page or from an "Act as Grandma" button on Grandma's list.
- Linking an account to the identity provider (OIDC) while acting as its owner leaves the login as it is (`src/routes/oidc/index.js`).
- Any other login on that browser replaces it whole, and logging out removes it, so nobody who later logs in there can use the way back. It holds only while the admin's own account is still an admin, so a demoted admin is logged out on their next page.
- While acting as someone, the admin's own list and home card show what its owner would see: no reservations and no add form, since what they added there would be a gift from the person they act as. Every other route under that list refuses meanwhile, so a tab left open from before can't add or reserve, and a hand-made request can't learn from the answers what others suggested or reserved there. Acting as someone doesn't spoil the admin's own surprises.

### Site options

- The admin settings page sets the sizes table (on lists, and its fields on the profile page), formatting in notes (Markdown), a message above the lists, a message above the login form, and how long a login lasts (`src/structures/Settings.js`, `src/routes/adminSettings/index.js`, `src/views/adminSettings.pug`, D-11).
- The sizes table, formatting and login duration take their first value from the environment (see "Environment variables") the first time the app runs with each option, and are stored from then on, so a later change to the environment doesn't change them. So every value is really set, rather than some following a default.
- The two messages are plain text and start empty. The login message sits above the form, where it is seen.
- The options live in a `settings` database of their own, since a document in the users database would count as a person, and in memory, so pages read them without waiting.

### Managing accounts

- The admin check sits on the admin router (D-05), once for all its routes, and the account a route names is read once. A name that matches no account goes back to the admin page with "There's no account named "X"." (`ADMIN_SETTINGS_USERS_MISSING`). Promoting, demoting and removing name the person by their display name.
- A user's admin page builds the invite and reset links from `ROOT_URL`, so with `ROOT_URL` set to a full URL the admin sees a link they can copy and send as it is.
- Removing a user removes all their gifts and reservations. Each list is changed in one save (`Wishlist.removeTracesOf`), so it doesn't matter what the person does there at the same moment. The account itself goes after them, so a stopped walk can be run again, and its error message says so, and that some gifts and reservations are already gone (`ADMIN_SETTINGS_USERS_EDIT_DELETE_UNFINISHED`).
- A rename and clearing every list change every account through `src/utils/changeUsers.js`. PouchDB's `bulkDocs` answers a conflict per document instead of failing, so the accounts that conflicted are read and changed again, and one removed meanwhile is left alone; otherwise a reservation made during a rename would keep the old name, and nobody could cancel it. The new account is made last, as a copy of the old one's latest revision, which is then removed by that revision, so a wish or reservation saved to the old one during the rename is copied too, and other changes wait until the old one is gone (`whileChangesWait` in `src/utils/changeUsers.js`), so none is saved to the new one before that and overwritten. A rename that fails partway is undone, references included, so none names an account nobody has. What the person did during a rename or a removal, whose login ends with the account, isn't left under a name nobody has: the lists are changed once more after the account is gone, and a gift or reservation saved later than that sees that its account is gone and is undone (`#keepOnlyFromAccount` in `src/structures/Wishlist.js`). If the undo of a rename fails too, the admin is told to rename again and not to remove either account before, since the gifts and reservations may name either one (`ADMIN_SETTINGS_USERS_EDIT_RENAME_UNFINISHED`).

## Look, accessibility and language

### Look

- The site uses Bulma 1.0.4 (MIT, `npm pack bulma@1.0.4`, sha256 `67fa26df1ca9e95d8f2adc7c04fa1b15fa3d24257470ebc10cc68b9aab914bee`), copied into `src/static/css/vendor/` with its licence, and follows each device's light or dark mode. `src/static/css/main.css` sets the palette through Bulma's variables: cranberry red for main buttons and links, a cream page in light mode and a deep navy one in dark mode, rounder cards, and the Nunito font (`@fontsource-variable/nunito` 5.3.1, OFL, in `src/static/fonts/`), served by the site so that no browser contacts Google (D-12).
- Vendor files (`src/static/libraries`, `src/static/js/vendor`, `src/static/css/vendor`) are served as they are and left out of Prettier and ESLint.
- Green means "reserved" and nothing else (D-12): no button is green (main buttons are cranberry, and the logout one is plain), and success messages are blue.
- The user menu sits at the top bar's right end and opens under the name, as on most sites. The site's name in the bar is never drawn as the active page: at a domain's root every router's "/" matched it, which drew it red on red.
- List headings don't repeat the site title, which the bar already shows: "Wishlists" on the home page and "Grandma's wishlist" on a list (`WISHLISTS_TITLE`, `WISHLIST_TITLE`, D-12). The French admin page is titled « Administration » (D-11).

### Accessibility

Every page was checked with axe-core (WCAG 2.1 A and AA) and reviewed by keyboard, screen reader, phone with large text and reduced motion (D-13). Keep these when changing the pages:

- Pages may be zoomed on phones. The page's `lang` is the language it's served in, so screen readers read French as French. The page has a main landmark and translated navigation labels.
- Links have enough contrast in both modes and are underlined inside text. Field edges and the drag grip are dark enough to see.
- The user menu and the burger are buttons that open on a click or a key and say whether they're open (`src/static/js/nav.js`), not only on hover. Everything one can reach with Tab shows a 3 px focus ring, which Bulma 1.0 removes from buttons.
- Every field has a label tied to it, and phones don't autocorrect the login's name field.
- Each card has up and down buttons for those who can't drag. Each card's buttons name their gift for screen readers, and icons beside their own text are hidden from them. Deleting a gift or a user asks first (`data-confirm`), and a card's buttons stand apart enough to tap.
- Messages are boxes with dark text that screen readers announce, and reserving says so (`WISHLIST_PLEDGE_DONE`).
- The add form's buttons are buttons rather than inputs, so a long label wraps with large text, and the own-list one says just "Add". The edit page's link field stacks on phones, and its title names the gift.
- Profile pictures have an empty alt. The add form's flash, smooth scrolling and the drag animation stop with reduced motion. List markup keeps `role=list`, since Safari drops a list's meaning once its bullets are hidden.

### The visitor's language

- Each request is served in the first language of the browser's `Accept-Language` that the site offers, matched exactly or by its main language ("fr-BE" gets French), and in `LANGUAGE` (English when unset) for every other visitor (`src/Language.ts`, D-14).
- A language is offered only when it has every string, since a missing one shows in English with a "not yet translated" note. So English, French and `LANGUAGE` itself are offered; the other translations lack strings. Strings nothing reads are removed from every language, and every language's strings are type-checked against English's (`src/languages`): French must have all of them, so a missing one fails the check rather than take French away.
- The request's language is kept in an `AsyncLocalStorage`, so `_CC.lang` needs no change where it's called; dates on a user's admin page use `_CC.localMoment`, and "in 7 days" comes from `Intl.RelativeTimeFormat` (`fromNow` in `src/Language.ts`). Responses say `Vary: Accept-Language` and `Vary: Cookie`.
- A dropdown at the bottom of every page, logged in or not, lets a visitor choose the language (`src/views/includes/languagePicker.pug`, `src/routes/language/index.js`, `src/static/js/languageMenu.js`, the `LANGUAGE_*` strings). It shows the language in use with its flag (`src/static/img/flags`) and opens upwards on "Automatique (navigateur)" and each offered language, named in itself; a click applies it at once (D-14). Its choices are buttons in a `details` element, which opens without a script (the script only closes it on Escape or a click elsewhere), rather than a select that applies on change, which would send a keyboard user away on the first arrow press.
- A choice is kept for a year in the `christmas_community.lang` cookie, under the site's path, and comes before the browser's languages; "automatic" removes it. A language that isn't offered, sent by hand or in an old cookie, is ignored, and the form only sends the visitor back to a page of the site.
- The printed list uses the visitor's language and display names, and shows only the owner's items.
- Wording: both languages say "reserve" ("Reserve", "Cancel reservation", "Reserved by"; « Réservé par », « Annuler la réservation », and « Je l'offre » on French buttons), "Suggested by" / « Suggéré par » for items others added, and "username" in messages about logging in, since the login field asks for it and display names exist too. French says « Monter » for one place up, not "to the top".

## Robustness and safety

- Express 5 passes a rejected async route to its error handling, which answers with the error's status (500 when it has none) and logs it, rather than ending the process (D-15). bcrypt is used through promises (`src/utils/passwords.js`), since a throw in its callbacks (a failed save, a field sent twice) escapes Express and stops the app. Routes log in and out through `src/utils/logins.js`, which turns passport's callbacks into promises: passport 0.7 calls them once the session store has written, outside the route, where a throw would stop the app. OIDC's routes still answer through passport's own redirects.
- Express 5 leaves `req.body` undefined for a post without a body, and the routes read its fields, so `src/server.ts` gives them an empty object.
- Queries and form bodies are parsed flat (`a[b]` stays a field of that name); no form or link of the app has nested fields.
- A form field sent twice arrives as a list. Notes, the profile's sizes and the login's name and password are made text before use (`src/structures/Wishlist.js`, `src/routes/profile/index.js`, `src/server.ts`, `src/utils/passwords.js`), since a note stored as a list made that person's list fail to show for everyone. A gift posted without a note is stored with an empty one. Sizes are at most 100 characters each and aren't written to the app's log. The product lookup's failure line quotes the address, so it can't split the log.
- Opening `wishlist/<name>` for a name with no account goes back to the home page with "list not found" (`WISHLIST_FETCH_FAIL`).
- Markdown notes go through marked and DOMPurify (`src/routes/wishlist/index.js`). Only what Markdown makes is kept (`NOTE_HTML`), with no style, class or form, a checklist's boxes being characters (☑, ☐): a style could load an address of the author's only on a reserved card, which would tell the list's owner that it's reserved, and a form would post as whoever presses its button. A note over 10,000 characters, or one marked can't read, shows as it was typed, since marked takes seconds or fails on some long texts.
- Profile pictures: with `PFP=false` the upload route is refused, not only the form hidden. Since uploads are served without a login, an upload must end in `.png`, `.jpg` or `.jpeg` and declare `image/png` or `image/jpeg`; a name merely containing "jpg", such as `b.jpghtml`, is refused. The too-big message gives the size. Uploads are held in memory while they arrive, so the login is checked before any of it is read, and nothing past the size limit, nor any field but the form's own, is kept. The picture before is removed only once the new one is saved on the account.
- Passwords are hashed by bcrypt, native and on another thread, as `$2a$` with cost 10, so older versions of the app can still check them.
- A new account is saved with its default picture (`pickDefaultPfp` in `src/utils/ensurePfp.js`), since the home page can't show one without a picture and would fail for everyone in between.
- The startup's profile-picture loop logs a failure rather than stopping the app (`src/routes/index.js`).

### Saving an account

An account's document holds both the person's settings and their list, so its owner, whoever reserves or suggests a gift and the admin may all save it at the same moment, and the database refuses a save made on an older revision.

- Every change goes through `changeUser` or `changeEveryUser` (`src/utils/changeUsers.js`, D-15): it's made on the document as it is then, and made again on the fresh one when someone saved it meanwhile. So a gift whose link takes seconds to read is added to the list as it is once the page has answered, and of two people reserving one gift at once, the second is told it's taken.
- So a check a change relies on (is the gift still free, does it still exist) is made inside the change, in `Wishlist`'s methods (`src/structures/Wishlist.js`), and not only in the route before it.
- Lists aren't cached: each request reads its own (`Wishlist.new`).
- An item's id is the time it was added, or the next one free on that list when several are added at once.

### Running under a path

A site may run under a path such as `/noel/`, so everything is built from the base path (D-18) (`_CC.config.base`, from `ROOT_URL`): uploaded profile pictures are served under it, the manifest's `start_url` is it (so a home-screen icon opens the site), the OIDC login button posts under it, and the list page's script posts to the API under it.

## Build and tooling

- `npm run check` runs `tsc --noEmit`, ESLint and Prettier's check; every commit passes it (D-16). ESLint gives the server's files Node's globals and the browser's scripts the browser's, and checks the server with types: a promise nobody waits for is an error.
- `npm test` compiles the app, then runs `test/*.test.js` with Node's test runner (D-16). `test/support/app.js` starts the app on a free port and a temporary data folder, and gives each person a browser that keeps cookies and reads what the pages say.
- `npm run build` compiles to `built/`, which is what runs, then `scripts/prune-built.js` removes compiled files whose source is gone, since tsc never deletes old output: `Language.ts` offers every file in `built/languages`, so a deleted language would still be offered. The browser's scripts in `src/static` are served as they are and not compiled.
- `npm run watch` recompiles and `npm run dev` restarts node when `built/` changes; both run on Windows.
- `tsconfig.json` sets what the code relies on under TypeScript 6's defaults: `rootDir` (otherwise the output moves to `built/src/`), `strict` checks except for an implicit `any` and an `unknown` caught error, which the untyped JavaScript files rely on, Node's module system and types, ES2024, and no output when there are errors. JavaScript files are type-checked too (`checkJs`). TypeScript stays at 6 because typescript-eslint, which the lint's typed rules need, supports only up to 6.0.
- Node 26 is required (`engines`).
- `src/index.ts` loads the environment and `_CC` first, and only then imports the server (`src/server.ts`). `_CC` reads the config and the database modules as it sets itself up, and when they were imported side by side, Node 26 could evaluate them at the same time, so `_CC` read the config before it was set ("Cannot access 'default' before initialization").
- The environment comes from Node's own `process.loadEnvFile` (`src/env.ts`): the environment's values win over `.env`'s, and an unquoted value ends at a `#`.
- Dependencies come from the committed `package-lock.json`; change them with npm, never by hand.
- The database driver stays leveldown 5.6.0 rather than the 6.1.1 PouchDB 9 asks for, whose binary for ARM, the Raspberry Pi's processor, stops the app at start on Alpine Linux. PouchDB 9 opens data written by PouchDB 7, and 7 still opens it after 9 has written to it, so going back to an older image keeps the lists.
- cross-spawn and uuid, which get-product-name and PouchDB hold at versions with advisories, are overridden with fixed ones (`overrides` in `package.json`). `npm audit` still lists css-what, under get-product-name's cheerio, which doesn't accept the fixed version; its advisories concern parsing untrusted selectors, and get-product-name only uses its own.
- The version stays 1.42.1, the number the project started from, until No Peeking numbers its own releases. The update notice compares the running version with No Peeking's `main`, so for now it never shows, and `UPDATE_CHECK` is off by default.

## Deploy

### The image

- The Dockerfile installs from the lockfile and compiles in a first stage on the build machine's own platform, then copies the result into a Node 26 Alpine image pinned by digest, so a rebuild starts from the same base (D-17). Building for the Raspberry Pi needs no emulation: the code is plain JavaScript, and leveldown and bcrypt, its native modules, ship prebuilt binaries for each platform. The image holds no development dependencies and no curl; health checks use BusyBox's `wget`.
- The Node version is in `ci.yml` (`NODE_VERSION`, and `NODE_IMAGE`, the base image pinned by digest) and the Dockerfile's `NODE_IMAGE`, kept the same; a new digest comes from `docker buildx imagetools inspect node:<version>-alpine`.
- The image sets `NODE_ENV=production`, so error pages show no stack traces, and keeps its data in `/data`. The databases' folder is made before any database opens (`src/PouchDB.ts`), so the app starts on an empty data folder mounted over the image's; leveldown doesn't make it on Linux.
- The app serves no raw database port: lists, reservations and password hashes are reachable only through the app.
- `docker-compose.yml` keeps `/data` in the named volume `no-peeking-data`, so recreating the container keeps the lists. A site started from that file before the project's rename has its data in the volume `christmas-community-data` instead. A `data` or `dbs` folder in the repo stays out of the image.
- The manager (`npm start`, `src/manager.js`) stops when the app stops by itself within its first 10 seconds, instead of restarting it in a tight loop, so Docker or systemd see the failure; its own restart after an update doesn't count. It reads `UPDATE_GPD` itself, so it loads `.env` as the app does. The owner's deploy runs `built/index.js` directly, without the manager.

### CI

`.github/workflows/ci.yml` checks every push and builds and publishes the image to `ghcr.io/kelno/no-peeking` (D-17).

- Every push runs `npm run check` and builds the image for amd64 and arm64, pushed by its digest only. CI then starts that image on a machine of each platform as the owner's deploy (kelno-infra's `christmas_community` task) runs it: not as root, on a mounted `/data`, under `/noel/`, with `node built/index.js`, checked by the deploy's health command. It then makes the admin and logs in, so bcrypt hashes and the databases are written. The environment it uses must change together with that task's.
- Only an image that passed on both platforms is tagged: `sha-` and the commit's full hash, `latest` on `main` and its version for a `v*` tag. Each tag is checked to name that very image, and the run's summary gives its digest, which the owner's deploy pins; that digest must come from a run on `main`.
- Tags from runs before the start check (before `cc7be91`) were set at build, before any image was started, so they prove nothing: those of `5664fa6`, `3617313`, `1d13dde` and `e64cff3` don't start on arm64.
- Pull requests are checked and built only. The actions are pinned by commit. Untagged images, of failed runs among others, stay in the registry, since removing them could remove the per-platform images a tagged one points to.

## Environment variables

The install page's [settings](self-hosting.md#settings) list the variables; for those below, this list holds where the two differ. "First value" means the variable is read only the first time the app runs with that option, and from then on the admin settings page sets it (see "Site options"), so a later change to the environment does nothing (D-11).

- `SESSION_MAX_AGE`: first value of the login duration, in milliseconds, rounded to whole days, at least one.
- `MARKDOWN`: first value of the "formatting in notes" option.
- `SHARED_INFO`: first value of the sizes table option, on unless `false`.
- `UPDATE_CHECK`: the update notice, off unless `true` (see "Build and tooling").
- `UPDATE_GPD`: off unless `true`. When on, the manager (`npm start`) runs `npm update get-product-name` every hour and restarts the app, so a server installs and runs new code by itself. The manager reads it from `.env` too.
- `HOST`: the interface to listen on; without it, every interface.
- `LANGUAGE`: the language for visitors whose browser asks for none the site offers, and outside requests (see "The visitor's language").
- `PFP`: `false` hides the upload form and refuses the upload route.
- `ROOT_URL`: the site's address, used for forms, SSO and the base path, and to build the full invite and reset links on a user's admin page.
- `SITE_TITLE`, `SHORT_TITLE`: the site's title and its short form, "No Peeking wishlists" and "No Peeking" by default.
- `BULMASWATCH`, `TABLE`: not read, since the site has one look and the list page is always cards.
- `CUSTOM_HTML_WISHLISTS`, `CUSTOM_HTML_LOGIN`: not read. The admin page's plain-text messages take their place, and start empty.
- `DB_EXPOSE_PORT`, `DB_LOG_FILE`: not read, since the app serves no raw database port.
- `PROXY_SERVER`: a proxy URL through which product lookups fetch the gift's page (`src/productLookup.js`), for sites that refuse the server's own address. Unset, lookups go direct.
- `CUSTOM_CSS`: the name of a stylesheet under `src/static/css/`, linked on every page after the site's own (`src/views/layout.pug`); in a container, the file has to be mounted there.
