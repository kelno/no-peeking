export const momentLocale = 'fr'

export const notTranslated = (englishString) =>
  `${englishString} (pas encore traduit en français)`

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
  ADMIN_SETTINGS_HEADER: 'Administration', // Fork: shorter, at the owner's request
  // Fork: the site's options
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
    "Un nom d'utilisateur fait partie de l'adresse de sa liste, donc il ne peut pas contenir / ? # % ou \\, ni être « . » ou « .. ».", // Fork
  ADMIN_SETTINGS_USERS_ADD_ERROR_UNDERSCORE:
    "Un nom d'utilisateur ne peut pas commencer par « _ ».", // Fork
  ADMIN_SETTINGS_USERS_EDIT_DELETE_FAIL_ADMIN:
    "Échec de la suppression : l'utilisateur est un administrateur.",
  // Fork: a removal stopped by an error (routes/adminSettings)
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
  ADMIN_SETTINGS_USERS_EDIT_IMPERSONATE_SUCCESS: (name) =>
    `Vous agissez maintenant en tant que ${name}.`, // Fork: as WISHLIST_ACT_AS
  ADMIN_SETTINGS_USERS_EDIT_NO_USERNAME_PROVIDED:
    "Aucun nom d'utilisateur fourni",
  ADMIN_SETTINGS_USERS_EDIT_PROMOTE_ALREADY_ADMIN:
    'cet utilisateur est déjà administrateur',
  ADMIN_SETTINGS_USERS_EDIT_PROMOTE_DEMOTE_NOT_FOUND: 'Utilisateur non trouvé.',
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
  ADMIN_USER_EDIT_IMPERSONATE_HEADER: 'Agir en tant que', // Fork: as WISHLIST_ACT_AS
  ADMIN_USER_EDIT_LINK_EXPIRY_FUTURE: (fromNow) =>
    `Le lien suivant expire le ${fromNow}`, // fromNow is localized by moment
  ADMIN_USER_EDIT_LINK_EXPIRY_PAST: (fromNow) =>
    `Le lien suivant a expiré le ${fromNow}`,
  ADMIN_USER_EDIT_PROMOTE: (name) => `Promouvoir ${name}`,
  ADMIN_USER_EDIT_RESET_PASSWORD_HASLINK_EXPIRY_FUTURE: (fromNow) =>
    `expire le ${fromNow}`,
  ADMIN_USER_EDIT_RESET_PASSWORD_HASLINK_EXPIRY_PAST: (fromNow) =>
    `a expiré le ${fromNow}`,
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
  CONFIRM_ACCOUNT_HEADER_VALID: 'Choisissez votre mot de passe', // Fork: says what the page is for
  // Fork: says the link may already have been used, the likeliest reason for someone who kept it
  CONFIRM_ACCOUNT_INVALID:
    "Ce lien n'est pas valide. Si vous avez déjà choisi votre mot de passe avec lui, connectez-vous avec votre nom et ce mot de passe. Sinon, la fin du lien a peut-être été coupée, ou le compte a été supprimé.",
  CONFIRM_ACCOUNT_SET_PW_BUTTON: 'Enregistrer mon mot de passe',
  CONFIRM_ACCOUNT_SET_PW_PLACEHOLDER: 'pa$$word!',
  // Fork: the CONFIRM_ACCOUNT_SET_PW_* strings say that the person makes up the password, since "votre mot de passe"
  // read as one they had been sent
  CONFIRM_ACCOUNT_SET_PW_LABEL: 'Nouveau mot de passe',
  CONFIRM_ACCOUNT_SET_PW_TEXT: (name) =>
    `Bonjour ${name} ! Inventez ici le mot de passe de votre compte, celui que vous voulez : personne ne vous en a envoyé, c'est vous qui le choisissez. Pour vous connecter ensuite, vous taperez votre nom, « ${name} », et ce mot de passe.`,
  CONFIRM_ACCOUNT_SUCCESS: `Bienvenue à ${_CC.config.siteTitle}!`,
  // Fork: a used link opened on a browser where someone else is logged in (utils/accountLink.js)
  ACCOUNT_LINK_OTHER_LOGGED_IN: (linkName, currentName, username) =>
    `Ce lien est celui de ${linkName}, mais ce navigateur est connecté au compte de ${currentName}. Pour utiliser le compte de ${linkName}, déconnectez-vous, puis connectez-vous avec le nom d'utilisateur « ${username} » et son mot de passe.`,
  CONFIRM_ACCOUNT_ALREADY_USED:
    'Ce lien a déjà servi : connectez-vous avec votre nom et le mot de passe que vous avez choisi.', // Fork
  // Fork: the bar an admin acting as someone sees (routes/impersonate)
  IMPERSONATING_BANNER: (name) =>
    `Vous agissez en tant que ${name} : ce que vous faites ici compte comme fait par ${name}.`,
  IMPERSONATE_STOP: 'Revenir à mon compte',
  // Fork: the language picker (includes/languagePicker.pug)
  LANGUAGE_APPLY: 'Changer',
  LANGUAGE_AUTOMATIC: 'Automatique (navigateur)',
  LANGUAGE_LABEL: 'Langue',
  // Fork: accessibility review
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
  LOGIN_PASSWORD_PLACEHOLDER: 'pa$$word!',
  LOGIN_PASSWORD: 'Mot de passe', // Fork: upstream left it in English
  LOGIN_USERNAME_PLACEHOLDER: 'jean',
  LOGIN_USERNAME: "Nom d'utilisateur",
  LOGIN_INCORRECT_USERNAME: 'Nom d’utilisateur incorrect',
  LOGIN_INCORRECT_PASSWORD: 'Mot de passe incorrect',
  LOGIN_MISSING_CREDENTIALS: 'Tapez votre nom et votre mot de passe.', // Fork
  LOGIN_NO_PASSWORD_YET:
    "Ce compte n'a pas encore de mot de passe : ouvrez le lien que vous avez reçu pour en choisir un.", // Fork
  LOGIN_SSO_UNKNOWN_USER: 'Utilisateur inconnu',
  LOGIN_SSO_LINK_SUCCESS: 'Compte associé avec succès',
  LOGIN_SSO_LINK_FAILURE: 'Impossible d’associer le compte',
  LOGIN_SSO_UNLINK_SUCCESS: 'Compte dissocié avec succès',
  LOGIN_SSO_UNLINK_FAILURE: 'Impossible de dissocier le compte',
  LOGIN_SSO_LINK_FAILURE_ACCOUNT_EXISTS:
    'Ce compte externe est déjà associé à un autre compte sur ce site !',
  // Fork: the one string French lacked, so that French counts as complete (Language.ts)
  LOGIN_SSO_CREATED_USER: (username) =>
    `Bienvenue, ${username} ! Votre compte a été créé et votre session est ouverte.`,
  LOGOUT_BUTTON: 'Déconnexion', // Fork: with its accent
  NAVBAR_ADMIN: 'Administration', // Fork: as ADMIN_SETTINGS_HEADER
  NAVBAR_LOGIN: 'Connexion',
  NAVBAR_LOGOUT: 'Déconnexion', // Fork: with its accent
  NAVBAR_PROFILE: 'Profil',
  NAVBAR_WISHLIST: "Ma liste d'envies",
  NOTE_BACK: (name) => `Retour à la liste d'envie de ${name}`,
  NOTE_GET_PRODUCT_DATA: 'Obtenir des données sur le produit',
  NOTE_GUARD: 'Utilisateur invalide',
  NOTE_IMAGE_URL: "URL de l'Image",
  NOTE_MISSING_PROP: (prop) => `Propriété manquante ${prop}`, // not really possible to localize this unfortunately
  NOTE_NAME: 'Nom',
  NOTE_NOTE: 'Note',
  NOTE_PRICE: 'Prix',
  // Fork: the edit page's button that fills the item from its link, and its help
  NOTE_REFRESH_DATA: 'Remplir depuis le lien',
  NOTE_REFRESH_HELP:
    "Reprend le nom, le prix et l'image depuis la page du lien.",
  NOTE_REFRESH_SAVE_FIRST:
    "Enregistrez d'abord un lien pour pouvoir remplir l'article depuis sa page.",
  NOTE_CANCEL: 'Annuler',
  NOTE_REMOVE_GUARD: 'Utilisateur invalide',
  NOTE_REMOVE_MISSING: "N'a pas de note",
  NOTE_REMOVE_SUCCESS: 'Note supprimée avec succès',
  NOTE_SAVE_BUTTON: "Enregistrer l'article",
  NOTE_SUCCESS: 'Enregistré avec succès!',
  NOTE_URL: 'Lien', // Fork: plainer than "URL"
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
  PROFILE_SAVE_PFP_DISABLED: 'Les photos de profil sont désactivées.',
  PROFILE_SAVE_PFP_SUCCESS: 'Photo de profil enregistrée !',
  PROFILE_SECURITY_CHANGE_PASSWORD: 'Changer le mot de passe',
  // Fork: display names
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
    "Ce lien de réinitialisation n'est pas valide. Si vous avez déjà choisi un nouveau mot de passe avec lui, connectez-vous avec ce mot de passe. Sinon, le lien a été annulé, ou la fin du lien a été coupée.", // Fork
  RESET_PASSWORD_GREETING_VALID: (name) =>
    `Bonjour ${name} ! Inventez ici un nouveau mot de passe : c'est avec lui que vous vous connecterez désormais.`,
  RESET_PASSWORD_HEADER_INVALID: `${_CC.config.siteTitle} | Lien de réinitialisation invalide`,
  RESET_PASSWORD_HEADER_VALID: `${_CC.config.siteTitle} | Réinitialiser le mot de passe`,
  RESET_PASSWORD_PASSWORD_PLACEHOLDER: 'pa$$word!',
  RESET_PASSWORD_PASSWORD: 'Nouveau mot de passe', // Fork: was English
  RESET_PASSWORD_SUCCESS: 'Réinitialisation du mot de passe avec succès!',
  RESET_PASSWORD_ALREADY_USED:
    'Ce lien a déjà servi : connectez-vous avec votre nouveau mot de passe.', // Fork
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
      Christmas Community est obsolète. Il peut y avoir de nouvelles fonctionnalités ou des corrections de bugs. Pensez à mettre à jour! :)
    </span>
    <br>
    <span>(vous pouvez le désactiver avec <code>UPDATE_CHECK=false</code>)</span>
    <br><br>
    <span>Current: ${current}</span>
    <br>
    <span>Latest: ${latest}</span>
    <span class="has-text-info" style="float: right;">Ce message n'est visible que par les administrateurs</span>`,
  WISHLIST_ADD: 'Ajouter', // Fork: short, so it fits a phone with large text
  // Fork: the add form's section, and the button an admin uses on a list they manage
  WISHLIST_ADD_SECTION_OWN: 'Ajouter une envie',
  WISHLIST_ADD_SECTION_OTHER: (user) => `Proposer un cadeau pour ${user}`,
  WISHLIST_ADD_SECTION_OTHER_HELP: (user) =>
    `« Je l'offre » le réserve pour vous, « Suggérer un cadeau » le laisse libre pour les autres. ${user} ne le verra pas.`,
  // Fork: the list page's cards
  WISHLIST_EMPTY: "Pas encore d'envies sur cette liste.",
  WISHLIST_PLEDGED_BY_YOU: 'Réservé par vous',
  WISHLIST_VISIT_SITE: 'Voir le site',
  WISHLIST_ADD_NEW: 'Ajouter une envie', // Fork: the page's button only scrolls to the form, on phones
  WISHLIST_ADDED_BY_USER: (addedBy) => `Suggéré par ${addedBy}`, // Fork: on the cards, items others added
  WISHLIST_ADDED_BY_GUEST: 'Utilisateur Invité',
  WISHLIST_ADDED_BY: 'Ajouté par',
  WISHLIST_ADDED_ITEM_TO_OWN_WISHLIST: "Article ajouté à la listes d'envies.",
  // Fork: the warning a reserver sees when the gift changed since they reserved it
  WISHLIST_CHANGED_SINCE_PLEDGE: 'Modifié depuis votre réservation',
  WISHLISTS_REMOVED_RESERVED: (name, list) =>
    `« ${name} », que vous aviez réservé, a été retiré de la liste de ${list}.`, // Fork: on the home page
  WISHLIST_REMOVED_RESERVED: (name) =>
    `« ${name} », que vous aviez réservé, a été retiré de cette liste.`,
  WISHLIST_CHANGED_BEFORE_NAME: (name) => `Avant : ${name}`,
  WISHLIST_CHANGED_BEFORE_URL: (url) => `Lien avant : ${url}`,
  WISHLIST_CHANGED_BEFORE_NOTE: (note) => `Note avant : ${note}`,
  WISHLIST_CHANGE_SEEN: "C'est noté",
  WISHLIST_CHANGE_SEEN_GUARD: "Vous n'avez pas réservé cet article",
  // Fork: acting as someone (routes/impersonate)
  WISHLIST_ACT_AS: (name) => `Agir en tant que ${name}`,
  WISHLIST_CONFLICT:
    'Les éléments ont été ajoutés trop rapidement. Veuillez réessayer.',
  WISHLIST_DELETE: 'Supprimer',
  WISHLIST_EDIT_ITEM: "Modifier l'article",
  WISHLIST_FETCH_FAIL:
    "Échec de la récupération de la liste de souhaits : l'utilisateur existe-t-il ?",
  WISHLIST_IMAGE: 'Image',
  WISHLIST_ITEM_MISSING: "Impossible de trouver l'article",
  WISHLIST_MOVE_DOWN: 'Descendre',
  WISHLIST_MOVE_BOTTOM: 'Descendre tout en bas',
  WISHLIST_MOVE_GUARD: 'Utilisateur incorrect',
  WISHLIST_MOVE_INVALID: 'Déplacement Invalide',
  WISHLIST_MOVE_ITEM_DOWN: "Déplacer l'élément tout en bas",
  WISHLIST_MOVE_ITEM_BOTTOM: "Descendre l'élément",
  WISHLIST_MOVE_ITEM_TOP: "Déplacer l'élément tout en haut",
  WISHLIST_MOVE_ITEM_UP: "Déplacer l'élément en haut",
  WISHLIST_MOVE_SUCCESS: 'Article déplacé avec succès!',
  WISHLIST_MOVE_TOP: 'Déplacer tout en haut',
  WISHLIST_MOVE_UNKNOWN_DIRECTION: 'Direction inconnue',
  WISHLIST_MOVE_UP: 'Monter', // Fork: one place up, as WISHLIST_MOVE_DOWN (upstream read as "to the top")
  WISHLIST_NAME: 'Nom',
  WISHLIST_NOTE: 'Note',
  WISHLIST_OPTIONAL: 'Optionnel',
  WISHLIST_PLEDGE_DUPLICATE: 'Article déjà promis pour',
  WISHLIST_PLEDGE_OWN_GUARD:
    'Vous ne pouvez pas réserver un article de votre propre liste',
  WISHLIST_OWN_LIST_WHILE_ACTING:
    "Vous agissez en tant que quelqu'un d'autre. Revenez à votre compte pour changer votre propre liste.", // Fork
  WISHLIST_PLEDGE_ITEM: "Je l'offre",
  WISHLIST_PLEDGE_SUCCESS: "L'article a été promis avec succès!",
  WISHLIST_PLEDGE_DONE: (name) => `Vous avez réservé « ${name} ».`, // Fork: reserving said nothing
  WISHLIST_PLEDGE: "Je l'offre",
  // Fork: "réservé", the word the home page uses
  WISHLIST_PLEDGED: (pledgedBy) => `Réservé par ${pledgedBy}`,
  WISHLIST_PLEDGED_GUEST: 'Réservé par un invité',
  WISHLIST_PLEDGED_ITEM_FOR_USER: (user) =>
    `Cadeau ajouté pour ${user}, réservé par vous.`, // Fork: said « proposé » for a reservation too
  WISHLIST_SUGGESTED_ITEM_FOR_USER: (user) =>
    `Cadeau proposé pour ${user} : les autres peuvent le réserver.`, // Fork
  WISHLIST_PRICE: 'Prix',
  WISHLIST_REFRESH_GUARD: 'Utilisateur invalide',
  WISHLIST_REFRESH_NO_URL: "L'article n'a pas d'URL.",
  WISHLIST_REFRESH_SUCCESS: 'Données actualisées avec succès!',
  WISHLIST_REFRESH_FAILED:
    "La page du cadeau n'a pas pu être lue, donc rien n'a été mis à jour.", // Fork: instead of the lookup's raw error
  WISHLIST_LOOKUP_FAILED:
    "La page du cadeau n'a pas pu être lue, donc ses détails n'ont pas été remplis. Vous pouvez les écrire en modifiant l'article.", // Fork
  WISHLIST_REMOVE_GUARD: 'Utilisateur incorrect',
  WISHLIST_REMOVE_SUCCESS: 'Supprimé avec succès de la liste de souhaits',
  WISHLIST_SUGGEST: 'Suggérer un cadeau',
  WISHLIST_TITLE: (name) => `Liste de ${name}`, // Fork: the tab and the bar already name the site
  WISHLIST_UNPLEDGE_GUARD: 'Vous ne vous êtes pas engagé pour cela', // should never happen unless someone makes their own http requests
  WISHLIST_UNPLEDGE_SUCCESS: "L'article a été annulé avec succès !",
  WISHLIST_UNPLEDGE: 'Annuler la réservation', // Fork: as WISHLIST_UNPLEDGE_ITEM
  WISHLIST_UNPLEDGE_ITEM: 'Annuler la réservation',
  WISHLIST_URL_LABEL: `URL ou nom de l\`article (<a href="${_CC.config.base}supported-sites">Sites supportés</a>)`,
  WISHLIST_URL_PLACEHOLDER: 'https://www.amazon.com/dp/B00ZV9RDKK',
  WISHLIST_URL_REQUIRED: "L'URL ou le nom de l'article est requis",
  WISHLISTS_COUNTS_SELF: (name) => `${name}: ???/???`,
  WISHLISTS_COUNTS: (name, pledged, total) => `${name}: ${pledged}/${total}`,
  // Fork: the home page's counts, one tag each
  WISHLISTS_COUNT_EMPTY: "pas encore d'envies",
  WISHLISTS_COUNT_TOTAL: (n) => `${n} ${n > 1 ? 'envies' : 'envie'}`,
  WISHLISTS_COUNT_PLEDGED: (n) => `${n} ${n > 1 ? 'réservées' : 'réservée'}`,
  WISHLISTS_COUNT_UNPLEDGED: (n) => `${n} à prendre`,
  // Fork: the bar above already names the site
  WISHLISTS_TITLE: "Listes d'envies",
  YES: 'Oui',
  NO: 'Non',
} as const
