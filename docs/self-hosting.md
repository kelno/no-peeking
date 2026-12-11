# Installing it

This page is for whoever puts the site on a server. Once it runs, the [admin guide](admin-guide.md) takes over.

You need a machine that stays on, with Docker, and a way for your family to reach it from their phones: usually a domain name and a reverse proxy that adds HTTPS. The site itself is light, and a small home server or the cheapest VPS is plenty.

## Quick start with Docker

There is no published image of this fork, so you build it from this repository. Make a folder for the site, put this repository in it as `app`, and next to it create `compose.yaml`:

```
wishlist/
├── app/            this repository
├── compose.yaml
└── data/           created on the first start
```

```yaml
services:
  wishlist:
    build: ./app
    restart: unless-stopped
    ports:
      - "127.0.0.1:3000:80"
    volumes:
      - ./data:/data
    environment:
      ROOT_URL: https://wishlist.example.org/
      SITE_TITLE: Family Wishlists
      UPDATE_CHECK: "false"
```

Then, in the `wishlist` folder, build and start it:

```sh
docker compose up --detach --build
```

The site now answers on port 3000 of this machine, and your reverse proxy sends `wishlist.example.org` there. With [Caddy](https://caddyserver.com/), which also gets the HTTPS certificate on its own, that is all of its config:

```
wishlist.example.org {
    reverse_proxy 127.0.0.1:3000
}
```

Only publish the container's port 80. The image also serves the raw database on port 8080 inside the container, without any password, so never map that one.

## First visit

Open the site's address. The first time, it shows a **Setup** page where you create the admin account, with your own username and password. You're then sent to the login page. From there, follow the [admin guide](admin-guide.md) to invite everyone.

## Settings

Settings go in the `environment` part of `compose.yaml`. After changing one, run `docker compose up --detach` again.

| Setting | What it does |
|---|---|
| `ROOT_URL` | The site's full address, ending with `/`. Invitation and password links are built from it, so set it, or the admin gets links without the domain. |
| `SITE_TITLE` | The name in the top bar and the browser tab. |
| `SHORT_TITLE` | The name under the icon when someone adds the site to their phone's home screen. |
| `LANGUAGE` | The language for visitors whose browser asks for one the site doesn't offer: `en-us` (the default) or `fr-fr`. Each visitor can still pick another at the bottom of any page. |
| `UPDATE_CHECK` | When on (the default), admins see a notice whenever the original Christmas Community publishes a new version. This fork follows it at its own pace, so the notice is mostly noise: `"false"` turns it off. |
| `PFP` | `"false"` turns off profile pictures. |

A few site options, such as the login duration, are changed by the admin on the site itself, not here: see [Site options](admin-guide.md#site-options).

<details>
<summary>Less common settings</summary>

| Setting | What it does |
|---|---|
| `SINGLE_LIST` | `"true"` turns the site into one list, the admin's, for a wedding or birthday registry. |
| `LISTS_PUBLIC` | `"true"` lets anyone with the address read the lists without logging in. Reserving still needs an account. |
| `GUEST_PASSWORD` | Lets visitors without an account read the lists and reserve gifts, by opening any page with `?pw=` and this password at the end of its address. Their reservations show as "a guest user". |
| `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` | Adds a "Sign in with Google" button. For another provider, also set `OIDC_PROVIDER_NAME`, `OIDC_ISSUER`, `OIDC_AUTHORIZATION_URL`, `OIDC_TOKEN_URL` and `OIDC_USERINFO_URL`. People link their account from their profile. |
| `UPLOAD_PFP_MAX_SIZE` | The largest profile picture people may upload, in MB. 5 by default. |
| `PROXY_SERVER` | A proxy the server uses when it reads shop pages for a pasted link. |
| `CUSTOM_CSS` | The name of a stylesheet of yours, placed in `src/static/css/`, loaded after the site's own. |
| `SHARED_INFO`, `MARKDOWN`, `SESSION_MAX_AGE` | The starting values of three site options (sizes, formatting in notes, login duration in milliseconds). They count only the first time the site starts; after that, only the admin page changes them. |

</details>

## Under a path instead of a domain

To serve the site at an address such as `https://example.org/gifts/`, set `ROOT_URL` to that address, with its final `/`, and have the proxy pass the path on unchanged. With Caddy, inside the `example.org` block:

```
handle /gifts/* {
    reverse_proxy 127.0.0.1:3000
}
```

## Your data

Everything the site keeps, lists, accounts and uploaded pictures, is in the `data` folder.

**To back it up**, stop the site, copy the folder, and start it again:

```sh
docker compose stop
cp --recursive data data-backup
docker compose start
```

**To restore**, stop the site, put the copied folder back in place of `data`, and start it.

## Updating

Replace the `app` folder with the new version of this repository, then rebuild:

```sh
docker compose up --detach --build
```

Your data stays in `data`.

## Without Docker

The site runs on Node.js 24. In the repository's folder:

```sh
npm install
npm run build
PORT=3000 ROOT_URL=https://wishlist.example.org/ npm start
```

The data then lives in the `dbs` folder. Keep `npm start` running with whatever your system uses for services, such as systemd.
