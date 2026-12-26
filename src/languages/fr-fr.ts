import type { Strings } from './en-us.js'

export const notTranslated = (englishString: string) =>
  `${englishString} (pas encore traduit en français)`

// Every string, checked here, since a language is offered only when it has every one (D-14), so a missing French
// string would quietly take French away from every site whose LANGUAGE isn't French
export const strings = {
  ADMIN_CLEAR_WISHLISTS_BUTTON: "Effacer toutes les listes d'envies",
  ADMIN_CLEAR_WISHLISTS_DESCRIPTION:
    "Cela supprimera instantanément et de manière <b>irréversible toutes les listes d'envies!</b> Pensez à faire une sauvegarde de la base de données avant d'utiliser cette option.",
  ADMIN_CLEAR_WISHLISTS_HEADER: "Suppression de la liste d'envie",
  ADMIN_SETTINGS_CLEARDB_BUTTON: "Videz la liste d'envie",
  ADMIN_SETTINGS_CLEARDB_DESCRIPTION:
    "<b>Attention</b>: Ces options <b>supprime les données</b>! Pensez à faire une sauvegarde avant d'utiliser cette option.",
  ADMIN_SETTINGS_CLEARDB_HEADER: 'Suppression des données',
  ADMIN_SETTINGS_CLEARDB_SUCCESS: "Suppression de toutes les listes d'envies.",
  ADMIN_SETTINGS_HEADER: 'Administration', // Shorter, at the owner's request
  // The site's options
  ADMIN_SETTINGS_OPTIONS_HEADER: 'Options du site',
  ADMIN_SETTINGS_OPTIONS_showSharedInfo:
    'Afficher les tailles (chaussures, vêtements…)',
  ADMIN_SETTINGS_OPTIONS_showSharedInfo_HELP:
    "Le tableau des tailles en haut de chaque liste, et ses champs dans le profil. Éteint, les tailles déjà remplies restent enregistrées mais ne s'affichent plus.",
  ADMIN_SETTINGS_OPTIONS_markdownNotes: 'Mise en forme dans les notes',
  ADMIN_SETTINGS_OPTIONS_markdownNotes_HELP:
    'Gras, listes et liens dans les notes des cadeaux, avec la syntaxe Markdown : **gras**, - une liste, [texte](lien).',
  ADMIN_SETTINGS_OPTIONS_homeMessage: "Message sur la page d'accueil",
  ADMIN_SETTINGS_OPTIONS_homeMessage_HELP:
    "Affiché au-dessus des listes, par exemple la date de la fête. Vide, rien ne s'affiche.",
  ADMIN_SETTINGS_OPTIONS_loginMessage: 'Message sur la page de connexion',
  ADMIN_SETTINGS_OPTIONS_loginMessage_HELP:
    "Affiché au-dessus du formulaire, par exemple qui contacter en cas d'oubli du mot de passe. Vide, rien ne s'affiche.",
  ADMIN_SETTINGS_OPTIONS_sessionMaxAgeDays: 'Durée de connexion (jours)',
  ADMIN_SETTINGS_OPTIONS_sessionMaxAgeDays_HELP:
    "Combien de temps on reste connecté avant de devoir retaper son mot de passe. Compte pour les connexions qui suivent l'enregistrement.",
  ADMIN_SETTINGS_OPTIONS_DAYS_INVALID:
    'La durée de connexion doit être un nombre de jours entre 1 et 365.',
  ADMIN_SETTINGS_OPTIONS_SAVE: 'Enregistrer les options',
  ADMIN_SETTINGS_OPTIONS_SAVED: 'Options enregistrées.',
  ADMIN_SETTINGS_USERS_ADD_BUTTON: 'Ajouter un Utilisateur',
  ADMIN_SETTINGS_USERS_ADD_HEADER: 'Ajouter un utilisateur',
  ADMIN_SETTINGS_USERS_ADD_PLACEHOLDER: 'jean',
  ADMIN_SETTINGS_USERS_ADD_USERNAME: "Nom d'utilisateur",
  ADMIN_SETTINGS_USERS_ADD_ERROR_USERNAME_EMPTY:
    "Le nom d'utilisateur ne peut pas être vide.",
  ADMIN_SETTINGS_USERS_ADD_ERROR_CHARACTERS:
    "Un nom d'utilisateur fait partie de l'adresse de sa liste, donc il ne peut pas contenir / ? # % ou \\, ni être « . » ou « .. ».",
  ADMIN_SETTINGS_USERS_ADD_ERROR_UNDERSCORE:
    "Un nom d'utilisateur ne peut pas commencer par « _ ».",
  ADMIN_SETTINGS_USERS_EDIT_DELETE_FAIL_ADMIN:
    "Échec de la suppression : l'utilisateur est un administrateur.",
  ADMIN_SETTINGS_USERS_EDIT_RENAME_UNFINISHED: (oldName, newName, error) =>
    `Le renommage de ${oldName} en ${newName} s'est arrêté en route et n'a pas pu être annulé (${error}). Des cadeaux et réservations peuvent porter l'un ou l'autre nom. Renommez encore une fois ${oldName} en ${newName} pour terminer, et ne supprimez aucun des deux comptes avant : cela retire aussi les cadeaux et réservations à son nom.`,
  // A removal stopped by an error (routes/adminSettings)
  ADMIN_SETTINGS_USERS_EDIT_DELETE_UNFINISHED: (name, error) =>
    `La suppression de ${name} s'est arrêtée en route (${error}). Une partie de ses cadeaux et réservations sont déjà retirés. Supprimez ${name} encore une fois pour la terminer.`,
  ADMIN_SETTINGS_USERS_EDIT_DELETE_SUCCESS: (name) =>
    `Utilisateur supprimé avec succès ${name}`,
  ADMIN_SETTINGS_USERS_EDIT_DEMOTE_NOT_ADMIN:
    "l'utilisateur n'est pas un administrateur",
  ADMIN_SETTINGS_USERS_EDIT_DEMOTE_SELF:
    'Vous ne pouvez pas vous supprimer vous même.',
  ADMIN_SETTINGS_USERS_EDIT_DEMOTE_SUCCESS: (name) =>
    `${name} n'est plus un administrateur.`,
  ADMIN_SETTINGS_USERS_MISSING: (name) =>
    `Il n'y a pas de compte nommé « ${name} ».`,
  ADMIN_SETTINGS_USERS_EDIT_NO_USERNAME_PROVIDED:
    "Aucun nom d'utilisateur fourni",
  ADMIN_SETTINGS_USERS_EDIT_PROMOTE_ALREADY_ADMIN:
    'cet utilisateur est déjà administrateur',
  ADMIN_SETTINGS_USERS_EDIT_PROMOTE_SUCCESS: (name) =>
    `${name} est maintenant un administrateur.`,
  ADMIN_SETTINGS_USERS_EDIT_RENAMED_USER: 'Utilisateur renommé!',
  ADMIN_SETTINGS_USERS_EDIT_SAME_NAME:
    "L'ancien nom d'utilisateur est le même que le nouveau nom d'utilisateur.",
  ADMIN_SETTINGS_USERS_EDIT: 'Modifier',
  ADMIN_SETTINGS_USERS_HEADER: 'Utilisateurs',
  ADMIN_SETTINGS_VERSION_INFO: 'Informations sur la version',
  ADMIN_SETTINGS_TABLE_USERNAME: 'Nom d’utilisateur',
  ADMIN_SETTINGS_TABLE_ADMIN_USER: 'Administrateur',
  ADMIN_SETTINGS_TABLE_WISHLIST_COUNT: 'Articles dans la liste de souhaits',
  ADMIN_SETTINGS_TABLE_EDIT: 'Modifier',
  ADMIN_USER_EDIT_ACCOUNT_UNCONFIRMED: "Ce compte n'a pas été confirmé.",
  ADMIN_USER_EDIT_ADMIN_ISADMIN: (name) => `${name} est un administrateur.`,
  ADMIN_USER_EDIT_ADMIN_NOTADMIN: (name) =>
    `${name} n'est pas un administrateur.`,
  ADMIN_USER_EDIT_ADMIN: 'Admin',
  ADMIN_USER_EDIT_CHANGE_NAME: 'Changer de nom',
  ADMIN_USER_EDIT_CHANGE_USERNAME: "Changer de nom d'utilisateur",
  ADMIN_USER_EDIT_CONFIRMATION_LINK: 'Lien de confirmation',
  ADMIN_USER_EDIT_DELETE_ADMIN: "L'utilisateur est administrateur",
  ADMIN_USER_EDIT_DELETE_HEADER: 'Suppression irréversible',
  ADMIN_USER_EDIT_DELETE_USER: (name) => `Supprimer l'utilisateur ${name}`,
  ADMIN_USER_EDIT_DEMOTE_SELF: 'Vous ne pouvez pas vous rétrograder',
  ADMIN_USER_EDIT_DEMOTE: (name) => `Rétrograder ${name}`,
  ADMIN_USER_EDIT_EDITING_USER: (name) =>
    `Modification de l'utilisateur "${name}"`,
  ADMIN_USER_EDIT_GENERATE_NEW_LINK: 'Générer un nouveau lien',
  ADMIN_USER_EDIT_IMPERSONATE_BUTTON: (name) => `Agir en tant que ${name}`,
  ADMIN_USER_EDIT_IMPERSONATE_HEADER: 'Agir en tant que', // As WISHLIST_ACT_AS
  ADMIN_USER_EDIT_LINK_EXPIRY_FUTURE: (fromNow) =>
    `Le lien suivant expire ${fromNow}`,
  ADMIN_USER_EDIT_LINK_EXPIRY_PAST: (fromNow) =>
    `Le lien suivant a expiré ${fromNow}`,
  ADMIN_USER_EDIT_PROMOTE: (name) => `Promouvoir ${name}`,
  ADMIN_USER_EDIT_RESET_PASSWORD_HASLINK_EXPIRY_FUTURE: (fromNow) =>
    `expire ${fromNow}`,
  ADMIN_USER_EDIT_RESET_PASSWORD_HASLINK_EXPIRY_PAST: (fromNow) =>
    `a expiré ${fromNow}`,
  ADMIN_USER_EDIT_RESET_PASSWORD_HASLINK:
    'Il y a un lien de réinitialisation de mot de passe pour cet utilisateur.',
  ADMIN_USER_EDIT_RESET_PASSWORD_HEADER: 'Réinitialiser le mot de passe',
  ADMIN_USER_EDIT_RESET_PASSWORD_LINK_CANCEL:
    'Supprimer le lien de réinitialisation du mot de passe',
  ADMIN_USER_EDIT_RESET_PASSWORD_LINK_CREATE:
    'Créer un lien de réinitialisation de mot de passe',
  ADMIN_USER_EDIT_RESET_PASSWORD_LINK_REFRESH:
    'Actualiser le lien de réinitialisation du mot de passe',
  ADMIN_USER_EDIT_USERNAME: "Nom d'utilisateur",
  BACK_BUTTON: 'Retour',
  CONFIRM_ACCOUNT_EXPIRED:
    'Votre lien de confirmation a expiré. Veuillez en demander un nouveau.',
  CONFIRM_ACCOUNT_HEADER_INVALID: `${_CC.config.siteTitle} | Lien de confirmation invalide`,
  CONFIRM_ACCOUNT_HEADER_VALID: 'Choisissez votre mot de passe', // Says what the page is for
  // Says the link may already have been used, the likeliest reason for someone who kept it
  CONFIRM_ACCOUNT_INVALID:
    "Ce lien n'est pas valide. Si vous avez déjà choisi votre mot de passe avec lui, connectez-vous avec votre nom d'utilisateur et ce mot de passe. Sinon, la fin du lien a peut-être été coupée, ou le compte a été supprimé.",
  CONFIRM_ACCOUNT_SET_PW_BUTTON: 'Enregistrer mon mot de passe',
  // The CONFIRM_ACCOUNT_SET_PW_* strings say that the person makes up the password, since "votre mot de passe"
  // read as one they had been sent
  CONFIRM_ACCOUNT_SET_PW_LABEL: 'Nouveau mot de passe',
  CONFIRM_ACCOUNT_SET_PW_TEXT: (name) =>
    `Bonjour ${name} ! Inventez ici le mot de passe de votre compte, celui que vous voulez : personne ne vous en a envoyé, c'est vous qui le choisissez. Pour vous connecter ensuite, vous taperez votre nom, « ${name} », et ce mot de passe.`,
  CONFIRM_ACCOUNT_SUCCESS: `Bienvenue à ${_CC.config.siteTitle}!`,
  // A used link opened on a browser where someone else is logged in (utils/accountLink.js)
  ACCOUNT_LINK_OTHER_LOGGED_IN: (linkName, currentName, username) =>
    `Ce lien est celui de ${linkName}, mais ce navigateur est connecté au compte de ${currentName}. Pour utiliser le compte de ${linkName}, déconnectez-vous, puis connectez-vous avec le nom d'utilisateur « ${username} » et son mot de passe.`,
  CONFIRM_ACCOUNT_ALREADY_USED:
    "Ce lien a déjà servi : connectez-vous avec votre nom d'utilisateur et le mot de passe que vous avez choisi.",
  // The bar an admin acting as someone sees (routes/impersonate)
  IMPERSONATING_BANNER: (name) =>
    `Vous agissez en tant que ${name} : ce que vous faites ici compte comme fait par ${name}.`,
  IMPERSONATE_STOP: 'Revenir à mon compte',
  // The language picker (includes/languagePicker.pug)
  LANGUAGE_AUTOMATIC: 'Automatique (navigateur)',
  LANGUAGE_LABEL: 'Langue',
  // Accessibility review
  NAVBAR_LABEL: 'Navigation principale',
  NAVBAR_MENU: 'Menu',
  NEW_TAB: 'nouvel onglet',
  NOTE_TITLE: (name) => `Modifier « ${name} »`,
  PROFILE_SAVE: 'Enregistrer',
  WISHLIST_DELETE_CONFIRM: (name) => `Supprimer « ${name} » ?`,
  ADMIN_USER_EDIT_DELETE_CONFIRM: (name) =>
    `Supprimer le compte « ${name} » et sa liste ?`,
  LOGIN_BUTTON: 'Connexion',
  LOGIN_OIDC_BUTTON: `Se connecter avec ${_CC.config.oidcProviderName}`,
  LOGIN_PASSWORD: 'Mot de passe',
  LOGIN_USERNAME: "Nom d'utilisateur",
  LOGIN_INCORRECT_USERNAME: 'Nom d’utilisateur incorrect',
  LOGIN_INCORRECT_PASSWORD: 'Mot de passe incorrect',
  LOGIN_MISSING_CREDENTIALS:
    "Tapez votre nom d'utilisateur et votre mot de passe.",
  // Something sent once the login had ended (middlewares/verifyAuth.js)
  LOGIN_ENDED_NOT_SAVED:
    "Votre connexion avait pris fin, donc ce que vous venez de faire n'a pas été enregistré. Reconnectez-vous et recommencez.",
  // Something sent from a page opened as another account (middlewares/verifyAuth.js)
  LOGIN_CHANGED_NOT_SAVED: (name) =>
    `Le compte connecté est maintenant ${name}, et la page utilisée avait été ouverte avec un autre compte, donc ce que vous venez de faire n'a pas été enregistré.`,
  LOGIN_NO_PASSWORD_YET:
    "Ce compte n'a pas encore de mot de passe : ouvrez le lien que vous avez reçu pour en choisir un.",
  LOGIN_SSO_UNKNOWN_USER: 'Utilisateur inconnu',
  LOGIN_SSO_LINK_SUCCESS: 'Compte associé avec succès',
  LOGIN_SSO_LINK_FAILURE: 'Impossible d’associer le compte',
  LOGIN_SSO_UNLINK_SUCCESS: 'Compte dissocié avec succès',
  LOGIN_SSO_UNLINK_FAILURE: 'Impossible de dissocier le compte',
  LOGIN_SSO_LINK_FAILURE_ACCOUNT_EXISTS:
    'Ce compte externe est déjà associé à un autre compte sur ce site !',
  LOGOUT_BUTTON: 'Déconnexion',
  NAVBAR_ADMIN: 'Administration', // As ADMIN_SETTINGS_HEADER
  NAVBAR_LOGIN: 'Connexion',
  NAVBAR_LOGOUT: 'Déconnexion',
  NAVBAR_PROFILE: 'Profil',
  NAVBAR_WISHLIST: "Ma liste d'envies",
  NOTE_BACK: (name) => `Retour à la liste d'envie de ${name}`,
  NOTE_GUARD:
    'Seuls le propriétaire de la liste et la personne qui a ajouté cet article peuvent le modifier.',
  NOTE_IMAGE_URL: "URL de l'Image",
  NOTE_MISSING_PROP: (prop) => `Propriété manquante ${prop}`, // not really possible to localize this unfortunately
  NOTE_NAME: 'Nom',
  NOTE_NOTE: 'Note',
  NOTE_PRICE: 'Prix',
  // The edit page's button that fills the item from its link, and its help
  NOTE_REFRESH_DATA: 'Remplir depuis le lien',
  NOTE_REFRESH_HELP:
    "Reprend le nom, le prix et l'image depuis la page du lien.",
  NOTE_REFRESH_UNSAVED:
    "Enregistrez d'abord vos changements, puis remplissez le reste depuis le lien.",
  NOTE_REFRESH_NO_LINK:
    "Enregistrez d'abord un lien pour pouvoir remplir l'article depuis sa page.",
  NOTE_CANCEL: 'Annuler',
  NOTE_SAVE_BUTTON: "Enregistrer l'article",
  NOTE_SUCCESS: 'Enregistré avec succès!',
  NOTE_URL: 'Lien', // Plainer than "URL"
  PROFILE_COAT_SIZE: 'Taille de costume/blazer/manteau',
  PROFILE_DRESS_SIZE: 'Taille de robe',
  PROFILE_HAT_SIZE: 'Taille de chapeau',
  PROFILE_HEADER: 'Profil',
  PROFILE_PANTS_SIZE: 'Taille de pantalon',
  PROFILE_PASSWORD_BUTTON: 'Sauvegarder',
  PROFILE_PASSWORD_NEW: 'Nouveau Mot de Passe',
  PROFILE_PASSWORD_OLD_MISMATCH: 'Ancien mot de passe incorrect',
  PROFILE_PASSWORD_OLD: 'Ancien mot de passe',
  PROFILE_PASSWORD_PLACEHOLDER: 'pa$$word!',
  PROFILE_PASSWORD_REQUIRED_NEW: 'Un nouveau mot de passe est requis',
  PROFILE_PASSWORD_REQUIRED_OLD: "L'ancien mot de passe est requis",
  PROFILE_PASSWORD_SUCCESS: 'Les modifications on été enregistré avec succès!',
  PROFILE_PASSWORD_TITLE: (name) =>
    `Paramètres de profil - Mot de passe - ${name}`,
  PROFILE_PHONE_MODEL: 'Modèle de téléphone',
  PROFILE_RING_SIZE: 'Taille de bague',
  PROFILE_SECURITY_CHANGE_PASSWORD: 'Changer le mot de passe',
  // Display names
  PROFILE_DISPLAY_NAME_HEADER: 'Votre nom',
  PROFILE_DISPLAY_NAME_LABEL: 'Nom affiché',
  PROFILE_DISPLAY_NAME_HELP: (username) =>
    `Le nom que les autres voient. Vide, c'est « ${username} » qui s'affiche. Vous vous connectez toujours avec « ${username} ».`,
  PROFILE_DISPLAY_NAME_SAVE: 'Enregistrer',
  PROFILE_DISPLAY_NAME_SUCCESS: 'Nom enregistré',
  PROFILE_DISPLAY_NAME_TAKEN: (name) =>
    `« ${name} » est déjà le nom de quelqu'un d'autre.`,
  PROFILE_DISPLAY_NAME_MISLEADING:
    "Ce nom contient des caractères invisibles, ou mélange des alphabets, et pourrait passer pour celui de quelqu'un d'autre.",
  PROFILE_DISPLAY_NAME_TOO_LONG: (max) =>
    `Le nom fait au plus ${max} caractères.`,
  PROFILE_SECURITY: 'Sécurité',
  PROFILE_SECURITY_LINK_OIDC: `Compte ${_CC.config.oidcProviderName} associé`,
  PROFILE_SECURITY_UNLINK_OIDC: `Compte ${_CC.config.oidcProviderName} dissocié`,
  PROFILE_SHARED_INFORMATION: 'Informations partagées',
  PROFILE_SHIRT_SIZE: 'Taille de chemise',
  PROFILE_SHOE_SIZE: 'Taille de chaussure',
  PROFILE_SWEATER_SIZE: 'Taille de chemisier/pull',
  PROFILE_TITLE: (name) => `Paramètres de profil - ${name}`,
  PROFILE_UPDATE_INFO_SUCCESS: 'Informations partagées mises à jour !',
  PROFILE_PFP_UPLOAD: 'Téléverser une photo de profil',
  PROFILE_PFP_UPLOAD_NO_FILE: 'Aucun fichier sélectionné',
  PROFILE_PFP_UPLOAD_FILE_TYPE:
    'Seulement les formats .png, .jpg, and .jpeg sont autorisés',
  PROFILE_PFP_UPLOAD_FILE_SIZE: `L'image excède la taille maximum autorisée de ${_CC.config.pfpUploadMaxSize} MB`,
  PROFILE_PFP_UPLOAD_SUCCESS: 'Photo de profil mise à jour',
  PROFILE_PFP_UPLOAD_ERROR: 'Echec du téléversement de la photo de profil',
  RESET_PASSWORD_BUTTON: 'Réinitialiser le mot de passe',
  RESET_PASSWORD_GREETING_EXPIRED:
    'Votre lien de réinitialisation a expiré. Veuillez en demander un nouveau.',
  RESET_PASSWORD_GREETING_INVALID:
    "Ce lien de réinitialisation n'est pas valide. Si vous avez déjà choisi un nouveau mot de passe avec lui, connectez-vous avec ce mot de passe. Sinon, le lien a été annulé, ou la fin du lien a été coupée.",
  RESET_PASSWORD_GREETING_VALID: (name) =>
    `Bonjour ${name} ! Inventez ici un nouveau mot de passe : c'est avec lui que vous vous connecterez désormais.`,
  RESET_PASSWORD_HEADER_INVALID: `${_CC.config.siteTitle} | Lien de réinitialisation invalide`,
  RESET_PASSWORD_HEADER_VALID: `${_CC.config.siteTitle} | Réinitialiser le mot de passe`,
  RESET_PASSWORD_PASSWORD: 'Nouveau mot de passe',
  RESET_PASSWORD_SUCCESS: 'Réinitialisation du mot de passe avec succès!',
  RESET_PASSWORD_ALREADY_USED:
    'Ce lien a déjà servi : connectez-vous avec votre nouveau mot de passe.',
  SETUP_ADMIN_USER: 'Utilisateur administrateur',
  SETUP_BUTTON: 'Configurer!',
  SETUP_HEADER: 'Configurer',
  SETUP_PASSWORD_PLACEHOLDER: 'pa$$word!',
  SETUP_PASSWORD: 'Password',
  SETUP_USERNAME_PLACEHOLDER: 'jean',
  SETUP_USERNAME: "Nom d'utilisateur",
  SUPPORTED_SITES_HEADER: 'Sites supportés',
  SUPPORTED_SITES_TEXT:
    'Un site est-il manquant ou cassé? Ouvrir une issue <a href="https://github.com/Wingysam/get-product-data/issues/new">here</a>! :)',
  UPDATE_NOTICE: (current, latest) => `
    <span class="has-text-danger is-size-4 has-text-weight-bold">
      No Peeking est obsolète. Il peut y avoir de nouvelles fonctionnalités ou des corrections de bugs. Pensez à mettre à jour! :)
    </span>
    <br>
    <span>(vous pouvez le désactiver avec <code>UPDATE_CHECK=false</code>)</span>
    <br><br>
    <span>Current: ${current}</span>
    <br>
    <span>Latest: ${latest}</span>
    <span class="has-text-info" style="float: right;">Ce message n'est visible que par les administrateurs</span>`,
  WISHLIST_ADD: 'Ajouter', // Short, so it fits a phone with large text
  // The add form's section: its title, and on someone else's list, what its buttons do
  WISHLIST_ADD_SECTION_OWN: 'Ajouter une envie',
  WISHLIST_ADD_SECTION_OTHER: (user) => `Proposer un cadeau pour ${user}`,
  WISHLIST_ADD_SECTION_OTHER_HELP: (user) =>
    `« Je l'offre » le réserve pour vous, « Suggérer un cadeau » le laisse libre pour les autres. ${user} ne le verra pas.`,
  // The list page's cards
  WISHLIST_EMPTY: "Pas encore d'envies sur cette liste.",
  WISHLIST_PLEDGED_BY_YOU: 'Réservé par vous',
  WISHLIST_VISIT_SITE: 'Voir le site',
  WISHLIST_ADD_NEW: 'Ajouter une envie', // The page's button only scrolls to the form, on phones
  WISHLIST_ADDED_BY_USER: (addedBy) => `Suggéré par ${addedBy}`, // On the cards, items others added
  WISHLIST_ADDED_BY_GUEST: 'Utilisateur Invité',
  WISHLIST_ADDED_ITEM_TO_OWN_WISHLIST: "Article ajouté à la listes d'envies.",
  // The warning a reserver sees when the gift changed since they reserved it
  WISHLIST_CHANGED_SINCE_PLEDGE: 'Modifié depuis votre réservation',
  WISHLISTS_REMOVED_RESERVED: (name, list) =>
    `« ${name} », que vous aviez réservé, a été retiré de la liste de ${list}.`, // On the home page
  WISHLIST_REMOVED_RESERVED: (name) =>
    `« ${name} », que vous aviez réservé, a été retiré de cette liste.`,
  WISHLIST_CHANGED_BEFORE_NAME: (name) => `Avant : ${name}`,
  WISHLIST_CHANGED_BEFORE_URL: (url) => `Lien avant : ${url}`,
  WISHLIST_CHANGED_BEFORE_NOTE: (note) => `Note avant : ${note}`,
  WISHLIST_CHANGE_SEEN: "C'est noté",
  WISHLIST_CHANGE_SEEN_GUARD: "Vous n'avez pas réservé cet article",
  // Acting as someone (routes/impersonate)
  WISHLIST_ACT_AS: (name) => `Agir en tant que ${name}`,
  WISHLIST_CONFLICT:
    'Les éléments ont été ajoutés trop rapidement. Veuillez réessayer.',
  WISHLIST_DELETE: 'Supprimer',
  WISHLIST_EDIT_ITEM: "Modifier l'article",
  WISHLIST_FETCH_FAIL:
    "Échec de la récupération de la liste de souhaits : l'utilisateur existe-t-il ?",
  WISHLIST_ITEM_MISSING: "Impossible de trouver l'article",
  WISHLIST_MOVE_DOWN: 'Descendre',
  WISHLIST_MOVE_GUARD:
    'Seul le propriétaire de la liste peut changer son ordre.',
  WISHLIST_ORDER_FAILED:
    "Le nouvel ordre n'a pas pu être enregistré. Vérifiez votre connexion et réessayez.",
  WISHLIST_MOVE_INVALID: 'Déplacement Invalide',
  WISHLIST_MOVE_SUCCESS: 'Article déplacé avec succès!',
  WISHLIST_MOVE_UNKNOWN_DIRECTION: 'Direction inconnue',
  WISHLIST_MOVE_UP: 'Monter', // One place up, as WISHLIST_MOVE_DOWN, not "to the top"
  WISHLIST_NAME_TOO_LONG: (max) =>
    `Le nom peut faire ${max} caractères au maximum.`,
  WISHLIST_NOTE: 'Note',
  WISHLIST_OPTIONAL: 'Optionnel',
  WISHLIST_PLEDGE_DUPLICATE: 'Cet article est déjà réservé.',
  WISHLIST_PLEDGE_OWN_GUARD:
    'Vous ne pouvez pas réserver un article de votre propre liste',
  WISHLIST_OWN_LIST_WHILE_ACTING:
    "Vous agissez en tant que quelqu'un d'autre. Revenez à votre compte pour changer votre propre liste.",
  WISHLIST_PLEDGE_ITEM: "Je l'offre",
  WISHLIST_PLEDGE_DONE: (name) => `Vous avez réservé « ${name} ».`,
  WISHLIST_PLEDGE: "Je l'offre",
  // "réservé", the word the home page uses
  WISHLIST_PLEDGED: (pledgedBy) => `Réservé par ${pledgedBy}`,
  WISHLIST_PLEDGED_GUEST: 'Réservé par un invité',
  WISHLIST_PLEDGED_ITEM_FOR_USER: (user) =>
    `Cadeau ajouté pour ${user}, réservé par vous.`,
  WISHLIST_SUGGESTED_ITEM_FOR_USER: (user) =>
    `Cadeau proposé pour ${user} : les autres peuvent le réserver.`,
  WISHLIST_REFRESH_GUARD:
    'Seuls le propriétaire de la liste et la personne qui a ajouté cet article peuvent le modifier.',
  WISHLIST_REFRESH_NO_URL: "L'article n'a pas d'URL.",
  WISHLIST_REFRESH_SUCCESS: 'Données actualisées avec succès!',
  WISHLIST_REFRESH_NO_DATA:
    "La page du cadeau n'avait rien à remplir, donc rien n'a été mis à jour.",
  WISHLIST_REFRESH_LINK_CHANGED:
    "Le lien a changé pendant que sa page était lue, donc rien n'a été mis à jour.",
  WISHLIST_REFRESH_FAILED:
    "La page du cadeau n'a pas pu être lue, donc rien n'a été mis à jour.", // Instead of the lookup's raw error
  WISHLIST_LOOKUP_FAILED:
    "La page du cadeau n'a pas pu être lue, donc ses détails n'ont pas été remplis. Vous pouvez les écrire en modifiant le cadeau.",
  WISHLIST_REMOVE_GUARD:
    'Seuls le propriétaire de la liste et la personne qui a ajouté cet article peuvent le modifier.',
  WISHLIST_REMOVE_SUCCESS: 'Supprimé avec succès de la liste de souhaits',
  WISHLIST_SUGGEST: 'Suggérer un cadeau',
  WISHLIST_TITLE: (name) => `Liste de ${name}`, // The tab and the bar already name the site
  WISHLIST_UNPLEDGE_GUARD: "Vous n'avez pas réservé cet article.", // Only a hand-made request gets here
  WISHLIST_UNPLEDGE_SUCCESS: 'Réservation annulée.',
  WISHLIST_UNPLEDGE: 'Annuler la réservation',
  WISHLIST_URL_LABEL: `URL ou nom de l\`article (<a href="${_CC.config.base}supported-sites">Sites supportés</a>)`,
  WISHLIST_URL_PLACEHOLDER: 'https://www.amazon.com/dp/B00ZV9RDKK',
  WISHLIST_URL_REQUIRED: "L'URL ou le nom de l'article est requis",
  // The home page's counts, one tag each
  WISHLISTS_COUNT_EMPTY: "pas encore d'envies",
  WISHLISTS_COUNT_TOTAL: (n) => `${n} ${n > 1 ? 'envies' : 'envie'}`,
  WISHLISTS_COUNT_PLEDGED: (n) => `${n} ${n > 1 ? 'réservées' : 'réservée'}`,
  WISHLISTS_COUNT_UNPLEDGED: (n) => `${n} à prendre`,
  // The bar above already names the site
  WISHLISTS_TITLE: "Listes d'envies",
  YES: 'Oui',
  NO: 'Non',
} satisfies Strings
