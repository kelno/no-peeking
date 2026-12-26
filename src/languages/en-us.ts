export const notTranslated = (englishString: string) =>
  `${englishString} (not yet translated into English)`

export const strings = {
  ADMIN_CLEAR_WISHLISTS_BUTTON: 'Clear all wishlists',
  ADMIN_CLEAR_WISHLISTS_DESCRIPTION:
    'This will instantly <b>irreversibly delete all wishlists!</b> Consider making a backup of the database before using this.',
  ADMIN_CLEAR_WISHLISTS_HEADER: 'Wishlist Deletion',
  ADMIN_SETTINGS_CLEARDB_BUTTON: 'Clear Wishlists',
  ADMIN_SETTINGS_CLEARDB_DESCRIPTION:
    '<b>Warning</b>: These options <b>destroy data</b>! You may want to back up the database before using these options.',
  ADMIN_SETTINGS_CLEARDB_HEADER: 'Data Destruction',
  ADMIN_SETTINGS_CLEARDB_SUCCESS: 'Cleared all wishlists.',
  ADMIN_SETTINGS_HEADER: 'Admin Settings',
  // The site's options
  ADMIN_SETTINGS_OPTIONS_HEADER: 'Site options',
  ADMIN_SETTINGS_OPTIONS_showSharedInfo: 'Show sizes (shoes, clothes…)',
  ADMIN_SETTINGS_OPTIONS_showSharedInfo_HELP:
    'The sizes table at the top of each wishlist, and its fields on the profile page. When off, sizes already filled in stay saved but are not shown.',
  ADMIN_SETTINGS_OPTIONS_markdownNotes: 'Formatting in notes',
  ADMIN_SETTINGS_OPTIONS_markdownNotes_HELP:
    'Bold, lists and links in item notes, with Markdown: **bold**, - a list, [text](link).',
  ADMIN_SETTINGS_OPTIONS_homeMessage: 'Message on the home page',
  ADMIN_SETTINGS_OPTIONS_homeMessage_HELP:
    "Shown above the lists, for example the party's date. Empty shows nothing.",
  ADMIN_SETTINGS_OPTIONS_loginMessage: 'Message on the login page',
  ADMIN_SETTINGS_OPTIONS_loginMessage_HELP:
    'Shown above the form, for example whom to ask about a forgotten password. Empty shows nothing.',
  ADMIN_SETTINGS_OPTIONS_sessionMaxAgeDays: 'Login duration (days)',
  ADMIN_SETTINGS_OPTIONS_sessionMaxAgeDays_HELP:
    'How long one stays logged in before typing the password again. Applies to logins after saving.',
  ADMIN_SETTINGS_OPTIONS_DAYS_INVALID:
    'The login duration must be a number of days from 1 to 365.',
  ADMIN_SETTINGS_OPTIONS_SAVE: 'Save options',
  ADMIN_SETTINGS_OPTIONS_SAVED: 'Options saved.',
  ADMIN_SETTINGS_USERS_ADD_BUTTON: 'Add User',
  ADMIN_SETTINGS_USERS_ADD_HEADER: 'Add user',
  ADMIN_SETTINGS_USERS_ADD_PLACEHOLDER: 'john',
  ADMIN_SETTINGS_USERS_ADD_USERNAME: 'Username',
  ADMIN_SETTINGS_USERS_ADD_ERROR_USERNAME_EMPTY: 'Username cannot be empty.',
  ADMIN_SETTINGS_USERS_ADD_ERROR_CHARACTERS:
    'A username is part of its wishlist\'s address, so it can\'t contain / ? # % or \\, or be "." or "..".',
  ADMIN_SETTINGS_USERS_ADD_ERROR_UNDERSCORE:
    'A username can\'t start with "_".',
  ADMIN_SETTINGS_USERS_EDIT_DELETE_FAIL_ADMIN:
    'Failed to remove: user is admin.',
  ADMIN_SETTINGS_USERS_EDIT_RENAME_UNFINISHED: (
    oldName: string,
    newName: string,
    error: string,
  ) =>
    `Renaming ${oldName} to ${newName} stopped partway and couldn't be undone (${error}). Some gifts and reservations may name one and some the other. Rename ${oldName} to ${newName} again to finish, and don't remove either account before: that also removes the gifts and reservations under its name.`,
  // A removal stopped by an error (routes/adminSettings)
  ADMIN_SETTINGS_USERS_EDIT_DELETE_UNFINISHED: (name: string, error: string) =>
    `Removing ${name} stopped partway (${error}). Some of their gifts and reservations are already gone. Remove ${name} again to finish.`,
  ADMIN_SETTINGS_USERS_EDIT_DELETE_SUCCESS: (name: string) =>
    `Successfully removed user ${name}`,
  ADMIN_SETTINGS_USERS_EDIT_DEMOTE_NOT_ADMIN: 'user is not an admin',
  ADMIN_SETTINGS_USERS_EDIT_DEMOTE_SELF: 'You cannot demote yourself.',
  ADMIN_SETTINGS_USERS_EDIT_DEMOTE_SUCCESS: (name: string) =>
    `${name} is no longer an admin.`,
  ADMIN_SETTINGS_USERS_MISSING: (name: string) =>
    `There's no account named "${name}".`,
  ADMIN_SETTINGS_USERS_EDIT_NO_USERNAME_PROVIDED: 'No username provided',
  ADMIN_SETTINGS_USERS_EDIT_PROMOTE_ALREADY_ADMIN: 'user is already admin',
  ADMIN_SETTINGS_USERS_EDIT_PROMOTE_SUCCESS: (name: string) =>
    `${name} is now an admin.`,
  ADMIN_SETTINGS_USERS_EDIT_RENAMED_USER: 'Renamed user!',
  ADMIN_SETTINGS_USERS_EDIT_SAME_NAME: 'Username is same as new username.',
  ADMIN_SETTINGS_USERS_EDIT: 'Edit',
  ADMIN_SETTINGS_USERS_HEADER: 'Users',
  ADMIN_SETTINGS_VERSION_INFO: 'Version Info',
  ADMIN_SETTINGS_TABLE_USERNAME: 'Username',
  ADMIN_SETTINGS_TABLE_ADMIN_USER: 'Admin',
  ADMIN_SETTINGS_TABLE_WISHLIST_COUNT: 'Wishlist items',
  ADMIN_SETTINGS_TABLE_EDIT: 'Edit',
  ADMIN_USER_EDIT_ACCOUNT_UNCONFIRMED: "This account hasn't been confirmed.",
  ADMIN_USER_EDIT_ADMIN_ISADMIN: (name: string) => `${name} is an admin.`,
  ADMIN_USER_EDIT_ADMIN_NOTADMIN: (name: string) => `${name} is not an admin.`,
  ADMIN_USER_EDIT_ADMIN: 'Admin',
  ADMIN_USER_EDIT_CHANGE_NAME: 'Change Name',
  ADMIN_USER_EDIT_CHANGE_USERNAME: 'Change Username',
  ADMIN_USER_EDIT_CONFIRMATION_LINK: 'Confirmation Link',
  ADMIN_USER_EDIT_DELETE_ADMIN: 'User is admin',
  ADMIN_USER_EDIT_DELETE_HEADER: 'Irreversible Deletion',
  ADMIN_USER_EDIT_DELETE_USER: (name: string) => `Remove user ${name}`,
  ADMIN_USER_EDIT_DEMOTE_SELF: 'You cannot demote yourself',
  ADMIN_USER_EDIT_DEMOTE: (name: string) => `Demote ${name}`,
  ADMIN_USER_EDIT_EDITING_USER: (name: string) => `Editing user "${name}"`,
  ADMIN_USER_EDIT_GENERATE_NEW_LINK: 'Generate New Link',
  ADMIN_USER_EDIT_IMPERSONATE_BUTTON: (name: string) => `Act as ${name}`, // As WISHLIST_ACT_AS
  ADMIN_USER_EDIT_IMPERSONATE_HEADER: 'Act as',
  ADMIN_USER_EDIT_LINK_EXPIRY_FUTURE: (fromNow: string) =>
    `The following link expires ${fromNow}`,
  ADMIN_USER_EDIT_LINK_EXPIRY_PAST: (fromNow: string) =>
    `The following link expired ${fromNow}`,
  ADMIN_USER_EDIT_PROMOTE: (name: string) => `Promote ${name}`,
  ADMIN_USER_EDIT_RESET_PASSWORD_HASLINK_EXPIRY_FUTURE: (fromNow: string) =>
    `It expires ${fromNow}`,
  ADMIN_USER_EDIT_RESET_PASSWORD_HASLINK_EXPIRY_PAST: (fromNow: string) =>
    `It expired ${fromNow}`,
  ADMIN_USER_EDIT_RESET_PASSWORD_HASLINK:
    'There is a reset password link for this user.',
  ADMIN_USER_EDIT_RESET_PASSWORD_HEADER: 'Reset Password',
  ADMIN_USER_EDIT_RESET_PASSWORD_LINK_CANCEL: 'Cancel Password Reset Link',
  ADMIN_USER_EDIT_RESET_PASSWORD_LINK_CREATE: 'Create Password Reset Link',
  ADMIN_USER_EDIT_RESET_PASSWORD_LINK_REFRESH: 'Refresh Password Reset Link',
  ADMIN_USER_EDIT_USERNAME: 'Username',
  BACK_BUTTON: 'Back',
  CONFIRM_ACCOUNT_EXPIRED:
    'Your confirmation link has expired. Please ask for a new one.',
  CONFIRM_ACCOUNT_HEADER_INVALID: `${_CC.config.siteTitle} | Confirmation Link Invalid`,
  CONFIRM_ACCOUNT_HEADER_VALID: 'Choose your password', // Says what the page is for
  // Says the link may already have been used, the likeliest reason for someone who kept it
  CONFIRM_ACCOUNT_INVALID:
    "This link isn't valid. If you already chose your password with it, log in with your username and that password. Otherwise, some characters at the end may have been cut off, or the account was deleted.",
  CONFIRM_ACCOUNT_SET_PW_BUTTON: 'Save my password',
  // The CONFIRM_ACCOUNT_SET_PW_* strings say that the person makes up the password
  CONFIRM_ACCOUNT_SET_PW_LABEL: 'New password',
  CONFIRM_ACCOUNT_SET_PW_TEXT: (name: string) =>
    `Hello ${name}! Make up a password for your account here, any one you like: nobody sent you one, you choose it now. To log in later, you'll type your name, "${name}", and this password.`,
  CONFIRM_ACCOUNT_SUCCESS: `Welcome to ${_CC.config.siteTitle}!`,
  // A used link opened on a browser where someone else is logged in (utils/accountLink.js)
  ACCOUNT_LINK_OTHER_LOGGED_IN: (
    linkName: string,
    currentName: string,
    username: string,
  ) =>
    `This link is ${linkName}'s, but this browser is logged in as ${currentName}. To use ${linkName}'s account, log out, then log in with the username "${username}" and its password.`,
  CONFIRM_ACCOUNT_ALREADY_USED:
    'This link was already used: log in with your username and the password you chose.',
  // The bar an admin acting as someone sees (routes/impersonate)
  IMPERSONATING_BANNER: (name: string) =>
    `You're acting as ${name}: what you do here counts as done by ${name}.`,
  IMPERSONATE_STOP: 'Back to my account',
  // The language picker (includes/languagePicker.pug)
  LANGUAGE_AUTOMATIC: 'Automatic (browser)',
  LANGUAGE_LABEL: 'Language',
  // Accessibility review
  NAVBAR_LABEL: 'Main navigation',
  NAVBAR_MENU: 'Menu',
  NEW_TAB: 'new tab',
  NOTE_TITLE: (name: string) => `Edit "${name}"`,
  PROFILE_SAVE: 'Save',
  WISHLIST_DELETE_CONFIRM: (name: string) => `Delete "${name}"?`,
  ADMIN_USER_EDIT_DELETE_CONFIRM: (name: string) =>
    `Delete the account "${name}" and its list?`,
  WISHLIST_PLEDGE_DONE: (name: string) => `You reserved "${name}".`,
  LOGIN_BUTTON: 'Log In',
  LOGIN_OIDC_BUTTON: `Sign in with ${_CC.config.oidcProviderName}`,
  LOGIN_PASSWORD: 'Password',
  LOGIN_USERNAME: 'Username',
  LOGIN_INCORRECT_USERNAME: 'Incorrect username',
  LOGIN_INCORRECT_PASSWORD: 'Incorrect password',
  LOGIN_MISSING_CREDENTIALS: 'Type your username and your password.',
  // Something sent once the login had ended (middlewares/verifyAuth.js)
  LOGIN_ENDED_NOT_SAVED:
    "You weren't logged in any more, so what you just did wasn't saved. Log in and do it again.",
  // Something sent from a page opened as another account (middlewares/verifyAuth.js)
  LOGIN_CHANGED_NOT_SAVED: (name: string) =>
    `You're now logged in as ${name}, and the page you used was opened as someone else, so what you just did wasn't saved.`,
  LOGIN_NO_PASSWORD_YET:
    'This account has no password yet: open the link you were sent to choose one.',
  LOGIN_SSO_UNKNOWN_USER: 'Unknown user',
  LOGIN_SSO_LINK_SUCCESS: 'Successfully linked account',
  LOGIN_SSO_LINK_FAILURE: 'Unable to link account',
  LOGIN_SSO_UNLINK_SUCCESS: 'Successfully unlinked account',
  LOGIN_SSO_UNLINK_FAILURE: 'Failed to unlink account',
  LOGIN_SSO_LINK_FAILURE_ACCOUNT_EXISTS:
    'The external account is already linked to another account on this site!',
  LOGOUT_BUTTON: 'Log Out',
  NAVBAR_ADMIN: 'Admin Settings',
  NAVBAR_LOGIN: 'Log In',
  NAVBAR_LOGOUT: 'Log Out',
  NAVBAR_PROFILE: 'Profile',
  NAVBAR_WISHLIST: 'My Wishlist',
  NOTE_BACK: (name: string) => `Back to ${name}'s wishlist`,
  NOTE_GUARD:
    "Only the list's owner, or whoever added this item, can change it.",
  NOTE_IMAGE_URL: 'Image URL',
  NOTE_MISSING_PROP: (prop: string) => `Missing property ${prop}`, // not really possible to localize this unfortunately
  NOTE_NAME: 'Name',
  NOTE_NOTE: 'Note',
  NOTE_PRICE: 'Price',
  // The edit page's button that fills the item from its link, and its help
  NOTE_REFRESH_DATA: 'Fill from link',
  NOTE_REFRESH_HELP: "Takes the name, price and image from the link's page.",
  NOTE_REFRESH_UNSAVED:
    'Save your changes first, then fill in the rest from the link.',
  NOTE_REFRESH_NO_LINK: 'Save a link first to fill the item from its page.',
  NOTE_CANCEL: 'Cancel',
  NOTE_SAVE_BUTTON: 'Save Item',
  NOTE_SUCCESS: 'Successfully saved!',
  NOTE_URL: 'Link', // As its button and help, "Fill from link"
  PROFILE_COAT_SIZE: 'Suit/Blazer/Coat Size',
  PROFILE_DRESS_SIZE: 'Dress Size',
  PROFILE_HAT_SIZE: 'Hat Size',
  PROFILE_HEADER: 'Profile',
  PROFILE_PANTS_SIZE: 'Pants Size',
  PROFILE_PASSWORD_BUTTON: 'Save',
  PROFILE_PASSWORD_NEW: 'New Password',
  PROFILE_PASSWORD_OLD_MISMATCH: 'Incorrect old password',
  PROFILE_PASSWORD_OLD: 'Old Password',
  PROFILE_PASSWORD_PLACEHOLDER: 'pa$$word!',
  PROFILE_PASSWORD_REQUIRED_NEW: 'New Password is required',
  PROFILE_PASSWORD_REQUIRED_OLD: 'Old Password is required',
  PROFILE_PASSWORD_SUCCESS: 'Changed saved successfully!',
  PROFILE_PASSWORD_TITLE: (name: string) =>
    `Profile Settings - Password - ${name}`,
  PROFILE_PHONE_MODEL: 'Phone Model',
  PROFILE_RING_SIZE: 'Ring Size',
  PROFILE_SECURITY_CHANGE_PASSWORD: 'Change Password',
  // Display names
  PROFILE_DISPLAY_NAME_HEADER: 'Your name',
  PROFILE_DISPLAY_NAME_LABEL: 'Display name',
  PROFILE_DISPLAY_NAME_HELP: (username: string) =>
    `The name others see. When empty, "${username}" shows. You still log in with "${username}".`,
  PROFILE_DISPLAY_NAME_SAVE: 'Save',
  PROFILE_DISPLAY_NAME_SUCCESS: 'Name saved',
  PROFILE_DISPLAY_NAME_TAKEN: (name: string) =>
    `"${name}" is already someone else's name.`,
  PROFILE_DISPLAY_NAME_MISLEADING:
    "This name has invisible characters, or mixes alphabets, so it could pass for someone else's.",
  PROFILE_DISPLAY_NAME_TOO_LONG: (max: number) =>
    `A name has at most ${max} characters.`,
  PROFILE_SECURITY: 'Security',
  PROFILE_SECURITY_LINK_OIDC: `Link ${_CC.config.oidcProviderName} account`,
  PROFILE_SECURITY_UNLINK_OIDC: `Unlink ${_CC.config.oidcProviderName} account`,
  PROFILE_SHARED_INFORMATION: 'Shared Information',
  PROFILE_SHIRT_SIZE: 'Shirt Size',
  PROFILE_SHOE_SIZE: 'Shoe Size',
  PROFILE_SWEATER_SIZE: 'Blouse/Sweater Size',
  PROFILE_TITLE: (name: string) => `Profile Settings - ${name}`,
  PROFILE_UPDATE_INFO_SUCCESS: 'Updated shared information!',
  PROFILE_PFP_UPLOAD: 'Upload profile picture',
  PROFILE_PFP_UPLOAD_NO_FILE: 'No file selected',
  PROFILE_PFP_UPLOAD_FILE_TYPE:
    'Only .png, .jpg, and .jpeg formats are allowed',
  PROFILE_PFP_UPLOAD_FILE_SIZE: `Image exceeds maximum allowed size of ${_CC.config.pfpUploadMaxSize} MB`,
  PROFILE_PFP_UPLOAD_SUCCESS: 'Profile picture uploaded',
  PROFILE_PFP_UPLOAD_ERROR: 'Failed to upload profile picture',
  RESET_PASSWORD_BUTTON: 'Reset Password',
  RESET_PASSWORD_GREETING_EXPIRED:
    'Your reset link has expired. Please ask for a new one.',
  RESET_PASSWORD_GREETING_INVALID:
    "This reset link isn't valid. If you already chose a new password with it, log in with that password. Otherwise, the link was canceled, or some characters at the end got cut off.",
  RESET_PASSWORD_GREETING_VALID: (name: string) =>
    `Hello ${name}! Make up a new password here; you'll log in with it from now on.`,
  RESET_PASSWORD_HEADER_INVALID: `${_CC.config.siteTitle} | Reset Link Invalid`,
  RESET_PASSWORD_HEADER_VALID: `${_CC.config.siteTitle} | Reset Password`,
  RESET_PASSWORD_PASSWORD: 'New password',
  RESET_PASSWORD_SUCCESS: 'Password reset successfully!',
  RESET_PASSWORD_ALREADY_USED:
    'This link was already used: log in with your new password.',
  SETUP_ADMIN_USER: 'Admin User',
  SETUP_BUTTON: 'Set up!',
  SETUP_HEADER: 'Setup',
  SETUP_PASSWORD_PLACEHOLDER: 'pa$$word!',
  SETUP_PASSWORD: 'Password',
  SETUP_USERNAME_PLACEHOLDER: 'john',
  SETUP_USERNAME: 'Username',
  SUPPORTED_SITES_HEADER: 'Supported Sites',
  SUPPORTED_SITES_TEXT:
    'Is a site missing or broken? Open an issue <a href="https://github.com/Wingysam/get-product-data/issues/new">here</a>! :)',
  UPDATE_NOTICE: (current: string, latest: string) => `
    <span class="has-text-danger is-size-4 has-text-weight-bold">
      No Peeking is out of date. There may be new features or bug fixes. Consider updating! :)
    </span>
    <br>
    <span>(you can turn this off with <code>UPDATE_CHECK=false</code>)</span>
    <br><br>
    <span>Current: ${current}</span>
    <br>
    <span>Latest: ${latest}</span>
    <span class="has-text-info" style="float: right;">This message is only visible to admins</span>`,
  WISHLIST_ADD: 'Add', // Short, so it fits a phone with large text
  // The add form's section: its title, and on someone else's list, what its buttons do
  WISHLIST_ADD_SECTION_OWN: 'Add a wish',
  WISHLIST_ADD_SECTION_OTHER: (user: string) => `Suggest a gift for ${user}`,
  WISHLIST_ADD_SECTION_OTHER_HELP: (user: string) =>
    `"Reserve item" reserves it for you, "Suggest item" leaves it free for others. ${user} won't see it.`,
  // The list page's cards
  WISHLIST_EMPTY: 'No items on this wishlist yet.',
  WISHLIST_PLEDGED_BY_YOU: 'Reserved by you',
  WISHLIST_VISIT_SITE: 'Visit site',
  WISHLIST_ADD_NEW: 'Add a wish', // The page's button only scrolls to the form, on phones
  WISHLIST_ADDED_BY_USER: (addedBy: string) => `Suggested by ${addedBy}`, // On the cards, items others added
  WISHLIST_ADDED_BY_GUEST: 'Guest User',
  WISHLIST_ADDED_ITEM_TO_OWN_WISHLIST: 'Added item to wishlist.',
  // The warning a reserver sees when the gift changed since they reserved it
  WISHLIST_CHANGED_SINCE_PLEDGE: 'Changed since you reserved it',
  WISHLISTS_REMOVED_RESERVED: (name: string, list: string) =>
    `"${name}", which you had reserved, was removed from ${list}'s list.`, // On the home page
  WISHLIST_REMOVED_RESERVED: (name: string) =>
    `"${name}", which you had reserved, was removed from this list.`,
  WISHLIST_CHANGED_BEFORE_NAME: (name: string) => `Before: ${name}`,
  WISHLIST_CHANGED_BEFORE_URL: (url: string) => `Link before: ${url}`,
  WISHLIST_CHANGED_BEFORE_NOTE: (note: string) => `Note before: ${note}`,
  WISHLIST_CHANGE_SEEN: 'Got it',
  WISHLIST_CHANGE_SEEN_GUARD: "You didn't reserve this item",
  // Acting as someone (routes/impersonate)
  WISHLIST_ACT_AS: (name: string) => `Act as ${name}`,
  WISHLIST_CONFLICT: 'Items are being added too quickly. Please try again.',
  WISHLIST_DELETE: 'Delete',
  WISHLIST_EDIT_ITEM: 'Edit Item',
  WISHLIST_FETCH_FAIL: 'Failed to fetch the wishlist -- does the user exist?',
  WISHLIST_ITEM_MISSING: 'Failed to find item',
  WISHLIST_MOVE_DOWN: 'Move Down',
  WISHLIST_MOVE_GUARD: "Only the list's owner can reorder it.",
  WISHLIST_ORDER_FAILED:
    "The new order couldn't be saved. Check your connection and try again.",
  WISHLIST_MOVE_INVALID: 'Invalid move',
  WISHLIST_MOVE_SUCCESS: 'Successfully moved item!',
  WISHLIST_MOVE_UNKNOWN_DIRECTION: 'Unknown direction',
  WISHLIST_MOVE_UP: 'Move Up',
  WISHLIST_NAME_TOO_LONG: (max: number) =>
    `The name can have at most ${max} characters.`,
  WISHLIST_NOTE: 'Note',
  WISHLIST_OPTIONAL: 'Optional',
  WISHLIST_PLEDGE_DUPLICATE: 'Item already reserved',
  WISHLIST_PLEDGE_OWN_GUARD: 'You cannot reserve an item on your own wishlist',
  WISHLIST_OWN_LIST_WHILE_ACTING:
    "You're acting as someone else. Go back to your account to change your own wishlist.",
  WISHLIST_PLEDGE_ITEM: 'Reserve item',
  WISHLIST_PLEDGE: 'Reserve',
  WISHLIST_PLEDGED: (pledgedBy: string) => `Reserved by ${pledgedBy}`,
  WISHLIST_PLEDGED_GUEST: 'Reserved by a guest',
  WISHLIST_PLEDGED_ITEM_FOR_USER: (user: string) =>
    `Added a gift for ${user}, reserved by you.`,
  WISHLIST_SUGGESTED_ITEM_FOR_USER: (user: string) =>
    `Suggested a gift for ${user}: anyone can reserve it.`,
  WISHLIST_REFRESH_GUARD:
    "Only the list's owner, or whoever added this item, can change it.",
  WISHLIST_REFRESH_NO_URL: 'Item has no URL.',
  WISHLIST_REFRESH_SUCCESS: 'Successfully refreshed data!',
  WISHLIST_REFRESH_NO_DATA:
    "The gift's page had nothing to fill in, so nothing was updated.",
  WISHLIST_REFRESH_LINK_CHANGED:
    'The link changed while its page was being read, so nothing was updated.',
  WISHLIST_REFRESH_FAILED:
    "The gift's page couldn't be read, so nothing was updated.", // Instead of the lookup's raw error
  WISHLIST_LOOKUP_FAILED:
    "The gift's page couldn't be read, so its details weren't filled in. You can type them in by editing the gift.",
  WISHLIST_REMOVE_GUARD:
    "Only the list's owner, or whoever added this item, can change it.",
  WISHLIST_REMOVE_SUCCESS: 'Successfully removed from wishlist',
  WISHLIST_SUGGEST: 'Suggest item',
  WISHLIST_TITLE: (name: string) => `${name}'s wishlist`, // The tab and the bar already name the site
  WISHLIST_UNPLEDGE_GUARD: "You didn't reserve this item.", // only a hand-made request gets here
  WISHLIST_UNPLEDGE_SUCCESS: 'Reservation cancelled.',
  WISHLIST_UNPLEDGE: 'Cancel reservation',
  WISHLIST_URL_LABEL: `Item URL or Name (<a href="${_CC.config.base}supported-sites">Supported Sites</a>)`,
  WISHLIST_URL_PLACEHOLDER: 'https://www.amazon.com/dp/B00ZV9RDKK',
  WISHLIST_URL_REQUIRED: 'Item URL or Name is required',
  // The home page's counts, one tag each
  WISHLISTS_COUNT_EMPTY: 'no items yet',
  WISHLISTS_COUNT_TOTAL: (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`,
  WISHLISTS_COUNT_PLEDGED: (n: number) => `${n} reserved`,
  WISHLISTS_COUNT_UNPLEDGED: (n: number) => `${n} available`,
  WISHLISTS_TITLE: 'Wishlists', // As WISHLIST_TITLE
  YES: 'Yes',
  NO: 'No',
}

export type Strings = typeof strings
